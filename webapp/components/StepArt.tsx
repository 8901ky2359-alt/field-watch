// ロードマップの各ステップのイラスト。題名の言葉から選ぶので、題名を直しても近い絵になる。
const RULES: [RegExp, string][] = [
  [/試作/, 'prototype'], [/概算|見積/, 'estimate'], [/ページ|アンケート/, 'page'], [/探す/, 'find'], [/打ち合わせ/, 'meeting'], [/安全/, 'safety'], [/役割|分け方|名前/, 'roles'], [/値段|種類/, 'price'], [/予約/, 'reserve'],
  [/届いた|確認/, 'check'], [/発注|作る/, 'order'], [/箱|送り|返品/, 'shipping'], [/支払/, 'payment'], [/次の商品|ボール|炭/, 'balls'], [/毎月|広げ/, 'monthly'], [/家具|作品/, 'furniture'], [/販売|売る|スタート/, 'start'],
];
// eslint-disable-next-line @next/next/no-img-element
export const StepArt = ({ title, className = '' }: { title: string; className?: string }) => <img src={`/img/flow/${RULES.find(([re]) => re.test(title))?.[1] ?? 'block'}.svg`} alt="" width={240} height={170} className={`object-cover ${className}`} />;
