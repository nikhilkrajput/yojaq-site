// Plays the one-minute film. Every movement in it is a CSS animation timed from the start; this script runs them all on one clock,
// so pause, the chapter bar and full screen work on all of them at once. Nothing is loaded from or sent anywhere.
(() => {
  const LEN = 60;
  const CHAPTERS = [['QCore', 0], ['Yojaq', 7.6], ['The tenders', 13.2], ['1 Add the tender', 22.2], ['2 Checked', 31.2], ['3 The draft', 41.2], ['Private', 49.4], ['End', 55.4]];
  const stage = document.getElementById('stage');
  const play = document.getElementById('play'), big = document.getElementById('bigplay'), full = document.getElementById('full');
  const time = document.getElementById('time'), track = document.getElementById('track');
  const clock = stage.querySelector('.clock');
  const counters = [...stage.querySelectorAll('.count')];
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (new URLSearchParams(location.search).has('embed')) document.documentElement.classList.add('embed');

  const all = () => stage.getAnimations({ subtree: true });
  const master = () => clock.getAnimations()[0];
  const now = () => { const a = master(); return a ? Math.min(LEN, (a.currentTime || 0) / 1000) : 0; };
  let running = false;

  const bars = CHAPTERS.map(([name, at], i) => {
    const end = i + 1 < CHAPTERS.length ? CHAPTERS[i + 1][1] : LEN;
    const b = document.createElement('button');
    b.type = 'button';
    b.style.setProperty('--len', String(end - at));
    b.setAttribute('aria-label', `Go to: ${name}`);
    b.append(document.createElement('i'));
    b.addEventListener('click', () => { seek(at + 0.01); if (!running) go(); });
    track.append(b);
    return { b, at, end };
  });

  function seek(t) { for (const a of all()) a.currentTime = t * 1000; draw(); }
  function go() {
    if (now() >= LEN - 0.05) seek(0);
    for (const a of all()) a.play();
    running = true; state();
  }
  function stop() { for (const a of all()) a.pause(); running = false; state(); }
  function state() {
    stage.classList.toggle('paused', !running);
    play.setAttribute('aria-label', running ? 'Pause the film' : 'Play the film');
    big.hidden = running;
  }
  const mmss = (t) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
  function draw() {
    const t = now();
    for (const { b, at, end } of bars) b.querySelector('i').style.width = `${Math.max(0, Math.min(1, (t - at) / (end - at))) * 100}%`;
    time.textContent = `${mmss(t)} / 1:00`;
    for (const c of counters) {
      const a = +c.dataset.from, z = +c.dataset.to, n = +c.dataset.n, p = Math.max(0, Math.min(1, (t - a) / (z - a)));
      c.textContent = Math.round(n * (1 - Math.pow(1 - p, 3)));
    }
    if (running && t >= LEN - 0.02) { stop(); seek(LEN - 0.02); }
  }
  (function loop() { draw(); requestAnimationFrame(loop); })();

  play.addEventListener('click', () => (running ? stop() : go()));
  big.addEventListener('click', go);
  stage.addEventListener('click', (e) => { if (!e.target.closest('.bar, .big-play')) running ? stop() : go(); });
  addEventListener('keydown', (e) => {
    if (e.target.closest('summary, a')) return;
    if (e.key === 'Escape' && !document.fullscreenElement && parent !== self) { try { parent.document.getElementById('filmbox')?.close(); } catch { /* opened by another site */ } }
    if (e.key === ' ' || e.key === 'k') { e.preventDefault(); running ? stop() : go(); }
    if (e.key === 'ArrowRight') seek(Math.min(LEN - 0.05, now() + 5));
    if (e.key === 'ArrowLeft') seek(Math.max(0, now() - 5));
  });
  full.addEventListener('click', () => (document.fullscreenElement ? document.exitFullscreen() : stage.requestFullscreen?.()));
  if (!stage.requestFullscreen) full.hidden = true;
  // in a window that is closed or hidden, the film waits
  document.addEventListener('visibilitychange', () => { if (document.hidden && running) stop(); });

  seek(0); stop();
  if (!still) go();          // with "reduce motion" on, it starts only when asked
})();
