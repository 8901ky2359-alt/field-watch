import type { ArtName } from '@/components/Art';
import { day } from './format';
import type { Item } from './kinds';

// 画面に出す文章と、Claude に渡すプロンプトの型。
// 事業データはここに書かず、共有データベースの内容を差し込む。
export type About = Item<'task'> | Item<'decision'> | Item<'question'>;
export type Ctx = { to: string; from: string; memo: string; about?: About; brand: string };
export type Purpose = {
  id: string; art: ArtName; label: string; to: string; inside?: boolean; /** やること等と結び付けない */ free?: boolean;
  /** Claude への依頼内容 */ ask: string;
  text(c: Ctx): string;
};

const topic = (c: Ctx) => c.about?.data.title ?? '';
const due = (c: Ctx) => (c.about?.data.due ? day(c.about.data.due) : '');
const memo = (c: Ctx, or: string) => c.memo.trim() || or;
const who = (c: Ctx, or: string, mark = '様') => { const n = c.to.trim() || or; return /(様|さん|御中|先生)$/.test(n) ? n : /会社|（株）/.test(n) && !/\s/.test(n) ? `${n} 御中` : `${n}${mark}`; };
const me = (c: Ctx) => c.from.trim() || '（名前）';
const outside = (c: Ctx, body: string) => `${who(c, '（お相手の名前）')}\n\nお世話になっております。${c.brand}の${me(c)}です。\n\n${body}\n\nどうぞよろしくお願いいたします。\n\n${c.brand}\n${me(c)}`;

export const PURPOSES: Purpose[] = [
  { id: 'request', art: 'people', label: '仲間にお願いする', to: '', inside: true, ask: '仲間に用件をお願いするLINEの文章',
    text: (c) => `${who(c, '（名前）', 'さん')}、おつかれさまです！\n\n${topic(c) ? `「${topic(c)}」をお願いしたいです。` : memo(c, '（お願いしたいこと）')}${due(c) ? `\n${due(c)}までだと助かります。` : ''}${topic(c) && c.memo.trim() ? `\n\n${c.memo.trim()}` : ''}\n\nむずかしければ教えてください。よろしくお願いします！` },
  { id: 'check', art: 'check', label: '進み具合をたずねる', to: '', inside: true, ask: '仲間に進み具合をやさしくたずねるLINEの文章（責める言い方にしない）',
    text: (c) => `${who(c, '（名前）', 'さん')}、おつかれさまです！\n\n${topic(c) ? `「${topic(c)}」` : 'お願いしている件'}、どんな感じですか？${due(c) ? `\n期限は${due(c)}の予定です。` : ''}${c.memo.trim() ? `\n\n${c.memo.trim()}` : ''}\n\n困っていることがあれば一緒に考えます！` },
  { id: 'report', art: 'chart', label: '進み具合を報告する', to: '', inside: true, ask: '仲間に進み具合を報告するLINEの文章',
    text: (c) => `おつかれさまです！${topic(c) ? `「${topic(c)}」` : ''}の報告です。\n\n${memo(c, `・今の状況：${c.about?.kind === 'task' ? c.about.data.status : '（書く）'}\n・次にやること：（書く）`)}\n\n気になることがあれば教えてください。` },
  { id: 'maker', art: 'craft', label: '木材屋さんに聞く・頼む', to: '（木材屋さんの名前）', ask: '木材屋さんに質問やお願いをする、ていねいなメール',
    text: (c) => outside(c, `${topic(c) ? `「${topic(c)}」の件でご連絡いたしました。\n` : ''}${memo(c, topic(c) ? 'お手すきの際に、ご状況やご都合を教えていただけますでしょうか。' : '（聞きたいこと・お願いしたいこと）')}`) },
  { id: 'meeting', art: 'calendar', label: '打ち合わせをお願いする', to: '', ask: '打ち合わせの日程をお願いする、ていねいなメール',
    text: (c) => outside(c, `${topic(c) ? `「${topic(c)}」について` : ''}お打ち合わせのお時間をいただけますでしょうか。\n30分ほどを予定しております。${c.memo.trim() ? `\n\n${c.memo.trim()}` : ''}\n\n【候補日】\n・◯月◯日（　）◯時〜\n・◯月◯日（　）◯時〜\n・◯月◯日（　）◯時〜\n\nご都合のよい日時をお知らせください。`) },
  { id: 'thanks', art: 'letter', label: 'お礼を伝える', to: '', free: true, ask: '取引先へのお礼のメール',
    text: (c) => outside(c, `このたびは${memo(c, 'ご協力いただき')}、誠にありがとうございました。\n今後とも、よい商品を一緒に作っていければ幸いです。`) },
  { id: 'sales', art: 'hotel', label: 'ホテル・お店に提案する', to: '（ホテル・お店の名前） ご担当者', free: true, ask: 'ホテルや店舗に商品を提案する、短く上品な営業メール。日本語版と英語版の両方',
    text: (c) => `${who(c, 'ご担当者')}\n\nはじめまして。秋田の木材を使った商品を手がける、${c.brand}の${me(c)}と申します。\n\n${memo(c, '秋田杉のブロックを、貴施設のヨガや瞑想の時間、空間づくりにお使いいただけないかと思い、ご連絡いたしました。')}\n\nご興味をお持ちいただけましたら、写真と資料をお送りいたします。\nどうぞよろしくお願いいたします。\n\n${c.brand}\n${me(c)}` },
  { id: 'sns', art: 'phone', label: 'SNSに投稿する', to: '', free: true, ask: 'InstagramとThreadsの投稿文を3案ずつ。最後にハッシュタグも。日本語と英語の両方',
    text: (c) => `${memo(c, '秋田の木を、世界へ。')}\n\nFrom Akita to the World.\n\n#秋田杉 #ヨガブロック #木のある暮らし #AkitaCedar #YogaBlock` },
];

/** 社外向けのときは、社内メモや検討内容を渡さない */
export function prompt(p: Purpose, c: Ctx): string {
  const a = c.about;
  const facts: string[] = [];
  if (a) {
    facts.push(`・用件：${a.data.title}`);
    if (a.data.due) facts.push(`・期限：${day(a.data.due)}`);
    if (p.inside) {
      const d = a.data as unknown as Record<string, string | undefined>;
      facts.push(`・今の状態：${a.data.status}`);
      if (d.assignee) facts.push(`・担当：${d.assignee}`);
      const note = d.note || d.detail || d.body;
      if (note) facts.push(`・メモ：${note.replace(/\n/g, ' ')}`);
    }
  }
  if (c.memo.trim()) facts.push(`・伝えたいこと：${c.memo.trim().replace(/\n/g, ' ')}`);
  return `あなたは、文章づくりが得意なアシスタントです。次の内容で「${p.ask}」を書いてください。

【私たちについて】
${c.brand}は、秋田の木材と職人の技術を世界へ届けるブランドです。第一弾の商品は秋田杉のヨガブロックです。

【送る相手】${p.id === 'sns' ? 'SNSを見る人' : who(c, '（相手の名前）', p.inside ? 'さん' : '様')}
【送る人】${me(c)}

【内容】
${facts.join('\n') || '・（ここに伝えたいことを書く）'}

【お願い】
・やさしく、短く、すぐ送れる形にしてください
・書いていない数字や約束を、作り足さないでください${p.inside ? '' : '\n・原価、見積額、利益配分など、社内の情報は書かないでください'}
・足りない情報があれば、文章の後に質問してください`;
}
