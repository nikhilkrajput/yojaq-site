// The product video: loads only when it comes near, plays while it is in view, never with "reduce motion" on.
// Chapter bars fill as it plays; a click on one jumps there.
(() => {
  const v = document.getElementById('tour');
  if (!v) return;
  const box = document.getElementById('player');
  const toggle = document.getElementById('toggle');
  const cap = document.getElementById('caption');
  const steps = [...document.querySelectorAll('#chapters button')];
  const at = steps.map((b) => Number(b.dataset.at));
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  let seen = false, chosen = false, last = -1;

  const show = () => {
    const t = v.currentTime, d = v.duration || at[at.length - 1] + 10;
    let k = 0;
    at.forEach((a, i) => { if (t >= a) k = i; });
    steps.forEach((b, i) => {
      const end = i + 1 < at.length ? at[i + 1] : d;
      const p = i < k ? 100 : i > k ? 0 : Math.min(100, ((t - at[i]) / (end - at[i])) * 100);
      b.style.setProperty('--p', p.toFixed(1) + '%');
      b.toggleAttribute('aria-current', i === k);
    });
    if (k !== last) { last = k; cap.textContent = steps[k].dataset.say || ''; cap.classList.remove('in'); void cap.offsetWidth; cap.classList.add('in'); }
  };
  const state = () => {
    const on = !v.paused;
    box.dataset.state = on ? 'on' : 'off';
    toggle.setAttribute('aria-label', on ? 'Pause the video' : 'Play the video');
  };
  const play = () => { v.preload = 'auto'; v.play().catch(() => {}); };

  v.addEventListener('timeupdate', show);
  v.addEventListener('play', state);
  v.addEventListener('pause', state);
  v.addEventListener('loadedmetadata', show);
  toggle.addEventListener('click', () => { chosen = true; v.paused ? play() : v.pause(); });
  v.addEventListener('click', () => toggle.click());
  steps.forEach((b, i) => b.addEventListener('click', () => { chosen = true; v.currentTime = at[i]; play(); show(); }));

  new IntersectionObserver(([e]) => {
    if (e.isIntersecting && e.intersectionRatio >= 0.5) {
      if (!seen) { seen = true; show(); }
      if (!still.matches && (!chosen || !v.paused)) play();
    } else if (!v.paused) { v.pause(); chosen = false; }
  }, { threshold: [0, 0.5] }).observe(v);
  state();
})();
