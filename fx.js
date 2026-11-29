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
    for (const el of $$('main .match, main .group, main .tie, main > h2, main .scroll, main .stats div, main .champ')) {
      // ของที่เห็นอยู่แล้วเมื่อเปิดหน้า ไม่ต้องซ่อนก่อน
      if (el.getBoundingClientRect().top < innerHeight) continue;
      el.classList.add('wait-in'); seen.observe(el);
    }
    $$('.stats b').forEach(countUp);
  }

  // ---- การ์ดเอียงตามเมาส์ ----
  if (matchMedia('(hover: hover) and (pointer: fine)').matches) {
    for (const card of $$('.match, .spot')) {
      card.addEventListener('pointermove', e => {
        if (still()) return;
        const r = card.getBoundingClientRect();
        card.style.setProperty('--ry', `${((e.clientX - r.left) / r.width - .5) * 7}deg`);
        card.style.setProperty('--rx', `${(.5 - (e.clientY - r.top) / r.height) * 7}deg`);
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
