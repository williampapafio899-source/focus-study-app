// Original artwork for the study scene. Static strings only: no user content is ever inserted here.
const range = (n, fn) => Array.from({ length: n }, (_, i) => fn(i)).join('');
const eyes = (x1, x2, y) => `<g class="eyes"><g class="eyes-open"><ellipse cx="${x1}" cy="${y}" rx="5" ry="6.5"/><ellipse cx="${x2}" cy="${y}" rx="5" ry="6.5"/><circle class="shine" cx="${x1 + 1.8}" cy="${y - 2.4}" r="1.8"/><circle class="shine" cx="${x2 + 1.8}" cy="${y - 2.4}" r="1.8"/></g><path class="line eyes-closed" d="M${x1 - 6} ${y}q6 6 12 0M${x2 - 6} ${y}q6 6 12 0"/></g>`;
const zzz = (x, y) => `<g class="zzz">${range(3, (i) => `<text x="${x + i * 11}" y="${y - i * 12}" font-size="${13 + i * 4}" style="animation-delay:${i * 0.7}s">z</text>`)}</g>`;
const hat = (x, y) => `<g class="festive-only" transform="translate(${x} ${y}) rotate(-8)"><path class="c-red" d="M-23 0C-18-24 4-34 27-20L17 0Z"/><rect class="c-snow" x="-27" y="-5" width="50" height="10" rx="5"/><circle class="c-snow" cx="28" cy="-19" r="7"/></g>`;
const steam = (x, y) => `<g class="steam">${range(3, (i) => `<path d="M${x + i * 8} ${y}q-5-7 0-13t0-13" style="animation-delay:${i * 0.9}s"/>`)}</g>`;

export const LEFT_FRIENDS = `<svg viewBox="0 0 420 190" focusable="false">
  <g><rect class="c-green" x="6" y="162" width="68" height="16" rx="3"/><rect class="c-red" x="12" y="147" width="58" height="15" rx="3"/><rect class="c-gold" x="8" y="133" width="60" height="14" rx="3"/><path class="page-line" d="M14 170h50M20 154h42M16 140h44"/>
    <path class="mug-handle" d="M55 112c14-2 14 16 0 14"/><path class="c-blue" d="M22 104h34v20c0 6-4 9-9 9H31c-5 0-9-3-9-9Z"/>${steam(31, 98)}</g>
  <g class="actor" id="friend-cat">
    <path class="cat-tail" d="M170 168c34 6 48-18 36-44"/>
    <path class="c-fur" d="M82 178C78 122 100 98 130 98s52 24 48 80Z"/><path class="c-cream" d="M108 178c-4-40 6-58 22-58s26 18 22 58Z"/>
    <g class="head">
      <g class="ear-l"><path class="c-fur" d="M88 62 86 16l34 22Z"/><path class="c-pink" d="M94 48 93 27l15 11Z"/></g><g class="ear-r"><path class="c-fur" d="M172 62l2-46-34 22Z"/><path class="c-pink" d="M166 48l1-21-15 11Z"/></g>
      <ellipse class="c-fur" cx="130" cy="70" rx="49" ry="39"/><path class="fur-stripe" d="M130 34v13M117 36l3 11M143 36l-3 11M83 66l11 3M83 77l11 0M177 66l-11 3M177 77l-11 0"/>
      <ellipse class="c-cream" cx="130" cy="86" rx="21" ry="15"/>${eyes(110, 150, 71)}
      <g class="glasses"><circle cx="110" cy="71" r="14"/><circle cx="150" cy="71" r="14"/><path d="M124 70q6-4 12 0"/></g>
      <ellipse class="c-pink blush" cx="93" cy="87" rx="7" ry="4"/><ellipse class="c-pink blush" cx="167" cy="87" rx="7" ry="4"/>
      <path class="c-pink" d="M125 80h10l-5 5Z"/><path class="line" d="M130 85q-4 7-10 3M130 85q4 7 10 3"/><ellipse class="yawn-mouth" cx="130" cy="93" rx="7" ry="8"/>${hat(128, 36)}
    </g>
    <path class="c-teal" d="M130 138c-17-10-36-11-54-7v41c18-4 37-3 54 6 17-9 36-10 54-6v-41c-18-4-37-3-54 7Z"/><path class="page-line" d="M130 138v40"/><path class="c-snow" d="M130 138c-16-10-33-11-50-8l-1-4c18-3 36-2 51 7 15-9 33-10 51-7l-1 4c-17-3-34-2-50 8Z"/>
    <path class="c-snow page-turn" d="M130 137c14-13 30-15 46-11l-1 8c-16-3-31-1-45 8Z"/><path class="c-gold" d="m130 149 3.500 7 7.500 1-5.500 5 1.500 8-7-4-7 4 1.500-8-5.500-5 7.500-1Z"/>
    <ellipse class="c-cream paw" cx="78" cy="153" rx="10" ry="12"/><g class="wave-paw"><ellipse class="c-cream paw" cx="182" cy="153" rx="10" ry="12"/></g>${zzz(180, 40)}
  </g>
  <g class="chick-walk"><g class="chick"><path class="chick-leg" d="M262 170v8M272 170v8"/><ellipse class="c-chick" cx="267" cy="157" rx="17" ry="15"/><g class="chick-head"><circle class="c-chick" cx="279" cy="141" r="11"/><circle class="ink" cx="283" cy="139" r="2"/><path class="c-gold beak" d="m289 140 8 3-8 3Z"/></g><path class="chick-wing" d="M256 154q10 11 18 1"/></g></g>
</svg>`;

export const RIGHT_FRIENDS = `<svg viewBox="0 0 420 190" focusable="false">
  <g><g class="sway"><path class="stem" d="M52 142C50 112 38 98 26 88M52 142c0-34 4-52 14-68M52 142c4-24 18-36 32-42"/><path class="c-leaf" d="M26 88c-18 0-22-14-20-24 16 0 24 10 20 24ZM66 74c-14-12-8-28 2-36 12 12 12 26-2 36ZM84 100c4-16 18-20 30-16-4 16-16 22-30 16ZM46 116c-16 4-26-4-28-14 14-4 26 2 28 14Z"/></g><path class="c-pot" d="M30 140h44l-6 38H36Z"/><rect class="c-pot-rim" x="27" y="136" width="50" height="9" rx="3"/></g>
  <g><path class="globe-stand" d="M122 176h34M139 176v-10M112 118a30 30 0 1 0 44 36"/><clipPath id="globe-clip"><circle cx="139" cy="132" r="24"/></clipPath><circle class="c-sky" cx="139" cy="132" r="24"/><g clip-path="url(#globe-clip)"><g class="globe-spin">${range(3, (i) => `<path class="c-leaf" transform="translate(${i * 60} 0)" d="M70 118c10-8 20 0 16 10s-16 6-18 16c-6-8-6-20 2-26ZM104 134c10-4 16 4 12 12s-14 2-12-12Z"/>`)}</g></g></g>
  <g class="actor" id="friend-bunny">
    <path class="c-bunny" d="M240 178c-4-54 18-78 50-78s54 24 50 78Z"/><path class="c-red scarf" d="M256 104c22 12 46 12 68 0l4 12c-24 14-52 14-76 0ZM304 114l18 4-4 34-16-2Z"/>
    <g class="head">
      <g class="ear-l"><path class="c-bunny" d="M262 50C246 12 254-2 264 0s20 24 16 46Z"/><path class="c-pink" d="M265 40c-8-20-6-28-1-28s9 16 8 28Z"/></g><g class="ear-r"><path class="c-bunny" d="M318 50c16-38 8-52-2-50s-20 24-16 46Z"/><path class="c-pink" d="M315 40c8-20 6-28 1-28s-9 16-8 28Z"/></g>
      <ellipse class="c-bunny" cx="290" cy="74" rx="45" ry="36"/>${eyes(272, 308, 73)}<ellipse class="c-pink blush" cx="256" cy="87" rx="7" ry="4"/><ellipse class="c-pink blush" cx="324" cy="87" rx="7" ry="4"/><path class="c-pink" d="M286 81h8l-4 4Z"/><path class="line" d="M290 85q-4 6-9 2M290 85q4 6 9 2"/>
    </g>
    <path class="c-snow notebook" d="m200 176 12-22h70l-6 22Z"/><path class="page-line dark" d="M216 160h52M213 166h50M210 172h48"/>
    <g class="write-paw"><path class="pencil" d="m232 164 22-32"/><ellipse class="c-bunny paw" cx="250" cy="146" rx="11" ry="10"/></g><g class="wave-paw"><ellipse class="c-bunny paw" cx="334" cy="152" rx="11" ry="12"/></g>
    <g class="idea"><circle class="c-gold" cx="222" cy="36" r="13"/><path class="idea-ray" d="M222 14v-7M202 24l-6-4M242 24l6-4M200 42h-7M244 42h7"/><path class="c-pot-rim" d="M216 48h12v7h-12Z"/><circle class="c-gold" cx="240" cy="66" r="4"/></g>${zzz(338, 44)}
  </g>
  <g><circle class="glow" cx="386" cy="146" r="34"/><path class="lantern" d="M374 124a12 12 0 0 1 24 0M368 126h36M370 174h32"/><rect class="lantern-glass" x="370" y="128" width="32" height="44" rx="5"/><path class="flame" d="M386 142c9 11 7 22 0 22s-9-11 0-22Z"/><rect class="lantern-base" x="366" y="170" width="40" height="8" rx="3"/></g>
</svg>`;

const bulbs = ['c-gold', 'c-red', 'c-leaf', 'c-blue'];
const garland = `<path class="wire" d="M0 14Q42 66 85 26T170 18"/>${[[14, 30], [34, 43], [58, 42], [84, 27], [108, 13], [134, 8], [156, 13]].map(([x, y], i) => `<circle class="bulb ${bulbs[i % 4]}" cx="${x}" cy="${y + 7}" r="6" style="animation-delay:${i * 0.45}s"/>`).join('')}`;
const vine = (x, length, delay) => `<g class="vine" style="animation-delay:${delay}s"><path class="stem" d="M${x} 150q8 ${length / 2} 0 ${length}"/>${range(Math.floor(length / 22), (i) => `<ellipse class="c-leaf" cx="${x + (i % 2 ? -7 : 9)}" cy="${166 + i * 22}" rx="9" ry="6" transform="rotate(${i % 2 ? 28 : -28} ${x + (i % 2 ? -7 : 9)} ${166 + i * 22})"/>`)}</g>`;
const spines = (x, y, sizes) => { let at = x; return sizes.map(([w, h, c]) => { const r = `<rect class="${c}" x="${at}" y="${y - h}" width="${w}" height="${h}" rx="2"/><path class="page-line" d="M${at + 3} ${y - h + 9}h${w - 6}"/>`; at += w + 2; return r; }).join(''); };

export const LEFT_TOP = `<svg viewBox="0 0 170 330" preserveAspectRatio="xMidYMin meet">${garland}<g class="hang"><path class="wire" d="M85 34 55 122M85 34l30 88"/>${vine(58, 122, 0)}${vine(86, 160, -2)}${vine(113, 104, -4)}<path class="c-pot" d="M50 120h70l-10 36H60Z"/><rect class="c-pot-rim" x="46" y="116" width="78" height="10" rx="4"/><path class="c-leaf" d="M62 118c-10-20 4-30 14-22 4-16 24-14 24 0 14-4 20 12 8 22Z"/></g></svg>`;

export const LEFT_BOTTOM = `<svg viewBox="0 0 170 430" preserveAspectRatio="xMidYMax meet">
  <path class="c-wood" d="M14 20h142v410H14Z"/><path class="c-wood-dark" d="M24 30h122v112H24ZM24 154h122v124H24ZM24 290h122v130H24Z"/>
  <clipPath id="shelf-clip"><path d="M24 30h122v112H24Z"/></clipPath><g clip-path="url(#shelf-clip)"><g class="peek"><circle class="c-mouse" cx="102" cy="92" r="9"/><circle class="c-mouse" cx="128" cy="92" r="9"/><circle class="c-pink" cx="102" cy="92" r="5"/><circle class="c-pink" cx="128" cy="92" r="5"/><ellipse class="c-mouse" cx="115" cy="108" rx="18" ry="16"/><circle class="ink" cx="109" cy="105" r="2.500"/><circle class="ink" cx="121" cy="105" r="2.500"/><circle class="c-pink" cx="115" cy="111" r="2.500"/></g></g>
  ${spines(28, 142, [[14, 78, 'c-red'], [11, 90, 'c-teal'], [16, 70, 'c-gold'], [18, 32, 'c-blue'], [17, 36, 'c-green'], [16, 30, 'c-pink']])}
  <ellipse class="c-sky bowl" cx="85" cy="232" rx="50" ry="44"/><g class="fish-swim"><g class="fish"><path class="c-orange" d="M68 230c10-14 28-12 36 0-8 12-26 14-36 0Z"/><path class="c-orange fin" d="m70 230-15-11v22Z"/><circle class="ink" cx="95" cy="227" r="2"/></g></g><path class="stem weed" d="M62 268q-7-14 0-26M110 268q7-12 0-22"/>${range(3, (i) => `<circle class="bubble" cx="${104 + i * 5}" cy="236" r="${2 + i}" style="animation-delay:${i * 1.3}s"/>`)}<path class="bowl-rim" d="M54 198h62"/>
  ${spines(28, 420, [[15, 92, 'c-blue'], [13, 80, 'c-pink'], [17, 98, 'c-green']])}<path class="c-pot" d="M92 388h42l-6 32H98Z"/><g class="sway"><path class="c-leaf" d="M100 388c-6-44 2-62 13-62s19 18 13 62Z"/><path class="cactus-spine" d="M107 345v7M118 340v7M112 360v7M120 368v7M106 374v7"/><circle class="c-pink" cx="113" cy="325" r="7"/></g>
</svg>`;

export const RIGHT_TOP = `<svg viewBox="0 0 170 330" preserveAspectRatio="xMidYMin meet">${garland}<g class="balloon"><path class="c-red" d="M85 78c-40 0-54 30-48 56 5 22 28 40 34 54h28c6-14 29-32 34-54 6-26-8-56-48-56Z"/><path class="c-gold" d="M85 78c-16 0-24 26-22 56 2 24 10 40 14 54h16c4-14 12-30 14-54 2-30-6-56-22-56Z"/><path class="c-red" d="M85 78c-6 0-9 26-8 56 1 24 3 40 5 54h6c2-14 4-30 5-54 1-30-2-56-8-56Z"/><path class="wire" d="m72 188 3 30M98 188l-3 30"/><g class="rider"><circle class="c-bear" cx="77" cy="205" r="5"/><circle class="c-bear" cx="93" cy="205" r="5"/><circle class="c-bear" cx="85" cy="212" r="12"/><circle class="ink" cx="81" cy="210" r="1.600"/><circle class="ink" cx="89" cy="210" r="1.600"/><ellipse class="c-cream" cx="85" cy="215" rx="4" ry="3"/></g><path class="c-pot" d="M68 218h34l-4 24H72Z"/></g></svg>`;

const ornaments = [[70, 118], [98, 138], [58, 178], [88, 188], [116, 196], [44, 252], [76, 262], [104, 248], [130, 266], [32, 326], [66, 336], [100, 330], [136, 338]];
export const RIGHT_BOTTOM = `<svg viewBox="0 0 170 430" preserveAspectRatio="xMidYMax meet">
  <g class="sway slow"><rect class="c-wood-dark" x="74" y="340" width="24" height="50"/><path class="c-pine" d="M85 270 14 356h142Z"/><path class="c-pine-mid" d="M85 200 24 288h122Z"/><path class="c-pine" d="M85 136 34 218h102Z"/><path class="c-pine-mid" d="M85 74 46 152h78Z"/><g class="festive-only">${ornaments.map(([x, y], i) => `<circle class="bulb ${['c-red', 'c-gold', 'c-snow', 'c-blue'][i % 4]}" cx="${x}" cy="${y}" r="6" style="animation-delay:${(i * 0.37).toFixed(2)}s"/>`).join('')}<path class="c-gold star" d="m85 48 7 15 16 2-12 11 3 16-14-8-14 8 3-16-12-11 16-2Z"/></g></g>
  <path class="c-pot" d="M54 384h62l-8 46H62Z"/>
  <g class="festive-only"><rect class="c-blue" x="4" y="392" width="46" height="38" rx="3"/><path class="c-gold" d="M23 392h8v38h-8ZM27 392c-16-18-22 0 0 0 22 0 16-18 0 0Z"/></g>
  <g class="owl"><ellipse class="c-owl" cx="142" cy="402" rx="23" ry="28"/><ellipse class="c-cream" cx="142" cy="412" rx="14" ry="16"/><path class="owl-wing" d="M121 396q-3 20 9 28M163 396q3 20-9 28"/><g class="owl-head"><path class="c-owl" d="m122 376 2-14 12 8h12l12-8 2 14c2 14-8 22-20 22s-22-8-20-22Z"/><circle class="c-snow" cx="133" cy="380" r="8"/><circle class="c-snow" cx="151" cy="380" r="8"/><g class="owl-eyes"><circle class="ink" cx="133" cy="380" r="4"/><circle class="ink" cx="151" cy="380" r="4"/></g><path class="c-gold" d="m138 385 4 7 4-7Z"/></g></g>
</svg>`;

export const LEFT_MID = `<svg viewBox="0 0 170 150" preserveAspectRatio="xMidYMid meet"><g class="crane"><path class="c-blue" d="M30 62 92 50 70 84Z"/><path class="c-sky" d="M92 50 62 14l-2 42Z"/><path class="c-blue" d="m92 50 38-20-8 14Z"/></g><g class="crane second"><path class="c-red" d="M56 118 104 108 88 134Z"/><path class="c-pink" d="M104 108 82 82l-2 31Z"/><path class="c-red" d="m104 108 28-16-6 11Z"/></g></svg>`;
export const RIGHT_MID = `<svg viewBox="0 0 170 150" preserveAspectRatio="xMidYMid meet"><g class="cloud"><path class="c-snow" d="M34 112a22 22 0 0 1 4-43 32 32 0 0 1 60-10 25 25 0 0 1 38 22 16 16 0 0 1-4 31Z"/><path class="line" d="M62 88q6 6 12 0M92 88q6 6 12 0M79 95q4 4 8 0"/><ellipse class="c-pink blush" cx="58" cy="97" rx="6" ry="3.500"/><ellipse class="c-pink blush" cx="108" cy="97" rx="6" ry="3.500"/></g></svg>`;

export const DRIFT = range(12, (i) => `<i style="left:${(i * 37) % 96}%;--size:${4 + (i % 4) * 2}px;animation-duration:${13 + (i % 5) * 3}s;animation-delay:${-i * 2.3}s"></i>`);
