// Inline SVG icons for the temple stage: currentColor, hidden from screen readers, always beside a label or inside a labelled button.
const svg = d => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;

export const ICON = {
  eye: svg('<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>'),
  back: svg('<path d="M15 5l-7 7 7 7"/>'),
  next: svg('<path d="M9 5l7 7-7 7"/>'),
  play: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7z" fill="currentColor"/></svg>',
  again: svg('<path d="M4 5v5h5"/><path d="M4.6 10a8 8 0 1 1-.4 4"/>'),
  coin: svg('<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="3.5"/>'),
  move: svg('<path d="M12 3v18M3 12h18M12 3l-3 3M12 3l3 3M12 21l-3-3M12 21l3-3M3 12l3-3M3 12l3 3M21 12l-3-3M21 12l-3 3"/>'),
  alert: svg('<path d="M12 4 2.5 20h19z"/><path d="M12 10v5M12 17.5v.01"/>'),
  room: svg('<path d="M12 4l9 5-9 5-9-5z"/><path d="M3 14l9 5 9-5"/>'),
  grid: svg('<rect x="4" y="4" width="16" height="16" rx="2"/><path d="M4 12h16M12 4v16"/>'),
  sound: on => svg(`<path d="M4 9v6h4l5 4V5L8 9z" fill="currentColor"/>${on ? '<path d="M17 8.5a5 5 0 0 1 0 7"/>' : '<path d="M17 9l5 6M22 9l-5 6"/>'}`),
};
