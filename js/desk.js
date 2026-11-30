// The clickable office desk. Things appear on it as you buy them (groups with data-need).

export const DESK_SVG = `<svg viewBox="0 0 320 230" xmlns="http://www.w3.org/2000/svg" aria-label="Office desk">
  <rect class="wall" x="0" y="0" width="320" height="230"/>
  <!-- window -->
  <rect x="34" y="14" width="252" height="104" rx="3" fill="#0d1220"/>
  <rect class="sky" x="40" y="20" width="240" height="92"/>
  <rect class="sky2" x="40" y="70" width="240" height="42" opacity=".6"/>
  <g class="stars" fill="#fff"><circle cx="62" cy="32" r="1"/><circle cx="98" cy="44" r=".8"/><circle cx="140" cy="28" r="1.1"/><circle cx="182" cy="40" r=".8"/><circle cx="226" cy="30" r="1"/><circle cx="262" cy="46" r=".9"/><circle cx="118" cy="58" r=".7"/><circle cx="246" cy="60" r=".7"/>
    <circle cx="250" cy="36" r="8" fill="#f4f1d0"/><circle cx="254" cy="33" r="7" class="sky"/></g>
  <g class="sun"><circle cx="246" cy="38" r="10" fill="#ffd66b"/></g>
  <g fill="#1d2538" opacity=".95"><rect x="40" y="78" width="26" height="34"/><rect x="70" y="64" width="20" height="48"/><rect x="94" y="84" width="30" height="28"/><rect x="128" y="58" width="16" height="54"/><rect x="148" y="74" width="28" height="38"/><rect x="180" y="66" width="22" height="46"/><rect x="206" y="86" width="30" height="26"/><rect x="240" y="72" width="18" height="40"/><rect x="262" y="82" width="18" height="30"/></g>
  <g fill="#ffd66b" opacity=".75"><rect x="74" y="70" width="3" height="3"/><rect x="82" y="80" width="3" height="3"/><rect x="132" y="66" width="3" height="3"/><rect x="132" y="80" width="3" height="3"/><rect x="186" y="74" width="3" height="3"/><rect x="194" y="90" width="3" height="3"/><rect x="244" y="80" width="3" height="3"/></g>
  <rect x="34" y="112" width="252" height="6" fill="#3a4560"/>
  <line x1="160" y1="20" x2="160" y2="112" stroke="#0d1220" stroke-width="3"/>
  <!-- background furniture that appears with purchases -->
  <g data-need="server"><rect x="290" y="70" width="24" height="86" rx="2" fill="#2b3245"/><g fill="#7fc8a0"><circle cx="296" cy="80" r="1.5"/><circle cx="296" cy="92" r="1.5"/><circle cx="296" cy="104" r="1.5"/><circle cx="296" cy="116" r="1.5"/></g><g fill="#f2c94c"><circle cx="302" cy="80" r="1.5"/><circle cx="302" cy="104" r="1.5"/></g></g>
  <g data-need="printer"><rect x="4" y="120" width="40" height="30" rx="3" fill="#cfd5df"/><rect x="10" y="114" width="28" height="8" fill="#fff"/><rect x="8" y="136" width="32" height="4" fill="#8a93a5"/></g>
  <g data-need="sat"><circle cx="70" cy="34" r="3" fill="#c9d4ea"/><rect x="60" y="33" width="8" height="2" fill="#8fb3ff"/><rect x="72" y="33" width="8" height="2" fill="#8fb3ff"/></g>
  <g data-need="orbit"><ellipse cx="120" cy="40" rx="10" ry="3" fill="none" stroke="#8fb3ff" stroke-width="1.2"/><circle cx="120" cy="40" r="3" fill="#c9d4ea"/></g>
  <!-- desk -->
  <rect class="desk" x="0" y="156" width="320" height="16"/>
  <rect class="deskd" x="0" y="172" width="320" height="58"/>
  <rect class="desk" x="14" y="182" width="90" height="40" rx="2" opacity=".5"/>
  <circle cx="59" cy="202" r="2.5" fill="#d9c3a5"/>
  <!-- monitor -->
  <rect x="118" y="92" width="92" height="60" rx="4" fill="#202634"/>
  <rect class="screen" x="123" y="97" width="82" height="50" rx="2"/>
  <g class="bars" fill="#7fc8a0"></g>
  <rect x="156" y="152" width="16" height="5" fill="#202634"/>
  <rect x="140" y="157" width="48" height="3" rx="1" fill="#202634"/>
  <!-- keyboard -->
  <rect x="128" y="162" width="72" height="6" rx="1.5" fill="#cfd5df"/>
  <!-- mug -->
  <g><rect x="222" y="138" width="16" height="18" rx="2" fill="#e8e1d5"/><path d="M238 142 h4 a4 4 0 0 1 0 9 h-4" fill="none" stroke="#e8e1d5" stroke-width="2.5"/>
    <path class="steam" d="M226 134 q3 -5 0 -9 M232 134 q3 -5 0 -9" stroke="#cfd5df" stroke-width="1.3" fill="none" opacity=".6"/></g>
  <!-- plant -->
  <g><rect x="270" y="138" width="18" height="18" rx="2" fill="#a86a4a"/><path d="M279 138 q-12 -14 -6 -26 q6 8 6 26 q2 -18 12 -22 q2 12 -12 22" fill="#5f9e6b"/></g>
  <!-- coffee machine -->
  <g data-need="coffee"><rect x="244" y="116" width="22" height="40" rx="3" fill="#3b3f4a"/><rect x="248" y="122" width="14" height="8" rx="1" fill="#8fb3ff" opacity=".7"/><rect x="250" y="140" width="10" height="10" fill="#1b1e25"/></g>
  <!-- paper stacks -->
  <g data-need="macro"><rect x="88" y="146" width="22" height="10" fill="#f1f1f1"/><rect x="90" y="142" width="22" height="4" fill="#fff"/><rect x="87" y="138" width="22" height="4" fill="#f1f1f1"/></g>
  <!-- phone -->
  <g data-need="callc"><rect x="204" y="146" width="16" height="10" rx="2" fill="#2b3245"/><rect x="202" y="142" width="20" height="5" rx="2.5" fill="#2b3245"/></g>
  <!-- intern bot -->
  <g data-need="intern"><rect x="62" y="140" width="16" height="14" rx="4" fill="#b8c2d6"/><circle cx="67" cy="147" r="1.6" fill="#182032"/><circle cx="73" cy="147" r="1.6" fill="#182032"/><line x1="70" y1="140" x2="70" y2="135" stroke="#b8c2d6" stroke-width="1.5"/><circle cx="70" cy="134" r="1.6" fill="#f2c94c"/></g>
  <!-- spare mop -->
  <g data-need="mop"><line x1="20" y1="100" x2="30" y2="156" stroke="#a37b52" stroke-width="2.5"/><path d="M24 152 l14 4 l-4 4 h-14 z" fill="#d9d9d9"/></g>
  <!-- Unit 7, the cleaning robot (you) -->
  <g class="you">
    <ellipse cx="60" cy="156" rx="22" ry="3" fill="#000" opacity=".25"/>
    <rect x="40" y="118" width="40" height="36" rx="10" fill="#90a4c8"/>
    <rect x="45" y="124" width="30" height="16" rx="6" fill="#182032"/>
    <rect class="eye" x="51" y="129" width="5" height="6" rx="2" fill="#7fe0ff"/>
    <rect class="eye" x="64" y="129" width="5" height="6" rx="2" fill="#7fe0ff"/>
    <text x="60" y="151" font-size="7" text-anchor="middle" fill="#182032" font-family="monospace">U-7</text>
  </g>
</svg><div class="deskhint">Click to tidy</div>`;

let shown = '';
export function updateDesk(el, S, buildings) {
  const owned = buildings.filter(b => S.b[b.id] > 0).map(b => b.id + Math.floor(Math.log2(1 + S.b[b.id]))).join(',');
  if (owned !== shown) {
    shown = owned;
    el.querySelectorAll('[data-need]').forEach(g => { g.style.display = S.b[g.dataset.need] > 0 ? '' : 'none'; });
    // monitor bar chart: one bar per building type owned
    const bars = el.querySelector('.bars');
    const list = buildings.filter(b => S.b[b.id] > 0);
    const w = Math.max(3, Math.min(10, 74 / Math.max(1, list.length) - 2));
    bars.innerHTML = list.map((b, i) => {
      const h = 6 + Math.min(38, Math.log2(1 + S.b[b.id]) * 5);
      return `<rect x="${127 + i * (w + 2)}" y="${143 - h}" width="${w}" height="${h}"/>`;
    }).join('');
  }
  el.querySelector('.deskhint').style.display = S.st.clicks > 30 ? 'none' : '';
}
export function resetDesk() { shown = '-'; }
