// 完成イメージ。試作品の写真から取った木目と、室内を撮影した光（Poly Haven、CC0）を使った3DCGで、実物の写真ではない。
// 花は Khronos glTF Sample Assets の GlassVaseFlowers（CC0）。block-* は、選ぶ画面で使うので前のまま。
export const PHOTOS = {
  hero: '杉のブロック', original: '杉のヨガブロック', signature: 'WELCOMEと刻印した杉のブロック', plain: '刻印する前の杉のブロック', duo: '2つ重ねた杉のブロック', living: '木のスツールと、重ねたブロック', art: '一枚板のテーブル',
  grain: '杉の木目', box: '箱に入った杉のブロック', yoga: '朝の光が入る部屋と、ヨガマットの上のブロック', hotel: 'WELCOMEと刻んだブロックと、花びんを置いたテーブル', studio: 'ヨガマットの上に並べたブロック', craft: '工房の作業台で削られる杉', balls: 'お風呂に浮かべる杉のボール', charcoal: '皿にのせた丸い炭', 'block-rings': '秋田杉の年輪のブロック', 'block-hinoki': '檜のブロック', 'block-clt': '板を縦横に重ねたブロック',
} as const;
export type PhotoName = keyof typeof PHOTOS;
const RULES: [RegExp, PhotoName][] = [
  [/年輪ブロック/, 'block-rings'], [/檜ブロック/, 'block-hinoki'], [/CLTブロック/, 'block-clt'], [/炭/, 'charcoal'], [/ボール|お風呂/, 'balls'], [/刻印|SIGNATURE|名入れ/i, 'signature'], [/スタジオ/, 'studio'], [/ホテル|空間|ロビー/, 'hotel'], [/DUO|セット/i, 'duo'], [/LIVING|小型家具/i, 'living'],
  [/職人|工房|つくる|作る|木材屋/, 'craft'], [/箱|届|贈|送/, 'box'], [/家具|作品|ART|一枚板/i, 'art'], [/ヨガ|朝|暮らし|使う/, 'yoga'], [/杉|木目|素材/, 'grain'],
];
export const photoFor = (text: string, or: PhotoName = 'original') => RULES.find(([re]) => re.test(text))?.[1] ?? or;

export const Photo = ({ name, className = '', eager }: { name: PhotoName; className?: string; eager?: boolean }) => (
  // eslint-disable-next-line @next/next/no-img-element
  <img src={`/img/${name}.webp`} alt={PHOTOS[name]} loading={eager ? 'eager' : 'lazy'} decoding="async" className={`object-cover ${className}`} />
);
