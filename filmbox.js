// Opens the one-minute film in its own window over the page. The film loads only when asked for, and stops when the window closes.
(() => {
  const box = document.getElementById('filmbox');
  if (!box || !box.showModal) return;
  const hold = box.querySelector('.fb');
  const close = () => box.close();
  box.addEventListener('close', () => hold.replaceChildren());
  box.querySelector('.close').addEventListener('click', close);
  box.addEventListener('click', (e) => { if (e.target === box) close(); });
  for (const b of document.querySelectorAll('[data-film]')) {
    b.addEventListener('click', (e) => {
      e.preventDefault();
      const f = document.createElement('iframe');
      f.src = 'film.html?embed'; f.title = 'Yojaq in one minute'; f.allow = 'fullscreen'; f.allowFullscreen = true;
      hold.replaceChildren(f);
      box.showModal();
      f.addEventListener('load', () => f.focus(), { once: true });
    });
  }
})();
