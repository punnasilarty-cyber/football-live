// ฉากเวที: พิธีเปิดงานและสนาม 3 มิติ (ไม่ใช้ไลบรารี)
(() => {
  const root = document.documentElement;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const still = () => root.classList.contains('calm') || root.classList.contains('easy');
  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

  // ลากด้วยเมาส์/นิ้ว หรือกดลูกศร ส่งระยะที่ขยับให้ฟังก์ชันหมุน
  function draggable(el, turn) {
    let last = null;
    el.addEventListener('pointerdown', e => {
      if (e.target.closest('a, button')) return;
      last = [e.clientX, e.clientY];
      el.setPointerCapture(e.pointerId);
    });
    el.addEventListener('pointermove', e => {
      if (!last) return;
      turn(e.clientX - last[0], e.clientY - last[1]);
      last = [e.clientX, e.clientY];
    });
    for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) el.addEventListener(type, () => { last = null; });
    el.addEventListener('keydown', e => {
      const move = { ArrowLeft: [-20, 0], ArrowRight: [20, 0], ArrowUp: [0, -14], ArrowDown: [0, 14] }[e.key];
      if (move) { e.preventDefault(); turn(...move); }
    });
    return () => last !== null;
  }

  // ---- พลุไฟ: วาดบน canvas ที่ซ้อนในฉาก (อยู่ในโหมดเต็มจอได้) ----
  function fireworks(host, seconds = 6) {
    if (still() || !host) return;
    $('canvas.fireworks', host)?.remove();
    const canvas = Object.assign(document.createElement('canvas'), { className: 'fireworks' });
    canvas.setAttribute('aria-hidden', 'true');
    host.append(canvas);
    const w = canvas.width = host.clientWidth, h = canvas.height = host.clientHeight;
    const g = canvas.getContext('2d');
    const colors = ['#fde047', '#f472b6', '#38bdf8', '#4ade80', '#fb923c', '#c4b5fd', '#ffffff', getComputedStyle(root).getPropertyValue('--a3').trim() || '#ecd592'];
    const rockets = [], sparks = [];
    const t0 = performance.now();
    let last = t0, next = 0;
    const burst = (x, y) => {
      const color = colors[Math.floor(Math.random() * colors.length)], ring = Math.random() < .3, power = Math.min(w, h) / 120;
      for (let i = 0; i < 90; i++) {
        const a = i / 90 * Math.PI * 2, v = ring ? power : power * Math.sqrt(Math.random()) * 1.25;
        sparks.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 1, fade: .008 + Math.random() * .012, color: i % 9 ? color : '#fff' });
      }
    };
    const frame = t => {
      const dt = Math.min(2.5, (t - last) / 16.7); last = t;
      // ลบภาพเก่าทีละน้อยให้เกิดหางแสง
      g.globalCompositeOperation = 'destination-out';
      g.fillStyle = `rgba(0,0,0,${.18 * dt})`; g.fillRect(0, 0, w, h);
      g.globalCompositeOperation = 'lighter';
      const age = (t - t0) / 1000;
      if (age < seconds && age > next) {
        next = age + .22 + Math.random() * .3;
        rockets.push({ x: w * (.1 + Math.random() * .8), y: h, top: h * (.1 + Math.random() * .4), vy: -h / 55 });
      }
      for (let i = rockets.length - 1; i >= 0; i--) {
        const r = rockets[i]; r.y += r.vy * dt;
        g.fillStyle = '#ffe9a8'; g.fillRect(r.x - 1.5, r.y, 3, 12);
        if (r.y <= r.top) { burst(r.x, r.y); rockets.splice(i, 1); }
      }
      for (let i = sparks.length - 1; i >= 0; i--) {
        const p = sparks[i];
        p.vx *= .975 ** dt; p.vy = p.vy * .975 ** dt + .05 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.life -= p.fade * dt;
        if (p.life <= 0) { sparks.splice(i, 1); continue; }
        g.globalAlpha = p.life; g.fillStyle = p.color; g.beginPath(); g.arc(p.x, p.y, 2.2 * p.life + .5, 0, 7); g.fill();
      }
      g.globalAlpha = 1;
      if (canvas.isConnected && !still() && (age < seconds || sparks.length || rockets.length)) requestAnimationFrame(frame); else canvas.remove();
    };
    requestAnimationFrame(frame);
  }
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-fireworks]');
    if (b) fireworks(b.closest('section') ?? $('.fire-host'), 7);
  });

  // ---- เสียงประกอบ: สังเคราะห์ในเบราว์เซอร์ ไม่ใช้ไฟล์เสียง ----
  let audio;
  const tone = (freq, at, length, volume = .12, type = 'sawtooth') => {
    const osc = audio.createOscillator(), gain = audio.createGain(), filter = audio.createBiquadFilter();
    osc.type = type; osc.frequency.value = freq; filter.type = 'lowpass'; filter.frequency.value = 2600;
    const t = audio.currentTime + at;
    gain.gain.setValueAtTime(.0001, t); gain.gain.exponentialRampToValueAtTime(volume, t + .04); gain.gain.exponentialRampToValueAtTime(.0001, t + length);
    osc.connect(filter).connect(gain).connect(audio.destination);
    osc.start(t); osc.stop(t + length + .05);
  };
  const hiss = (at, length, volume, rise) => {
    const buffer = audio.createBuffer(1, Math.ceil(audio.sampleRate * length), audio.sampleRate), data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (rise ? i / data.length : (1 - i / data.length) ** 2);
    const src = audio.createBufferSource(), gain = audio.createGain();
    src.buffer = buffer; gain.gain.value = volume; src.connect(gain).connect(audio.destination); src.start(audio.currentTime + at);
  };
  const fanfare = () => {
    hiss(0, 1.8, .18, false);
    [[392, 0, .22], [523, .24, .22], [659, .48, .22], [784, .74, .5], [659, 1.28, .2], [784, 1.5, 1.6]].forEach(([f, at, len]) => { tone(f, at, len); tone(f / 2, at, len, .08); });
    [523, 659, 1047].forEach(f => tone(f, 1.5, 1.8, .07));
  };

  // ---- 1. พิธีเปิดงาน ----
  const opening = $('.opening');
  if (opening) {
    const start = $('[data-open-start]', opening), count = $('.count', opening), sound = $('[data-sound]', opening);
    let timers = [];
    start.onclick = () => {
      timers.forEach(clearTimeout);
      opening.classList.remove('play', 'blast');
      $('canvas.fireworks', opening)?.remove();
      count.textContent = '';
      void opening.offsetWidth;
      start.textContent = 'เล่นอีกครั้ง';
      if (still()) { opening.classList.add('play'); return; }
      const noisy = sound?.checked && window.AudioContext;
      if (noisy) { audio ??= new AudioContext(); audio.resume(); hiss(0, 3, .1, true); }
      const at = (ms, run) => timers.push(setTimeout(run, ms));
      // นับถอยหลัง 3 2 1
      [3, 2, 1].forEach((n, i) => at(i * 1000, () => {
        count.textContent = n;
        count.animate([{ opacity: 0, scale: 3 }, { opacity: 1, scale: 1, offset: .3 }, { opacity: 0, scale: .6 }], { duration: 950, fill: 'forwards' });
        if (noisy) tone(330 + i * 110, 0, .35, .18, 'square');
      }));
      at(3000, () => { count.textContent = ''; opening.classList.add('play'); });
      at(7000, () => {
        opening.classList.add('blast');
        if (noisy) fanfare();
        fireworks(opening, 9);
      });
      at(7300, () => $('[data-celebrate]', opening).click());
    };
  }

  // ---- 2. สนาม 3 มิติ ----
  const arena3d = $('.stadium3d');
  if (arena3d) {
    const world = $('.world', arena3d);
    let spin = -24, tilt = 62, zoom = 1;
    const apply = () => {
      world.style.setProperty('--spin', `${spin}deg`);
      world.style.setProperty('--tilt', `${tilt}deg`);
      world.style.setProperty('--zoom', zoom);
    };
    const fit = () => { arena3d.style.setProperty('--fit', Math.min(1, arena3d.clientWidth / 880)); };
    draggable(arena3d, (dx, dy) => { spin += dx * .4; tilt = clamp(tilt - dy * .3, 25, 82); apply(); });
    $$('[data-zoom]').forEach(b => { b.onclick = () => { zoom = clamp(zoom + Number(b.dataset.zoom), .6, 1.6); apply(); }; });
    $('[data-home]').onclick = () => { spin = -24; tilt = 62; zoom = 1; apply(); };
    addEventListener('resize', fit);
    fit(); apply();
    $('[data-fly]').onclick = () => {
      if (still()) return;
      const t0 = performance.now(), from = spin;
      const fly = t => {
        const p = Math.min(1, (t - t0) / 9000), ease = .5 - Math.cos(p * Math.PI) / 2;
        spin = from + ease * 360;
        tilt = 62 - Math.sin(p * Math.PI) * 26;
        zoom = 1 + Math.sin(p * Math.PI * 2) * .22;
        apply();
        if (p < 1) requestAnimationFrame(fly); else { zoom = 1; apply(); }
      };
      requestAnimationFrame(fly);
    };
  }
})();
