-- BLOCKY 事業管理ポータル (Cloudflare D1 / SQLite)
-- Worker が初回アクセス時に同じ内容を自動作成するため、手動実行は不要です。
-- 旧アプリのテーブル (projects / shots) には触れません。

CREATE TABLE IF NOT EXISTS portal_items (
  id         TEXT PRIMARY KEY,
  kind       TEXT NOT NULL,             -- worker/lib/kinds.js の KINDS を参照
  data       TEXT NOT NULL,             -- 検証済み JSON
  version    INTEGER NOT NULL DEFAULT 1, -- 同時編集の検出用
  deleted    INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  updated_by TEXT NOT NULL DEFAULT ''
);
CREATE INDEX IF NOT EXISTS portal_items_kind ON portal_items(kind, deleted);

CREATE TABLE IF NOT EXISTS portal_history (
  id      INTEGER PRIMARY KEY AUTOINCREMENT,
  item_id TEXT NOT NULL,
  kind    TEXT NOT NULL,
  action  TEXT NOT NULL,                -- create | update | delete | import
  title   TEXT NOT NULL,
  changes TEXT NOT NULL DEFAULT '[]',   -- [{field, from, to}]
  by      TEXT NOT NULL DEFAULT '',
  at      TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS portal_history_item ON portal_history(item_id, id);

CREATE TABLE IF NOT EXISTS portal_auth_failures (
  ip_hash TEXT NOT NULL,
  at      INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS portal_auth_failures_ip ON portal_auth_failures(ip_hash, at);

-- お客さんのアンケート。連絡先を含むので portal_items や更新履歴とは分け、消すときは行ごと消す
CREATE TABLE IF NOT EXISTS portal_survey (
  id     TEXT PRIMARY KEY,              -- 回答する端末が決めた番号（二重送信の防止）
  at     TEXT NOT NULL,
  source TEXT NOT NULL DEFAULT '',
  data   TEXT NOT NULL                  -- 検証済み JSON
);
CREATE INDEX IF NOT EXISTS portal_survey_at ON portal_survey(at);

-- アンケートの答えを Notion へ送った記録。ここに無い答えが、次に送る対象になる
CREATE TABLE IF NOT EXISTS portal_notion (
  id   TEXT PRIMARY KEY,                -- portal_survey.id
  page TEXT NOT NULL DEFAULT '',        -- Notion のページ番号。空は送っている途中
  via  TEXT NOT NULL DEFAULT '',
  at   INTEGER NOT NULL
);
