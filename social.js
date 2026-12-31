(() => {
  const LINKS = [
    ['whatsapp', 'WhatsApp', 'https://wa.me/2348030501230', '#1faa53'],
    ['facebook-f', 'Facebook', '', '#1877f2'],
    ['instagram', 'Instagram', '', 'linear-gradient(45deg,#f58529,#dd2a7b,#8134af)'],
    ['tiktok', 'TikTok', '', '#010101'],
    ['x-twitter', 'X', '', '#010101'],
    ['youtube', 'YouTube', '', '#e62117']
  ];
  const PLACE = 'A.A+Master+Plaza,+Canteen+Road,+Gusau';
  const footer = document.querySelector('footer');
  if (!footer) return;

  const style = document.createElement('style');
  style.textContent = 'footer.mg-foot{display:block;width:100%;max-width:none;margin:auto 0 0;padding:0 0 env(safe-area-inset-bottom);background:linear-gradient(180deg,#052660,#02123a);border-top:4px solid #ff7a00;color:#c9d8f5;text-align:left;font-size:.84rem;line-height:1.6}.mg-foot a{display:inline-flex;align-items:center;gap:10px;margin:0;padding:0;color:#c9d8f5;text-decoration:none;font-size:inherit}.mg-foot a:hover{color:#ff9a2e}.mg-top{display:flex;justify-content:center;gap:clamp(8px,3vw,16px);padding:18px 12px;border-bottom:1px solid #ffffff1f}.mg-foot .mg-top a{justify-content:center;width:40px;height:40px;border-radius:50%;color:#fff;font-size:1.05rem;transition:transform .2s}.mg-foot .mg-top a:hover{transform:translateY(-4px)}.mg-grid{max-width:1100px;margin:auto;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:24px 16px;padding:24px 20px}.mg-wide{grid-column:1/-1}@media(min-width:860px){.mg-grid{grid-template-columns:1.3fr .7fr 1.2fr 1.3fr}.mg-wide{grid-column:auto}}.mg-brand img{display:block;width:180px;max-width:100%;height:58px;object-fit:contain;object-position:left;filter:drop-shadow(0 0 1px #fff) drop-shadow(0 0 3px #fff)}.mg-brand p{margin-top:12px}.mg-foot h3{color:#fff;font-size:.78rem;letter-spacing:.12em;text-transform:uppercase;margin:0 0 12px}.mg-foot h3::after{content:"";display:block;width:28px;height:3px;margin-top:6px;border-radius:3px;background:#ff7a00}.mg-foot ul{list-style:none;margin:0;padding:0;display:grid;gap:10px}.mg-foot li a{overflow-wrap:anywhere;align-items:flex-start}.mg-foot li i{flex:none;width:16px;margin-top:4px;color:#ff8a0f;text-align:center}.map{border-radius:12px;overflow:hidden;background:#0a2c66}.map iframe{display:block;width:100%;height:170px;border:0}.mg-end{padding:14px 16px 116px;border-top:1px solid #ffffff1f;text-align:center;font-size:.74rem}';
  document.head.appendChild(style);

  const link = (href, icon, text, extra = '') => `<li><a href="${href}" ${extra}><i class="fa-solid fa-${icon}"></i><span>${text}</span></a></li>`;
  const out = 'target="_blank" rel="noopener"';
  footer.className = 'mg-foot';
  footer.innerHTML = `<div class="mg-top">${LINKS.map(([icon, name, url, color]) => `<a style="background:${color}" aria-label="${name}" ${url ? `href="${url}" ${out}` : `title="${name} coming soon"`}><i class="fa-brands fa-${icon}"></i></a>`).join('')}</div>
<div class="mg-grid">
<div class="mg-wide mg-brand"><img src="https://i.imgur.com/SdGhnOm.png" alt="Mayasa Communication"><p>Your one stop communication and electrical store. Free delivery everywhere.</p></div>
<div><h3>Shop</h3><ul>${link('/index.html', 'house', 'Home')}${link('/index.html#shop', 'store', 'Products')}${link('/myorder.html', 'box-open', 'My orders')}${link('/about.html', 'circle-info', 'About us')}</ul></div>
<div><h3>Contact</h3><ul>${link('tel:08030501230', 'phone', '08030501230')}${link('https://wa.me/2348030501230', 'comment-dots', 'Chat with us', out)}${link('mailto:mgmayasanigltd@gmail.com', 'envelope', 'mgmayasanigltd@<wbr>gmail.com')}</ul></div>
<div class="mg-wide"><h3>Visit our store</h3><ul>${link('https://www.google.com/maps/search/?api=1&query=12.1663126%2C6.6745222&query_place_id=ChIJE6bg17FcsRERpH2spnPVk4w', 'location-dot', 'AA Master Plaza, Block No. 2, Shop No. 13B and 14B, Canteen Road, Gusau, Zamfara State', out)}</ul></div>
<div class="map mg-wide"><iframe title="Map to Mayasa Communication" loading="lazy" referrerpolicy="no-referrer-when-downgrade" src="https://maps.google.com/maps?q=${PLACE}&z=17&output=embed"></iframe></div>
</div>
<div class="mg-end">© ${new Date().getFullYear()} Mayasa Communication. All rights reserved. Built by IDT.</div>`;
})();
