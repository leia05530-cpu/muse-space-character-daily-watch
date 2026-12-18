import { defineAction, z, type ActionsModule, type Ctx } from "@hatch/space-sdk";
import { asc, desc, eq } from "drizzle-orm";
import * as schema from "./schema";

const profileSchema = z.object({
userName: z.string(), charName: z.string(), personality: z.string(),
favFood: z.string(), favHobby: z.string(), color: z.string(),
onboarded: z.boolean(), affection: z.number(), pokeCount: z.number(),
mood: z.number(), energy: z.number(), fullness: z.number(), lastLine: z.string(),
});
const activitySchema = z.object({
id: z.number(), day: z.string(), timeLabel: z.string(), title: z.string(),
detail: z.string(), place: z.string(), mood: z.string(), icon: z.string(), isExample: z.boolean(),
});
const scheduleSchema = z.object({
id: z.number(), startTime: z.string(), title: z.string(), place: z.string(), icon: z.string(), isExample: z.boolean(),
});
const diarySchema = z.object({
id: z.number(), day: z.string(), author: z.string(), title: z.string(), body: z.string(), mood: z.string(), isExample: z.boolean(),
});

const DEFAULT_SCHEDULE = [
{ startTime: "07:30", title: "起床洗漱", place: "卧室", icon: "sun"},
{ startTime: "08:00", title: "吃早餐", place: "餐桌", icon: "food"},
{ startTime: "09:30", title: "读书学习", place: "书桌", icon: "book"},
{ startTime: "12:00", title: "午餐时间", place: "厨房", icon: "food"},
{ startTime: "13:30", title: "午休小憩", place: "沙发", icon: "moon"},
{ startTime: "15:00", title: "打游戏", place: "客厅", icon: "game"},
{ startTime: "17:30", title: "散步透气", place: "阳台", icon: "walk"},
{ startTime: "19:00", title: "晚餐 + 追剧", place: "客厅", icon: "tv"},
{ startTime: "21:30", title: "写日记", place: "书桌", icon: "pen"},
{ startTime: "23:00", title: "睡觉", place: "卧室", icon: "moon"},
];

type ActTemplate = { title: string; detail: string; place: string; mood: string; icon: string; dMood: number; dEnergy: number; dFull: number};
function templates(p: { charName: string; favFood: string; favHobby: string; personality: string}): ActTemplate[] {
const n = p.charName;
return [
{ title: `${n}在${p.favHobby}`, detail: `全神贯注，嘴里念念有词，差一点就通关了。`, place: "客厅", mood: "专注", icon: "game", dMood: 6, dEnergy: -5, dFull: -4},
{ title: `吃${p.favFood}`, detail: `热气腾腾的一碗，吃得眼睛都眯起来了。`, place: "餐桌", mood: "满足", icon: "food", dMood: 8, dEnergy: 4, dFull: 25},
{ title: "窝在沙发读书", detail: "翻到精彩处舍不得放下，还做了小笔记。", place: "沙发", mood: "平静", icon: "book", dMood: 4, dEnergy: -2, dFull: -3},
{ title: "给绿植浇水", detail: "对着新长出的叶子夸了半天。", place: "阳台", mood: "温柔", icon: "leaf", dMood: 5, dEnergy: -1, dFull: -2},
{ title: "练了一会儿琴", detail: "同一小节反复练，终于顺下来了。", place: "书房", mood: "得意", icon: "music", dMood: 6, dEnergy: -4, dFull: -3},
{ title: "午后小睡", detail: "抱着靠枕睡得香甜，还说了一句梦话。", place: "沙发", mood: "慵懒", icon: "moon", dMood: 3, dEnergy: 18, dFull: -5},
{ title: "整理房间", detail: "把书架重新排了一遍，成就感满满。", place: "卧室", mood: "清爽", icon: "home", dMood: 5, dEnergy: -6, dFull: -4},
{ title: "冲一杯热茶", detail: "捧着杯子看窗外发呆，时间慢下来了。", place: "窗边", mood: "放空", icon: "tea", dMood: 4, dEnergy: 2, dFull: 3},
{ title: "跟着视频做拉伸", detail: "动作不太标准，但很认真地跟完了全程。", place: "客厅", mood: "元气", icon: "walk", dMood: 6, dEnergy: -5, dFull: -4},
{ title: "画了一页涂鸦", detail: "画的是今天的窗外，还签了名。", place: "书桌", mood: "开心", icon: "pen", dMood: 7, dEnergy: -2, dFull: -2},
];
}

const POKE_LINES: Record<string, string[]> = {
"元气": ["嘿嘿，被你发现啦！", "戳我干嘛？来一起玩呀！", "今天也要元气满满！", "再戳一下，我就给你表演转圈圈。"],
"温柔": ["嗯？我在呢。", "被你戳到啦，心里暖暖的。", "要一起喝杯热茶吗？", "你来了，今天就更完整了。"],
"傲娇": ["哼，才不是在等你戳我。", "……再戳一次也不是不可以。", "别闹，我在忙正事呢（其实没有）。", "好吧好吧，今天就陪你一会儿。"],
"文静": ["……你好呀。", "刚才读到一句很好的话，想分享给你。", "安静地陪着你，也很好。", "嗯，我一直都在这里。"],
"吃货": ["你戳我，是不是带好吃的了？", "刚吃完还在回味呢……", "下次一起吃我最爱的那家！", "肚子说它很满意。"],
};

async function ensureProfile(ctx: Ctx) {
const db = ctx.db<typeof schema>();
const rows = await db.select().from(schema.profile).where(eq(schema.profile.id, 1));
if (rows[0]) return rows[0];
const [row] = await db.insert(schema.profile).values({ id: 1}).returning();
if (!row) throw new Error("初始化失败");
// seed default schedule (not example; editable)
await db.insert(schema.scheduleItems).values(DEFAULT_SCHEDULE.map((s, i) => ({...s, sort: i})));
return row;
}

async function loadState(ctx: Ctx) {
const db = ctx.db<typeof schema>();
const p = await ensureProfile(ctx);
const acts = await db.select().from(schema.activities).orderBy(desc(schema.activities.id)).limit(60);
const sched = await db.select().from(schema.scheduleItems).orderBy(asc(schema.scheduleItems.sort), asc(schema.scheduleItems.startTime));
const diaries = await db.select().from(schema.diary).orderBy(desc(schema.diary.id)).limit(60);
return {
profile: {
userName: p.userName, charName: p.charName, personality: p.personality,
favFood: p.favFood, favHobby: p.favHobby, color: p.color,
onboarded: p.onboarded === 1, affection: p.affection, pokeCount: p.pokeCount,
mood: p.mood, energy: p.energy, fullness: p.fullness, lastLine: p.lastLine,
},
activities: acts.map((a) => ({ id: a.id, day: a.day, timeLabel: a.timeLabel, title: a.title, detail: a.detail, place: a.place, mood: a.mood, icon: a.icon, isExample: a.isExample === 1})),
schedule: sched.map((s) => ({ id: s.id, startTime: s.startTime, title: s.title, place: s.place, icon: s.icon, isExample: s.isExample === 1})),
diary: diaries.map((d) => ({ id: d.id, day: d.day, author: d.author, title: d.title, body: d.body, mood: d.mood, isExample: d.isExample === 1})),
};
}

const stateResponse = z.object({
profile: profileSchema,
activities: z.array(activitySchema),
schedule: z.array(scheduleSchema),
diary: z.array(diarySchema),
});

function todayKey(d = new Date()) {
return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
function clamp(v: number) { return Math.max(0, Math.min(100, v));}

export const Actions = {
getState: defineAction({
description: "读取角色档案、自主活动时间线、今日日程与观察日记。",
request: z.object({}),
response: stateResponse,
async handler(ctx) { return loadState(ctx);},
}),

saveProfile: defineAction({
description: "保存用户与角色档案（首次引导或在「我的」里修改）。",
request: z.object({
userName: z.string().trim().max(20), charName: z.string().trim().min(1).max(12),
personality: z.string().trim().min(1).max(10), favFood: z.string().trim().min(1).max(20),
favHobby: z.string().trim().min(1).max(20), color: z.string().max(20),
}),
response: stateResponse,
async handler(ctx, args) {
const db = ctx.db<typeof schema>();
await ensureProfile(ctx);
await db.update(schema.profile).set({...args, onboarded: 1, updatedAt: new Date()}).where(eq(schema.profile.id, 1));
ctx.invalidateQueries();
return loadState(ctx);
},
}),

skipOnboarding: defineAction({
description: "跳过首次引导，使用默认角色档案。",
request: z.object({}),
response: stateResponse,
async handler(ctx) {
const db = ctx.db<typeof schema>();
await ensureProfile(ctx);
await db.update(schema.profile).set({ onboarded: 1, updatedAt: new Date()}).where(eq(schema.profile.id, 1));
ctx.invalidateQueries();
return loadState(ctx);
},
}),

poke: defineAction({
description: "戳一下角色，获得反应台词并增加好感度。",
request: z.object({}),
response: z.object({ line: z.string(), affection: z.number(), pokeCount: z.number(), gained: z.number()}),
async handler(ctx) {
const db = ctx.db<typeof schema>();
const p = await ensureProfile(ctx);
const lines = POKE_LINES[p.personality]?? POKE_LINES["元气"]?? ["嘿嘿！"];
const line = lines[p.pokeCount % lines.length]?? "嘿嘿！";
const gained = p.pokeCount % 5 === 4? 2: 1;
const affection = Math.min(999, p.affection + gained);
await db.update(schema.profile).set({
affection, pokeCount: p.pokeCount + 1, lastLine: line,
mood: clamp(p.mood + 2), updatedAt: new Date(),
}).where(eq(schema.profile.id, 1));
ctx.invalidateQueries();
return { line, affection, pokeCount: p.pokeCount + 1, gained};
},
}),

advanceActivity: defineAction({
description: "让角色自主进行下一项活动，写入时间线并更新状态。",
request: z.object({ hour: z.number().int().min(0).max(23), minute: z.number().int().min(0).max(59)}),
response: stateResponse,
async handler(ctx, args) {
const db = ctx.db<typeof schema>();
const p = await ensureProfile(ctx);
const pool = templates(p);
const existing = await db.select().from(schema.activities).orderBy(desc(schema.activities.id)).limit(1);
const seed = (existing[0]?.id?? 0) + p.pokeCount + args.hour;
const t = pool[seed % pool.length]?? pool[0];
if (!t) throw new Error("活动池为空");
const timeLabel = `${String(args.hour).padStart(2, "0")}:${String(args.minute).padStart(2, "0")}`;
await db.insert(schema.activities).values({
day: todayKey(), timeLabel, title: t.title, detail: t.detail,
place: t.place, mood: t.mood, icon: t.icon,
});
await db.update(schema.profile).set({
mood: clamp(p.mood + t.dMood), energy: clamp(p.energy + t.dEnergy),
fullness: clamp(p.fullness + t.dFull), lastLine: t.detail, updatedAt: new Date(),
}).where(eq(schema.profile.id, 1));
ctx.invalidateQueries();
return loadState(ctx);
},
}),

addScheduleItem: defineAction({
description: "往今日日程里加一项安排。",
request: z.object({
startTime: z.string().regex(/^\d{2}:\d{2}$/), title: z.string().trim().min(1).max(30),
place: z.string().trim().max(20).default(""), icon: z.string().max(10).default("star"),
}),
response: stateResponse,
async handler(ctx, args) {
const db = ctx.db<typeof schema>();
await ensureProfile(ctx);
const all = await db.select().from(schema.scheduleItems);
await db.insert(schema.scheduleItems).values({...args, sort: all.length});
ctx.invalidateQueries();
return loadState(ctx);
},
}),

deleteScheduleItem: defineAction({
description: "删除一项日程安排。",
request: z.object({ id: z.number().int()}),
response: stateResponse,
async handler(ctx, args) {
const db = ctx.db<typeof schema>();
await db.delete(schema.scheduleItems).where(eq(schema.scheduleItems.id, args.id));
ctx.invalidateQueries();
return loadState(ctx);
},
}),

resetSchedule: defineAction({
description: "把日程恢复为默认作息表。",
request: z.object({}),
response: stateResponse,
async handler(ctx) {
const db = ctx.db<typeof schema>();
await ensureProfile(ctx);
await db.delete(schema.scheduleItems);
await db.insert(schema.scheduleItems).values(DEFAULT_SCHEDULE.map((s, i) => ({...s, sort: i})));
ctx.invalidateQueries();
return loadState(ctx);
},
}),

addDiary: defineAction({
description: "写一篇观察日记（观察者视角或角色视角）。",
request: z.object({
author: z.enum(["observer", "character"]), title: z.string().trim().min(1).max(40),
body: z.string().trim().min(1).max(1000), mood: z.string().trim().max(10).default(""),
}),
response: stateResponse,
async handler(ctx, args) {
const db = ctx.db<typeof schema>();
await ensureProfile(ctx);
await db.insert(schema.diary).values({ day: todayKey(),...args});
ctx.invalidateQueries();
return loadState(ctx);
},
}),

autoDiary: defineAction({
description: "根据今天的活动，让角色自动写一篇日记。",
request: z.object({}),
response: stateResponse,
async handler(ctx) {
const db = ctx.db<typeof schema>();
const p = await ensureProfile(ctx);
const today = todayKey();
const acts = await db.select().from(schema.activities).where(eq(schema.activities.day, today)).orderBy(asc(schema.activities.id));
const highlights = acts.slice(-4).map((a) => a.title.replace(`${p.charName}在`, "").replace(`${p.charName}`, "")).join("、");
const body = acts.length
? `今天${highlights? `做了这些事：${highlights}。`: "过得很充实。"}${p.userName? `${p.userName}还来看我了，`: ""}被戳了 ${p.pokeCount} 次，心里暖暖的。明天想继续${p.favHobby}，再吃一顿${p.favFood}。`
: `今天安安静静的，在房间里待了一天。${p.userName? `${p.userName}，`: ""}明天记得来看我呀。`;
await db.insert(schema.diary).values({
day: today, author: "character", title: `${p.charName}的今日日记`, body, mood: p.mood >= 70? "开心": p.mood >= 45? "平静": "有点累",
});
ctx.invalidateQueries();
return loadState(ctx);
},
}),

deleteDiary: defineAction({
description: "删除一篇日记。",
request: z.object({ id: z.number().int()}),
response: stateResponse,
async handler(ctx, args) {
const db = ctx.db<typeof schema>();
await db.delete(schema.diary).where(eq(schema.diary.id, args.id));
ctx.invalidateQueries();
return loadState(ctx);
},
}),

loadExample: defineAction({
description: "载入带标记的活动与日记，方便看懂用法。",
request: z.object({}),
response: stateResponse,
async handler(ctx) {
const db = ctx.db<typeof schema>();
const p = await ensureProfile(ctx);
const today = todayKey();
const exActs = [
{ timeLabel: "08:05", title: `吃${p.favFood}`, detail: "示例活动：吃得眼睛都眯起来了。", place: "餐桌", mood: "满足", icon: "food"},
{ timeLabel: "10:20", title: `${p.charName}在${p.favHobby}`, detail: "示例活动：差一点就通关，气得跺脚。", place: "客厅", mood: "专注", icon: "game"},
{ timeLabel: "15:40", title: "窝在沙发读书", detail: "示例活动：读到精彩处做了小笔记。", place: "沙发", mood: "平静", icon: "book"},
];
await db.insert(schema.activities).values(exActs.map((a) => ({...a, day: today, isExample: 1})));
await db.insert(schema.diary).values([
{ day: today, author: "observer", title: "观察记录", body: "示例日记：今天她打游戏输了也不生气，笑点很低。观察结论：好养。", mood: "开心", isExample: 1},
{ day: today, author: "character", title: `${p.charName}的日记`, body: `示例日记：今天吃了${p.favFood}，还${p.favHobby}了，是很好的一天。`, mood: "满足", isExample: 1},
]);
await db.update(schema.profile).set({ onboarded: 1, updatedAt: new Date()}).where(eq(schema.profile.id, 1));
ctx.invalidateQueries();
return loadState(ctx);
},
}),

clearExample: defineAction({
description: "一键清空所有活动与日记，不影响自己的内容。",
request: z.object({}),
response: stateResponse,
async handler(ctx) {
const db = ctx.db<typeof schema>();
await db.delete(schema.activities).where(eq(schema.activities.isExample, 1));
await db.delete(schema.diary).where(eq(schema.diary.isExample, 1));
await db.delete(schema.scheduleItems).where(eq(schema.scheduleItems.isExample, 1));
ctx.invalidateQueries();
return loadState(ctx);
},
}),
} satisfies ActionsModule;
