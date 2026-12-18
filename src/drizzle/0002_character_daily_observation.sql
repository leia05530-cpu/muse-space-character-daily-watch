DROP TABLE IF EXISTS entry_details;
--> statement-breakpoint
DROP TABLE IF EXISTS entries;
--> statement-breakpoint
CREATE TABLE profile (
  id INTEGER PRIMARY KEY,
  user_name TEXT NOT NULL DEFAULT '',
  char_name TEXT NOT NULL DEFAULT '小暖',
  personality TEXT NOT NULL DEFAULT '元气',
  fav_food TEXT NOT NULL DEFAULT '咖喱饭',
  fav_hobby TEXT NOT NULL DEFAULT '打游戏',
  color TEXT NOT NULL DEFAULT '#ff7a9e',
  onboarded INTEGER NOT NULL DEFAULT 0,
  affection INTEGER NOT NULL DEFAULT 12,
  poke_count INTEGER NOT NULL DEFAULT 0,
  mood INTEGER NOT NULL DEFAULT 72,
  energy INTEGER NOT NULL DEFAULT 68,
  fullness INTEGER NOT NULL DEFAULT 60,
  last_line TEXT NOT NULL DEFAULT '',
  updated_at INTEGER NOT NULL
);
--> statement-breakpoint
CREATE TABLE activities (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  day TEXT NOT NULL,
  time_label TEXT NOT NULL,
  title TEXT NOT NULL,
  detail TEXT NOT NULL,
  place TEXT NOT NULL,
  mood TEXT NOT NULL,
  icon TEXT NOT NULL,
  is_example INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL
);
--> statement-breakpoint
CREATE TABLE schedule_items (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  start_time TEXT NOT NULL,
  title TEXT NOT NULL,
  place TEXT NOT NULL,
  icon TEXT NOT NULL,
  sort INTEGER NOT NULL DEFAULT 0,
  is_example INTEGER NOT NULL DEFAULT 0
);
--> statement-breakpoint
CREATE TABLE diary (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  day TEXT NOT NULL,
  author TEXT NOT NULL,
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  mood TEXT NOT NULL DEFAULT '',
  is_example INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL
);
