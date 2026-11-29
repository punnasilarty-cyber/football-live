// ของเล่นบนแบนเนอร์หน้าแรก: เดาะบอล ดวลจุดโทษ และป้ายสกอร์หมุนหลายคู่ (เริ่มเมื่อผู้ชมกดเอง ยกเว้นป้ายหมุน)
(() => {
  const root = document.documentElement;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const still = () => root.classList.contains('calm') || root.classList.contains('easy');
  const make = (tag, className, text = '') => Object.assign(document.createElement(tag), { className, textContent: text });
  const load = key => { try { return Number(localStorage.getItem(key)) || 0; } catch { return 0; } };
  const save = (key, v) => { try { localStorage.setItem(key, v); } catch { /* โหมดส่วนตัว */ } };

  // ---- ป้ายสกอร์หมุนดูหลายคู่ ----
  const deck = $('.deck');
  if (deck) {
    const cards = $$('.spot', deck), dots = $$('.deck-dots button', deck);
    let at = 0, hold = false;
    const show = n => {
      at = (n + cards.length) % cards.length;
      cards.forEach((c, i) => { c.hidden = i !== at; });
      dots.forEach((d, i) => d.setAttribute('aria-pressed', i === at));
      if (!still()) cards[at].animate([{ rotate: 'y 90deg', opacity: 0 }, { rotate: 'y 0deg', opacity: 1 }], { duration: 600, easing: 'cubic-bezier(.3,1.4,.5,1)' });
    };
    dots.forEach((d, i) => { d.onclick = () => show(i); });
    // หยุดหมุนขณะผู้ชมกำลังดูหรือใช้คีย์บอร์ดอยู่
    for (const [type, v] of [['pointerenter', true], ['pointerleave', false], ['focusin', true], ['focusout', false]]) deck.addEventListener(type, () => { hold = v; });
    if (cards.length > 1) setInterval(() => { if (!hold && !still() && !document.hidden) show(at + 1); }, 6000);
  }

  // ---- เดาะบอล: กดลูกบอลให้ลอย กดซ้ำกลางอากาศเพื่อนับต่อ ----
  const ball = $('.hero-ball');
  if (ball) {
    const hero = ball.closest('.hero'), board = $('.juggle', hero);
    let x = 0, y = 0, vx = 0, vy = 0, angle = 0, count = 0, best = load('juggle-best'), flying = false, last = 0;
    const text = () => { board.hidden = false; board.textContent = `เดาะได้ ${count} ครั้ง · สถิติ ${best}`; };
    const place = () => { ball.style.transform = `translate(${x}px, ${y}px) rotate(${angle}deg)`; };
    const frame = t => {
      const dt = Math.min(2.5, (t - last) / 16.7); last = t;
      vy += .55 * dt; x += vx * dt; y += vy * dt; angle += vx * 2.2 * dt;
      // ชนขอบสนาม
      const r = ball.offsetWidth, minX = -ball.offsetLeft, maxX = hero.clientWidth - ball.offsetLeft - r, minY = -ball.offsetTop;
      if (x < minX || x > maxX) { x = Math.min(maxX, Math.max(minX, x)); vx *= -.85; }
      if (y < minY) { y = minY; vy = Math.abs(vy) * .5; }
      if (y >= 0 && vy > 0) {
        // ตกพื้น: จบรอบ
        y = 0;
        if (vy > 4) { vy *= -.42; vx *= .7; count = 0; } else {
          // หยุดแล้วกลิ้งกลับจุดเดิม
          flying = false; vx = vy = 0; ball.classList.remove('flying');
          ball.animate([{ transform: ball.style.transform || 'none' }, { transform: 'translate(0px, 0px) rotate(0deg)' }], { duration: still() ? 0 : 700, easing: 'ease-in-out' });
          x = angle = 0; ball.style.transform = '';
          return;
        }
      }
      place();
      requestAnimationFrame(frame);
    };
    const kick = e => {
      e.preventDefault();
      const r = ball.getBoundingClientRect();
      // กดด้านซ้ายของลูก ลูกจะลอยไปทางขวา
      const off = e.clientX ? (e.clientX - (r.left + r.width / 2)) / (r.width / 2) : Math.random() - .5;
      vx = -off * 6 + (Math.random() - .5) * 2;
      vy = -13 - Math.random() * 3;
      count++;
      if (count > best) { best = count; save('juggle-best', best); }
      text();
      if (count && count % 10 === 0) shout(`${count} ครั้ง!`);
      if (!flying) { flying = true; ball.classList.add('flying'); last = performance.now(); requestAnimationFrame(frame); }
    };
    ball.addEventListener('pointerdown', kick);
    ball.addEventListener('click', e => { if (e.detail === 0) kick(e); }); // คีย์บอร์ด
  }
  function shout(text) {
    if (still()) return;
    $('.goal-shout')?.remove();
    const box = make('div', 'goal-shout', text);
    ($('dialog[open]') ?? document.body).append(box);
    setTimeout(() => box.remove(), 1800);
  }

  // ---- ดวลจุดโทษ 5 ลูก ----
  document.addEventListener('click', e => { if (e.target.closest('[data-penalty]')) penalty(); });
  function penalty() {
    if (!window.HTMLDialogElement?.prototype.showModal || $('dialog.penalty')) return;
    const box = make('dialog', 'penalty');
    box.setAttribute('aria-label', 'เกมดวลจุดโทษ');
    const title = make('h2', '', 'ดวลจุดโทษ'), status = make('p', 'status'), marks = make('p', 'marks');
    status.setAttribute('aria-live', 'polite');
    const goal = make('div', 'goal'), keeper = make('div', 'keeper'), dot = make('div', 'shot'), zones = make('div', 'zones');
    keeper.append(make('i', 'head'), make('i', 'body'), make('i', 'arm left'), make('i', 'arm right'));
    const names = ['มุมบนซ้าย', 'บนกลาง', 'มุมบนขวา', 'ล่างซ้าย', 'ล่างกลาง', 'ล่างขวา'];
    goal.append(keeper, zones, dot);
    const again = make('button', '', 'เล่นใหม่'), close = make('button', 'soft', 'ปิด');
    again.type = close.type = 'button';
    const actions = make('p', 'actions');
    actions.append(again, close);
    box.append(title, status, goal, marks, actions);
    let shots = [], busy = false, history = Array(6).fill(0), timer;
    const render = () => {
      marks.replaceChildren(...Array.from({ length: 5 }, (_, i) => make('i', shots[i] === undefined ? '' : shots[i] ? 'in' : 'out', shots[i] === undefined ? '' : shots[i] ? '✓' : '✕')));
    };
    const reset = () => {
      clearTimeout(timer); shots = []; busy = false;
      keeper.dataset.zone = ''; dot.dataset.zone = '';
      status.textContent = `เลือกมุมที่จะยิง · สถิติของคุณ ${load('penalty-best')}/5`;
      again.hidden = true; render();
    };
    const shoot = zone => {
      if (busy || shots.length >= 5) return;
      busy = true;
      history[zone]++;
      // ผู้รักษาประตูเดาจากมุมที่ยิงบ่อยเป็นบางครั้ง ไม่อย่างนั้นสุ่ม
      const favourite = history.indexOf(Math.max(...history));
      const dive = Math.random() < .3 ? favourite : Math.floor(Math.random() * 6);
      const wide = zone % 3 !== 1 && zone < 3 && Math.random() < .14; // มุมบนเสี่ยงหลุดกรอบ
      const scored = !wide && dive !== zone;
      keeper.dataset.zone = dive;
      dot.dataset.zone = wide ? 'wide' : zone;
      timer = setTimeout(() => {
        shots.push(scored); render();
        status.textContent = scored ? 'เข้าประตู!' : wide ? 'หลุดกรอบ' : 'ผู้รักษาประตูเซฟได้';
        if (scored) shout('ประตู!');
        timer = setTimeout(() => {
          keeper.dataset.zone = ''; dot.dataset.zone = ''; busy = false;
          if (shots.length < 5) return;
          const total = shots.filter(Boolean).length;
          if (total > load('penalty-best')) save('penalty-best', total);
          status.textContent = `จบเกม ยิงเข้า ${total}/5 ${total === 5 ? '· สุดยอด ครบทุกลูก' : ''}`;
          again.hidden = false; again.focus();
        }, 1100);
      }, still() ? 0 : 520);
    };
    names.forEach((name, i) => {
      const b = make('button', 'zone');
      b.type = 'button'; b.setAttribute('aria-label', `ยิง${name}`);
      b.onclick = () => shoot(i);
      zones.append(b);
    });
    again.onclick = reset;
    close.onclick = () => box.close();
    box.addEventListener('close', () => { clearTimeout(timer); box.remove(); });
    document.body.append(box);
    reset();
    box.showModal();
  }
})();
