// Inline SVG icon set (24px grid, 1.8 stroke) + the Stajyer mark.
(function () {
  const s = (body, extra = '') =>
    `<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" ${extra}>${body}</svg>`;
  const f = (body) => `<svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor">${body}</svg>`;

  const ICONS = {
    logo: s('<circle cx="12" cy="12" r="8.2"/><circle cx="18.2" cy="5.8" r="2.2" fill="currentColor" stroke="none"/>', 'width="18" height="18"'),
    enter: s('<path d="M19 5v6.5a3 3 0 0 1-3 3H6"/><path d="M9.5 11 6 14.5 9.5 18"/>', 'width="14" height="14"'),
    image: s('<rect x="3.5" y="3.5" width="17" height="17" rx="3"/><circle cx="9" cy="9" r="1.6"/><path d="m20.5 15-4.6-4.6L6 20.3"/>'),
    eye: s('<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z"/><circle cx="12" cy="12" r="2.8"/>'),
    eyeOff: s('<path d="M2.5 12S6 5.5 12 5.5c1.6 0 3 .4 4.2 1M21.5 12s-1.2 2.3-3.5 4.1M12 18.5c-6 0-9.5-6.5-9.5-6.5"/><path d="m4 4 16 16"/>'),
    grid: f('<rect x="4" y="4" width="7" height="7" rx="2.2"/><rect x="13" y="4" width="7" height="7" rx="2.2"/><rect x="4" y="13" width="7" height="7" rx="2.2"/><rect x="13" y="13" width="7" height="7" rx="2.2"/>'),
    wave: s('<path d="M4 10v4M8 7.5v9M12 4.5v15M16 7.5v9M20 10v4"/>'),
    pause: f('<rect x="6.5" y="5" width="3.6" height="14" rx="1.2"/><rect x="13.9" y="5" width="3.6" height="14" rx="1.2"/>'),
    play: f('<path d="M7.5 5.2v13.6a.8.8 0 0 0 1.2.7l11-6.8a.8.8 0 0 0 0-1.4l-11-6.8a.8.8 0 0 0-1.2.7Z"/>'),
    down: s('<path d="M12 5v14M6.5 13.5 12 19l5.5-5.5"/>', 'width="13" height="13"'),
    x: s('<path d="M6 6l12 12M18 6 6 18"/>', 'width="12" height="12"'),
    copy: s('<rect x="8" y="8" width="12" height="12" rx="2.5"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/>', 'width="14" height="14"'),
    back: s('<path d="M19 12H5M11 6l-6 6 6 6"/>', 'width="14" height="14"'),
    calendar: s('<rect x="3.5" y="5" width="17" height="15.5" rx="2.5"/><path d="M3.5 10h17M8 3v4M16 3v4"/>', 'width="14" height="14"'),
    users: s('<circle cx="9" cy="8.5" r="3.5"/><path d="M2.8 19.5c.8-3.2 3.3-5 6.2-5s5.4 1.8 6.2 5"/><path d="M15.5 5.2a3.4 3.4 0 0 1 0 6.6M18 14.8c1.7.7 2.8 2.3 3.2 4.7"/>', 'width="14" height="14"'),
    doc: s('<path d="M14 3.5H7a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-10Z"/><path d="M14 3.5v5h5"/>', 'width="14" height="14"'),
    sparkle: f('<path d="M12 2.5c.4 3.9 1.9 6.3 4.6 7.6 1.2.6 2.6.9 4.4 1.1-3.9.4-6.3 1.9-7.6 4.6-.6 1.2-.9 2.6-1.1 4.4-.4-3.9-1.9-6.3-4.6-7.6-1.2-.6-2.6-.9-4.4-1.1 3.9-.4 6.3-1.9 7.6-4.6.6-1.2.9-2.6 1.1-4.4Z"/>'),
    check: s('<path d="m5 12.5 4.5 4.5L19 7.5"/>', 'width="14" height="14"'),
    plus: s('<path d="M12 5v14M5 12h14"/>', 'width="14" height="14"'),
    trash: s('<path d="M4.5 7h15M9.5 7V5a1.5 1.5 0 0 1 1.5-1.5h2A1.5 1.5 0 0 1 14.5 5v2M6.5 7l.9 12a1.8 1.8 0 0 0 1.8 1.5h5.6a1.8 1.8 0 0 0 1.8-1.5l.9-12"/>', 'width="14" height="14"'),
    screen: s('<rect x="3" y="4.5" width="18" height="12.5" rx="2.2"/><path d="M8.5 20.5h7M12 17v3.5"/>', 'width="13" height="13"'),
    speaker: s('<path d="M4 9.5h3.2L12 5.5v13l-4.8-4H4z"/><path d="M15.5 9a4.2 4.2 0 0 1 0 6M18.2 6.5a8 8 0 0 1 0 11"/>'),
    speakerOff: s('<path d="M4 9.5h3.2L12 5.5v13l-4.8-4H4z"/><path d="m16 9.5 5 5M21 9.5l-5 5"/>'),
    stop: f('<rect x="6" y="6" width="12" height="12" rx="2.5"/>'),
  };

  function hydrate(root = document) {
    root.querySelectorAll('[data-icon]').forEach((el) => {
      const name = el.getAttribute('data-icon');
      if (ICONS[name] && !el.dataset.hydrated) {
        el.insertAdjacentHTML('afterbegin', ICONS[name]);
        el.dataset.hydrated = '1';
      }
    });
  }

  window.ICONS = ICONS;
  window.hydrateIcons = hydrate;
})();
