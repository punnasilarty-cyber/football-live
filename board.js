// กระดานจับคู่: แตะทีมแล้วแตะช่อง (หรือลากวาง) และสุ่มได้ ค่าจริงยังอยู่ใน select เดิม ปิด JavaScript ก็ใช้ฟอร์มได้
(() => {
  const root = document.documentElement;
  const still = () => root.classList.contains('calm') || root.classList.contains('easy');
  const make = (tag, className, text = '') => Object.assign(document.createElement(tag), { className, textContent: text });
  const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const button = (className, text, run) => {
    const b = make('button', className, text);
    b.type = 'button';
    if (run) b.onclick = run;
    return b;
  };

  for (const box of document.querySelectorAll('[data-board]')) {
    const pairs = box.dataset.board === 'pairs';
    const selects = [...box.querySelectorAll('select')];
    const ui = make('div', 'board-ui full');
    let held = '', count = Math.max(2, ...selects.map(s => s.selectedIndex + 1));

    // ชื่อทีม: แบบจับคู่อ่านจากตัวเลือก แบบแบ่งสายอ่านจากป้ายของ select
    const teams = pairs ? [...selects[0].options].filter(o => o.value).map(o => [o.value, (o.dataset.name ?? o.textContent).replace(/ \(สาย [^)]*\).*$/, '')])
      : selects.map(s => [s.name, s.closest('label').firstChild.textContent.trim()]);
    const nameOf = new Map(teams);
    // จำนวนสายที่เตรียมไว้ หรือเท่าที่ทีมใช้อยู่
    if (!pairs) count = Math.max(Number(box.dataset.count) || 2, ...selects.map(s => s.selectedIndex + 1));

    const changed = () => selects[0].dispatchEvent(new Event('change', { bubbles: true }));
    const slotOf = id => selects.find(s => s.value === id);
    // วางทีมที่ถืออยู่ลงช่องหรือสาย
    const place = (id, target) => {
      if (pairs) {
        const from = slotOf(id);
        // ปิดตัวเลือกที่ถูกกันไว้ก่อน จึงย้ายหรือสลับช่องได้
        selects.forEach(s => [...s.options].forEach(o => { o.disabled = false; }));
        const there = target.value;
        if (from) from.value = there;
        target.value = id;
      } else document.getElementsByName(id)[0].value = target;
      held = '';
      changed();
      draw();
    };
    const chip = id => {
      const b = button('chip', nameOf.get(id), e => { e.stopPropagation(); held = held === id ? '' : id; draw(); });
      b.setAttribute('aria-pressed', held === id);
      b.draggable = true;
      b.ondragstart = e => { e.dataTransfer.setData('text/plain', id); e.dataTransfer.effectAllowed = 'move'; };
      b.dataset.team = id;
      return b;
    };
    const droppable = (el, target) => {
      el.ondragover = e => { e.preventDefault(); el.classList.add('over'); };
      el.ondragleave = () => el.classList.remove('over');
      el.ondrop = e => {
        e.preventDefault();
        const id = e.dataTransfer.getData('text/plain');
        if (nameOf.has(id)) place(id, target);
      };
    };

    const random = () => {
      held = '';
      if (pairs) {
        const ids = shuffle(teams.map(t => t[0])).slice(0, selects.length);
        selects.forEach(s => { [...s.options].forEach(o => { o.disabled = false; }); s.value = ''; });
        // เติมฝั่งแรกของทุกคู่ก่อน คู่ที่ไม่ครบจะได้บาย ไม่มีคู่ว่างสองฝั่ง
        const order = [...selects.filter((_, i) => i % 2 === 0), ...selects.filter((_, i) => i % 2)];
        ids.forEach((id, i) => { order[i].value = id; });
      } else shuffle(teams.map(t => t[0])).forEach((id, i) => { document.getElementsByName(id)[0].selectedIndex = i % count; });
      changed();
      draw();
      if (still()) return;
      ui.querySelectorAll('.lanes .chip, .slot.filled').forEach((el, i) => el.animate([{ opacity: 0, scale: .4 }, { opacity: 1, scale: 1 }], { duration: 280, delay: i * 45, fill: 'backwards', easing: 'cubic-bezier(.3,1.5,.5,1)' }));
    };

    function draw() {
      const bar = make('div', 'tools-row');
      bar.append(button('', pairs ? 'สุ่มจับคู่' : 'สุ่มลงสาย', random));
      if (pairs) bar.append(button('soft', 'ล้างทั้งหมด', () => { selects.forEach(s => { s.value = ''; }); held = ''; changed(); draw(); }));
      else {
        const label = make('label', '', 'จำนวนสาย ');
        const pick = make('select', '');
        const most = selects[0].options.length;
        for (let n = 1; n <= most; n++) pick.add(new Option(String(n), n, false, n === count));
        pick.onchange = e => {
          e.stopPropagation();
          count = Number(pick.value);
          // ทีมในสายที่ถูกตัดออกกระจายกลับเข้าสายที่เหลือ
          selects.forEach((s, i) => { if (s.selectedIndex >= count) s.selectedIndex = i % count; });
          draw();
        };
        label.append(pick);
        bar.append(label);
      }
      bar.append(make('small', '', held ? `ถือ "${nameOf.get(held)}" อยู่ แตะ${pairs ? 'ช่อง' : 'หัวสาย'}ที่ต้องการ` : 'แตะทีมแล้วแตะปลายทาง หรือลากไปวาง'));
      const lanes = make('div', 'lanes');
      ui.replaceChildren(bar);
      if (pairs) {
        const pool = make('div', 'pool');
        pool.append(...teams.filter(([id]) => !slotOf(id)).map(([id]) => chip(id)));
        if (!pool.children.length) pool.append(make('small', '', 'จับคู่ครบทุกทีมแล้ว'));
        for (let i = 0; i < selects.length; i += 2) {
          const card = make('div', 'versus');
          const slot = s => {
            const b = button(`slot${s.value ? ' filled' : ''}`, s.value ? nameOf.get(s.value) : 'ว่าง (บาย)', () => {
              if (held) return place(held, s);
              if (s.value) { s.value = ''; changed(); draw(); }
            });
            if (s.value) { b.title = 'แตะเพื่อเอาออก'; b.draggable = true; b.ondragstart = e => e.dataTransfer.setData('text/plain', s.value); }
            droppable(b, s);
            return b;
          };
          card.append(make('b', '', `คู่ที่ ${i / 2 + 1}`), slot(selects[i]), make('i', '', 'VS'), slot(selects[i + 1]));
          lanes.append(card);
        }
        ui.append(pool, lanes);
      } else {
        const letters = [...selects[0].options].slice(0, count);
        for (const option of letters) {
          const lane = make('div', 'lane');
          const members = selects.filter(s => s.value === option.value);
          const head = button('head', `สาย ${option.value} (${members.length})`, () => { if (held) place(held, option.value); });
          lane.append(head, ...members.map(s => chip(s.name)));
          droppable(lane, option.value);
          lanes.append(lane);
        }
        ui.append(lanes);
      }
    }
    box.classList.add('boarded');
    box.before(ui);
    draw();
  }
})();
