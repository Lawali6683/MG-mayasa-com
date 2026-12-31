(() => {
  const style = document.createElement('style');
  style.textContent = '.promo{display:flex;gap:12px;align-items:center;margin:12px 0;padding:14px;border-radius:6px 22px 22px 22px;color:#fff;background:linear-gradient(110deg,#041f52 60%,#0a55b8);border-bottom:4px solid #ff7a00;font-size:.82rem;line-height:1.5}.promo>i{flex:none;font-size:1.6rem;color:#ff8a0f}.promo b{display:block;font-size:1rem}.promo a{color:#ffb35c;font-weight:700}.promo.light{background:#fff3e8;color:#041f52;border:2px dashed #ff7a00}.promo.light a{color:#0a55b8}.promo-row{grid-column:1/-1;margin:0}.orbit{position:relative;margin:-9px 0 -9px;padding:10px}.orbit svg{position:absolute;left:0;top:0;width:100%;height:100%;pointer-events:none;overflow:visible;font:700 9.5px Poppins,system-ui,sans-serif;fill:#0a55b8}.orbit .hot{fill:#e86a00}.orbit .fa{font-family:"Font Awesome 6 Free";font-weight:900;fill:#ff7a00}';
  document.head.appendChild(style);

  const make = light => {
    const box = document.createElement('aside');
    box.className = light ? 'promo light' : 'promo';
    box.innerHTML = '<i class="fa-solid fa-truck-fast"></i><div><b>Free delivery everywhere</b>Your goods arrive within 24 to 48 hours. Not received after 3 days? <a href="tel:08030501230">Contact support</a></div>';
    return box;
  };

  const search = document.querySelector('.search');
  if (!search) {
    document.querySelector('main')?.prepend(make(true));
    return;
  }
  window.mgPromo = () => {
    const box = make(false);
    box.classList.add('promo-row');
    return box;
  };

  const unit = '<tspan class="fa">&#xf005;</tspan> Welcome to <tspan class="hot">MG Mayasa Communication</tspan> <tspan class="fa">&#xf48b;</tspan> <tspan class="hot">Free Delivery</tspan> Everywhere \u00a0';
  const wrap = document.createElement('div');
  wrap.className = 'orbit';
  search.before(wrap);
  wrap.appendChild(search);
  const holder = document.createElement('div');
  wrap.appendChild(holder);
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

  function draw() {
    const w = wrap.clientWidth, h = wrap.clientHeight, i = 5, r = (h - 2 * i) / 2;
    if (!w || !h) return;
    const d = `M ${i + r} ${i} H ${w - i - r} A ${r} ${r} 0 0 1 ${w - i - r} ${h - i} H ${i + r} A ${r} ${r} 0 0 1 ${i + r} ${i} Z`;
    holder.innerHTML = `<svg aria-hidden="true" xml:space="preserve"><path id="ring" d="${d}" fill="none"/><text class="probe" visibility="hidden">${unit}</text></svg>`;
    const svg = holder.firstChild;
    const length = svg.querySelector('path').getTotalLength();
    const probe = svg.querySelector('.probe');
    const width = probe.getComputedTextLength();
    const chars = probe.getNumberOfChars();
    probe.remove();
    if (!width) return;
    const count = Math.max(1, Math.round(length / width));
    const size = Math.min(10.5, Math.max(8, 9.5 * length / (count * width)));
    svg.style.fontSize = size + 'px';
    const spacing = Math.max(-0.6, (length - count * width * size / 9.5) / (count * chars));
    const run = from => `<text dominant-baseline="central" letter-spacing="${spacing}"><textPath href="#ring" startOffset="${from}">${unit.repeat(count)}${still ? '' : `<animate attributeName="startOffset" from="${from}" to="${from + length}" dur="${Math.round(length / 35)}s" repeatCount="indefinite"/>`}</textPath></text>`;
    svg.insertAdjacentHTML('beforeend', run(0) + run(-length));
  }

  let last = 0;
  new ResizeObserver(() => {
    if (wrap.clientWidth !== last) { last = wrap.clientWidth; draw(); }
  }).observe(wrap);
  document.fonts?.ready.then(draw);
  document.fonts?.load('900 11px "Font Awesome 6 Free"').then(draw).catch(() => {});
})();
