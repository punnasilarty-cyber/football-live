// แบนเนอร์หน้าแรก: ป้ายสกอร์หมุนดูได้หลายคู่
(() => {
  const root = document.documentElement;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const still = () => root.classList.contains('calm') || root.classList.contains('easy');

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
})();
