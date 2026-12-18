// Plays the film. Every movement in it is a CSS animation timed from the start; this script runs them all on one clock,
// so pause, the chapter bar and full screen work on all of them at once. The soundtrack (voice and music) follows the same
// clock once someone turns the sound on; browsers do not let a page start sound by itself. Nothing is sent anywhere.
// ?render: no controls and no autoplay; window.filmSeek(t) shows the frame at t seconds (used to make the MP4).
(() => {
  const LEN = 72.5;
  const CHAPTERS = [['QCore', 0], ['Yojaq', 7.6], ['The work', 13.2], ['Ask', 22.8], ['Plan', 28.6], ['Draft', 34.6], ['Review', 41.8],
    ['Approve', 47.8], ['Teams', 54.4], ['Private', 60.4], ['End', 65.8]];
  const q = new URLSearchParams(location.search);
  const render = q.has('render');
  const stage = document.getElementById('stage');
  const play = document.getElementById('play'), big = document.getElementById('bigplay'), full = document.getElementById('full');
  const time = document.getElementById('time'), track = document.getElementById('track');
  const snd = document.getElementById('snd'), soundOn = document.getElementById('soundon'), audio = document.getElementById('audio');
  const clock = stage.querySelector('.clock');
  const counters = [...stage.querySelectorAll('.count')];
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (q.has('embed')) document.documentElement.classList.add('embed');
  if (render) document.documentElement.classList.add('embed', 'render');

  const all = () => stage.getAnimations({ subtree: true });
  const master = () => clock.getAnimations()[0];
  const now = () => { const a = master(); return a ? Math.min(LEN, (a.currentTime || 0) / 1000) : 0; };
  let running = false, sound = false;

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

  function syncAudio() {
    if (!sound) return;
    const t = now();
    if (Math.abs(audio.currentTime - t) > 0.12) audio.currentTime = t;
    if (running && audio.paused && t < LEN - 0.05) audio.play().catch(() => {});
    if (!running && !audio.paused) audio.pause();
  }
  function seek(t) { for (const a of all()) a.currentTime = t * 1000; draw(); syncAudio(); }
  function go() {
    if (now() >= LEN - 0.05) seek(0);
    for (const a of all()) a.play();
    running = true; state(); syncAudio();
  }
  function stop() { for (const a of all()) a.pause(); running = false; state(); syncAudio(); }
  function state() {
    stage.classList.toggle('paused', !running);
    play.setAttribute('aria-label', running ? 'Pause the film' : 'Play the film');
    big.hidden = running || render;
  }
  // the soundtrack is fetched whole the first time sound is turned on, so jumping around works on any web server
  let loading = null;
  function load() {
    loading ||= fetch(audio.dataset.src).then((r) => { if (!r.ok) throw new Error(r.status); return r.blob(); })
      .then((b) => new Promise((ok) => { audio.addEventListener('loadedmetadata', ok, { once: true }); audio.src = URL.createObjectURL(b); }))
      .catch(() => { snd.hidden = true; soundOn.hidden = true; sound = false; });
    return loading;
  }
  async function setSound(on) {
    if (on) await load();
    if (on && snd.hidden) return;
    sound = on;
    snd.setAttribute('aria-pressed', String(on));
    snd.setAttribute('aria-label', on ? 'Sound off' : 'Sound on');
    stage.classList.toggle('sound', on);
    soundOn.hidden = on;
    if (on) { audio.currentTime = now(); if (running) audio.play().catch(() => {}); } else audio.pause();
  }
  const mmss = (t) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
  function draw() {
    const t = now();
    for (const { b, at, end } of bars) b.querySelector('i').style.width = `${Math.max(0, Math.min(1, (t - at) / (end - at))) * 100}%`;
    time.textContent = `${mmss(t)} / ${mmss(LEN)}`;
    for (const c of counters) {
      const a = +c.dataset.from, z = +c.dataset.to, n = +c.dataset.n, p = Math.max(0, Math.min(1, (t - a) / (z - a)));
      c.textContent = Math.round(n * (1 - Math.pow(1 - p, 3)));
    }
    if (running && t >= LEN - 0.02) { stop(); seek(LEN - 0.02); }
  }

  if (render) {
    // the MP4 is made frame by frame: every animation is paused and moved to the exact time asked for
    window.filmSeek = (t) => { for (const a of all()) { a.pause(); a.currentTime = t * 1000; } draw(); };
    window.filmLength = LEN;
    seek(0); stop();
    return;
  }
  (function loop() { draw(); if (running && sound && Math.abs(audio.currentTime - now()) > 0.25) audio.currentTime = now(); requestAnimationFrame(loop); })();

  play.addEventListener('click', () => (running ? stop() : go()));
  big.addEventListener('click', go);
  snd.addEventListener('click', (e) => { e.stopPropagation(); setSound(!sound); });
  soundOn.addEventListener('click', async (e) => { e.stopPropagation(); await setSound(true); if (!running) go(); });
  stage.addEventListener('click', (e) => { if (!e.target.closest('.bar, .big-play, .sound-on')) running ? stop() : go(); });
  addEventListener('keydown', (e) => {
    if (e.target.closest('summary, a')) return;
    if (e.key === 'Escape' && !document.fullscreenElement && parent !== self) { try { parent.document.getElementById('filmbox')?.close(); } catch { /* opened by another site */ } }
    if (e.key === ' ' || e.key === 'k') { e.preventDefault(); running ? stop() : go(); }
    if (e.key === 'm') setSound(!sound);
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
