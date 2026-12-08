(() => {
  'use strict';
  const $ = (s) => document.querySelector(s);
  document.documentElement.classList.add('js');

  const body = document.body;
  const gate = $('#gate'), startBtn = $('#startBtn');
  const intro = $('#intro'), introVideo = $('#introVideo'), skipBtn = $('#skipBtn');
  const stageVideo = $('#stageVideo');
  const audio = $('#audio'), playBtn = $('#playBtn'), repeatBtn = $('#repeatBtn');
  const volume = $('#volume'), status = $('#trackStatus'), progress = $('#progressBar');

  audio.volume = Number(volume.value);

  /* ---------------- Music ---------------- */
  function setPlaying(on) {
    body.classList.toggle('music-playing', on);
    playBtn.textContent = on ? 'Ⅱ' : '▶';
    playBtn.setAttribute('aria-label', on ? 'Pause music' : 'Play music');
  }
  function playMusic() {
    const p = audio.play();
    if (p && p.then) {
      p.then(() => { setPlaying(true); status.textContent = 'Now playing'; })
       .catch(() => { setPlaying(false); status.textContent = 'Tap ▶ to play the music'; });
    }
  }
  // Called inside the START click: lets the browser allow audio later, when the intro ends.
  function unlockAudio() {
    audio.muted = true;
    const p = audio.play();
    const done = () => { audio.pause(); audio.currentTime = 0; audio.muted = false; };
    if (p && p.then) p.then(done).catch(() => { audio.muted = false; });
    else done();
  }

  playBtn.addEventListener('click', () => {
    if (audio.paused) playMusic();
    else { audio.pause(); status.textContent = 'Paused'; }
  });
  repeatBtn.addEventListener('click', () => {
    audio.loop = !audio.loop;
    repeatBtn.classList.toggle('active', audio.loop);
    repeatBtn.setAttribute('aria-pressed', String(audio.loop));
    status.textContent = audio.loop ? 'Repeat on' : 'Repeat off';
  });
  volume.addEventListener('input', () => { audio.volume = Number(volume.value); });
  audio.addEventListener('play', () => setPlaying(true));
  audio.addEventListener('pause', () => setPlaying(false));
  audio.addEventListener('timeupdate', () => {
    if (audio.duration) progress.style.width = (audio.currentTime / audio.duration * 100) + '%';
  });
  audio.addEventListener('ended', () => { setPlaying(false); status.textContent = 'Track finished'; });
  audio.addEventListener('error', () => { status.textContent = 'Audio missing — keep music/ex-nihilo.m4a'; });

  /* ---------------- Start screen ambience: falling confetti + twinkling stars ---------------- */
  const gfx = $('#gateFx'), gctx = gfx.getContext('2d');
  const gcol = ['#ff3fa4', '#ffd54a', '#ffffff', '#ff4d6d', '#8a3dff', '#ff9bd8'];
  let gp = [], gTwinkle = [], gRaf = 0;
  function gSize() { gfx.width = gate.clientWidth; gfx.height = gate.clientHeight; }
  function gSpawn(top) {
    return { x: Math.random() * gfx.width, y: top ? -10 : Math.random() * gfx.height, vy: 1 + Math.random() * 2.4, sw: Math.random() * 6, ss: .02 + Math.random() * .04,
      w: 5 + Math.random() * 7, rot: Math.random() * 6, vr: (Math.random() - .5) * .15, c: gcol[(Math.random() * gcol.length) | 0], k: (Math.random() * 3) | 0 };
  }
  function gInit() {
    gSize();
    const n = Math.min(110, Math.floor(gfx.width / 11));
    gp = Array.from({ length: n }, () => gSpawn(false));
    gTwinkle = Array.from({ length: 60 }, () => ({ x: Math.random() * gfx.width, y: Math.random() * gfx.height, r: 1 + Math.random() * 2.4, ph: Math.random() * 7 }));
  }
  function gTick(t) {
    if (gate.classList.contains('hidden')) { gRaf = 0; return; }
    gctx.clearRect(0, 0, gfx.width, gfx.height);
    gTwinkle.forEach(s => {
      const a = .35 + .65 * Math.abs(Math.sin(t / 700 + s.ph));
      gctx.globalAlpha = a; gctx.fillStyle = '#fff'; gctx.beginPath();
      for (let i = 0; i < 8; i++) { const ang = i * Math.PI / 4, r = i % 2 ? s.r * .4 : s.r * 2.2; gctx.lineTo(s.x + Math.cos(ang) * r, s.y + Math.sin(ang) * r); }
      gctx.closePath(); gctx.fill();
    });
    gp.forEach((p, i) => {
      p.y += p.vy; p.sw += p.ss; p.x += Math.sin(p.sw) * .9; p.rot += p.vr;
      if (p.y > gfx.height + 12) gp[i] = gSpawn(true);
      gctx.save(); gctx.globalAlpha = .9; gctx.translate(p.x, p.y); gctx.rotate(p.rot); gctx.fillStyle = p.c;
      if (p.k === 0) gctx.fillRect(-p.w / 2, -p.w / 4, p.w, p.w / 2);
      else if (p.k === 1) { gctx.beginPath(); gctx.arc(0, 0, p.w / 3, 0, 7); gctx.fill(); }
      else { gctx.beginPath(); for (let j = 0; j < 10; j++) { const a2 = j * Math.PI / 5, r = j % 2 ? p.w * .22 : p.w * .55; gctx.lineTo(Math.cos(a2) * r, Math.sin(a2) * r); } gctx.fill(); }
      gctx.restore();
    });
    gctx.globalAlpha = 1;
    gRaf = requestAnimationFrame(gTick);
  }
  gInit(); gRaf = requestAnimationFrame(gTick);
  addEventListener('resize', gInit);

  /* ---------------- Start → intro video → website ---------------- */
  let started = false, opened = false;

  function openWebsite() {
    if (opened) return;
    opened = true;
    intro.classList.add('fade');
    setTimeout(() => { intro.classList.remove('show'); introVideo.pause(); }, 1700);
    body.classList.remove('locked');
    body.classList.add('entered');
    stageVideo.play().catch(() => {});
    playMusic();
    window.scrollTo(0, 0);
    revealVisible();
  }

  function startIntro() {
    if (started) return;
    started = true;
    unlockAudio();                       // inside the click gesture
    gate.classList.add('hidden');
    intro.classList.add('show');
    intro.setAttribute('aria-hidden', 'false');

    // Let the last frame of the intro sit for a moment, then reveal the website.
    introVideo.addEventListener('ended', () => setTimeout(openWebsite, 1400), { once: true });
    introVideo.addEventListener('error', () => setTimeout(openWebsite, 1500), { once: true });
    introVideo.muted = false;
    introVideo.currentTime = 0;
    const p = introVideo.play();
    if (p && p.catch) {
      p.catch(() => {                    // sound blocked → try muted, else go straight to the site
        introVideo.muted = true;
        introVideo.play().catch(() => setTimeout(openWebsite, 1500));
      });
    }
    // Safety net only: video length + generous buffer, so it can never cut the intro short.
    const len = (introVideo.duration && isFinite(introVideo.duration)) ? introVideo.duration : 7;
    setTimeout(openWebsite, len * 1000 + 8000);
  }

  // The START button waits (max 8s) until the intro video is buffered, so it never stutters or gets cut.
  startBtn.disabled = true; gate.classList.add('loading');
  const ready = () => { startBtn.disabled = false; gate.classList.remove('loading'); };
  if (introVideo.readyState >= 4) ready();
  else {
    introVideo.addEventListener('canplaythrough', ready, { once: true });
    introVideo.load();
    setTimeout(ready, 8000);
  }
  startBtn.addEventListener('click', startIntro);
  skipBtn.addEventListener('click', openWebsite);
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && started) openWebsite();
    if ((e.key === 'Enter' || e.key === ' ') && !started && !startBtn.disabled && document.activeElement !== startBtn) {
      e.preventDefault(); startIntro();
    }
  });

  /* ---------------- Navigation ---------------- */
  const nav = $('#nav'), menuBtn = $('#menuBtn');
  const links = [...document.querySelectorAll('nav a[href^="#"]')];
  const targets = links.map(a => document.getElementById(a.hash.slice(1))).filter(Boolean);

  function closeMenu() { nav.classList.remove('open'); menuBtn.setAttribute('aria-expanded', 'false'); }
  menuBtn.addEventListener('click', () => {
    const open = nav.classList.toggle('open');
    menuBtn.setAttribute('aria-expanded', String(open));
  });
  let lockUntil = 0, busy = false;
  const iris = $('#iris'), irisSymbol = $('#iris b'), balloonBox = $('#balloons');
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* Confetti burst (stars, rectangles, dots in the Elation palette) */
  const cv = $('#confetti'), cx = cv.getContext('2d');
  let parts = [], raf = 0;
  const colors = ['#ff3fa4', '#ffd54a', '#ffffff', '#ff4d6d', '#8a3dff', '#ff9bd8'];
  function sizeConfetti() { cv.width = innerWidth; cv.height = innerHeight; }
  sizeConfetti(); addEventListener('resize', sizeConfetti);
  function star(c, r) {
    c.beginPath();
    for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5, rr = i % 2 ? r * .45 : r; c.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); }
    c.closePath(); c.fill();
  }
  function burst(x, y, n = 70) {
    if (reduced) return;
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, v = 4 + Math.random() * 9;
      parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 5, r: 4 + Math.random() * 6, rot: Math.random() * 6,
        vr: (Math.random() - .5) * .4, c: colors[i % colors.length], k: i % 3, life: 70 + Math.random() * 40 });
    }
    if (!raf) raf = requestAnimationFrame(tick);
  }
  function tick() {
    cx.clearRect(0, 0, cv.width, cv.height);
    parts = parts.filter(p => p.life > 0 && p.y < cv.height + 30);
    parts.forEach(p => {
      p.x += p.vx; p.y += p.vy; p.vy += .28; p.vx *= .985; p.rot += p.vr; p.life--;
      cx.save(); cx.translate(p.x, p.y); cx.rotate(p.rot); cx.fillStyle = p.c; cx.globalAlpha = Math.min(1, p.life / 25);
      if (p.k === 0) cx.fillRect(-p.r, -p.r / 2, p.r * 2, p.r); else if (p.k === 1) { cx.beginPath(); cx.arc(0, 0, p.r / 1.6, 0, 7); cx.fill(); } else star(cx, p.r);
      cx.restore();
    });
    raf = parts.length ? requestAnimationFrame(tick) : 0;
    if (!raf) cx.clearRect(0, 0, cv.width, cv.height);
  }

  const bColors = ['#ff3fa4', '#ff4d6d', '#ffd54a', '#8a3dff'];
  function balloons(n = 9) {
    if (reduced) return;
    for (let i = 0; i < n; i++) {
      const b = document.createElement('i');
      b.className = 'balloon';
      b.style.cssText = `left:${5 + Math.random() * 90}%;--b:${bColors[i % 4]};--t:${1.8 + Math.random() * 1.2}s;--dx:${(Math.random() - .5) * 120}px;animation-delay:${Math.random() * .5}s`;
      balloonBox.appendChild(b);
      setTimeout(() => b.remove(), 3800);
    }
  }

  /* Spotlight iris closes from the click point, jumps to the section, opens on the new view */
  function goTo(target, x, y) {
    if (busy) return;
    busy = true;
    burst(x, y);
    const jump = () => {
      const top = target.id === 'home' ? 0 : target.getBoundingClientRect().top + scrollY - 58 - 14;
      scrollTo({ top, behavior: 'auto' });
      setActive();
      revealVisible();
      target.classList.remove('pop'); void target.offsetWidth; target.classList.add('pop');
      setTimeout(() => target.classList.remove('pop'), 900);
      history.replaceState(null, '', '#' + target.id);
    };
    if (reduced) { jump(); busy = false; return; }
    const link = links.find(l => l.hash === '#' + target.id);
    const icon = link && link.querySelector('i');
    irisSymbol.textContent = icon ? icon.textContent : '♠';   // ♠ Home, ♥ About, ♦ Skills, ♣ Experience, ★ Projects, ✉ Contact
    iris.style.setProperty('--x', x + 'px'); iris.style.setProperty('--y', y + 'px');
    iris.classList.remove('opening');
    void iris.offsetWidth;
    iris.classList.add('closed');
    setTimeout(() => {
      jump();
      iris.classList.add('opening');           // shrinks away to reveal the section
      iris.classList.remove('closed');
      balloons(); burst(innerWidth / 2, innerHeight * .4, 45);
    }, 650);
    setTimeout(() => iris.classList.remove('opening'), 1300);
    setTimeout(() => { busy = false; }, 1300);
  }

  links.forEach(a => a.addEventListener('click', (e) => {
    e.preventDefault();
    closeMenu();
    links.forEach(l => l.classList.toggle('active', l === a));
    lockUntil = Infinity;               // stays highlighted until the visitor scrolls by hand
    goTo(document.getElementById(a.hash.slice(1)), e.clientX || innerWidth / 2, e.clientY || 40);
  }));
  // Hero buttons that point at a section use the same effect.
  document.querySelectorAll('a.btn[href^="#"]').forEach(a => a.addEventListener('click', (e) => {
    e.preventDefault(); goTo(document.getElementById(a.hash.slice(1)), e.clientX, e.clientY);
  }));
  $('.brand').addEventListener('click', (e) => { e.preventDefault(); goTo($('#home'), e.clientX, e.clientY); });
  document.addEventListener('click', (e) => { if (!e.target.closest('.topbar')) closeMenu(); });

  function setActive() {
    if (Date.now() < lockUntil) return;
    const line = 58 + 40;
    let current = targets[0], best = -Infinity;
    targets.forEach(t => { const top = t.getBoundingClientRect().top; if (top <= line && top > best) { best = top; current = t; } });
    if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4) {
      current = targets[targets.length - 1];
    }
    links.forEach(a => a.classList.toggle('active', a.hash === '#' + current.id));
  }
  ['wheel', 'touchmove', 'keydown'].forEach(ev => addEventListener(ev, () => { if (!busy) lockUntil = 0; }, { passive: true }));
  window.addEventListener('scroll', setActive, { passive: true });
  window.addEventListener('resize', setActive);
  setActive();

  /* ---------------- Scroll reveal ---------------- */
  const revealEls = document.querySelectorAll('.card, .profile-card, .hero-text, section[id] > .section-title, .eyebrow');
  revealEls.forEach(el => el.classList.add('reveal'));
  let io = null;
  if ('IntersectionObserver' in window) {
    io = new IntersectionObserver((entries) => {
      entries.forEach(en => { if (en.isIntersecting) { en.target.classList.add('revealed'); io.unobserve(en.target); } });
    }, { threshold: .08 });
    revealEls.forEach(el => io.observe(el));
  } else {
    revealEls.forEach(el => el.classList.add('revealed'));
  }
  function revealVisible() {
    revealEls.forEach(el => {
      const r = el.getBoundingClientRect();
      if (r.top < window.innerHeight) el.classList.add('revealed');
    });
  }
  // If the user jumps with a nav link, make sure the destination is never left hidden.

  /* ---------------- Footer year ---------------- */
  const y = $('#year'); if (y) y.textContent = new Date().getFullYear();
})();
