import { integer, sqliteTable, text } from "drizzle-orm/sqlite-core";

export const profile = sqliteTable("profile", {
  id: integer("id").primaryKey(),
  userName: text("user_name").notNull().default(""),
  charName: text("char_name").notNull().default("小暖"),
  personality: text("personality").notNull().default("元气"),
  favFood: text("fav_food").notNull().default("咖喱饭"),
  favHobby: text("fav_hobby").notNull().default("打游戏"),
  color: text("color").notNull().default("#ff7a9e"),
  onboarded: integer("onboarded").notNull().default(0),
  affection: integer("affection").notNull().default(12),
  pokeCount: integer("poke_count").notNull().default(0),
  mood: integer("mood").notNull().default(72),
  energy: integer("energy").notNull().default(68),
  fullness: integer("fullness").notNull().default(60),
  lastLine: text("last_line").notNull().default(""),
  updatedAt: integer("updated_at", { mode: "timestamp_ms" }).notNull().$defaultFn(() => new Date()),
});

export const activities = sqliteTable("activities", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  day: text("day").notNull(),
  timeLabel: text("time_label").notNull(),
  title: text("title").notNull(),
  detail: text("detail").notNull(),
  place: text("place").notNull(),
  mood: text("mood").notNull(),
  icon: text("icon").notNull(),
  isExample: integer("is_example").notNull().default(0),
  createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull().$defaultFn(() => new Date()),
});

export const scheduleItems = sqliteTable("schedule_items", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  startTime: text("start_time").notNull(),
  title: text("title").notNull(),
  place: text("place").notNull(),
  icon: text("icon").notNull(),
  sort: integer("sort").notNull().default(0),
  isExample: integer("is_example").notNull().default(0),
});

export const diary = sqliteTable("diary", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  day: text("day").notNull(),
  author: text("author").notNull(),
  title: text("title").notNull(),
  body: text("body").notNull(),
  mood: text("mood").notNull().default(""),
  isExample: integer("is_example").notNull().default(0),
  createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull().$defaultFn(() => new Date()),
});
