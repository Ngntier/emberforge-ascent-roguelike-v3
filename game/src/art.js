// art.js — every picture in the game is drawn here as inline SVG:
// card icons, map-node glyphs, the forge backdrop, the hero and each
// enemy kind. No image files, no emoji art.

let gradientSerial = 0;
function gradientId() { return `g${++gradientSerial}`; }

/* Bold, simple glyphs that stay legible when the screenshot shrinks. */
const ICON_PATHS = {
  hammer: '<path d="M14 78 L58 34" stroke="#8a5a2b" stroke-width="11" stroke-linecap="round"/><path d="M38 12 h44 v26 h-44 z" fill="currentColor"/><path d="M38 12 l-14 13 14 13z" fill="currentColor" opacity=".75"/>',
  sword: '<path d="M76 8 L34 50 l10 10 L86 18z" fill="currentColor"/><path d="M28 56 l16 16 M20 84 l14-14" stroke="#8a5a2b" stroke-width="9" stroke-linecap="round"/>',
  shield: '<path d="M50 6 L86 18 V48 C86 72 70 86 50 96 C30 86 14 72 14 48 V18z" fill="currentColor"/><path d="M50 18 L74 26 V48 C74 64 63 75 50 82 C37 75 26 64 26 48 V26z" fill="#000" opacity=".28"/>',
  flame: '<path d="M50 4 C58 24 80 34 80 60 a30 30 0 1 1 -60 0 C20 38 38 30 42 14 c6 8 8 12 8 20 C56 26 54 14 50 4z" fill="currentColor"/><path d="M50 46 c7 8 14 12 14 22 a14 14 0 1 1 -28 0 c0-9 8-13 14-22z" fill="#fff3b0"/>',
  gear: '<path d="M50 8 l7 14 15-6 3 16 16 2 -4 15 13 9 -11 12 8 14 -16 4 -1 16 -16-4 -10 13 -12-11 -16 5 -3-16 -15-5 6-15 -11-12 14-9 -4-16 16-2 4-15 14 7z" fill="currentColor"/><circle cx="50" cy="52" r="15" fill="#10151f"/>',
  anvil: '<path d="M8 34 h60 l24-12 c2 16-8 24-24 26 h-8 v14 h14 v14 H26 V62 h14 V48 H22 C12 48 6 42 8 34z" fill="currentColor"/>',
  bellows: '<path d="M18 22 L78 50 L18 78z" fill="currentColor"/><path d="M78 50 h16 M18 22 v56" stroke="currentColor" stroke-width="8" stroke-linecap="round"/><circle cx="38" cy="50" r="9" fill="#10151f"/>',
  flask: '<path d="M42 8 h16 v22 l18 34 a12 12 0 0 1 -11 18 H35 a12 12 0 0 1 -11-18 l18-34z" fill="currentColor"/><path d="M32 58 h36 l8 14 a6 6 0 0 1 -5 9 H29 a6 6 0 0 1 -5-9z" fill="#9dff6b"/><circle cx="44" cy="68" r="4" fill="#eaffea"/><circle cx="58" cy="62" r="3" fill="#eaffea"/>',
  chain: '<circle cx="36" cy="36" r="20" fill="none" stroke="currentColor" stroke-width="11"/><circle cx="64" cy="64" r="20" fill="none" stroke="currentColor" stroke-width="11"/>',
  bolt: '<path d="M56 4 L18 56 h24 L34 96 L82 40 H54z" fill="currentColor"/>',
  heart: '<path d="M50 88 C18 62 10 44 10 30 a20 20 0 0 1 40-6 a20 20 0 0 1 40 6 c0 14-8 32-40 58z" fill="currentColor"/>',
  eye: '<path d="M6 50 C24 22 76 22 94 50 C76 78 24 78 6 50z" fill="currentColor"/><circle cx="50" cy="50" r="16" fill="#10151f"/><circle cx="50" cy="50" r="7" fill="#ffd166"/>',
  skull: '<path d="M50 8 a34 32 0 0 1 34 32 c0 14-8 20-14 24 v14 H30 V64 C24 60 16 54 16 40 a34 32 0 0 1 34-32z" fill="currentColor"/><circle cx="36" cy="44" r="8" fill="#10151f"/><circle cx="64" cy="44" r="8" fill="#10151f"/><path d="M42 78 v-10 M50 78 v-10 M58 78 v-10" stroke="#10151f" stroke-width="5"/>',
  crown: '<path d="M10 78 L16 30 L38 52 L50 22 L62 52 L84 30 L90 78z" fill="currentColor"/><rect x="10" y="78" width="80" height="10" rx="4" fill="currentColor" opacity=".8"/>',
  coin: '<circle cx="50" cy="50" r="42" fill="currentColor"/><circle cx="50" cy="50" r="31" fill="none" stroke="#7a4a00" stroke-width="5"/><path d="M50 32 v36 M38 42 c4-6 20-6 24 0 c3 6-3 9-12 10 c-9 1-15 4-12 10 c4 6 20 6 24 0" fill="none" stroke="#7a4a00" stroke-width="6" stroke-linecap="round"/>',
  key: '<circle cx="34" cy="34" r="22" fill="none" stroke="currentColor" stroke-width="12"/><path d="M50 50 L88 88 M72 72 l14-14 M84 84 l10-10" stroke="currentColor" stroke-width="12" stroke-linecap="round"/>',
  star: '<path d="M50 4 L62 38 L98 40 L70 62 L80 96 L50 76 L20 96 L30 62 L2 40 L38 38z" fill="currentColor"/>',
  droplet: '<path d="M50 6 C62 30 82 46 82 66 a32 32 0 1 1 -64 0 C18 46 38 30 50 6z" fill="currentColor"/><ellipse cx="38" cy="64" rx="7" ry="12" fill="#ffffff" opacity=".55" transform="rotate(-18 38 64)"/>',
  wind: '<path d="M10 34 h52 a14 14 0 1 0 -14-14 M6 54 h68 a14 14 0 1 1 -14 14 M14 74 h34" fill="none" stroke="currentColor" stroke-width="10" stroke-linecap="round"/>',
  fist: '<path d="M26 92 V48 a10 10 0 0 1 20 0 V34 a10 10 0 0 1 20 0 v-2 a10 10 0 0 1 20 0 v30 c0 20-14 30-30 30z" fill="currentColor"/>',
  sun: '<circle cx="50" cy="50" r="24" fill="currentColor"/><path d="M50 4v16 M50 80v16 M4 50h16 M80 50h16 M18 18l11 11 M71 71l11 11 M82 18L71 29 M29 71L18 82" stroke="currentColor" stroke-width="9" stroke-linecap="round"/>',
  moon: '<path d="M68 8 a42 42 0 1 0 24 62 A34 34 0 0 1 68 8z" fill="currentColor"/>',
  spike: '<path d="M50 4 L64 60 L92 96 H8 L36 60z" fill="currentColor"/>',
  wing: '<path d="M8 84 C10 44 38 14 92 8 C84 30 78 40 88 44 C74 52 66 58 76 66 C52 74 28 80 8 84z" fill="currentColor"/>',
  magnet: '<path d="M28 8 v40 a22 22 0 0 0 44 0 V8 H54 v40 a4 4 0 0 1 -8 0 V8z" fill="currentColor"/><rect x="28" y="8" width="18" height="16" fill="#fff3d6"/><rect x="54" y="8" width="18" height="16" fill="#fff3d6"/>',
  hourglass: '<path d="M28 6 h44 M28 94 h44 M34 6 c0 26 32 30 32 44 c0 14-32 18-32 44 M66 6 c0 26-32 30-32 44 c0 14 32 18 32 44" fill="none" stroke="currentColor" stroke-width="9" stroke-linecap="round"/>',
  campfire: '<path d="M18 84 L82 62 M82 84 L18 62" stroke="#8a5a2b" stroke-width="11" stroke-linecap="round"/><path d="M50 8 C56 24 72 30 72 48 a22 22 0 1 1 -44 0 C28 32 44 26 46 14 c4 6 5 9 5 14 C55 22 54 14 50 8z" fill="currentColor"/>',
  chest: '<path d="M12 42 a38 26 0 0 1 76 0z" fill="currentColor"/><rect x="12" y="42" width="76" height="42" rx="6" fill="currentColor" opacity=".82"/><rect x="43" y="38" width="14" height="24" rx="4" fill="#ffd166"/>',
  question: '<path d="M34 34 a17 17 0 1 1 24 15 c-6 3-8 6-8 14" fill="none" stroke="currentColor" stroke-width="13" stroke-linecap="round"/><circle cx="50" cy="86" r="8" fill="currentColor"/>',
  shop: '<path d="M14 38 L24 12 h52 l10 26 a13 13 0 0 1 -26 0 a13 13 0 0 1 -26 0 a13 13 0 0 1 -20 6z" fill="currentColor"/><path d="M22 58 v30 h56 V58" fill="none" stroke="currentColor" stroke-width="10"/>',
  book: '<path d="M22 10 h56 a8 8 0 0 1 8 8 v72 H30 a8 8 0 0 1 -8-8z" fill="currentColor"/><path d="M22 82 a8 8 0 0 1 8-8 h56" fill="none" stroke="#10151f" stroke-width="6"/><path d="M38 30 h32 M38 46 h24" stroke="#10151f" stroke-width="7" stroke-linecap="round"/>',
  potion: '<circle cx="50" cy="64" r="30" fill="currentColor"/><rect x="42" y="14" width="16" height="26" rx="5" fill="currentColor"/><rect x="38" y="6" width="24" height="12" rx="4" fill="#c9a35c"/><circle cx="40" cy="58" r="6" fill="#ffffff" opacity=".6"/>',
};

export function iconSvg(name, color = '#ffd166') {
  const body = ICON_PATHS[name] || ICON_PATHS.star;
  return `<svg viewBox="0 0 100 100" style="color:${color}" aria-hidden="true">${body}</svg>`;
}

/* Card art panel: a two-stop gradient sky, a horizon silhouette and
   one big glyph — distinct per card through hue + icon choice. */
export function cardArtSvg(icon, hue, accent) {
  const id = gradientId();
  return `<svg viewBox="0 0 100 100" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="hsl(${hue} 72% 42%)"/>
      <stop offset=".62" stop-color="hsl(${hue} 68% 24%)"/>
      <stop offset="1" stop-color="hsl(${hue} 60% 13%)"/></linearGradient></defs>
    <rect width="100" height="100" fill="url(#${id})"/>
    <circle cx="76" cy="22" r="13" fill="#ffffff" opacity=".22"/>
    <path d="M0 82 L26 58 L46 76 L68 52 L100 80 V100 H0z" fill="#000" opacity=".34"/>
    <g transform="translate(19 12) scale(.62)" style="color:${accent}">${ICON_PATHS[icon] || ICON_PATHS.star}</g>
  </svg>`;
}

/* Layered forge backdrop: chimneys, gear silhouettes, hanging chains,
   a molten floor glow. Boss mode swaps in violet storm colours. */
export function backdropSvg(bossMode) {
  const far = bossMode ? '#2a1838' : '#1b2637';
  const near = bossMode ? '#1c0f28' : '#121a28';
  const glow = bossMode ? '#ff2d55' : '#ff7a1a';
  return `<svg viewBox="0 0 1152 720" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <circle cx="952" cy="118" r="150" fill="none" stroke="${far}" stroke-width="34" stroke-dasharray="26 18" opacity=".8"/>
    <circle cx="952" cy="118" r="82" fill="none" stroke="${far}" stroke-width="16" opacity=".8"/>
    <circle cx="120" cy="86" r="104" fill="none" stroke="${far}" stroke-width="26" stroke-dasharray="20 14" opacity=".65"/>
    <path d="M0 470 L90 470 L104 330 L150 330 L164 470 L300 470 L312 386 L356 386 L368 470 L1152 470 L1152 720 L0 720z" fill="${far}" opacity=".72"/>
    <rect x="116" y="262" width="26" height="80" fill="${far}"/>
    <rect x="322" y="312" width="22" height="82" fill="${far}"/>
    <rect x="986" y="286" width="30" height="190" fill="${far}"/>
    <ellipse cx="129" cy="252" rx="34" ry="13" fill="#ffffff" opacity=".07"/>
    <ellipse cx="1001" cy="272" rx="44" ry="15" fill="#ffffff" opacity=".07"/>
    <path d="M0 560 L180 560 L196 470 L252 470 L268 560 L900 560 L916 486 L972 486 L988 560 L1152 560 L1152 720 L0 720z" fill="${near}" opacity=".88"/>
    <path d="M210 52 v120 M942 40 v150 M576 30 v84" stroke="#000" stroke-width="7" stroke-dasharray="10 8" opacity=".55"/>
    <circle cx="210" cy="186" r="17" fill="none" stroke="#000" stroke-width="8" opacity=".55"/>
    <path d="M942 190 l22 34 h-44z" fill="#000" opacity=".55"/>
    <ellipse cx="576" cy="712" rx="560" ry="66" fill="${glow}" opacity=".16"/>
    <path d="M60 664 q120-16 240 0 t240 0 t240 0 t240 0" fill="none" stroke="${glow}" stroke-width="5" opacity=".35"/>
    <path d="M140 692 q110-13 220 0 t220 0 t220 0 t220 0" fill="none" stroke="#ffd166" stroke-width="4" opacity=".28"/>
  </svg>`;
}

/* Creatures. One parametric body-plan (belly furnace, glowing eyes,
   arms, horns/wings/crown variants) recoloured per kind, so every
   enemy reads as a distinct illustrated monster, not a rectangle. */
const CREATURE_STYLES = {
  hero:      { skin: '#3f6d8f', dark: '#24455e', belly: '#ffb31e', eye: '#ffe9b0', horns: 'helm', weapon: 'hammer', cape: '#b03030' },
  imp:       { skin: '#c2542b', dark: '#7c2e14', belly: '#ffd166', eye: '#fff3b0', horns: 'curved', weapon: 'claws' },
  golem:     { skin: '#5d6b7a', dark: '#39434f', belly: '#ff7a1a', eye: '#ffb35c', horns: 'rock', weapon: 'fists' },
  hound:     { skin: '#7a3a5e', dark: '#4a2140', belly: '#ff9a3d', eye: '#ffdf6b', horns: 'ears', weapon: 'fangs' },
  wraith:    { skin: '#4a6e8f', dark: '#2b4258', belly: '#9fd8ff', eye: '#dff2ff', horns: 'hood', weapon: 'scythe', ghost: true },
  brute:     { skin: '#8f5a2b', dark: '#5e3a16', belly: '#ff8a1e', eye: '#ffe29a', horns: 'bull', weapon: 'anvil' },
  spider:    { skin: '#3a7a5e', dark: '#214a38', belly: '#9dff6b', eye: '#eaffea', horns: 'many-eyes', weapon: 'legs' },
  priest:    { skin: '#6e4a9e', dark: '#422a63', belly: '#e6ccff', eye: '#ffd166', horns: 'mitre', weapon: 'staff' },
  knight:    { skin: '#54657e', dark: '#323e52', belly: '#ff5e1a', eye: '#ffdf6b', horns: 'plume', weapon: 'sword' },
  bat:       { skin: '#5e3a7a', dark: '#38214a', belly: '#ff9a3d', eye: '#ff6b6b', horns: 'ears', weapon: 'wings' },
  serpent:   { skin: '#2b7a6e', dark: '#174a42', belly: '#ffe29a', eye: '#fff3b0', horns: 'fins', weapon: 'coil' },
  bellows:   { skin: '#9e6e3a', dark: '#63431e', belly: '#ffb31e', eye: '#ffe9b0', horns: 'pipes', weapon: 'nozzle' },
  wyrm:      { skin: '#8f2438', dark: '#571426', belly: '#ff7a1a', eye: '#ffd166', horns: 'crown', weapon: 'wings', big: true },
  colossus:  { skin: '#4a4a63', dark: '#2b2b3d', belly: '#ff2d55', eye: '#ffb3c2', horns: 'crown', weapon: 'fists', big: true },
};

function hornShapes(kind, dark) {
  switch (kind) {
    case 'curved': return `<path d="M62 44 C40 34 34 12 46 2 C52 20 62 28 74 32z M138 44 C160 34 166 12 154 2 C148 20 138 28 126 32z" fill="${dark}"/>`;
    case 'bull': return `<path d="M58 52 C26 48 12 26 20 8 C38 26 54 32 70 34z M142 52 C174 48 188 26 180 8 C162 26 146 32 130 34z" fill="#e8dcc0"/>`;
    case 'ears': return `<path d="M64 40 L52 4 L86 26z M136 40 L148 4 L114 26z" fill="${dark}"/>`;
    case 'rock': return `<path d="M60 38 L72 10 L88 34 L104 6 L118 32 L134 14 L140 40z" fill="${dark}"/>`;
    case 'hood': return `<path d="M100 2 C60 2 44 40 50 78 L150 78 C156 40 140 2 100 2z" fill="${dark}"/>`;
    case 'mitre': return `<path d="M66 42 L100 0 L134 42 L126 58 H74z" fill="${dark}"/><circle cx="100" cy="34" r="9" fill="#ffd166"/>`;
    case 'plume': return `<path d="M100 34 C96 8 116 -2 136 6 C118 14 112 26 112 40z" fill="#e05252"/>`;
    case 'fins': return `<path d="M58 54 L30 34 L44 66z M142 54 L170 34 L156 66z" fill="${dark}"/>`;
    case 'pipes': return `<rect x="56" y="2" width="15" height="42" rx="6" fill="${dark}"/><rect x="129" y="2" width="15" height="42" rx="6" fill="${dark}"/>`;
    case 'crown': return `<path d="M60 40 L66 6 L86 28 L100 2 L114 28 L134 6 L140 40z" fill="#ffd166"/><circle cx="100" cy="30" r="7" fill="#ff2d55"/>`;
    case 'helm': return `<path d="M58 52 a42 40 0 0 1 84 0 l0 10 H58z" fill="#8a93a6"/><rect x="94" y="6" width="12" height="34" rx="5" fill="#ffd166"/>`;
    default: return '';
  }
}

function weaponShapes(kind, s) {
  switch (kind) {
    case 'hammer': return `<g transform="rotate(-24 168 120)"><rect x="161" y="86" width="13" height="86" rx="6" fill="#8a5a2b"/><rect x="132" y="52" width="72" height="38" rx="8" fill="#9aa6ba"/><rect x="132" y="52" width="72" height="12" rx="6" fill="#c9d4e6"/></g>`;
    case 'sword': return `<path d="M164 150 L196 44 l12 6 L182 158z" fill="#c9d4e6"/><rect x="152" y="146" width="40" height="10" rx="5" fill="#ffd166" transform="rotate(-72 172 151)"/>`;
    case 'scythe': return `<path d="M170 190 L182 40" stroke="#5e3a16" stroke-width="9" stroke-linecap="round"/><path d="M182 40 C150 14 116 18 100 40 C128 34 156 44 176 62z" fill="#c9d4e6"/>`;
    case 'staff': return `<path d="M172 196 L178 52" stroke="#5e3a16" stroke-width="9" stroke-linecap="round"/><circle cx="179" cy="40" r="17" fill="#b07fe8"/><circle cx="179" cy="40" r="8" fill="#e6ccff"/>`;
    case 'anvil': return `<g transform="translate(128 118) scale(.62)">${ICON_PATHS.anvil.replace('currentColor', '#9aa6ba')}</g>`;
    case 'wings': return `<path d="M52 96 C14 70 4 34 14 8 C36 36 52 48 66 54z M148 96 C186 70 196 34 186 8 C164 36 148 48 134 54z" fill="${s.dark}" opacity=".92"/>`;
    case 'legs': return `<path d="M48 140 L8 116 M46 162 L4 158 M152 140 L192 116 M154 162 L196 158" stroke="${s.dark}" stroke-width="11" stroke-linecap="round"/>`;
    case 'coil': return `<ellipse cx="100" cy="196" rx="72" ry="17" fill="${s.dark}"/><ellipse cx="100" cy="186" rx="52" ry="13" fill="${s.skin}"/>`;
    case 'nozzle': return `<path d="M150 128 L196 146 L150 166z" fill="#9aa6ba"/><circle cx="198" cy="146" r="7" fill="#ffb31e"/>`;
    case 'fangs': return `<path d="M76 96 l7 20 8-18 M110 98 l8 18 7-20" fill="#fff3d6"/>`;
    case 'claws': return `<path d="M30 150 l-16 14 M38 160 l-12 18 M170 150 l16 14 M162 160 l12 18" stroke="#fff3d6" stroke-width="7" stroke-linecap="round"/>`;
    default: return '';
  }
}

export function creatureSvg(kind) {
  const s = CREATURE_STYLES[kind] || CREATURE_STYLES.imp;
  const id = gradientId();
  const manyEyes = kind === 'spider'
    ? `<circle cx="76" cy="62" r="6" fill="${s.eye}"/><circle cx="124" cy="62" r="6" fill="${s.eye}"/>
       <circle cx="88" cy="50" r="4.5" fill="${s.eye}"/><circle cx="112" cy="50" r="4.5" fill="${s.eye}"/>` : '';
  const cape = s.cape ? `<path d="M58 78 C30 120 26 172 40 206 L84 196 C66 156 62 116 70 84z" fill="${s.cape}"/>` : '';
  const ghostTail = s.ghost
    ? `<path d="M56 178 q12 22 24 2 q12 20 24 0 q12 20 24-2 q10 18 18 4 l-6-34 H62z" fill="${s.dark}" opacity=".85"/>` : '';
  return `<svg viewBox="0 0 200 214" aria-hidden="true">
    <defs><radialGradient id="${id}" cx=".38" cy=".3" r=".95">
      <stop offset="0" stop-color="${s.skin}"/><stop offset=".72" stop-color="${s.skin}"/>
      <stop offset="1" stop-color="${s.dark}"/></radialGradient></defs>
    ${cape}
    ${s.weapon === 'wings' || s.weapon === 'legs' ? weaponShapes(s.weapon, s) : ''}
    <ellipse cx="100" cy="204" rx="62" ry="10" fill="#000" opacity=".45"/>
    <path d="M52 108 C28 122 20 152 30 176 C42 186 56 178 60 158 L64 120z" fill="${s.dark}"/>
    <path d="M148 108 C172 122 180 152 170 176 C158 186 144 178 140 158 L136 120z" fill="${s.dark}"/>
    <ellipse cx="100" cy="128" rx="56" ry="72" fill="url(#${id})"/>
    <ellipse cx="100" cy="152" rx="34" ry="42" fill="${s.belly}" opacity=".9"/>
    <ellipse cx="100" cy="152" rx="34" ry="42" fill="none" stroke="#00000033" stroke-width="3"/>
    <path d="M74 132 h52 M70 152 h60 M76 172 h48" stroke="#00000030" stroke-width="5" stroke-linecap="round"/>
    <circle cx="100" cy="66" r="44" fill="url(#${id})"/>
    ${hornShapes(s.horns, s.dark)}
    <ellipse cx="84" cy="66" rx="9" ry="11" fill="#10151f"/>
    <ellipse cx="116" cy="66" rx="9" ry="11" fill="#10151f"/>
    <circle cx="84" cy="66" r="4.6" fill="${s.eye}"/>
    <circle cx="116" cy="66" r="4.6" fill="${s.eye}"/>
    ${manyEyes}
    <path d="M70 50 l20 7 M130 50 l-20 7" stroke="#00000055" stroke-width="6" stroke-linecap="round"/>
    <path d="M80 92 q20 13 40 0" fill="none" stroke="#10151f" stroke-width="6" stroke-linecap="round"/>
    ${kind === 'hound' || kind === 'wyrm' ? weaponShapes('fangs', s) : ''}
    <path d="M64 116 q-8 30 4 52 M136 116 q8 30-4 52" fill="none" stroke="#ffffff2e" stroke-width="6" stroke-linecap="round"/>
    ${ghostTail}
    ${s.weapon !== 'wings' && s.weapon !== 'legs' ? weaponShapes(s.weapon, s) : ''}
  </svg>`;
}

export function heroSvg() { return creatureSvg('hero'); }
