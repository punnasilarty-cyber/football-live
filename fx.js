// ลูกเล่นของธีมสนามกลางคืน ทุกอย่างเป็นส่วนเสริม ปิด JavaScript หน้าเว็บก็ยังใช้ได้ครบ
(() => {
  const root = document.documentElement;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const still = () => root.classList.contains('calm') || root.classList.contains('easy');
  const save = (k, v) => { try { localStorage.setItem(k, v); } catch { /* โหมดส่วนตัว */ } };

  // ---- นับตัวเลขสถิติ ----
  function countUp(el) {
    const end = Number(el.textContent);
    if (!Number.isInteger(end) || end < 1) return;
    const t0 = performance.now();
    const step = t => {
      const p = Math.min(1, (t - t0) / 700);
      el.textContent = Math.round(end * (1 - (1 - p) ** 3));
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }
  if (!still()) $$('.stats b').forEach(countUp);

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

  // ---- ตัวเลขสกอร์เด้งเมื่อกด − + ----
  document.addEventListener('click', e => {
    const input = e.target.closest('[data-step]')?.parentElement.querySelector('input');
    if (!input || still()) return;
    input.animate([{ scale: 1.35 }, { scale: 1 }], { duration: 320, easing: 'cubic-bezier(.3,1.7,.5,1)' });
  });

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
      root.dataset.theme = root.dataset.theme === 'light' ? 'dark' : 'light';
      save('theme', root.dataset.theme);
      return sync();
    }
    const toggle = e.target.closest('[data-toggle]');
    if (toggle) {
      const key = toggle.dataset.toggle;
      save(key, root.classList.toggle(key) ? '1' : '0');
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
