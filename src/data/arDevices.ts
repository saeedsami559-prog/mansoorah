/** Simple drawings of devices for the AR preview. Each is a self-contained SVG so it can also be drawn onto a canvas. */
export interface ArDevice {
  id: string;
  slug: string;
  /** Size on screen at 100% (px). */
  w: number;
  h: number;
  svg: string;
}

const wrap = (w: number, h: number, body: string) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}">${body}</svg>`;

export const AR_DEVICES: ArDevice[] = [
  {
    id: 'doorbell',
    slug: 'video-doorbell',
    w: 70,
    h: 150,
    svg: wrap(
      70,
      150,
      `<rect x="3" y="3" width="64" height="144" rx="30" fill="#1b2433" stroke="#0b1220" stroke-width="3"/>
       <circle cx="35" cy="42" r="20" fill="#0b1220"/><circle cx="35" cy="42" r="11" fill="#22406e"/><circle cx="31" cy="38" r="4" fill="#8fb3ff"/>
       <circle cx="35" cy="106" r="20" fill="none" stroke="#5fb3ff" stroke-width="4"/><circle cx="35" cy="106" r="12" fill="#2a3446"/>`,
    ),
  },
  {
    id: 'lock',
    slug: 'smart-door-lock',
    w: 80,
    h: 190,
    svg: wrap(
      80,
      190,
      `<rect x="4" y="4" width="72" height="182" rx="14" fill="#20242c" stroke="#0e1116" stroke-width="3"/>
       <rect x="14" y="18" width="52" height="80" rx="8" fill="#0e1116"/>
       ${[0, 1, 2]
         .flatMap((r) => [0, 1, 2].map((c) => `<circle cx="${26 + c * 14}" cy="${34 + r * 22}" r="5" fill="#7fc4ff"/>`))
         .join('')}
       <rect x="12" y="118" width="56" height="16" rx="8" fill="#c9ccd3"/><rect x="58" y="114" width="10" height="24" rx="4" fill="#a9adb6"/>
       <circle cx="40" cy="160" r="9" fill="#0e1116" stroke="#4b5260" stroke-width="2"/>`,
    ),
  },
  {
    id: 'camera',
    slug: 'security-cameras',
    w: 170,
    h: 110,
    svg: wrap(
      170,
      110,
      `<rect x="6" y="8" width="26" height="70" rx="6" fill="#e9edf3" stroke="#aab3c2" stroke-width="2"/>
       <rect x="26" y="34" width="34" height="14" fill="#cfd6e1"/>
       <rect x="52" y="20" width="110" height="52" rx="22" fill="#f6f8fb" stroke="#aab3c2" stroke-width="2"/>
       <rect x="140" y="26" width="22" height="40" rx="14" fill="#1b2433"/><circle cx="150" cy="46" r="10" fill="#22406e"/><circle cx="147" cy="43" r="3" fill="#8fb3ff"/>
       <circle cx="70" cy="46" r="4" fill="#e04646"/>`,
    ),
  },
  {
    id: 'ac',
    slug: 'smart-ac-controller',
    w: 110,
    h: 110,
    svg: wrap(
      110,
      110,
      `<rect x="4" y="4" width="102" height="102" rx="22" fill="#f7f8fb" stroke="#c4ccd8" stroke-width="3"/>
       <circle cx="55" cy="50" r="30" fill="#0f1a2e"/><text x="55" y="60" font-family="Arial" font-size="26" font-weight="700" text-anchor="middle" fill="#7fc4ff">24°</text>
       <circle cx="34" cy="92" r="4" fill="#9aa6b8"/><circle cx="55" cy="92" r="4" fill="#1C5AA6"/><circle cx="76" cy="92" r="4" fill="#9aa6b8"/>`,
    ),
  },
  {
    id: 'router',
    slug: 'wifi-network',
    w: 180,
    h: 120,
    svg: wrap(
      180,
      120,
      `<rect x="30" y="4" width="8" height="62" rx="4" fill="#2a3240"/><rect x="142" y="4" width="8" height="62" rx="4" fill="#2a3240"/>
       <rect x="8" y="62" width="164" height="48" rx="14" fill="#1b2433" stroke="#0b1220" stroke-width="3"/>
       ${[0, 1, 2, 3, 4].map((i) => `<circle cx="${50 + i * 20}" cy="86" r="4" fill="${i < 4 ? '#3fd28b' : '#f2b84b'}"/>`).join('')}`,
    ),
  },
  {
    id: 'switch',
    slug: 'smart-lighting',
    w: 110,
    h: 110,
    svg: wrap(
      110,
      110,
      `<rect x="4" y="4" width="102" height="102" rx="14" fill="#fbfbfd" stroke="#c4ccd8" stroke-width="3"/>
       <rect x="18" y="18" width="34" height="74" rx="8" fill="#eef1f6" stroke="#d3d9e3"/><rect x="58" y="18" width="34" height="74" rx="8" fill="#eef1f6" stroke="#d3d9e3"/>
       <rect x="30" y="30" width="10" height="3" rx="1.5" fill="#1C5AA6"/><rect x="70" y="30" width="10" height="3" rx="1.5" fill="#9aa6b8"/>`,
    ),
  },
];

export const svgUrl = (svg: string) => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
