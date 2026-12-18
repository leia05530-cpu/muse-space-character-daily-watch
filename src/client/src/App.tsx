import { useEffect, useMemo, useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { SafeAreaTopScrim } from "@hatch/space-sdk/client";
import {
BookOpen, CalendarDays, Coffee, Gamepad2, Heart, Home, Leaf, Moon, Music,
NotebookPen, PenLine, Plus, RotateCcw, Sparkles, Star, Sun, Trash2, Tv,
User, UtensilsCrossed, Footprints, Eye, Wand2, Clock3, MapPin,
} from "lucide-react";
import { actionFields } from "@hatch/space-sdk/fields" with { type: "macro" };
import type { Actions } from "../../server/src/actions";
import { api, type ApiResponse } from "./api";

const FIELDS = actionFields<typeof Actions>();

type State = ApiResponse<typeof api, "getState">;
type Profile = State["profile"];

const ICONS: Record<string, typeof Star> = {
sun: Sun, food: UtensilsCrossed, book: BookOpen, moon: Moon, game: Gamepad2,
walk: Footprints, tv: Tv, pen: PenLine, leaf: Leaf, music: Music, home: Home,
tea: Coffee, star: Star,
};
const PERSONALITIES = ["元气", "温柔", "傲娇", "文静", "吃货"];
const COLORS = ["#ff7a9e", "#5aa9e6", "#3ec6a7", "#ffb84d", "#9b7ede", "#ff8a5c"];
const MOODS = ["开心", "平静", "满足", "专注", "慵懒", "有点累"];

function greeting(hour: number, name: string, user: string) {
const who = user? `${user}，`: "";
if (hour < 6) return `${who}夜深了，${name}已经睡啦，轻点声。`;
if (hour < 9) return `${who}早上好！${name}刚起床，还有点迷糊。`;
if (hour < 12) return `${who}上午好，${name}正在认真过自己的小日子。`;
if (hour < 14) return `${who}午饭时间到，看看${name}在吃什么。`;
if (hour < 18) return `${who}下午好，${name}的自由活动时间。`;
if (hour < 22) return `${who}晚上好，${name}在放松啦。`;
return `${who}夜里好，${name}准备收尾睡觉了。`;
}

function CharacterFace({ color, name, poked}: { color: string; name: string; poked: boolean}) {
return (
<div className={`relative mx-auto h-36 w-36 ${poked? "char-poked": "char-bob"}`} aria-hidden>
{/* hair */}
<div className="absolute inset-x-1 top-0 h-24 rounded-t-full" style={{ background: color}} />
<div className="absolute left-0 top-10 h-20 w-6 rounded-full" style={{ background: color}} />
<div className="absolute right-0 top-10 h-20 w-6 rounded-full" style={{ background: color}} />
{/* face */}
<div className="absolute inset-x-5 top-7 h-24 rounded-full bg-[#ffe9dc] shadow-inner">
<div className="eye absolute left-6 top-10 h-3.5 w-2.5 rounded-full bg-[#3d2c35]" />
<div className="eye absolute right-6 top-10 h-3.5 w-2.5 rounded-full bg-[#3d2c35]" />
<div className="absolute left-3 top-14 h-3 w-5 rounded-full bg-[#ffb3c2] opacity-80" />
<div className="absolute right-3 top-14 h-3 w-5 rounded-full bg-[#ffb3c2] opacity-80" />
<div className="absolute left-1/2 top-[58px] h-3 w-5 -translate-x-1/2 rounded-b-full border-b-[3px] border-[#c2546e]" />
</div>
{/* bow */}
<div className="absolute -top-1 right-6 flex items-center">
<div className="h-4 w-5 rounded-full bg-white/90 rotate-[-20deg]" />
<div className="z-10 -mx-1 h-3 w-3 rounded-full" style={{ background: color}} />
<div className="h-4 w-5 rounded-full bg-white/90 rotate-[20deg]" />
</div>
{/* body */}
<div className="absolute bottom-0 left-1/2 h-9 w-20 -translate-x-1/2 rounded-t-[2rem]" style={{ background: color}} />
<span className="sr-only">{name}</span>
</div>
);
}

function StatBar({ label, value, color}: { label: string; value: number; color: string}) {
return (
<div>
<div className="mb-1 flex justify-between text-xs text-[var(--dim)]"><span>{label}</span><span className="tabular-nums">{value}</span></div>
<div className="h-2.5 overflow-hidden rounded-full bg-[var(--surface2)]">
<div className="h-full rounded-full transition-all" style={{ width: `${value}%`, background: color}} />
</div>
</div>
);
}

export function App() {
const queryClient = useQueryClient();
const [tab, setTab] = useState<"observe" | "schedule" | "diary" | "me">("observe");
const [now, setNow] = useState(() => new Date());
const [hearts, setHearts] = useState<number[]>([]);
const [poked, setPoked] = useState(false);
const [notice, setNotice] = useState("");

useEffect(() => {
const t = setInterval(() => setNow(new Date()), 30000);
return () => clearInterval(t);
}, []);

const state = useQuery({ queryKey: ["state"], queryFn: () => api.getState({})});
const invalidate = () => queryClient.invalidateQueries({ queryKey: ["state"]});
const onErr = (e: Error) => setNotice(`没成功：${e.message}`);

const poke = useMutation({
mutationFn: () => api.poke({}),
onSuccess: (r) => {
setNotice(r.line);
setPoked(true);
setHearts((h) => [...h.slice(-5), Date.now()]);
setTimeout(() => setPoked(false), 500);
invalidate();
},
onError: onErr,
});
const advance = useMutation({
mutationFn: () => api.advanceActivity({ hour: now.getHours(), minute: now.getMinutes()}),
onSuccess: () => { setNotice(""); invalidate();},
onError: onErr,
});
const simple = (fn: () => Promise<unknown>) => ({
mutationFn: fn,
onSuccess: () => { setNotice(""); invalidate();},
onError: onErr,
});
const loadExample = useMutation(simple(() => api.loadExample({})));
const clearExample = useMutation(simple(() => api.clearExample({})));
const skip = useMutation(simple(() => api.skipOnboarding({})));
const resetSchedule = useMutation(simple(() => api.resetSchedule({})));
const autoDiary = useMutation(simple(() => api.autoDiary({})));
const delSchedule = useMutation({ mutationFn: (id: number) => api.deleteScheduleItem({ id}), onSuccess: invalidate, onError: onErr});
const delDiary = useMutation({ mutationFn: (id: number) => api.deleteDiary({ id}), onSuccess: invalidate, onError: onErr});

const data = state.data;
const profile = data?.profile;

const { current, next} = useMemo(() => {
const sched = [...(data?.schedule?? [])].sort((a, b) => a.startTime.localeCompare(b.startTime));
const hm = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
let cur = sched[sched.length - 1];
let nxt = sched[0];
for (let i = 0; i < sched.length; i++) {
const s = sched[i];
if (s && s.startTime <= hm) { cur = s; nxt = sched[i + 1]?? sched[0];}
}
return { current: cur, next: nxt};
}, [data, now]);

if (state.isPending) return <div className="min-h-screen bg-[var(--bg)] p-8 text-center text-[var(--dim)]">正在打开小房间…</div>;
if (state.error ||!data ||!profile) return (
<div className="min-h-screen bg-[var(--bg)] p-8 text-center">
<p className="text-[var(--text)]">房间门卡住了。</p>
<button type="button" className="mt-4 rounded-full bg-[var(--accent)] px-5 py-2 text-[var(--on-accent)]" onClick={() => state.refetch()}>再试一次</button>
</div>
);

const affectionLevel = Math.floor(profile.affection / 20) + 1;
const affectionProgress = (profile.affection % 20) / 20;
const hasExample = data.activities.some((a) => a.isExample) || data.diary.some((d) => d.isExample);
const todayStr = `${now.getMonth() + 1}月${now.getDate()}日`;
const week = ["周日", "周一", "周二", "周三", "周四", "周五", "周六"][now.getDay()];

return (
<div className="min-h-screen bg-[var(--bg)] text-[var(--text)]">
<SafeAreaTopScrim backgroundColor="var(--bg)" />
<main className="mx-auto max-w-2xl px-4 pb-28 pt-3">
{notice && tab === "observe" && (
<p role="status" className="sr-only">{notice}</p>
)}

{tab === "observe" && (
<>
{/* Broadcast bar */}
<section aria-label="今日日程播报" className="rounded-[var(--radius)] border-2 border-[var(--border)] bg-[var(--surface)] p-4 shadow-sm">
<div className="flex items-center justify-between gap-2">
<p className="flex items-center gap-1.5 text-sm font-semibold"><CalendarDays size={16} className="text-[var(--accent)]" />{todayStr} {week}</p>
<p className="flex items-center gap-1 text-sm tabular-nums text-[var(--dim)]"><Clock3 size={15} />{String(now.getHours()).padStart(2, "0")}:{String(now.getMinutes()).padStart(2, "0")}</p>
</div>
<p className="mt-2 text-[15px] leading-relaxed">{greeting(now.getHours(), profile.charName, profile.userName)}</p>
{current && (
<div className="mt-3 flex flex-wrap gap-2 text-sm">
<span className="rounded-full bg-[var(--surface2)] px-3 py-1.5">现在：<strong>{current.title}</strong>{current.place? ` · ${current.place}`: ""}</span>
{next && next.id!== current.id && (
<span className="rounded-full bg-[var(--surface2)] px-3 py-1.5 text-[var(--dim)]">接下来 {next.startTime} {next.title}</span>
)}
</div>
)}
</section>

{/* Stage */}
<section aria-label="角色舞台" className="relative mt-4 overflow-hidden rounded-[28px] border-2 border-[var(--border)] shadow-sm"
style={{ background: "linear-gradient(180deg,#ffe3ec 0%,#fff0e0 62%,#f7d9b8 62.2%,#eec39a 100%)"}}>
{/* window */}
<div className="absolute left-4 top-4 h-20 w-16 rounded-t-full border-4 border-white/80 bg-gradient-to-b from-[#bfe3ff] to-[#e8f6ff]" aria-hidden>
<div className="mx-auto mt-2 h-6 w-6 rounded-full bg-[#ffd66e]" />
</div>
<div className="absolute right-4 top-6 text-right" aria-hidden>
<div className="ml-auto h-10 w-14 rounded-lg bg-white/70 p-1"><div className="h-full rounded bg-[#cdeac0]" /></div>
<p className="mt-1 text-[10px] text-[#a3765f]">小房间</p>
</div>
<div className="relative px-4 pb-5 pt-6">
{/* speech bubble */}
<div className="relative mx-auto mb-1 max-w-[85%] rounded-2xl bg-white px-4 py-2.5 text-center text-[15px] font-medium text-[#3d2c35] shadow">
{notice || profile.lastLine || `我是${profile.charName}，今天也请多关照！`}
<div className="absolute -bottom-1.5 left-1/2 h-3 w-3 -translate-x-1/2 rotate-45 bg-white" aria-hidden />
</div>
<div className="relative">
{hearts.map((h, i) => (
<Heart key={h} size={20} className="float-heart absolute left-1/2 top-6 z-10 fill-[#ff7a9e] text-[#ff7a9e]"
style={{ marginLeft: `${(i - 2) * 22}px`}} aria-hidden />
))}
<button type="button" aria-label={`戳一下${profile.charName}`}
onClick={() => poke.mutate()} disabled={poke.isPending}
className="block w-full cursor-pointer rounded-3xl py-1 active:scale-[.98]">
<CharacterFace color={profile.color} name={profile.charName} poked={poked} />
</button>
</div>
<p className="text-center text-sm text-[#8a5a6b]">点一点{profile.charName}，她会有反应 · 已戳 {profile.pokeCount} 次</p>
{/* affection */}
<div className="mx-auto mt-3 max-w-sm rounded-2xl bg-white/85 px-4 py-3 shadow-sm">
<div className="flex items-center justify-between">
<p className="flex items-center gap-1.5 font-semibold text-[#3d2c35]">
<Heart size={17} className="fill-[#ff7a9e] text-[#ff7a9e]" />好感度 Lv.{affectionLevel}
</p>
<p className="text-sm tabular-nums text-[#9a7f8c]">{profile.affection} 点</p>
</div>
<div className="mt-2 flex gap-1" aria-label={`好感进度 ${Math.round(affectionProgress * 100)}%`}>
{Array.from({ length: 5}).map((_, i) => (
<Heart key={i} size={18} className={affectionProgress * 5 > i? "fill-[#ff7a9e] text-[#ff7a9e]": "text-[#f0c9d4]"} aria-hidden />
))}
<span className="ml-2 text-xs leading-5 text-[#9a7f8c]">再 {20 - (profile.affection % 20)} 点升一级</span>
</div>
</div>
</div>
</section>

{/* stats + advance */}
<section aria-label="角色状态" className="mt-4 rounded-[var(--radius)] border-2 border-[var(--border)] bg-[var(--surface)] p-4 shadow-sm">
<div className="grid grid-cols-3 gap-4">
<StatBar label="心情" value={profile.mood} color="var(--accent)" />
<StatBar label="体力" value={profile.energy} color="var(--mint)" />
<StatBar label="饱腹" value={profile.fullness} color="var(--amber)" />
</div>
<button type="button" onClick={() => advance.mutate()} disabled={advance.isPending}
className="mt-4 flex w-full items-center justify-center gap-2 rounded-full bg-[var(--accent)] py-3 font-semibold text-[var(--on-accent)] shadow disabled:opacity-60">
<Sparkles size={18} />{advance.isPending? "她正在行动…": `看看${profile.charName}接下来干什么`}
</button>
<p className="mt-2 text-center text-xs text-[var(--dim)]">她会自己打游戏、吃{profile.favFood}、读书……活动会记进下面的时间线。</p>
</section>

{/* timeline */}
<section aria-label="自主活动时间线" className="mt-6">
<h2 className="flex items-center gap-2 text-lg font-bold"><Eye size={19} className="text-[var(--accent)]" />自主活动时间线</h2>
{data.activities.length === 0? (
<div className="mt-3 rounded-[var(--radius)] border-2 border-dashed border-[var(--border)] bg-[var(--surface)] p-6 text-center text-[var(--dim)]">
还没有活动记录。点上面粉色按钮，看她自己动起来。
</div>
): (
<ol className="relative ml-3 mt-4 space-y-3 border-l-2 border-dashed border-[var(--border)] pl-6">
{data.activities.map((a) => {
const Icon = ICONS[a.icon]?? Star;
return (
<li key={a.id} className="relative rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-3.5 shadow-sm">
<span className="absolute -left-[37px] top-3.5 flex h-7 w-7 items-center justify-center rounded-full text-white shadow" style={{ background: profile.color}}>
<Icon size={15} aria-hidden />
</span>
<div className="flex flex-wrap items-baseline gap-x-2">
<span className="text-sm font-bold tabular-nums text-[var(--accent)]">{a.timeLabel}</span>
<span className="font-semibold">{a.title}</span>
<span className="rounded-full bg-[var(--surface2)] px-2 py-0.5 text-xs">{a.mood}</span>
</div>
<p className="mt-1 text-sm leading-relaxed text-[var(--dim)]">{a.detail}</p>
<p className="mt-1 flex items-center gap-1 text-xs text-[var(--dim)]"><MapPin size={12} />{a.place} · {a.day}</p>
</li>
);
})}
</ol>
)}
</section>
</>
)}

{tab === "schedule" && (
<ScheduleTab data={data} now={now} currentId={current?.id}
onDelete={(id) => delSchedule.mutate(id)} onReset={() => resetSchedule.mutate()}
resetting={resetSchedule.isPending} setNotice={setNotice} invalidate={invalidate} />
)}

{tab === "diary" && (
<DiaryTab data={data} onDelete={(id) => delDiary.mutate(id)}
onAuto={() => autoDiary.mutate()} autoPending={autoDiary.isPending}
setNotice={setNotice} invalidate={invalidate} />
)}

{tab === "me" && (
<MeTab profile={profile} hasExample={hasExample}
onLoadExample={() => loadExample.mutate()} onClearExample={() => clearExample.mutate()}
loadingExample={loadExample.isPending} setNotice={setNotice} invalidate={invalidate} />
)}

{notice && tab!== "observe" && <p role="status" className="mt-4 rounded-2xl bg-[var(--surface2)] px-4 py-2.5 text-sm">{notice}</p>}
</main>

{/* bottom nav */}
<nav aria-label="主导航" className="fixed inset-x-0 bottom-0 z-20 border-t border-[var(--border)] bg-[var(--surface)]/95 pb-safe backdrop-blur">
<div className="mx-auto grid max-w-2xl grid-cols-4">
{([
["observe", Eye, "观察"], ["schedule", CalendarDays, "日程"],
["diary", NotebookPen, "日记"], ["me", User, "我的"],
] as const).map(([key, Icon, label]) => (
<button key={key} type="button" aria-label={label} aria-current={tab === key? "page": undefined}
onClick={() => setTab(key)}
className={`flex flex-col items-center gap-0.5 py-2.5 text-xs font-medium ${tab === key? "text-[var(--accent)]": "text-[var(--dim)]"}`}>
<Icon size={22} aria-hidden />{label}
</button>
))}
</div>
</nav>

{!profile.onboarded && (
<Onboarding onSkip={() => skip.mutate()} onExample={() => loadExample.mutate()}
examplePending={loadExample.isPending} setNotice={setNotice} invalidate={invalidate} />
)}
</div>
);
}

function ProfileForm({ initial, submitLabel, onDone, setNotice, invalidate}: {
initial: Partial<Profile>; submitLabel: string; onDone?: () => void;
setNotice: (s: string) => void; invalidate: () => void;
}) {
const [userName, setUserName] = useState(initial.userName?? "");
const [charName, setCharName] = useState(initial.charName?? "小暖");
const [personality, setPersonality] = useState(initial.personality?? "元气");
const [favFood, setFavFood] = useState(initial.favFood?? "咖喱饭");
const [favHobby, setFavHobby] = useState(initial.favHobby?? "打游戏");
const [color, setColor] = useState(initial.color?? "#ff7a9e");
const [error, setError] = useState("");
const save = useMutation({
mutationFn: () => api.saveProfile({ userName, charName, personality, favFood, favHobby, color}),
onSuccess: () => { setNotice(""); invalidate(); onDone?.();},
onError: (e: Error) => setError(`保存失败：${e.message}`),
});
const submit = (e: FormEvent) => {
e.preventDefault();
if (!charName.trim()) { setError("给角色起个名字吧。"); return;}
if (!favFood.trim() ||!favHobby.trim()) { setError("最爱食物和爱好都填一下，她活动时会用到。"); return;}
setError(""); save.mutate();
};
const inputCls = "w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 py-2.5 text-[var(--text)] outline-none focus:border-[var(--accent)]";
return (
<form onSubmit={submit} className="space-y-3">
<div>
<label htmlFor="pf-user" className="mb-1 block text-sm font-medium">你的昵称（她会这样叫你）</label>
<input id="pf-user" aria-label="你的昵称" {...FIELDS.saveProfile.userName} className={inputCls} value={userName}
onChange={(e) => setUserName(e.target.value)} placeholder="例如：小林" />
</div>
<div>
<label htmlFor="pf-char" className="mb-1 block text-sm font-medium">角色名字</label>
<input id="pf-char" aria-label="角色名字" {...FIELDS.saveProfile.charName} className={inputCls} value={charName}
onChange={(e) => setCharName(e.target.value)} placeholder="例如：小暖" />
</div>
<div>
<span className="mb-1.5 block text-sm font-medium">性格</span>
<div className="flex flex-wrap gap-2">
{PERSONALITIES.map((p) => (
<button key={p} type="button" aria-label={`性格${p}`} aria-pressed={personality === p}
onClick={() => setPersonality(p)}
className={`rounded-full px-4 py-2 text-sm font-medium ${personality === p? "bg-[var(--accent)] text-[var(--on-accent)]": "bg-[var(--surface2)]"}`}>{p}</button>
))}
</div>
</div>
<div className="grid grid-cols-2 gap-3">
<div>
<label htmlFor="pf-food" className="mb-1 block text-sm font-medium">最爱食物</label>
<input id="pf-food" aria-label="最爱食物" {...FIELDS.saveProfile.favFood} className={inputCls} value={favFood}
onChange={(e) => setFavFood(e.target.value)} placeholder="咖喱饭" />
</div>
<div>
<label htmlFor="pf-hobby" className="mb-1 block text-sm font-medium">最爱做的事</label>
<input id="pf-hobby" aria-label="最爱做的事" {...FIELDS.saveProfile.favHobby} className={inputCls} value={favHobby}
onChange={(e) => setFavHobby(e.target.value)} placeholder="打游戏" />
</div>
</div>
<div>
<span className="mb-1.5 block text-sm font-medium">代表色</span>
<div className="flex gap-2.5">
{COLORS.map((c) => (
<button key={c} type="button" aria-label={`代表色 ${c}`} aria-pressed={color === c}
onClick={() => setColor(c)}
className={`h-9 w-9 rounded-full ${color === c? "ring-2 ring-[var(--text)] ring-offset-2 ring-offset-[var(--surface)]": ""}`}
style={{ background: c}} />
))}
</div>
</div>
{error && <p role="alert" className="text-sm text-red-500">{error}</p>}
<button type="submit" disabled={save.isPending}
className="w-full rounded-full bg-[var(--accent)] py-3 font-semibold text-[var(--on-accent)] disabled:opacity-60">
{save.isPending? "保存中…": submitLabel}
</button>
</form>
);
}

function Onboarding({ onSkip, onExample, examplePending, setNotice, invalidate}: {
onSkip: () => void; onExample: () => void; examplePending: boolean;
setNotice: (s: string) => void; invalidate: () => void;
}) {
return (
<div className="fixed inset-0 z-40 flex items-end justify-center bg-black/45 p-3 pb-safe sm:items-center" role="dialog" aria-modal="true" aria-label="欢迎来到角色日常观察">
<div className="max-h-[84dvh] w-full max-w-md overflow-y-auto rounded-[28px] bg-[var(--surface)] p-5 shadow-xl">
<p className="text-sm text-[var(--dim)]">欢迎来到</p>
<h1 className="mt-0.5 text-2xl font-bold">角色日常观察</h1>
<p className="mt-2 text-sm leading-relaxed text-[var(--dim)]">
像手游挂机一样观察你的角色过日子：今日日程播报、她自己打游戏吃好吃的、戳她互动涨好感、写观察日记。先花半分钟把她设定成你喜欢的样子。
</p>
<div className="mt-4">
<ProfileForm initial={{}} submitLabel="保存并开始观察" setNotice={setNotice} invalidate={invalidate} />
</div>
<div className="mt-3 flex gap-2">
<button type="button" onClick={onExample} disabled={examplePending}
className="flex-1 rounded-full border border-[var(--border)] py-2.5 text-sm font-medium disabled:opacity-60">
{examplePending? "载入中…": "载入示例看看"}
</button>
<button type="button" onClick={onSkip} className="flex-1 rounded-full py-2.5 text-sm text-[var(--dim)]">先逛逛，跳过</button>
</div>
<p className="mt-3 text-xs leading-relaxed text-[var(--dim)]">示例都标着，看懂后可在「我的」一键清空，不影响你自己的记录。数据只存在你自己的空间里。</p>
</div>
</div>
);
}

function ScheduleTab({ data, now, currentId, onDelete, onReset, resetting, setNotice, invalidate}: {
data: State; now: Date; currentId?: number; onDelete: (id: number) => void;
onReset: () => void; resetting: boolean; setNotice: (s: string) => void; invalidate: () => void;
}) {
const [time, setTime] = useState("20:00");
const [title, setTitle] = useState("");
const [place, setPlace] = useState("");
const [error, setError] = useState("");
const add = useMutation({
mutationFn: () => api.addScheduleItem({ startTime: time, title, place, icon: "star"}),
onSuccess: () => { setTitle(""); setPlace(""); setError(""); invalidate();},
onError: (e: Error) => setError(`添加失败：${e.message}`),
});
const sched = [...data.schedule].sort((a, b) => a.startTime.localeCompare(b.startTime));
const inputCls = "rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 py-2.5 outline-none focus:border-[var(--accent)]";
return (
<>
<h2 className="text-xl font-bold">{data.profile.charName}的今日日程</h2>
<p className="mt-1 text-sm text-[var(--dim)]">现在 {String(now.getHours()).padStart(2, "0")}:{String(now.getMinutes()).padStart(2, "0")}，高亮的是她此刻在做的事。日程可以改成你想要的作息。</p>
<ol className="mt-4 space-y-2.5">
{sched.map((s) => {
const Icon = ICONS[s.icon]?? Star;
const active = s.id === currentId;
return (
<li key={s.id} className={`flex items-center gap-3 rounded-2xl border-2 p-3.5 shadow-sm ${active? "border-[var(--accent)] bg-[var(--surface)]": "border-[var(--border)] bg-[var(--surface)]"}`}>
<span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-white" style={{ background: active? "var(--accent)": "var(--sky)"}}>
<Icon size={18} aria-hidden />
</span>
<div className="min-w-0 flex-1">
<p className="font-semibold"><span className="mr-2 tabular-nums text-[var(--accent)]">{s.startTime}</span>{s.title}
{active && <span className="ml-2 rounded-full bg-[var(--accent)] px-2 py-0.5 text-xs text-[var(--on-accent)]">进行中</span>}</p>
{s.place && <p className="text-sm text-[var(--dim)]">{s.place}</p>}
</div>
<button type="button" aria-label={`删除日程 ${s.title}`} onClick={() => onDelete(s.id)}
className="shrink-0 rounded-full p-2 text-[var(--dim)]"><Trash2 size={17} aria-hidden /></button>
</li>
);
})}
</ol>
{sched.length === 0 && <p className="mt-4 rounded-2xl border-2 border-dashed border-[var(--border)] p-6 text-center text-[var(--dim)]">日程空了，在下面加第一项，或恢复默认作息。</p>}

<form className="mt-6 rounded-[var(--radius)] border-2 border-[var(--border)] bg-[var(--surface)] p-4 shadow-sm"
onSubmit={(e) => { e.preventDefault(); if (!title.trim()) { setError("写一下要做什么吧。"); return;} add.mutate();}}>
<h3 className="font-bold">加一项安排</h3>
<div className="mt-3 flex flex-wrap gap-2">
<input type="time" aria-label="开始时间" className={inputCls} value={time} onChange={(e) => setTime(e.target.value)} required />
<input aria-label="安排内容" {...FIELDS.addScheduleItem.title} className={`${inputCls} min-w-36 flex-1`} value={title}
onChange={(e) => setTitle(e.target.value)} placeholder="例如：练钢琴" />
<input aria-label="地点" {...FIELDS.addScheduleItem.place} className={`${inputCls} w-28`} value={place}
onChange={(e) => setPlace(e.target.value)} placeholder="地点" />
</div>
{error && <p role="alert" className="mt-2 text-sm text-red-500">{error}</p>}
<button type="submit" disabled={add.isPending}
className="mt-3 flex items-center gap-1.5 rounded-full bg-[var(--accent)] px-5 py-2.5 font-semibold text-[var(--on-accent)] disabled:opacity-60">
<Plus size={17} />加进日程
</button>
</form>
<button type="button" onClick={() => { onReset(); setNotice("已恢复默认作息表。"); }} disabled={resetting}
className="mt-4 flex items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--surface)] px-4 py-2.5 text-sm font-medium disabled:opacity-60">
<RotateCcw size={15} />恢复默认作息表
</button>
</>
);
}

function DiaryTab({ data, onDelete, onAuto, autoPending, setNotice, invalidate}: {
data: State; onDelete: (id: number) => void; onAuto: () => void; autoPending: boolean;
setNotice: (s: string) => void; invalidate: () => void;
}) {
const [author, setAuthor] = useState<"observer" | "character">("observer");
const [title, setTitle] = useState("");
const [body, setBody] = useState("");
const [mood, setMood] = useState("开心");
const [error, setError] = useState("");
const add = useMutation({
mutationFn: () => api.addDiary({ author, title, body, mood}),
onSuccess: () => { setTitle(""); setBody(""); setError(""); setNotice("日记存好啦。"); invalidate();},
onError: (e: Error) => setError(`保存失败：${e.message}`),
});
const inputCls = "w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 py-2.5 outline-none focus:border-[var(--accent)]";
return (
<>
<h2 className="text-xl font-bold">观察日记</h2>
<p className="mt-1 text-sm text-[var(--dim)]">以观察者的视角记下她的小日常，或者替{data.profile.charName}写她自己的日记。</p>
<button type="button" onClick={onAuto} disabled={autoPending}
className="mt-4 flex w-full items-center justify-center gap-2 rounded-full bg-[var(--mint)] py-3 font-semibold text-white shadow disabled:opacity-60">
<Wand2 size={18} />{autoPending? "她正在写…": `让${data.profile.charName}根据今天活动写一篇`}
</button>

<form className="mt-4 rounded-[var(--radius)] border-2 border-[var(--border)] bg-[var(--surface)] p-4 shadow-sm"
onSubmit={(e) => {
e.preventDefault();
if (!title.trim()) { setError("给日记起个标题吧。"); return;}
if (!body.trim()) { setError("正文还空着，写一句也行。"); return;}
add.mutate();
}}>
<div className="flex gap-2">
{([["observer", "我的观察"], ["character", `${data.profile.charName}的日记`]] as const).map(([key, label]) => (
<button key={key} type="button" aria-label={label} aria-pressed={author === key} onClick={() => setAuthor(key)}
className={`rounded-full px-4 py-2 text-sm font-medium ${author === key? "bg-[var(--accent)] text-[var(--on-accent)]": "bg-[var(--surface2)]"}`}>{label}</button>
))}
</div>
<input aria-label="日记标题" {...FIELDS.addDiary.title} className={`${inputCls} mt-3`} value={title}
onChange={(e) => setTitle(e.target.value)} placeholder="标题，例如：她今天笑点很低" />
<textarea aria-label="日记正文" {...FIELDS.addDiary.body} className={`${inputCls} mt-2 min-h-24`} value={body}
onChange={(e) => setBody(e.target.value)} placeholder="记下今天观察到的小事……" />
<div className="mt-2 flex flex-wrap gap-2">
{MOODS.map((m) => (
<button key={m} type="button" aria-label={`心情${m}`} aria-pressed={mood === m} onClick={() => setMood(m)}
className={`rounded-full px-3 py-1.5 text-sm ${mood === m? "bg-[var(--amber)] font-semibold text-[#5c3a00]": "bg-[var(--surface2)]"}`}>{m}</button>
))}
</div>
{error && <p role="alert" className="mt-2 text-sm text-red-500">{error}</p>}
<button type="submit" disabled={add.isPending}
className="mt-3 rounded-full bg-[var(--accent)] px-6 py-2.5 font-semibold text-[var(--on-accent)] disabled:opacity-60">存进日记本</button>
</form>

<div className="mt-6 space-y-3">
{data.diary.length === 0 && (
<p className="rounded-[var(--radius)] border-2 border-dashed border-[var(--border)] bg-[var(--surface)] p-6 text-center text-[var(--dim)]">日记本还空着，写下第一篇观察记录吧。</p>
)}
{data.diary.map((d) => (
<article key={d.id} className="rounded-[var(--radius)] border border-[var(--border)] bg-[var(--surface)] p-4 shadow-sm">
<div className="flex items-start justify-between gap-2">
<div>
<h3 className="font-bold">{d.title}</h3>
<p className="mt-0.5 text-xs text-[var(--dim)]">
{d.day} · {d.author === "character"? `${data.profile.charName}写的`: "观察者记录"}{d.mood? ` · ${d.mood}`: ""}
</p>
</div>
<button type="button" aria-label={`删除日记 ${d.title}`} onClick={() => onDelete(d.id)}
className="shrink-0 rounded-full p-2 text-[var(--dim)]"><Trash2 size={16} aria-hidden /></button>
</div>
<p className="mt-2 whitespace-pre-wrap text-[15px] leading-relaxed">{d.body}</p>
</article>
))}
</div>
</>
);
}

function MeTab({ profile, hasExample, onLoadExample, onClearExample, loadingExample, setNotice, invalidate}: {
profile: Profile; hasExample: boolean; onLoadExample: () => void; onClearExample: () => void;
loadingExample: boolean; setNotice: (s: string) => void; invalidate: () => void;
}) {
return (
<>
<h2 className="text-xl font-bold">我的角色</h2>
<p className="mt-1 text-sm text-[var(--dim)]">
{profile.charName} · {profile.personality}性格 · 最爱{profile.favFood}和{profile.favHobby} · 好感 {profile.affection} 点 · 被戳 {profile.pokeCount} 次
</p>
<section aria-label="编辑角色档案" className="mt-4 rounded-[var(--radius)] border-2 border-[var(--border)] bg-[var(--surface)] p-4 shadow-sm">
<ProfileForm key={`${profile.charName}-${profile.personality}-${profile.color}`}
initial={profile} submitLabel="保存档案" setNotice={setNotice} invalidate={invalidate} />
</section>
<section aria-label="示例数据" className="mt-4 rounded-[var(--radius)] border-2 border-[var(--border)] bg-[var(--surface)] p-4 shadow-sm">
<h3 className="font-bold">示例数据</h3>
<p className="mt-1 text-sm text-[var(--dim)]">示例活动与日记都标着，清空不会动你自己的记录。</p>
<div className="mt-3 flex flex-wrap gap-2">
<button type="button" onClick={onLoadExample} disabled={loadingExample}
className="rounded-full border border-[var(--border)] px-4 py-2.5 text-sm font-medium disabled:opacity-60">
{loadingExample? "载入中…": "载入示例数据"}
</button>
{hasExample && (
<button type="button" onClick={onClearExample}
className="rounded-full border border-red-300 px-4 py-2.5 text-sm font-medium text-red-500">一键清空示例</button>
)}
</div>
</section>
<p className="mt-4 flex items-center gap-1.5 text-xs text-[var(--dim)]"><Home size={13} />角色与记录只存在你自己的空间里，换设备打开也在。</p>
</>
);
}
