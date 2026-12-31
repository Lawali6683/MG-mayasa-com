if (!document.querySelector('footer')) {
  const style = document.createElement('style');
  style.textContent = 'body{display:flex;flex-direction:column;min-height:100vh;min-height:100dvh}body>main{width:100%;margin-left:auto;margin-right:auto}.site-foot{margin-top:auto;padding:18px 14px calc(18px + env(safe-area-inset-bottom));background:#041f52;border-top:5px solid #ff7a00;color:#fff;text-align:center;font-size:.85rem}.site-foot a{color:#fff;margin:0 8px;display:inline-block;padding:6px 0}';
  document.head.appendChild(style);
  const footer = document.createElement('footer');
  footer.className = 'site-foot';
  footer.innerHTML = `<p>© ${new Date().getFullYear()} Mayasa Communication</p><a href="tel:08030501230">Call 08030501230</a><a href="https://wa.me/2348030501230" target="_blank" rel="noopener">WhatsApp</a>`;
  document.body.appendChild(footer);
}
