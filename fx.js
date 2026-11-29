// ลูกเล่นของธีมสนามกลางคืน ทุกอย่างเป็นส่วนเสริม ปิด JavaScript หน้าเว็บก็ยังใช้ได้ครบ
(() => {
  const root = document.documentElement;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const still = () => root.classList.contains('calm') || root.classList.contains('easy');
  const save = (k, v) => { try { localStorage.setItem(k, v); } catch { /* โหมดส่วนตัว */ } };

  // ---- เผยเนื้อหาตามการเลื่อน และนับตัวเลข ----
  function countUp(el) {
    const end = Number(el.textContent);
    if (!Number.isInteger(end) || end < 1) return;
    const t0 = performance.now();
    const step = t => {
      const p = Math.min(1, (t - t0) / 900);
      el.textContent = Math.round(end * (1 - (1 - p) ** 3));
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }
  if (!still() && 'IntersectionObserver' in window) {
    const seen = new IntersectionObserver(entries => {
      let i = 0;
      for (const e of entries) {
        if (!e.isIntersecting) continue;
        seen.unobserve(e.target);
        e.target.style.animationDelay = `${Math.min(i++, 8) * 60}ms`;
        e.target.classList.replace('wait-in', 'in');
        e.target.addEventListener('animationend', () => { e.target.classList.remove('in'); e.target.style.animationDelay = ''; }, { once: true });
      }
    }, { rootMargin: '0px 0px -40px' });
    for (const el of $$('main .match, main .group, main .tie, main .step, main .player, main .gallery a, main .tl-item, main .tl-day>h2, main > h2, main .scroll, main .stats div, main .champ')) {
      // ของที่เห็นอยู่แล้วเมื่อเปิดหน้า ไม่ต้องซ่อนก่อน
      if (el.getBoundingClientRect().top < innerHeight) continue;
      el.classList.add('wait-in'); seen.observe(el);
    }
    $$('.stats b').forEach(countUp);
  }

  // ---- ความลึก: ฉากเลื่อนตามเมาส์ ----
  if (matchMedia('(hover: hover) and (pointer: fine)').matches) {
    for (const scene of $$('[data-depth]')) {
      scene.addEventListener('pointermove', e => {
        if (still()) return;
        const r = scene.getBoundingClientRect();
        scene.style.setProperty('--px', ((e.clientX - r.left) / r.width - .5).toFixed(3));
        scene.style.setProperty('--py', ((e.clientY - r.top) / r.height - .5).toFixed(3));
      });
      scene.addEventListener('pointerleave', () => { scene.style.removeProperty('--px'); scene.style.removeProperty('--py'); });
    }
  }

  // ---- ละอองแสงสปอตไลต์: วาดเฉพาะตอนมองเห็นแบนเนอร์ ----
  const dust = $('canvas.dust');
  if (dust) {
    const ctx = dust.getContext('2d');
    let bits = [], visible = true, running = false, last = 0;
    const size = () => {
      dust.width = dust.clientWidth; dust.height = dust.clientHeight;
      bits = Array.from({ length: Math.min(90, Math.round(dust.width / 14)) }, () => ({
        x: Math.random() * dust.width, y: Math.random() * dust.height, z: .3 + Math.random() * .7, p: Math.random() * 6 }));
    };
    const frame = t => {
      if (!visible || still() || document.hidden) { running = false; ctx.clearRect(0, 0, dust.width, dust.height); return; }
      const dt = Math.min(3, (t - last) / 16.7); last = t;
      ctx.clearRect(0, 0, dust.width, dust.height);
      for (const b of bits) {
        b.y -= .35 * b.z * dt; b.x += Math.sin(t / 1400 + b.p) * .25 * b.z * dt;
        if (b.y < -6) { b.y = dust.height + 6; b.x = Math.random() * dust.width; }
        const r = 4.5 * b.z * b.z, g = ctx.createRadialGradient(b.x, b.y, 0, b.x, b.y, r);
        g.addColorStop(0, `rgba(255,236,170,${.75 * b.z})`); g.addColorStop(1, 'rgba(255,236,170,0)');
        ctx.fillStyle = g; ctx.fillRect(b.x - r, b.y - r, r * 2, r * 2);
      }
      requestAnimationFrame(frame);
    };
    const start = () => { if (running || !visible || still()) return; running = true; last = performance.now(); requestAnimationFrame(frame); };
    size(); addEventListener('resize', size);
    new IntersectionObserver(([e]) => { visible = e.isIntersecting; start(); }).observe(dust);
    document.addEventListener('visibilitychange', start);
    document.addEventListener('click', () => setTimeout(start, 0));
    start();
  }

  // ---- ฉากเปิดตัวคู่แข่งขันเต็มจอ (เมื่อกดเท่านั้น) ----
  document.addEventListener('click', e => {
    if (!e.target.closest('[data-intro]') || !HTMLDialogElement.prototype.showModal) return;
    const arena = $('.arena');
    const box = document.createElement('dialog');
    box.className = 'intro';
    const make = (tag, className, ...kids) => { const el = Object.assign(document.createElement(tag), { className }); el.append(...kids); return el; };
    const [home, away] = $$('.corner', arena).map(c => {
      const side = make('div', 'side-in');
      const badge = $('.logo', c);
      if (badge) side.append(badge.cloneNode(true));
      side.append(make('b', '', $('a b', c)?.textContent ?? $('b', c)?.textContent ?? ''));
      return side;
    });
    const close = make('button', '', 'ปิด');
    close.type = 'button';
    box.append(make('p', '', $('p', arena)?.textContent ?? ''), make('div', 'duel', home, make('strong', '', 'VS'), away), close);
    close.onclick = () => box.close();
    box.addEventListener('close', () => box.remove());
    document.body.append(box);
    box.showModal();
  });

  // ---- ระลอกจากจุดที่กด ----
  const PRESS = 'button, .button, .tabs a, .panel a, .dock > a, .dock summary, nav.bar > a, nav.bar summary, .shortcuts a, .group a';
  document.addEventListener('pointerdown', e => {
    const el = e.target.closest(PRESS);
    if (!el || el.disabled || still()) return;
    const r = el.getBoundingClientRect(), size = Math.hypot(r.width, r.height) * 2;
    const wave = Object.assign(document.createElement('span'), { className: 'ripple' });
    wave.setAttribute('aria-hidden', 'true');
    Object.assign(wave.style, { width: `${size}px`, height: `${size}px`, left: `${e.clientX - r.left - size / 2}px`, top: `${e.clientY - r.top - size / 2}px` });
    el.classList.add('pressable');
    el.append(wave);
    setTimeout(() => wave.remove(), 650);
  });

  // ---- ปุ่มเอนตามเมาส์เล็กน้อย ----
  if (matchMedia('(hover: hover) and (pointer: fine)').matches) {
    const reset = el => { el.style.removeProperty('--mx'); el.style.removeProperty('--my'); };
    document.addEventListener('pointermove', e => {
      const el = e.target.closest?.('button, .button');
      if (!el || el.closest('.stepper') || still()) return;
      const r = el.getBoundingClientRect();
      el.style.setProperty('--mx', `${((e.clientX - r.left) / r.width - .5) * 6}px`);
      el.style.setProperty('--my', `${((e.clientY - r.top) / r.height - .5) * 4}px`);
    }, { passive: true });
    document.addEventListener('pointerout', e => {
      const el = e.target.closest?.('button, .button');
      if (el && !el.contains(e.relatedTarget)) reset(el);
    });
  }

  // ---- ตัวเลขสกอร์เด้งเมื่อกด − + ----
  document.addEventListener('click', e => {
    const input = e.target.closest('[data-step]')?.parentElement.querySelector('input');
    if (!input || still()) return;
    input.animate([{ scale: 1.35 }, { scale: 1 }], { duration: 320, easing: 'cubic-bezier(.3,1.7,.5,1)' });
  });

  // ---- การ์ดเอียงตามเมาส์ ----
  if (matchMedia('(hover: hover) and (pointer: fine)').matches) {
    for (const card of $$('.match, .spot, .step, .player, .shortcuts a')) {
      card.addEventListener('pointermove', e => {
        if (still()) return;
        const r = card.getBoundingClientRect();
        card.style.setProperty('--ry', `${((e.clientX - r.left) / r.width - .5) * 14}deg`);
        card.style.setProperty('--rx', `${(.5 - (e.clientY - r.top) / r.height) * 14}deg`);
        card.style.setProperty('--gx', `${(e.clientX - r.left) / r.width * 100}%`);
        card.style.setProperty('--gy', `${(e.clientY - r.top) / r.height * 100}%`);
      });
      card.addEventListener('pointerleave', () => { card.style.removeProperty('--rx'); card.style.removeProperty('--ry'); });
    }
  }

  // ---- นับถอยหลังถึงนัดต่อไป ----
  const count = $('[data-countdown]');
  if (count) {
    const at = new Date(count.dataset.countdown).getTime();
    const tick = () => {
      const left = Math.floor((at - Date.now()) / 1000);
      count.hidden = !(left > 0);
      if (left <= 0) return;
      const parts = [[Math.floor(left / 86400), 'วัน'], [Math.floor(left / 3600) % 24, 'ชั่วโมง'], [Math.floor(left / 60) % 60, 'นาที'], [left % 60, 'วินาที']];
      count.replaceChildren(...parts.map(([n, unit]) => {
        const box = document.createElement('span'), b = document.createElement('b');
        b.textContent = String(n).padStart(2, '0');
        box.append(b, unit);
        return box;
      }));
    };
    tick(); setInterval(tick, 1000);
  }

  // ---- เมนูลูกเล่น: สว่าง/มืด อ่านง่าย หยุดแอนิเมชัน แชร์ ----
  const sync = () => {
    const light = root.dataset.theme === 'light';
    $$('[data-mode]').forEach(b => {
      const text = light ? 'เปลี่ยนเป็นโหมดมืด' : 'เปลี่ยนเป็นโหมดสว่าง';
      b.setAttribute('aria-label', text); b.title = text;
    });
    $$('[data-toggle]').forEach(b => b.setAttribute('aria-pressed', root.classList.contains(b.dataset.toggle)));
  };
  sync();
  document.addEventListener('click', async e => {
    const mode = e.target.closest('[data-mode]');
    if (mode) {
      const apply = () => { root.dataset.theme = root.dataset.theme === 'light' ? 'dark' : 'light'; save('theme', root.dataset.theme); sync(); };
      // สีใหม่กระจายเป็นวงกลมจากปุ่มที่กด
      if (!document.startViewTransition || still()) return apply();
      const r = mode.getBoundingClientRect();
      root.style.setProperty('--cx', `${r.x + r.width / 2}px`);
      root.style.setProperty('--cy', `${r.y + r.height / 2}px`);
      root.classList.add('spreading');
      return document.startViewTransition(apply).finished.finally(() => root.classList.remove('spreading'));
    }
    const toggle = e.target.closest('[data-toggle]');
    if (toggle) {
      const key = toggle.dataset.toggle;
      save(key, root.classList.toggle(key) ? '1' : '0');
      $$('.wait-in').forEach(el => el.classList.remove('wait-in'));
      return sync();
    }
    const share = e.target.closest('[data-share]');
    if (share) {
      try {
        if (navigator.share) await navigator.share({ title: document.title, url: location.href });
        else { await navigator.clipboard.writeText(location.href); share.lastChild.textContent = 'คัดลอกลิงก์แล้ว'; }
      } catch { /* ผู้ใช้กดยกเลิก */ }
    }
    if (e.target.closest('[data-top]')) scrollTo({ top: 0, behavior: still() ? 'instant' : 'smooth' });
    if (e.target.closest('[data-find]')) openFinder();
    if (e.target.closest('[data-fullscreen]')) document.fullscreenElement ? document.exitFullscreen() : root.requestFullscreen?.();
    const party = e.target.closest('[data-celebrate]');
    if (party) {
      $$('.hint').forEach(h => h.remove());
      if (still()) party.after(Object.assign(document.createElement('small'), { className: 'hint', textContent: ' แอนิเมชันปิดอยู่ เปิดได้ที่เมนูลูกเล่น' }));
      celebrate();
    }
  });
  const top = $('[data-top]');
  if (top) addEventListener('scroll', () => { top.hidden = scrollY < 500; }, { passive: true });

  // ---- ขยายรูปในแกลเลอรี ----
  document.addEventListener('click', e => {
    const link = e.target.closest('a[data-photo]');
    if (!link || e.ctrlKey || e.metaKey || !HTMLDialogElement.prototype.showModal) return;
    e.preventDefault();
    const box = Object.assign(document.createElement('dialog'), { className: 'viewer' });
    const picture = Object.assign(document.createElement('img'), { src: link.href, alt: $('img', link).alt });
    const close = Object.assign(document.createElement('button'), { type: 'button', textContent: 'ปิด' });
    box.append(picture, close);
    box.addEventListener('click', ev => { if (ev.target === box || ev.target === close) box.close(); });
    box.addEventListener('close', () => box.remove());
    document.body.append(box);
    box.showModal();
  });

  // ---- กล่องค้นหาด่วน (Ctrl+K) ----
  const finder = $('#finder');
  function openFinder() {
    if (!finder?.showModal || finder.open) return;
    const box = $('input', finder), list = $('.results', finder);
    const unique = new Map();
    for (const a of [...$$('nav.public a, nav.admin a'), ...$('template', finder).content.querySelectorAll('a')])
      unique.set(a.getAttribute('href'), (a.querySelector('b') ?? a).textContent.trim());
    const show = () => {
      const q = box.value.trim().toLowerCase();
      list.replaceChildren(...[...unique].filter(([, t]) => t.toLowerCase().includes(q)).slice(0, 12)
        .map(([href, text]) => Object.assign(document.createElement('a'), { href, textContent: text })));
      if (!list.children.length) list.textContent = 'ไม่พบ';
    };
    box.value = ''; box.oninput = show; show();
    finder.showModal(); box.focus();
  }
  finder?.addEventListener('keydown', e => {
    const items = $$('.results a', finder);
    const i = items.indexOf(document.activeElement);
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      items[(i + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length]?.focus();
    }
    if (e.key === 'Enter' && i < 0) { e.preventDefault(); items[0]?.click(); }
  });
  finder?.addEventListener('click', e => { if (e.target === finder) finder.close(); });
  addEventListener('keydown', e => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); openFinder(); } });

  // ---- โหมดจอใหญ่: สลับสไลด์ทีละหน้า ครบรอบแล้วโหลดข้อมูลใหม่ ----
  const slides = $$('.tv .slide');
  if (slides.length) {
    let at = 0, timer;
    const bar = $('.tv .progress i'), pause = $('[data-pause]');
    const show = n => {
      at = (n + slides.length) % slides.length;
      slides.forEach((s, i) => { s.hidden = i !== at; });
      $('.tv .page').textContent = `${at + 1} / ${slides.length}`;
      bar.classList.remove('run'); void bar.offsetWidth; bar.classList.add('run');
    };
    const run = on => {
      clearInterval(timer);
      pause.textContent = on ? 'หยุด' : 'เล่นต่อ';
      pause.dataset.on = on ? '1' : '';
      bar.style.animationPlayState = on ? 'running' : 'paused';
      // ครบรอบแล้วโหลดใหม่เพื่อรับผลล่าสุด
      if (on) timer = setInterval(() => (at === slides.length - 1 ? location.reload() : show(at + 1)), 9000);
    };
    $('[data-prev]').onclick = () => { show(at - 1); run(!!pause.dataset.on); };
    $('[data-next]').onclick = () => { show(at + 1); run(!!pause.dataset.on); };
    pause.onclick = () => { show(at); run(!pause.dataset.on); };
    show(0); run(true);
  }

  // ---- พลุกระดาษฉลองแชมป์ (เมื่อกดเท่านั้น เล่นรอบเดียว) ----
  function celebrate() {
    $('.podium')?.classList.remove('show'); void $('.podium')?.offsetWidth; $('.podium')?.classList.add('show');
    if (still()) return;
    if (!$('.podium')) {
      const shout = Object.assign(document.createElement('div'), { className: 'goal-shout', textContent: 'ประตู!' });
      document.body.append(shout);
      setTimeout(() => shout.remove(), 2600);
    }
    const canvas = Object.assign(document.createElement('canvas'), { className: 'confetti', width: innerWidth, height: innerHeight });
    document.body.append(canvas);
    const ctx = canvas.getContext('2d'), css = getComputedStyle(root);
    const colors = ['--a1', '--a2', '--a3', '--a4'].map(v => css.getPropertyValue(v)).concat('#ffffff', '#ef4444', '#3b82f6');
    const bits = Array.from({ length: 260 }, (_, i) => {
      const left = i % 2 === 0;
      return { x: left ? 0 : canvas.width, y: canvas.height * .85, vx: (left ? 1 : -1) * (2 + Math.random() * canvas.width / 110),
        vy: -(7 + Math.random() * canvas.height / 55), s: 5 + Math.random() * 8, r: Math.random() * 6, color: colors[i % colors.length] };
    });
    const t0 = performance.now();
    let last = t0;
    const draw = t => {
      const dt = Math.min(2.5, (t - last) / 16.7); last = t;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.globalAlpha = Math.max(0, Math.min(1, (5000 - (t - t0)) / 1200));
      for (const b of bits) {
        b.vx *= .985 ** dt; b.vy = Math.min(3.4, b.vy + .28 * dt); b.x += b.vx * dt; b.y += b.vy * dt; b.r += .12 * dt;
        ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(b.r); ctx.fillStyle = b.color;
        ctx.fillRect(-b.s / 2, -b.s / 4, b.s, b.s / 2 * Math.abs(Math.sin(b.r * 1.7)) + 1); ctx.restore();
      }
      if (t - t0 < 5000 && !still()) requestAnimationFrame(draw); else canvas.remove();
    };
    requestAnimationFrame(draw);
  }
})();
