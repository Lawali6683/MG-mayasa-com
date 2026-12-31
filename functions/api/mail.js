const esc = v => String(v ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const plain = v => String(v).replace(/[^\x20-\x7e]/g, '?').replace(/[\\()]/g, '\\$&');

export function makePDF(lines) {
  const pages = [];
  for (let i = 0; i < lines.length; i += 45) pages.push(lines.slice(i, i + 45));
  const objects = ['<</Type/Catalog/Pages 2 0 R>>', '', '<</Type/Font/Subtype/Type1/BaseFont/Helvetica>>'];
  const kids = pages.map(page => {
    const stream = `BT /F1 11 Tf 16 TL 40 800 Td ${page.map(l => `(${plain(l).slice(0, 110)}) Tj T*`).join(' ')} ET`;
    const id = objects.length + 1;
    objects.push(`<</Type/Page/Parent 2 0 R/MediaBox[0 0 595 842]/Resources<</Font<</F1 3 0 R>>>>/Contents ${id + 1} 0 R>>`, `<</Length ${stream.length}>>stream\n${stream}\nendstream`);
    return `${id} 0 R`;
  });
  objects[1] = `<</Type/Pages/Kids[${kids.join(' ')}]/Count ${kids.length}>>`;
  let pdf = '%PDF-1.4\n';
  const offsets = objects.map((body, i) => {
    const at = pdf.length;
    pdf += `${i + 1} 0 obj${body}endobj\n`;
    return String(at).padStart(10, '0') + ' 00000 n \n';
  });
  const xref = pdf.length;
  return pdf + `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n${offsets.join('')}trailer<</Size ${objects.length + 1}/Root 1 0 R>>\nstartxref\n${xref}\n%%EOF`;
}

export async function sendMail(env, origin, order, subject, message, items) {
  if (!env.RESEND_API_KEY || !env.MAIL_FROM) return;
  const link = `${origin}/myorder.html?code=${order.code}`;
  const mail = {
    from: env.MAIL_FROM,
    to: [order.email],
    subject,
    html: `<h2>Mayasa Communication</h2><p>Hello ${esc(order.full_name)},</p><p>${esc(message)}</p><p>Order code: <b>${esc(order.code)}</b></p><p><a href="${esc(link)}">View your order</a></p><p>Free delivery: 24 to 48 hours. Not received after 3 days? Call 08030501230.</p>`
  };
  if (items) mail.attachments = [{
    filename: `Mayasa-${order.code}.pdf`,
    content: btoa(makePDF(['Mayasa Communication - Payment slip', '', 'Order code: ' + order.code, 'Name: ' + order.full_name, 'Phone: ' + order.phone,
      `Address: ${order.address}, ${order.lga}, ${order.state}`, '', ...items.map(i => `${i.quantity} x ${i.name} - NGN ${i.price * i.quantity}`), '', 'Total paid: NGN ' + order.total, 'Free delivery: 24 to 48 hours. Not received after 3 days? Call 08030501230.', 'Keep this slip private.']))
  }];
  try {
    await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + env.RESEND_API_KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify(mail)
    });
  } catch {}
}
