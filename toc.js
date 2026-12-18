// Marks the section of the product page you are reading in the list on the left.
(() => {
  const links = new Map([...document.querySelectorAll('.pd-toc a')].map((a) => [a.hash.slice(1), a]));
  const io = new IntersectionObserver((es) => es.forEach((e) => {
    if (e.isIntersecting) { links.forEach((a) => a.classList.remove('on')); links.get(e.target.id)?.classList.add('on'); }
  }), { rootMargin: '-30% 0px -60% 0px' });
  document.querySelectorAll('.pd-body section').forEach((s) => io.observe(s));
})();
