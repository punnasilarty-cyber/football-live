// การเคลื่อนไหวที่ผูกกับข้อมูลการแข่งขัน: การ์ดขยาย แถบโหลด สกอร์สด อันดับขยับ เส้นทางแชมป์ และจับสลาก
(() => {
  const root = document.documentElement;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const still = () => root.classList.contains('calm') || root.classList.contains('easy');
  const make = (tag, className, text = '') => Object.assign(document.createElement(tag), { className, textContent: text });

  // ---- 1. การ์ดขยายเป็นหน้าคู่แข่ง: ตั้งชื่อชิ้นส่วนของใบที่กด ให้เบราว์เซอร์เลื่อนไปยังชื่อเดียวกันในหน้าใหม่ ----
  const parts = card => [...$$('.side .logo', card), $('.score', card)];
  document.addEventListener('click', e => {
    const card = e.target.closest('a.match, a.spot');
    if (!card || still() || e.ctrlKey || e.metaKey || !/match[/-]\d+/.test(card.getAttribute('href') ?? '')) return;
    const [home, away, score] = parts(card);
    for (const [el, name] of [[home, 'vt-home'], [away, 'vt-away'], [score, 'vt-score']]) if (el) el.style.viewTransitionName = name;
  });
  addEventListener('pageshow', () => $$('a.match *, a.spot *').forEach(el => { el.style.viewTransitionName = ''; }));

  // ---- 6. ลูกบอลกลิ้งบอกว่ากำลังโหลด (ขึ้นเมื่อรอนานกว่า 0.3 วินาที) ----
  let waiting;
  const loadingStart = () => {
    clearTimeout(waiting);
    waiting = setTimeout(() => {
      if ($('.loading')) return;
      const bar = make('div', 'loading');
      bar.setAttribute('role', 'status');
      bar.setAttribute('aria-label', 'กำลังโหลด');
      bar.append(make('i', ''));
      document.body.append(bar);
    }, 300);
  };
  const loadingStop = () => { clearTimeout(waiting); $('.loading')?.remove(); };
  document.addEventListener('click', e => {
    const a = e.target.closest('a[href]');
    if (!a || e.defaultPrevented || e.button || e.ctrlKey || e.metaKey || e.shiftKey || a.target || a.hasAttribute('data-photo') || a.hasAttribute('download')) return;
    const url = new URL(a.href, location.href);
    // ลิงก์ดาวน์โหลดไม่เปลี่ยนหน้า จึงไม่แสดง
    if (url.origin === location.origin && !/backup|\.csv$/.test(url.pathname) && !(url.pathname === location.pathname && url.hash)) loadingStart();
  });
  document.addEventListener('submit', e => { if (!e.defaultPrevented) loadingStart(); });
  addEventListener('pageshow', loadingStop);

  // ---- 3. สกอร์สด: ถามเซิร์ฟเวอร์เป็นระยะ ประตูเข้าแล้วตัวเลขพลิกเอง ----
  const boards = $$('[data-score]');
  if (boards.length && !document.body.hasAttribute('data-static')) {
    const total = el => Number(el.dataset.home || 0) + Number(el.dataset.away || 0);
    const shout = () => {
      if (still() || $('.goal-shout')) return;
      const box = make('div', 'goal-shout', 'ประตู!');
      document.body.append(box);
      setTimeout(() => box.remove(), 2600);
    };
    const poll = async () => {
      if (document.hidden) return;
      let list;
      try {
        const res = await fetch('/scores');
        if (!res.ok) return;
        list = new Map((await res.json()).map(m => [String(m.id), m]));
      } catch { return; /* เน็ตหลุดชั่วคราว ลองใหม่รอบหน้า */ }
      for (const el of boards) {
        const m = list.get(el.dataset.score);
        const state = m?.status ?? 'scheduled';
        // สถานะเปลี่ยน (เริ่มแข่ง/จบ) ให้โหลดหน้าใหม่ เพื่อให้ป้ายผลและตารางตรงกัน
        if (state !== el.dataset.state) { if (!$('dialog[open]')) location.reload(); return; }
        if (state === 'scheduled' || (String(m.hs) === el.dataset.home && String(m.as) === el.dataset.away)) continue;
        const scored = state === 'live' && m.hs + m.as > total(el);
        el.dataset.home = m.hs; el.dataset.away = m.as;
        el.textContent = `${m.hs} : ${m.as}`;
        if (!still()) el.animate([{ transform: 'rotateX(-100deg) scale(1.5)' }, { transform: 'none' }], { duration: 800, easing: 'cubic-bezier(.3,1.5,.5,1)' });
        if (scored) shout();
      }
    };
    setInterval(poll, 10000);
    root.dataset.polling = '1';
  }

  // ---- 2. จอใหญ่: แถวทีมเลื่อนจากอันดับเดิมไปอันดับใหม่ ----
  const slides = $$('.tv .slide');
  const move = slide => {
    const rows = $$('tbody tr', slide);
    if (!rows.length) return;
    const key = `rank:${$('h2', slide)?.textContent}`;
    const names = rows.map(r => r.cells[1]?.textContent.trim() ?? '');
    let before = [];
    try { before = JSON.parse(localStorage.getItem(key) || '[]'); localStorage.setItem(key, JSON.stringify(names)); } catch { return; }
    const height = rows[0].offsetHeight;
    rows.forEach((row, i) => {
      const was = before.indexOf(names[i]);
      $('.shift', row)?.remove();
      if (was < 0 || was === i) return;
      row.cells[1].append(make('em', `shift ${was > i ? 'up' : 'down'}`, `${was > i ? '▲' : '▼'}${Math.abs(was - i)}`));
      if (!still()) row.animate([{ transform: `translateY(${(was - i) * height}px)`, background: '#facc1555' }, { transform: 'none', background: 'transparent' }], { duration: 1600, delay: 500, easing: 'cubic-bezier(.6,0,.2,1)', fill: 'backwards' });
    });
  };
  if (slides.length) {
    const watch = new MutationObserver(changes => changes.forEach(c => { if (!c.target.hidden) move(c.target); }));
    slides.forEach(s => watch.observe(s, { attributes: true, attributeFilter: ['hidden'] }));
    const first = slides.find(s => !s.hidden);
    if (first) move(first);
  }

  // จอใหญ่ที่ยังไม่มีข้อมูล โหลดใหม่เป็นระยะเพื่อรอผลแรก
  if ($('.tv') && !slides.length) setTimeout(() => location.reload(), 60000);

  // ---- 4. ผังน็อกเอาต์: เส้นทองวิ่งตามทางของแชมป์ ----
  const bracket = $('.bracket');
  const draw = () => {
    $('.route', bracket)?.remove();
    const stops = [...$$('.tie.path', bracket), $('.crown', bracket)].filter(Boolean);
    if (stops.length < 2) return;
    const base = bracket.getBoundingClientRect();
    const point = (el, edge) => {
      const r = el.getBoundingClientRect();
      return [r[edge] - base.left + bracket.scrollLeft, r.top - base.top + r.height / 2];
    };
    let d = '';
    for (let i = 0; i < stops.length - 1; i++) {
      const [x1, y1] = point(stops[i], 'right'), [x2, y2] = point(stops[i + 1], 'left'), mid = (x1 + x2) / 2;
      d += `M${x1} ${y1}H${mid}V${y2}H${x2}`;
    }
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('class', 'route');
    svg.setAttribute('aria-hidden', 'true');
    svg.style.width = `${bracket.scrollWidth}px`;
    svg.style.height = `${bracket.clientHeight}px`;
    const path = document.createElementNS(ns, 'path');
    path.setAttribute('d', d);
    svg.append(path);
    bracket.append(svg);
    const length = path.getTotalLength();
    if (!still()) path.animate([{ strokeDasharray: length, strokeDashoffset: length }, { strokeDasharray: length, strokeDashoffset: 0 }], { duration: 1800, delay: 500, easing: 'ease-in-out', fill: 'backwards' });
  };
  if (bracket) {
    document.fonts.ready.then(() => setTimeout(draw, 700));
    let again;
    addEventListener('resize', () => { clearTimeout(again); again = setTimeout(draw, 200); });
  }

  // ---- 5. แถบความคืบหน้าค่อย ๆ เติม ----
  if (!still()) {
    for (const bar of $$('progress')) {
      const end = bar.value, t0 = performance.now();
      const step = t => {
        const p = Math.min(1, (t - t0) / 1100);
        bar.value = end * (1 - (1 - p) ** 3);
        if (p < 1) requestAnimationFrame(step);
      };
      bar.value = 0;
      requestAnimationFrame(step);
    }
  }

  // ---- พิธีมอบเหรียญ: เปิดทีละอันดับ จบด้วยพลุกระดาษ ----
  const show = $('.show');
  if (show) {
    const prizes = $$('.prize', show), start = $('[data-show-start]', show);
    let round = 0;
    start.onclick = async () => {
      const mine = ++round;
      prizes.forEach(p => p.classList.remove('shown'));
      start.textContent = 'เริ่มใหม่';
      let last;
      for (const p of prizes) {
        // อันดับที่เท่ากันขึ้นพร้อมกัน (ทองแดงร่วม)
        if (!still() && p.dataset.medal !== last) await new Promise(r => setTimeout(r, p.dataset.medal === '1' ? 3200 : 1800));
        if (mine !== round) return;
        last = p.dataset.medal;
        p.classList.add('shown');
        if (last === '1' && !still()) $('[data-celebrate]', show).click();
      }
    };
  }

  // ---- 7. พิธีจับสลาก: เปิดผลทีละทีม ----
  const stage = $('.ceremony');
  if (stage) {
    const picks = $$('li[data-order]', stage).sort((a, b) => a.dataset.order - b.dataset.order);
    const reel = $('.reel', stage), start = $('[data-draw-start]', stage), skip = $('[data-draw-skip]', stage);
    let run = 0;
    const wait = ms => new Promise(r => setTimeout(r, ms));
    const showAll = () => { run++; picks.forEach(li => li.classList.add('shown')); reel.textContent = 'จับสลากครบแล้ว'; start.textContent = 'เล่นอีกครั้ง'; };
    start.onclick = async () => {
      if (still()) return showAll();
      const mine = ++run;
      picks.forEach(li => li.classList.remove('shown', 'latest'));
      start.textContent = 'เริ่มใหม่';
      const left = picks.map(li => li.textContent);
      for (const li of picks) {
        // ชื่อหมุนเร็วแล้วช้าลงจนหยุดที่ทีมที่ได้
        for (let delay = 50; delay < 280; delay *= 1.17) {
          if (mine !== run) return;
          reel.textContent = left[Math.floor(Math.random() * left.length)];
          await wait(delay);
        }
        if (mine !== run) return;
        reel.textContent = `${li.textContent} → สาย ${li.dataset.group}`;
        reel.animate([{ scale: 1.5 }, { scale: 1 }], { duration: 500, easing: 'cubic-bezier(.3,1.7,.5,1)' });
        picks.forEach(x => x.classList.remove('latest'));
        li.classList.add('shown', 'latest');
        left.splice(left.indexOf(li.textContent), 1);
        await wait(1300);
      }
      showAll();
    };
    skip.onclick = showAll;
  }
})();
