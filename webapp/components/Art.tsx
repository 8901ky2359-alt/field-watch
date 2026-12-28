// 事業の場面を表す絵。トップの絵（hero.svg）と同じ色で描く。実物の写真ではない。
const C = { g1: '#1d3b2e', g2: '#2f5a47', g3: '#5e8a70', g4: '#a9c2ae', top: '#f0cd9a', front: '#dba465', side: '#b57c42', line: '#a06a34', sun: '#d9713a', cream: '#fffaf0', ink: '#1c2420' };

/** 木のブロック（正面・上・横） */
function Box({ x, y, w, h, d = 22, children }: { x: number; y: number; w: number; h: number; d?: number; children?: React.ReactNode }) {
  const e = d * 0.72;
  return (
    <g>
      <path d={`M${x} ${y}l${d} ${-e}h${w}l${-d} ${e}z`} fill={C.top} />
      <path d={`M${x + w} ${y}l${d} ${-e}v${h}l${-d} ${e}z`} fill={C.side} />
      <path d={`M${x} ${y}h${w}v${h}h${-w}z`} fill={C.front} />
      {children ?? <path d={`M${x + 5} ${y + h * 0.3}q${w * 0.3} ${-h * 0.14} ${w * 0.55} 0t${w * 0.36} 0M${x + 5} ${y + h * 0.55}q${w * 0.25} ${h * 0.12} ${w * 0.5} 0t${w * 0.4} 0M${x + 5} ${y + h * 0.8}q${w * 0.3} ${-h * 0.1} ${w * 0.9} 0`} fill="none" stroke={C.line} strokeOpacity=".5" strokeWidth="1.8" />}
    </g>
  );
}
const Tree = ({ x, y, s = 1, c = C.g2 }: { x: number; y: number; s?: number; c?: string }) => <g transform={`translate(${x} ${y}) scale(${s})`}><path d="M-4 0h8v14h-8z" fill={C.side} /><path d="M0-96l15 30h-8l13 26h-9l15 40h-52l15-40h-9l13-26h-8z" fill={c} /></g>;
const Person = ({ x, y, c, s = 1 }: { x: number; y: number; c: string; s?: number }) => <g transform={`translate(${x} ${y}) scale(${s})`}><circle cy="-46" r="17" fill="#eac39c" /><path d="M-17-48a17 17 0 0134 0c-8-1-13-5-16-10-4 6-10 9-18 10z" fill={C.ink} /><path d="M-32 14c0-26 12-38 32-38s32 12 32 38z" fill={c} /></g>;
const Paper = ({ children }: { children?: React.ReactNode }) => <g><rect x="52" y="34" width="96" height="128" rx="8" fill={C.cream} /><path d="M68 62h44M68 80h64M68 98h64" stroke={C.g4} strokeWidth="6" strokeLinecap="round" />{children}</g>;

const ART = {
  block: ['#dfe9e0', <><rect x="22" y="138" width="156" height="16" rx="8" fill={C.g3} /><Box x={38} y={90} w={102} h={48} /></>],
  engrave: ['#f2e6d3', <><Box x={34} y={76} w={108} h={64}><text x="88" y="117" textAnchor="middle" fontSize="17" fontWeight="700" letterSpacing=".5" fill="#7d4a1a">WELCOME</text></Box><path d="M136 44l28-22 8 10-28 22-12 4z" fill={C.g2} /></>],
  duo: ['#dfe9e0', <><Box x={30} y={106} w={104} h={44} /><Box x={48} y={62} w={104} h={44} /></>],
  living: ['#efe7da', <><path d="M44 40l34 0-8 34h-18z" transform="translate(74 -8)" fill={C.sun} /><path d="M135 66v86M121 152h28" stroke={C.g1} strokeWidth="5" strokeLinecap="round" /><path d="M36 60h12v50h48v14H48v30H36z" fill={C.side} /><path d="M84 124h12v30H84z" fill={C.side} /><rect x="36" y="104" width="62" height="12" rx="4" fill={C.front} /><rect x="42" y="66" width="8" height="38" fill={C.top} /></>],
  art: ['#e9e2d6', <><path d="M50 100h20l-6 54H48zM136 100h18l2 54h-16z" fill={C.side} /><path d="M20 84c10-22 40-14 68-20s72-4 88 12c10 12-4 26-34 28s-60 8-86 4-42-10-36-24z" fill={C.front} /><path d="M20 82c10-22 40-14 68-20s72-4 88 12c10 12-10 18-40 20s-54 8-80 4-42-4-36-16z" fill={C.top} /><path d="M50 82c22-14 74-16 96-6M66 86c18-8 44-10 60-4" fill="none" stroke={C.line} strokeOpacity=".5" strokeWidth="2.5" /></>],
  forest: ['#f3e2c8', <><circle cx="128" cy="66" r="24" fill={C.sun} /><Tree x={40} y={146} s={1.05} c={C.g3} /><Tree x={160} y={146} s={0.95} c={C.g3} /><Tree x={76} y={152} s={1.25} /><Tree x={124} y={154} s={0.95} c={C.g1} /></>],
  craft: ['#f2e6d3', <><path d="M30 104h100v46H30z" fill={C.side} /><ellipse cx="30" cy="127" rx="11" ry="23" fill={C.line} /><ellipse cx="130" cy="127" rx="13" ry="23" fill={C.top} /><ellipse cx="130" cy="127" rx="8" ry="14" fill="none" stroke={C.line} strokeWidth="2.5" /><ellipse cx="130" cy="127" rx="3" ry="6" fill="none" stroke={C.line} strokeWidth="2.5" /><g transform="rotate(-24 100 74)"><path d="M58 66h92v22l-6-6-6 6-6-6-6 6-6-6-6 6-6-6-6 6-6-6-6 6-6-6-6 6-8-6z" fill="#c9d3cd" /><path d="M34 58h30v34H48c-10 0-16-8-14-34z" fill={C.g2} /><rect x="42" y="68" width="12" height="14" rx="6" fill="#f2e6d3" /></g></>],
  ship: ['#dde9ea', <><circle cx="146" cy="52" r="20" fill={C.sun} /><Box x={62} y={84} w={34} h={22} d={8} /><Box x={104} y={84} w={34} h={22} d={8} /><path d="M46 62h14v44H46z" fill={C.cream} /><path d="M24 106h152l-18 38H42z" fill={C.g1} /><path d="M14 146q14-10 28 0t28 0 28 0 28 0 28 0 32 0v14H14z" fill={C.g3} /></>],
  globe: ['#dde9ea', <><circle cx="100" cy="98" r="60" fill="#8fb7b0" /><path d="M58 72c14-18 34-20 40-12s-10 14-6 24-16 18-24 10-16-10-10-22zM112 84c12-12 34-8 42 4s-4 38-20 46-16-12-22-22-8-20 0-28zM78 126c10-4 20 6 16 16s-26-4-16-16z" fill={C.g2} /><path d="M36 124C70 150 140 130 168 60" fill="none" stroke={C.sun} strokeWidth="4" strokeDasharray="2 10" strokeLinecap="round" /><Box x={142} y={42} w={28} h={14} d={8} /></>],
  hotel: ['#e6e4ee', <><rect x="58" y="40" width="84" height="116" rx="4" fill={C.cream} /><path d="M58 40h84v12H58z" fill={C.sun} />{[64, 86, 108].map((y) => [70, 93, 116].map((x) => <rect key={`${x}${y}`} x={x} y={y} width="14" height="13" rx="2" fill={C.g3} />))}<path d="M88 132h24v24H88z" fill={C.g1} /><Tree x={38} y={144} s={0.62} /><Tree x={164} y={144} s={0.62} /></>],
  store: ['#f3e2c8', <><path d="M44 84h112v70H44z" fill={C.cream} /><path d="M36 84l12-34h104l12 34z" fill={C.g2} /><path d="M62 50h19l-6 34H49zM100 50h19l7 34h-26zM138 50h14l12 34h-14z" fill={C.cream} opacity=".85" /><rect x="56" y="98" width="46" height="36" rx="3" fill="#cfe0d6" /><Box x={64} y={118} w={22} h={12} d={7} /><path d="M114 98h28v56h-28z" fill={C.side} /></>],
  phone: ['#f4e0d6', <><rect x="62" y="28" width="76" height="140" rx="13" fill={C.g1} /><rect x="69" y="40" width="62" height="114" rx="5" fill={C.cream} /><rect x="69" y="50" width="62" height="58" fill="#dfe9e0" /><Box x={78} y={78} w={32} h={16} d={9} /><path d="M82 118c5-5 11 0 9 5l-9 9-9-9c-2-5 4-10 9-5z" fill={C.sun} /><path d="M100 122h22M76 143h44" stroke={C.g4} strokeWidth="5" strokeLinecap="round" /></>],
  web: ['#dfe9e0', <><rect x="34" y="42" width="132" height="90" rx="8" fill={C.g1} /><rect x="41" y="49" width="118" height="76" rx="3" fill={C.cream} /><Box x={52} y={82} w={34} h={20} d={11} /><path d="M112 68h36M112 82h28" stroke={C.g4} strokeWidth="6" strokeLinecap="round" /><rect x="112" y="96" width="36" height="16" rx="8" fill={C.sun} /><path d="M20 136h160l-8 14H28z" fill={C.g3} /></>],
  talk: ['#e8efea', <><path d="M40 36h78a14 14 0 0114 14v36a14 14 0 01-14 14H70l-20 18v-18H40a14 14 0 01-14-14V50a14 14 0 0114-14z" fill={C.g2} /><path d="M92 82h66a14 14 0 0114 14v30a14 14 0 01-14 14h-6v18l-20-18H92a14 14 0 01-14-14V96a14 14 0 0114-14z" fill={C.top} />{[106, 125, 144].map((x) => <circle key={x} cx={x} cy="111" r="5" fill={C.side} />)}</>],
  question: ['#f5ebde', <><path d="M52 34h96a16 16 0 0116 16v62a16 16 0 01-16 16h-30l-24 26v-26H52a16 16 0 01-16-16V50a16 16 0 0116-16z" fill={C.g2} /><path d="M84 68c0-22 34-22 34 0 0 14-17 13-17 26" fill="none" stroke={C.cream} strokeWidth="10" strokeLinecap="round" /><circle cx="101" cy="110" r="6" fill={C.cream} /></>],
  camera: ['#e6e4ee', <><path d="M76 52h44l8 16H68z" fill={C.g2} /><rect x="34" y="66" width="132" height="84" rx="12" fill={C.g1} /><circle cx="100" cy="108" r="32" fill={C.top} /><circle cx="100" cy="108" r="23" fill="#5b7f92" /><circle cx="92" cy="100" r="7" fill={C.cream} opacity=".8" /><rect x="142" y="78" width="14" height="10" rx="3" fill={C.sun} /></>],
  box: ['#f2e6d3', <><path d="M46 84l54 20v62l-54-22z" fill={C.front} /><path d="M154 84l-54 20v62l54-22z" fill={C.side} /><path d="M46 84l54-20 54 20-54 20z" fill="#8d5c2c" /><path d="M46 84l-18-16 54-20 18 16zM154 84l18-16-54-20-18 16z" fill={C.top} /><path d="M112 130l28-11v12l-28 11z" fill={C.cream} /></>],
  truck: ['#dde9ea', <><rect x="22" y="62" width="94" height="70" rx="6" fill={C.g2} /><Box x={46} y={92} w={36} h={20} d={11} /><path d="M120 82h30l24 26v24h-54z" fill={C.sun} /><path d="M130 90h16l14 17h-30z" fill={C.cream} /><path d="M16 134h166" stroke={C.g1} strokeWidth="5" strokeLinecap="round" />{[54, 146].map((x) => <g key={x}><circle cx={x} cy="136" r="16" fill={C.ink} /><circle cx={x} cy="136" r="7" fill={C.cream} /></g>)}</>],
  contract: ['#e8efea', <><Paper><circle cx="124" cy="136" r="12" fill="none" stroke={C.sun} strokeWidth="4" /></Paper><path d="M150 72l14 8-36 60-16 8 2-18z" fill={C.g1} /><path d="M70 134q10-14 16 0t16-2" fill="none" stroke={C.ink} strokeWidth="3.5" strokeLinecap="round" /></>],
  check: ['#dfe9e0', <><rect x="50" y="36" width="100" height="126" rx="10" fill={C.side} /><rect x="60" y="48" width="80" height="104" rx="4" fill={C.cream} /><rect x="80" y="28" width="40" height="18" rx="6" fill={C.g1} />{[74, 100, 126].map((y, i) => <g key={y}><path d={`M70 ${y}l6 6 10-12`} fill="none" stroke={i < 2 ? C.g3 : '#d3dad4'} strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" /><path d={`M98 ${y}h30`} stroke={C.g4} strokeWidth="6" strokeLinecap="round" /></g>)}</>],
  money: ['#f5ebde', <>{[[52, 3], [96, 5], [140, 7]].map(([x, n]) => Array.from({ length: n }, (_, i) => <g key={`${x}${i}`}><rect x={x - 20} y={142 - i * 14} width="40" height="13" rx="6" fill={i % 2 ? '#e0a94a' : '#efc26a'} /></g>))}<path d="M40 86L84 60 104 66 148 28M130 28h18v18" fill="none" stroke={C.g2} strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" /></>],
  pie: ['#e8efea', <><circle cx="100" cy="100" r="58" fill={C.g2} /><path d="M100 100V42a58 58 0 0150 87z" fill={C.front} /><path d="M100 100l50 29a58 58 0 01-50 29z" fill={C.sun} /><circle cx="100" cy="100" r="22" fill="#e8efea" /></>],
  chart: ['#dfe9e0', <><path d="M34 40v116h136" fill="none" stroke={C.g1} strokeWidth="5" strokeLinecap="round" /><rect x="50" y="116" width="22" height="36" rx="3" fill={C.g4} /><rect x="82" y="94" width="22" height="58" rx="3" fill={C.g3} /><rect x="114" y="70" width="22" height="82" rx="3" fill={C.g2} /><rect x="146" y="44" width="22" height="108" rx="3" fill={C.sun} /></>],
  calendar: ['#f4e0d6', <><rect x="42" y="44" width="116" height="112" rx="12" fill={C.cream} /><path d="M42 74V56a12 12 0 0112-12h92a12 12 0 0112 12v18z" fill={C.g2} /><path d="M70 34v20M130 34v20" stroke={C.g1} strokeWidth="8" strokeLinecap="round" />{[92, 114, 136].map((y, r) => [62, 88, 114, 138].map((x, c) => <circle key={`${x}${y}`} cx={x} cy={y} r={r === 1 && c === 2 ? 11 : 6} fill={r === 1 && c === 2 ? C.sun : C.g4} />))}</>],
  measure: ['#e8efea', <><Box x={46} y={78} w={86} h={44} /><path d="M46 142h86M46 134v16M132 134v16M30 78v44M22 78h16M22 122h16" stroke={C.g1} strokeWidth="4" strokeLinecap="round" /></>],
  shield: ['#dfe9e0', <><path d="M100 30l54 18v40c0 36-24 60-54 74-30-14-54-38-54-74V48z" fill={C.g2} /><path d="M74 94l18 18 36-38" fill="none" stroke={C.cream} strokeWidth="11" strokeLinecap="round" strokeLinejoin="round" /></>],
  brand: ['#f5ebde', <><circle cx="88" cy="106" r="52" fill={C.g1} /><Box x={62} y={102} w={42} h={22} d={14} /><path d="M142 34l18 12-32 56-18 10 1-21z" fill={C.sun} /><path d="M111 91l17 11-18 10z" fill={C.top} /></>],
  yoga: ['#f3e2c8', <><circle cx="100" cy="84" r="56" fill="#efc795" /><rect x="22" y="146" width="156" height="12" rx="6" fill={C.g3} /><circle cx="100" cy="58" r="15" fill="#eac39c" /><path d="M85 56a15 15 0 0130 0c-9-1-13-4-15-8-3 5-8 7-15 8z" fill={C.ink} /><path d="M82 78h36l6 46H76z" fill={C.g2} /><path d="M84 82l-28 46M116 82l28 46" stroke="#eac39c" strokeWidth="9" strokeLinecap="round" /><path d="M50 146c4-20 26-24 50-22 24-2 46 2 50 22z" fill={C.g1} /></>],
  house: ['#dde9ea', <><path d="M40 98l60-52 60 52z" fill={C.side} /><path d="M54 92h92v62H54z" fill={C.cream} /><path d="M66 104h40v32H66z" fill="#8fb7b0" /><path d="M86 104v32M66 120h40" stroke={C.cream} strokeWidth="4" /><path d="M118 108h18v46h-18z" fill={C.front} /></>],
  people: ['#dfe9e0', <><Person x={66} y={132} c={C.g2} /><Person x={134} y={132} c={C.sun} /><path d="M20 146h160v10H20z" fill={C.front} /></>],
  goal: ['#f3e2c8', <><circle cx="52" cy="62" r="17" fill={C.sun} /><path d="M14 156l54-76 24 26 26-46 68 96z" fill={C.g3} /><path d="M118 60l26 37-17-6-12 9-11-15z" fill={C.cream} /><path d="M118 62V26" stroke={C.g1} strokeWidth="5" strokeLinecap="round" /><path d="M120 26l32 10-32 11z" fill={C.sun} /></>],
  idea: ['#f5ebde', <><path d="M100 32c28 0 46 20 46 44 0 20-14 28-20 44H74c-6-16-20-24-20-44 0-24 18-44 46-44z" fill="#efc26a" /><path d="M86 118V88l14 10 14-10v30" fill="none" stroke={C.side} strokeWidth="5" strokeLinejoin="round" /><path d="M76 126h48M80 140h40M88 154h24" stroke={C.g1} strokeWidth="8" strokeLinecap="round" /></>],
  letter: ['#e8efea', <><rect x="32" y="56" width="136" height="92" rx="10" fill={C.cream} /><path d="M34 62l66 50 66-50" fill="none" stroke={C.g2} strokeWidth="7" strokeLinejoin="round" /><circle cx="152" cy="54" r="16" fill={C.sun} /><path d="M152 62c-9-6-10-14-4-15 2 0 4 2 4 3 0-1 2-3 4-3 6 1 5 9-4 15z" fill={C.cream} /></>],
  book: ['#f5ebde', <><path d="M100 58c-18-14-44-16-70-10v92c26-6 52-4 70 10 18-14 44-16 70-10V48c-26-6-52-4-70 10z" fill={C.g2} /><path d="M100 62c-16-11-38-13-60-9v76c22-4 44-2 60 9 16-11 38-13 60-9V53c-22-4-44-2-60 9z" fill={C.cream} /><path d="M100 62v76M52 72h34M52 88h34M114 72h34M114 88h34" stroke={C.g4} strokeWidth="5" strokeLinecap="round" /></>],
} satisfies Record<string, [string, React.ReactNode]>;
export type ArtName = keyof typeof ART;

// 上から順に、最初に当てはまったものを使う
const RULES: [RegExp, ArtName][] = [
  [/ORIGINAL|試作/i, 'block'], [/SIGNATURE|刻印|オーダー/i, 'engrave'], [/DUO|セット/i, 'duo'], [/LIVING|小型家具/i, 'living'],
  [/カタログ|議事録|ストーリー|説明文|記録/, 'book'], [/写真|撮影/, 'camera'], [/梱包|パッケージ/, 'box'], [/輸送|配送|物流|納期/, 'truck'],
  [/届け|海外.*(市場|販売|コンテンツ|法人)|GLOBAL|国・地域/i, 'globe'], [/代理店/, 'ship'],
  [/ホテル|法人への|営業/, 'hotel'], [/インフルエンサー|SNS|Instagram/i, 'phone'], [/サイト|EC|チャネル/i, 'web'],
  [/テスト販売|店舗|COLLECTION(?!$)|が確認して売る/, 'store'],
  [/支払|単価|価格|費用|経費|精算|受取/, 'money'], [/分配|配分|積立|割合/, 'pie'], [/分析|実績|売上|モデル|シミュ|試算/, 'chart'],
  [/権利|契約|条件|法人化|撤退|商標|委託|持ち主/, 'contract'], [/日程|期間|期限/, 'calendar'], [/目標|1億円|ロードマップ/, 'goal'],
  [/安全|耐荷重|責任|品質/, 'shield'], [/サイズ|重量|仕様/, 'measure'], [/ロゴ|ブランド|ラインナップ/, 'brand'],
  [/役割|担当|共同|メンバー|チーム/, 'people'], [/打ち合わせ|話/, 'talk'],
  [/木材屋|職人|製造|加工/, 'craft'], [/ART|作品|家具|芸術/i, 'art'],
  [/デザイナー/, 'living'], [/建築/, 'house'], [/個人|ヨガ|ウェルネス/, 'yoga'], [/法人/, 'hotel'],
  [/木材|森|秋田/, 'forest'], [/見積|回答|確認/, 'check'], [/PRODUCT|ブロック|商品/i, 'block'], [/方針|目指す/, 'idea'], [/質問|ますか/, 'question'],
];
export function artFor(text: string, or: ArtName = 'check'): ArtName {
  return RULES.find(([re]) => re.test(text))?.[1] ?? or;
}

/** 小さな絵（正方形） */
export const Thumb = ({ name, className = 'h-12 w-12 rounded-xl' }: { name: ArtName; className?: string }) => (
  <svg viewBox="8 8 184 184" aria-hidden="true" className={`shrink-0 ${className}`} style={{ background: ART[name][0] }}>{ART[name][1]}</svg>
);

/** 横長の絵。後ろに山並みを置く */
export const Scene = ({ name, className = 'aspect-[2/1] max-h-[230px] w-full', label }: { name: ArtName; className?: string; label?: string }) => (
  <svg viewBox="0 0 400 200" preserveAspectRatio="xMidYMid slice" role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true} className={`block ${className}`} style={{ background: ART[name][0] }}>
    <path d="M0 150L60 104 110 132 170 92 240 134 310 98 400 140V200H0z" fill={C.g4} opacity=".35" />
    <path d="M0 166q100-22 200-8t200-4v46H0z" fill={C.g3} opacity=".28" />
    <g transform="translate(100 4)">{ART[name][1]}</g>
  </svg>
);
export const ART_NAMES = Object.keys(ART) as ArtName[];
