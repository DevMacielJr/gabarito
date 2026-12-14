/* Gabaritô · capi.js
   Capi, a mascote (SVG com humores), e o conjunto de ícones de linha. */
'use strict';

/* ---------- mascote: Capi, a capivara concurseira ---------- */
function capi(size = 96, cls = '', mood = '') {
  const happy = mood === 'happy', sad = mood === 'sad';
  return `<svg class="capi ${cls}" width="${size}" height="${size}" viewBox="0 0 120 120" aria-hidden="true">
  <ellipse cx="60" cy="113" rx="34" ry="5" fill="#000" opacity=".08"/>
  <circle cx="29" cy="36" r="10" fill="#8A5A2E"/><circle cx="29" cy="36" r="5" fill="#5E3B1C"/>
  <circle cx="91" cy="36" r="10" fill="#8A5A2E"/><circle cx="91" cy="36" r="5" fill="#5E3B1C"/>
  <rect x="16" y="27" width="88" height="82" rx="40" fill="#B67D46"/>
  <path d="M24 60 Q60 40 96 60" stroke="#C99260" stroke-width="6" fill="none" opacity=".45" stroke-linecap="round"/>
  <ellipse cx="60" cy="87" rx="30" ry="20" fill="#8E5F33"/>
  <ellipse cx="51" cy="81" rx="3.6" ry="2.6" fill="#3B2412"/><ellipse cx="69" cy="81" rx="3.6" ry="2.6" fill="#3B2412"/>
  ${happy ? '<path d="M49 90 Q60 106 71 90 Z" fill="#3B2412"/><path d="M54 97 Q60 103 66 97 Q60 95 54 97Z" fill="#FF7B8A"/>' : sad ? '<path d="M52 97 Q60 90 68 97" stroke="#3B2412" stroke-width="3" fill="none" stroke-linecap="round"/>' : '<path d="M52 93 Q60 99 68 93" stroke="#3B2412" stroke-width="3" fill="none" stroke-linecap="round"/>'}
  <ellipse cx="25" cy="74" rx="7" ry="4" fill="#FF8FA3" opacity=".55"/><ellipse cx="95" cy="74" rx="7" ry="4" fill="#FF8FA3" opacity=".55"/>
  <circle cx="42" cy="57" r="13" fill="#fff" stroke="#24303F" stroke-width="4"/>
  <circle cx="78" cy="57" r="13" fill="#fff" stroke="#24303F" stroke-width="4"/>
  <path d="M55 56 Q60 52 65 56" stroke="#24303F" stroke-width="4" fill="none"/>
  ${happy ? '<path d="M35 60 Q42 51 49 60M71 60 Q78 51 85 60" stroke="#24303F" stroke-width="4" fill="none" stroke-linecap="round"/>'
    : sad ? '<circle cx="43" cy="62" r="5" fill="#24303F"/><circle cx="79" cy="62" r="5" fill="#24303F"/><path d="M30 41 L52 35M68 35 L90 41" stroke="#24303F" stroke-width="4" stroke-linecap="round"/><path d="M95 66 q-5 8 0 11 q5 -3 0 -11z" fill="#7CC8FF"/>'
    : '<circle cx="44" cy="59" r="5.5" fill="#24303F"/><circle cx="80" cy="59" r="5.5" fill="#24303F"/><circle cx="46" cy="57" r="1.8" fill="#fff"/><circle cx="82" cy="57" r="1.8" fill="#fff"/>'}
  <circle cx="60" cy="22" r="12" fill="#FF9F1C"/><circle cx="56" cy="18" r="3" fill="#FFC56B"/>
  <path d="M60 11 q6 -8 13 -4 q-5 6 -13 4z" fill="#2BB673"/>
</svg>`;
}


const ICONS = {
  fire: 'M12 2.5c.8 3.2 3 4.8 4.6 7 1.4 1.9 2.4 3.6 2.4 5.8a7 7 0 0 1-14 0c0-2.6 1.2-4.6 2.8-6.2.2 1.8 1 3 2.2 3.6C9.4 9 10.4 5.8 12 2.5z',
  star: 'M12 3l2.8 5.7 6.2.9-4.5 4.4 1.1 6.2L12 17.2l-5.6 3 1.1-6.2L3 9.6l6.2-.9z',
  heart: 'M12 20s-7.5-4.6-7.5-10A4.3 4.3 0 0 1 12 7.3 4.3 4.3 0 0 1 19.5 10c0 5.4-7.5 10-7.5 10z',
  'heart-broken': 'M12 20s-7.5-4.6-7.5-10A4.3 4.3 0 0 1 12 7.3 4.3 4.3 0 0 1 19.5 10c0 5.4-7.5 10-7.5 10zM12 7.3l-1.6 4 3.2 1.6-1.6 3.8',
  home: 'M4 11 12 4.5l8 6.5v8.5a1 1 0 0 1-1 1h-4.5v-6h-5v6H5a1 1 0 0 1-1-1z',
  refresh: 'M19.5 10.5A7.7 7.7 0 0 0 5.8 7.2M4.5 13.5a7.7 7.7 0 0 0 13.7 3.3M5 3.5v4h4M19 20.5v-4h-4',
  chart: '<rect x="4" y="12" width="4" height="8" rx="1"/><rect x="10" y="7" width="4" height="13" rx="1"/><rect x="16" y="4" width="4" height="16" rx="1"/>',
  gear: '<circle cx="12" cy="12" r="3"/><circle cx="12" cy="12" r="7.5" stroke-dasharray="3.3 2.6" stroke-width="3" stroke-linecap="butt"/>',
  calendar: '<rect x="4" y="5" width="16" height="15" rx="3"/><path d="M4 10h16M8.5 3v4M15.5 3v4"/>',
  target: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r="1" fill="currentColor"/>',
  shield: 'M12 3l7 2.8V11c0 4.7-3.3 8.2-7 9.8-3.7-1.6-7-5.1-7-9.8V5.8zM12 8v7M9 9.7l6 3.6M15 9.7l-6 3.6',
  snow: 'M12 3v18M4.2 7.5l15.6 9M19.8 7.5l-15.6 9',
  trophy: 'M7.5 4h9v5.5a4.5 4.5 0 0 1-9 0zM7.5 6H5v1a3 3 0 0 0 3 3M16.5 6H19v1a3 3 0 0 1-3 3M12 14v4M8.5 20.5h7',
  bolt: 'M13 2.5 5 13.5h6.5l-1 8 8-11h-6.5z',
  clock: '<circle cx="12" cy="13" r="7.5"/><path d="M12 9.5V13l2.4 1.6M10 3h4"/>',
  'check-circle': '<circle cx="12" cy="12" r="8.5"/><path d="M8 12.3l2.7 2.7 5.3-5.6"/>',
  'x-circle': '<circle cx="12" cy="12" r="8.5"/><path d="M9.2 9.2l5.6 5.6M14.8 9.2l-5.6 5.6"/>',
  check: 'M5 12.5l4.5 4.5L19 7.5',
  x: 'M6 6l12 12M18 6 6 18',
  lock: '<rect x="5" y="10.5" width="14" height="10" rx="2.5"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5"/>',
  book: 'M3 5.5C5.5 4.5 8.5 4.5 12 6.5v13c-3.5-2-6.5-2-9-1zM21 5.5c-2.5-1-5.5-1-9 1v13c3.5-2 6.5-2 9-1z',
  link: 'M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1',
  file: 'M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8zM14 3v5h5M9 13h6M9 17h6',
  upload: 'M12 15V4M7.5 8.5 12 4l4.5 4.5M5 15v3a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-3',
  download: 'M12 4v11M7.5 10.5 12 15l4.5-4.5M5 15v3a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-3',
  phone: '<rect x="7" y="2.5" width="10" height="19" rx="2.5"/><path d="M11 18.5h2"/>',
  bell: 'M6 16v-5a6 6 0 0 1 12 0v5l1.5 2h-15zM10 20.5a2 2 0 0 0 4 0',
  volume: 'M4 9.5h3.5L12 5.5v13l-4.5-4H4zM15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11',
  sliders: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>',
  archive: '<rect x="3.5" y="4" width="17" height="5" rx="1.5"/><path d="M5 9v9a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V9M10 13h4"/>',
  alert: 'M12 4 2.8 19.5h18.4zM12 10v4.5M12 17.2v.3',
  sprout: 'M12 20v-8M12 13c0-4-2.8-6.5-7-6.5 0 4 2.8 6.5 7 6.5zM12 11c0-4 2.8-6.5 7-6.5 0 4-2.8 6.5-7 6.5z',
  dumbbell: 'M6.5 6.5v11M17.5 6.5v11M3.5 9v6M20.5 9v6M6.5 12h11',
  building: 'M3.5 9.5 12 4l8.5 5.5zM5.5 9.5v8M10 9.5v8M14 9.5v8M18.5 9.5v8M3.5 20h17',
  pencil: 'M4 20l1-4.5L15.5 5a2.1 2.1 0 0 1 3 3L8 18.5zM13.5 7l3 3',
  books: '<rect x="3.5" y="4" width="4" height="16" rx="1"/><rect x="9.5" y="4" width="4" height="16" rx="1"/><path d="M15 5.5l3.5-1 3 14.6-3.5.9z"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M4.6 4.6 6 6M18 18l1.4 1.4M2.5 12h2M19.5 12h2M4.6 19.4 6 18M18 6l1.4-1.4"/>',
  cloud: 'M7 18.5h10a4 4 0 0 0 .6-8 6 6 0 0 0-11.5 1.6A3.3 3.3 0 0 0 7 18.5z',
  copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/>',
  medal: '<circle cx="12" cy="15" r="5.5"/><path d="M8.5 3h7l-2 6.8M8.5 3l2 6.8"/>'
};
/* Ícones em linha (estilo B): herdam a cor do texto ao redor */
const I = (n, cls = '') => `<svg class="si ${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${(ICONS[n] || '').startsWith('<') ? ICONS[n] : `<path d="${ICONS[n] || ''}"/>`}</svg>`;
