// โหลดก่อนวาดหน้า เพื่อไม่ให้สีกะพริบ: ธีมสว่าง/มืด โหมดอ่านง่าย และหยุดแอนิเมชันที่ผู้ใช้เลือกไว้
(() => {
  const root = document.documentElement;
  try {
    root.dataset.theme = localStorage.getItem('theme') === 'light' ? 'light' : 'dark';
    root.classList.toggle('easy', localStorage.getItem('easy') === '1');
    // ยังไม่เคยเลือก: ทำตามการตั้งค่าลดการเคลื่อนไหวของเครื่อง ผู้ใช้เปิดแอนิเมชันเองได้จากเมนู
    const calm = localStorage.getItem('calm');
    root.classList.toggle('calm', calm ? calm === '1' : matchMedia('(prefers-reduced-motion: reduce)').matches);
  } catch { root.dataset.theme = 'dark'; }
  root.classList.add('js');
  // หลังบ้านเปลี่ยนหน้าทันที ไม่เล่นฉากเปลี่ยนหน้าที่กันการกดระหว่างเล่น
  addEventListener('pagereveal', e => { if (location.pathname.startsWith('/admin')) e.viewTransition?.skipTransition(); });
})();
