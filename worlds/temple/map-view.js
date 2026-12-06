// The temple drawn as room cards beside the hidden canvas. `set({ label, tap, rooms })` takes the cards from a lesson; a chip is a button with a `data-act` while `tap` is on, and a press goes to the stage's onTap.
export function makeMapView(canvas) {
  const el = document.createElement('div');
  el.className = 'st-map';
  canvas.hidden = true;
  canvas.after(el);
  const chip = (c, tap) => (tap
    ? `<button class="st-lc${c.on ? ' st-lit' : ''}" data-act="${c.act}" type="button" aria-pressed="${!!c.pressed}">${c.label}</button>`
    : `<span class="st-lc${c.on ? ' st-lit' : ''}">${c.label}</span>`);
  const room = (r, tap) => `<div class="st-room${r.on ? ' st-lit' : ''}${r.base ? ' st-first' : ''}${r.edge ? ' st-edge' : ''}"><p class="st-part">${r.part}</p><p class="st-rname">${r.name}</p>${r.text ? `<p>${r.text}</p>` : ''}${r.chips.length ? `<p class="st-chips">${r.chips.map(c => chip(c, tap)).join('')}</p>` : ''}</div>`;
  const view = {
    onTap: null,
    set({ label, tap, rooms }) {
      el.setAttribute('role', tap ? 'group' : 'img');
      el.setAttribute('aria-label', label);
      el.innerHTML = rooms.map(r => room(r, tap)).join('');
      const lit = !tap && el.querySelector('.st-room.st-lit:not(.st-first)');
      if (lit) el.scrollTop = lit.offsetTop - parseFloat(el.style.paddingTop || 0);
    },
    setPad(top, bottom, right) { el.style.paddingTop = `${top}px`; el.style.paddingBottom = `${bottom}px`; el.style.paddingRight = `${14 + right}px`; },
    resize() {},
    setFlat() {},
    wait: () => Promise.resolve(),
    reset() { el.innerHTML = ''; },
  };
  el.addEventListener('click', e => {
    const b = e.target.closest('[data-act]');
    if (b) view.onTap?.(b.dataset.act);
  });
  return view;
}
