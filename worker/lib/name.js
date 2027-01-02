// 使わなくなった前の名前を、読み出すときに外す。保存してある元の文字は消さないので、この処理をやめれば元に戻る。
// 写真の置き場所（blocky/…）は小文字なので、変わらない。
const clean = (s) => s
  .replace(/(?:BLOCKY|Blocky)[（(]ブロッキー[）)]/g, 'BLOCKY')
  .replace(/(?:BLOCKY|Blocky|ブロッキー)(?:[ 　]+|(?=】))/g, '')
  .replace(/BLOCKY|Blocky|ブロッキー/g, 'このブランド');

export function dropName(v) {
  if (typeof v === 'string') return clean(v) || v;
  if (Array.isArray(v)) return v.map(dropName);
  return v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, dropName(x)])) : v;
}
