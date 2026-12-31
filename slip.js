const load = src => new Promise((resolve, reject) => {
  if (document.querySelector(`script[src="${src}"]`)) return resolve();
  const script = document.createElement('script');
  script.src = src;
  script.onload = resolve;
  script.onerror = () => { script.remove(); reject(new Error('load')); };
  document.head.appendChild(script);
});

export async function makeQR(code) {
  await load('https://cdnjs.cloudflare.com/ajax/libs/qrcodejs/1.0.0/qrcode.min.js');
  const holder = document.createElement('div');
  new window.QRCode(holder, { text: `${location.origin}/myorder.html?code=${code}`, width: 240, height: 240 });
  return holder.querySelector('canvas').toDataURL('image/png');
}

export async function downloadSlip(order) {
  await load('https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js');
  const pdf = new window.jspdf.jsPDF();
  const money = v => 'NGN ' + Number(v).toLocaleString('en-NG');
  let y = 46;
  const line = (text, size = 11, bold = false) => {
    pdf.setFont('helvetica', bold ? 'bold' : 'normal').setFontSize(size).setTextColor(4, 31, 82);
    for (const part of pdf.splitTextToSize(String(text), 180)) {
      if (y > 275) { pdf.addPage(); y = 20; }
      pdf.text(part, 15, y);
      y += size * 0.6;
    }
  };
  pdf.setFillColor(4, 31, 82).rect(0, 0, 210, 30, 'F');
  pdf.setFillColor(255, 122, 0).rect(0, 30, 210, 3, 'F');
  pdf.setTextColor(255).setFont('helvetica', 'bold').setFontSize(20).text('Mayasa Communication', 15, 19);
  line('Payment slip', 16, true);
  line('Order code: ' + order.code, 12, true);
  line('Date: ' + new Date(order.created_at).toLocaleString('en-NG'));
  line(`Name: ${order.full_name}`);
  line(`Phone: ${order.phone}`);
  line(`Address: ${order.address}, ${order.lga}, ${order.state}`);
  y += 5;
  line('Items', 13, true);
  for (const item of order.order_items) line(`${item.quantity} x ${item.name}  -  ${money(item.price * item.quantity)}`);
  y += 3;
  line('Total paid: ' + money(order.total), 14, true);
  if (y > 210) { pdf.addPage(); y = 20; }
  pdf.addImage(await makeQR(order.code), 'PNG', 15, y + 4, 50, 50);
  y += 60;
  line('Free delivery: 24 to 48 hours. Not received after 3 days? Call 08030501230.', 11, true);
  line('Keep this slip private. Problems? Call 08030501230.', 10);
  pdf.save(`Mayasa-${order.code}.pdf`);
}
