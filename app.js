// ส่วนเสริมให้ใช้ง่ายขึ้น ทุกฟังก์ชันยังทำงานได้แม้ปิด JavaScript
const make = (tag, props) => Object.assign(document.createElement(tag), props);

document.addEventListener('submit', e => {
  const form = e.target;
  const msg = form.dataset.confirm;
  if (msg && !confirm(msg)) return e.preventDefault();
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
