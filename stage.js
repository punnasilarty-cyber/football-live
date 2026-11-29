// ฉากเวที: พิธีเปิดงาน สนาม 3 มิติ และถ้วยรางวัล 3 มิติ (ไม่ใช้ไลบรารี)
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
    let spin = -24, tilt = 62, zoom = 1, touched = false;
    const apply = () => {
      world.style.setProperty('--spin', `${spin}deg`);
      world.style.setProperty('--tilt', `${tilt}deg`);
      world.style.setProperty('--zoom', zoom);
    };
    const fit = () => { arena3d.style.setProperty('--fit', Math.min(1, arena3d.clientWidth / 880)); };
    draggable(arena3d, (dx, dy) => { touched = true; spin += dx * .4; tilt = clamp(tilt - dy * .3, 25, 82); apply(); });
    $$('[data-zoom]').forEach(b => { b.onclick = () => { zoom = clamp(zoom + Number(b.dataset.zoom), .6, 1.6); apply(); }; });
    $('[data-home]').onclick = () => { spin = -24; tilt = 62; zoom = 1; touched = false; apply(); };
    addEventListener('resize', fit);
    fit(); apply();
    $('[data-fly]').onclick = () => {
      if (still()) return;
      touched = true;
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
    // หมุนช้า ๆ จนกว่าผู้ชมจะจับ
    let before = performance.now();
    const idle = t => {
      if (!touched && !still() && !document.hidden) { spin += (t - before) * .004; apply(); }
      before = t;
      requestAnimationFrame(idle);
    };
    requestAnimationFrame(idle);
  }

  // ---- 3. ถ้วยรางวัล 3 มิติ: พื้นผิวจากการหมุนเส้นรอบแกน วาดบน canvas ----
  const canvas = $('canvas.trophy3d');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const SEG = 56;
  const faces = [];
  const GOLD = [233, 188, 62], DARK = [26, 32, 48], RIM = [250, 225, 140];
  // รูปทรง [รัศมี, ความสูง] จากฐานถึงปากถ้วย
  const lathe = (profile, color, shine) => {
    for (let i = 0; i < profile.length - 1; i++) {
      for (let s = 0; s < SEG; s++) {
        const a = s / SEG * Math.PI * 2, b = (s + 1) / SEG * Math.PI * 2;
        const p = (k, ang) => [Math.sin(ang) * profile[k][0], profile[k][1], Math.cos(ang) * profile[k][0]];
        faces.push({ points: [p(i, a), p(i, b), p(i + 1, b), p(i + 1, a)], color, shine });
      }
    }
  };
  lathe([[0, 0], [78, 0], [80, 8], [70, 12]], GOLD, 1);
  lathe([[70, 12], [66, 62], [0, 62]], DARK, .5);
  lathe([[60, 62], [40, 70], [18, 82], [12, 100], [11, 118], [22, 126], [12, 134], [20, 142], [46, 156], [66, 178], [76, 205], [80, 240], [84, 262]], GOLD, 1);
  lathe([[84, 262], [86, 268], [78, 268]], RIM, 1);
  lathe([[78, 268], [72, 235], [60, 200], [30, 168], [0, 162]], [150, 112, 30], .7);
  // หูจับ: ท่อโค้งสองข้าง
  for (const side of [-1, 1]) {
    const path = Array.from({ length: 19 }, (_, i) => {
      const t = i / 18, ang = -Math.PI / 2 + t * Math.PI;
      return [side * (68 + Math.cos(ang) * 52), 208 + Math.sin(ang) * 42];
    });
    const ring = i => Array.from({ length: 9 }, (_, k) => {
      const [x, y] = path[i], [px, py] = path[Math.max(0, i - 1)], [nx, ny] = path[Math.min(path.length - 1, i + 1)];
      const len = Math.hypot(nx - px, ny - py) || 1, u = k / 8 * Math.PI * 2, r = 7.5;
      return [x + -(ny - py) / len * Math.cos(u) * r, y + (nx - px) / len * Math.cos(u) * r, Math.sin(u) * r];
    });
    for (let i = 0; i < path.length - 1; i++) {
      const a = ring(i), b = ring(i + 1);
      for (let k = 0; k < 8; k++) faces.push({ points: [a[k], a[k + 1], b[k + 1], b[k]], color: GOLD, shine: 1, both: true });
    }
  }

  // ป้ายชื่อแชมป์: วาดข้อความเป็นภาพ แล้วตัดเป็นแถบแนวตั้งพันรอบฐาน (ไม่ตัดสระวรรณยุกต์ไทย)
  const plate = document.createElement('canvas');
  const engrave = () => {
    plate.width = 720; plate.height = 120;
    const p = plate.getContext('2d');
    p.fillStyle = '#f0d27a'; p.fillRect(0, 8, 720, 104);
    p.fillStyle = '#231903'; p.textAlign = 'center'; p.textBaseline = 'middle';
    for (const [text, size, y] of [[canvas.dataset.name, 54, 48], [canvas.dataset.sub, 26, 92]]) {
      let s = size;
      do { p.font = `900 ${s}px Seed, sans-serif`; s -= 2; } while (p.measureText(text).width > 690 && s > 10);
      p.fillText(text, 360, y);
    }
  };

  let spin = .5, tilt = .22, size = 0;
  const resize = () => {
    const box = Math.min(canvas.parentElement.clientWidth, 620), ratio = Math.min(2, devicePixelRatio || 1);
    size = box;
    canvas.style.width = `${box}px`; canvas.style.height = `${box}px`;
    canvas.width = box * ratio; canvas.height = box * ratio;
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    draw();
  };
  const light = (() => { const v = [-.45, .55, .7], n = Math.hypot(...v); return v.map(x => x / n); })();
  function draw() {
    if (!size) return;
    const cs = Math.cos(spin), sn = Math.sin(spin), ct = Math.cos(tilt), st = Math.sin(tilt);
    const k = size / 340;
    const view = ([x, y, z]) => {
      const x1 = x * cs + z * sn, z1 = -x * sn + z * cs, y0 = y - 134;
      return [x1, y0 * ct - z1 * st, y0 * st + z1 * ct];
    };
    const screen = ([x, y, z]) => { const d = 900 / (900 - z); return [size / 2 + x * d * k, size / 2 - y * d * k]; };
    ctx.clearRect(0, 0, size, size);
    const shadow = ctx.createRadialGradient(size / 2, size * .9, 0, size / 2, size * .9, size * .34);
    shadow.addColorStop(0, '#000a'); shadow.addColorStop(1, '#0000');
    ctx.fillStyle = shadow; ctx.fillRect(0, 0, size, size);
    const list = [];
    for (const f of faces) {
      const p = f.points.map(view);
      const u = [p[2][0] - p[0][0], p[2][1] - p[0][1], p[2][2] - p[0][2]], v = [p[3][0] - p[1][0], p[3][1] - p[1][1], p[3][2] - p[1][2]];
      let n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
      const len = Math.hypot(...n);
      if (!len) continue;
      n = n.map(x => x / len);
      if (n[2] < 0) n = n.map(x => -x);
      const diffuse = Math.max(0, n[0] * light[0] + n[1] * light[1] + n[2] * light[2]);
      // แสงสะท้อนแบบโลหะ: จุดสว่างจัด บวกแถบสะท้อนตามแนวนอน
      const spec = diffuse ** 22 * f.shine, band = Math.max(0, Math.cos(n[0] * 7 + 1)) ** 6 * .28 * f.shine;
      const rgb = f.color.map((c, i) => Math.round(clamp(c * (.28 + diffuse * .8 + band) + spec * [255, 245, 210][i], 0, 255)));
      list.push({ z: (p[0][2] + p[1][2] + p[2][2] + p[3][2]) / 4, p, color: `rgb(${rgb})` });
    }
    list.sort((a, b) => a.z - b.z);
    for (const f of list) {
      ctx.beginPath();
      f.p.map(screen).forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
      ctx.closePath();
      ctx.fillStyle = ctx.strokeStyle = f.color;
      ctx.lineWidth = .8; ctx.fill(); ctx.stroke();
    }
    // ป้ายชื่อบนฐาน: พันครึ่งรอบ ด้านหน้าและด้านหลังอย่างละแผ่น
    const SLICE = 90, span = Math.PI * .86;
    for (const turn of [0, Math.PI]) {
      for (let i = 0; i < SLICE; i++) {
        const a = turn - span / 2 + i / SLICE * span, b = a + span / SLICE;
        if (Math.cos((a + b) / 2 + spin) <= .08) continue;
        const at = (ang, y) => screen(view([Math.sin(ang) * 69.5, y, Math.cos(ang) * 69.5]));
        const [x0, top] = at(a, 56), [x1] = at(b, 56), [, bottom] = at((a + b) / 2, 18);
        ctx.drawImage(plate, i * plate.width / SLICE, 0, plate.width / SLICE + 1, plate.height, x0, top, x1 - x0 + .8, bottom - top);
      }
    }
  }
  const stars = Array.from({ length: 26 }, (_, i) => ({ x: .12 + (i * .618) % .76, y: .06 + (i * .377) % .74, p: i * 1.7, s: 3 + (i % 5) * 2 }));
  // ประกายแสงสี่แฉกรอบถ้วย
  function twinkle(t) {
    if (still()) return;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const s of stars) {
      const a = Math.max(0, Math.sin(t / 420 + s.p)) ** 6;
      if (a < .05) continue;
      const x = s.x * size, y = s.y * size, r = s.s * a * size / 340;
      ctx.fillStyle = `rgba(255,246,200,${a})`;
      ctx.beginPath();
      for (let k = 0; k < 8; k++) { const q = k * Math.PI / 4, d = k % 2 ? r * .18 : r * 1.6; ctx.lineTo(x + Math.cos(q) * d, y + Math.sin(q) * d); }
      ctx.fill();
    }
    ctx.restore();
  }
  const holding = draggable(canvas, (dx, dy) => { spin += dx * .012; tilt = clamp(tilt + dy * .006, -.15, .75); draw(); });
  let previous = performance.now(), visible = true;
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; }).observe(canvas);
  const animate = t => {
    if (visible && !holding() && !still() && !document.hidden) { spin += (t - previous) * .0005; draw(); twinkle(t); }
    previous = t;
    requestAnimationFrame(animate);
  };
  addEventListener('resize', resize);
  engrave(); resize();
  document.fonts.load('900 54px Seed').then(() => { engrave(); draw(); });
  requestAnimationFrame(animate);
})();
