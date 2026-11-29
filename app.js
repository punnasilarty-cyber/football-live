// ส่วนเสริมให้ใช้ง่ายขึ้น ทุกฟังก์ชันยังทำงานได้แม้ปิด JavaScript
const make = (tag, props) => Object.assign(document.createElement(tag), props);

// ถามยืนยันก่อนบันทึกผล กันกดพลาดข้างสนาม (อัปเดตผลสดไม่ถาม)
function confirmResult(form, button) {
  const { home, away } = form.dataset;
  if (!home || button?.name !== 'status') return '';
  const value = name => form.elements[name]?.value || '';
  const pens = value('hp') && value('ap') ? `\nจุดโทษ ${value('hp')} - ${value('ap')}` : '';
  return {
    done: `ยืนยันผลการแข่งขัน\n${home}  ${value('hs') || '-'} : ${value('as_') || '-'}  ${away}${pens}`,
    wo_home: `ให้ ${home} ชนะบาย ${away} ?`,
    wo_away: `ให้ ${away} ชนะบาย ${home} ?`,
    scheduled: `ยกเลิกผล ${home} พบ ${away} กลับเป็น "ยังไม่แข่ง" ?`,
    postponed: `ยืนยันเลื่อนแข่ง ${home} พบ ${away} ?`,
    abandoned: `ยืนยันยุติการแข่ง ${home} พบ ${away} ?`,
  }[button.value] ?? '';
}

document.addEventListener('submit', e => {
  const form = e.target;
  const msg = form.dataset.confirm;
  if (msg && !confirm(msg)) return e.preventDefault();
  const question = confirmResult(form, e.submitter);
  if (question && !confirm(question)) return e.preventDefault();
  if (form.method !== 'post') return;
  // กันกดซ้ำ และจำตำแหน่งหน้าไว้หลังบันทึก
  const button = form.querySelector('button:not([type=button])');
  if (form.dataset.busy) return e.preventDefault();
  form.dataset.busy = '1';
  button?.setAttribute('aria-busy', 'true');
  sessionStorage.setItem('scroll', JSON.stringify([location.pathname, scrollY]));
});
// กลับมาด้วยปุ่มย้อนกลับ ต้องกดได้อีกครั้ง
addEventListener('pageshow', () => document.querySelectorAll('form[data-busy]').forEach(f => {
  delete f.dataset.busy;
  f.querySelector('[aria-busy]')?.removeAttribute('aria-busy');
}));
const saved = JSON.parse(sessionStorage.getItem('scroll') || 'null');
if (saved) {
  sessionStorage.removeItem('scroll');
  if (saved[0] === location.pathname) scrollTo({ top: saved[1], behavior: 'instant' });
}

document.addEventListener('click', e => {
  if (e.target.closest('[data-print]')) print();
  if (e.target.closest('[data-back]')) history.back();
  const all = e.target.closest('[data-check-all]');
  if (all) {
    const boxes = [...all.closest('form').querySelectorAll('input[type=checkbox]')];
    const on = boxes.some(b => !b.checked);
    boxes.forEach(b => { b.checked = on; });
  }
  const step = e.target.closest('[data-step]');
  if (step) {
    const input = step.parentElement.querySelector('input');
    input.value = Math.min(Number(input.max), Math.max(0, Number(input.value || 0) + Number(step.dataset.step)));
  }
  // แตะนอกเมนูเพื่อปิด
  document.querySelectorAll('details.pop[open]').forEach(d => { if (!d.contains(e.target)) d.open = false; });
});
addEventListener('keydown', e => {
  if (e.key !== 'Escape') return;
  const open = document.querySelector('details.pop[open]');
  if (open) { open.open = false; open.querySelector('summary').focus(); }
});

// จับคู่: บอกว่าตัวเลือกไหนใช้ไปแล้วและกันเลือกซ้ำ (เซิร์ฟเวอร์ตรวจอีกชั้น)
for (const box of document.querySelectorAll('[data-picker]')) {
  const form = box.closest('form');
  const once = box.dataset.picker === 'once';
  const groups = JSON.parse(box.dataset.groups || '{}');
  const sets = [...box.querySelectorAll('fieldset')];
  const picks = set => [...set.querySelectorAll('select')];
  const key = (a, b) => [a, b].sort().join();
  const pairOf = set => {
    if (set.dataset.met) return key(...set.dataset.met.split(','));
    const [a, b] = picks(set).map(s => s.value);
    return set.dataset.stage === 'group' && a && b ? key(a, b) : '';
  };
  const where = set => set.querySelector('legend').textContent.split(' · ')[0];
  const reason = (set, select, team) => {
    const mate = picks(set).find(s => s !== select)?.value;
    if (team === mate) return ['เลือกแล้วในคู่นี้', true];
    if (once) {
      const used = sets.find(other => picks(other).some(s => s !== select && s.value === team));
      return used ? [`เลือกแล้ว (${where(used)})`, true] : ['', false];
    }
    if (!mate || set.dataset.stage !== 'group') return ['', false];
    if (groups[team] !== groups[mate]) return ['คนละสาย', true];
    const used = sets.find(other => other !== set && pairOf(other) === key(team, mate));
    return used ? [`จับคู่ไปแล้ว (${where(used)})`, !form.elements.repeat?.checked] : ['', false];
  };
  const refresh = () => {
    for (const set of sets) for (const select of picks(set)) for (const option of select.options) {
      if (!option.value) continue;
      const [why, block] = reason(set, select, option.value);
      option.dataset.name ??= option.textContent;
      option.textContent = why ? `${option.dataset.name} · ${why}` : option.dataset.name;
      // ค่าที่เลือกอยู่ห้ามปิด ไม่อย่างนั้นฟอร์มจะไม่ส่งค่านั้น
      option.disabled = block && option.value !== select.value;
    }
  };
  form.addEventListener('change', refresh);
  refresh();
}

// ปุ่ม − + สำหรับกรอกสกอร์ข้างสนาม
for (const input of document.querySelectorAll('input[name=hs],input[name=as_],input[name=hp],input[name=ap]')) {
  const box = make('span', { className: 'stepper' });
  input.replaceWith(box);
  const button = (text, step, label) => {
    const b = make('button', { type: 'button', textContent: text, ariaLabel: label });
    b.dataset.step = step;
    return b;
  };
  box.append(button('−', -1, 'ลดหนึ่ง'), input, button('+', 1, 'เพิ่มหนึ่ง'));
}

// ช่องค้นหาเหนือตารางที่ยาว
for (const wrap of document.querySelectorAll('main .scroll')) {
  const rows = [...wrap.querySelectorAll('tbody tr')];
  if (rows.length <= 8) continue;
  const search = make('input', { type: 'search', className: 'filter no-print', placeholder: 'ค้นหาในตาราง', ariaLabel: 'ค้นหาในตาราง' });
  // อ่านข้อความที่เห็น ไม่รวมฟอร์มแก้ไขในแถว
  const words = rows.map(r => [...r.cells].map(c => c.querySelector('summary')?.textContent ?? (c.querySelector('form') ? c.querySelector('input:not([type=file])')?.value ?? '' : c.textContent)).join(' ').toLowerCase());
  search.addEventListener('input', () => {
    const q = search.value.trim().toLowerCase();
    rows.forEach((r, i) => { r.hidden = !words[i].includes(q); });
  });
  wrap.before(search);
}

const flash = document.querySelector('.flash');
if (flash) {
  // ลบ ?ok= ออกจากที่อยู่ ข้อความจะไม่เด้งซ้ำเมื่อรีเฟรช
  const url = new URL(location.href);
  url.searchParams.delete('ok');
  history.replaceState(null, '', url);
  setTimeout(() => flash.classList.add('gone'), 4000);
}
for (const nav of document.querySelectorAll('nav.sub, nav.tabs, nav.bar.admin')) {
  const on = nav.querySelector('a.on');
  if (on) nav.scrollLeft = on.offsetLeft - (nav.clientWidth - on.offsetWidth) / 2;
}
