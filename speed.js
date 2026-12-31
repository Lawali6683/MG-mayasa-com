(() => {
  const style = document.createElement('style');
  style.textContent = 'img.wait{object-fit:contain;object-position:-9999px 0;background:linear-gradient(100deg,#e4ecf7 30%,#f6f9fe 50%,#e4ecf7 70%) 0 0/300% 100%;border-radius:10px;animation:wait 1.2s linear infinite}@keyframes wait{from{background-position:100% 0}to{background-position:0 0}}';
  document.head.appendChild(style);
  const done = event => { if (event.target.tagName === 'IMG') event.target.classList.remove('wait'); };
  document.addEventListener('load', done, true);
  document.addEventListener('error', done, true);
  const mark = node => {
    if (!node.querySelectorAll) return;
    const images = node.tagName === 'IMG' ? [node] : node.querySelectorAll('img');
    images.forEach(img => { if (!img.complete) img.classList.add('wait'); });
  };
  new MutationObserver(list => list.forEach(m => m.addedNodes.forEach(mark))).observe(document.documentElement, { childList: true, subtree: true });
  mark(document);
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => {});
})();
