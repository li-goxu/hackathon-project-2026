import { useState, useEffect, useRef } from "react";
import { createRoot } from "react-dom/client";
import {
  BookOpen,
  Camera,
  CheckCircle2,
  Circle,
  Compass,
  Map,
  MapPin,
  ChevronDown,
  ArrowUpRight,
  NotebookPen,
  Leaf,
  Sparkles,
  ScanLine,
  LoaderCircle,
} from "lucide-react";
import {
  api,
  demo,
  point,
  type Dex,
  type Atlas,
  type Entry,
  type Species,
  type Result,
  type Capture,
} from "./data";
import {
  Photo,
  Badge,
  Icon,
  Dialog,
  Recorder,
  compress,
  MapPage,
} from "./widgets";
import "./style.css";

const tabs = ["探索捕捉", "武汉图鉴", "探索分布"];
const initial = demo([]);
function App() {
  const [{ dex, map }, update] = useState<{ dex: Dex; map: Atlas }>(initial);
  const [mode, status] = useState<"loading" | "online" | "demo">("loading"),
    [sync, syncing] = useState(false);
  const [tab, nav] = useState(0),
    [place, move] = useState(point(initial.map.zones[0]));
  const [category, filter] = useState("全部"),
    [rarity, rank] = useState("全部");
  const [detail, show] = useState<Entry>(),
    [result, set] = useState<Result>(),
    [photo, picture] = useState("");
  const [nick, name] = useState(""),
    [note, write] = useState(""),
    [audio, sound] = useState<string | null>(null);
  const [busy, wait] = useState(""),
    [recording, record] = useState(false),
    [edit, editing] = useState(false);
  const [error, warn] = useState(""),
    [toast, tell] = useState("");
  const retry = useRef<() => void>(() => {}),
    timer = useRef(0);
  async function refresh(saved = false) {
    syncing(true);
    warn("");
    try {
      const [dex, map] = await Promise.all([
        api<Dex>("dex"),
        api<Atlas>("map"),
      ]);
      if (!dex.entries?.length || !map.zones?.length) throw Error();
      update({ dex, map });
      status("online");
      move((p) => {
        const z = map.zones.find((z) => z.name === p.zone);
        return z &&
          p.lat === initial.map.zones[0].lat &&
          p.lng === initial.map.zones[0].lng
          ? point(z)
          : p;
      });
    } catch {
      if (mode === "loading") status("demo");
      else {
        warn(saved ? "记录已保存，刷新失败" : "服务暂不可达");
        retry.current = () => refresh();
      }
    } finally {
      syncing(false);
    }
  }
  useEffect(() => {
    void refresh();
  }, []);
  const list = dex.entries;
  const samples = [
    ...(dex.presets || []).map((s) => ({
      ...list.find((e) => e.taxon_id === s.taxon_id),
      ...s,
    })),
    ...list,
  ]
    .filter((s, i, a) => a.findIndex((x) => x.taxon_id === s.taxon_id) === i)
    .slice(0, 4);
  function close() {
    set(undefined);
    show(undefined);
    record(false);
    warn("");
  }
  async function identify(s?: Species, file?: File) {
    wait("正在辨认这位新朋友…");
    warn("");
    picture(s?.photo_url || "");
    try {
      const src = file ? await compress(file) : s?.photo_url || "";
      picture(src);
      let r: Result;
      if (mode === "demo") {
        const entry = demo(map.captures).samples.find(
          (e) => e.taxon_id === s?.taxon_id,
        );
        if (!entry) throw Error();
        const last = entry.captures[0];
        r = {
          ...entry,
          is_reunion: !!last,
          previous_encounters: entry.encounter_count,
          last_seen_hint: last
            ? "上次在 " + last.zone + " · " + last.created_at
            : "",
          is_shiny_offzone: !entry.zones.includes(place.zone),
          rarity_reason: "演示样本 · 暂无武汉观测数据",
        };
        await new Promise((resolve) => setTimeout(resolve, 600));
      } else {
        r = await api<Result>("identify", {
          ...place,
          image_base64: file
            ? src
            : s?.photo_url?.startsWith("data:")
              ? src
              : "",
          preset_taxon_id: s?.taxon_id ?? null,
        });
        if (!r.name_zh) throw Error();
      }
      set(r);
      name(r.suggested_nickname || "");
      write("");
      sound(null);
      editing(false);
    } catch {
      warn("识别未完成，请检查网络或选择其他照片");
      retry.current = () => identify(s, file);
    } finally {
      wait("");
    }
  }
  async function save() {
    if (!result) return;
    const {
      taxon_id,
      name_zh,
      name_sci,
      category,
      rarity,
      poetic_quote,
      fun_fact,
    } = result;
    const body = {
      taxon_id,
      name_zh: name_zh.trim(),
      name_sci,
      category,
      rarity,
      poetic_quote,
      fun_fact,
      ...place,
      nickname: nick.trim(),
      note,
      photo_data: photo,
      audio_data: audio,
    };
    wait("正在收入图鉴");
    warn("");
    try {
      if (mode === "demo") {
        const c: Capture = {
          ...body,
          id: String(Date.now()),
          created_at: new Date().toLocaleString("zh-CN"),
        };
        update(demo([c, ...map.captures]));
      } else {
        const response = await api<{ ok: boolean }>("captures", body);
        if (!response.ok) throw Error();
      }
      close();
      tell("已收入图鉴 · " + (nick.trim() || name_zh));
      clearTimeout(timer.current);
      timer.current = window.setTimeout(() => tell(""), 3000);
      if (mode === "online") await refresh(true);
    } catch {
      warn("保存未确认，请检查连接后重试");
      retry.current = save;
    } finally {
      wait("");
    }
  }
  const notice = error && (
    <div role="alert" className="notice">
      {error} <button onClick={() => retry.current()}>重试</button>
    </div>
  );
  const done = dex.quests.filter((q) => q.done).length;
  const entries = list.filter(
    (e) =>
      (rarity === "全部" || e.rarity === rarity) &&
      (category === "全部" ||
        (category === "仅看已点亮"
          ? e.unlocked
          : category === "其他"
            ? !["植物", "鸟类", "昆虫"].includes(e.category)
            : category === e.category)),
  );
  const disabled = sync || mode === "loading";
  const location = (
    <label className="location">
      <MapPin size={17} />
      <select
        aria-label="探索片区"
        className="appearance-none bg-transparent pr-5"
        value={place.zone}
        onChange={(e) =>
          move(point(map.zones.find((z) => z.name === e.target.value)!))
        }
      >
        {map.zones.map((z) => (
          <option key={z.name}>{z.name}</option>
        ))}
      </select>
      <ChevronDown size={15} />
    </label>
  );
  return (
    <>
      <header>
        <div className="wrap row">
          <div className="brand row">
            <span>
              <Leaf />
            </span>
            野遇
          </div>
          <span className="subtitle">武汉万物图鉴</span>
          <nav>
            {tabs.map((t, i) => {
              const Glyph = [Compass, BookOpen, Map][i];
              return (
                <button
                  key={t}
                  aria-current={tab === i ? "page" : undefined}
                  onClick={() => {
                    nav(i);
                    window.scrollTo(0, 0);
                  }}
                >
                  <Glyph size={19} />
                  {t}
                </button>
              );
            })}
          </nav>
        </div>
      </header>
      <main className="wrap">
        {mode === "demo" && (
          <div className="notice">
            服务暂不可达 · 可体验四个样本，记录仅在本页有效。
            <button disabled={sync} onClick={() => refresh()}>
              {sync ? "连接中…" : "重试连接"}
            </button>
          </div>
        )}
        {!result && notice}
        {mode === "loading" ? (
          <div className="loading">
            <LoaderCircle className="animate-spin" />
            正在翻开图鉴…
          </div>
        ) : tab === 0 ? (
          <>
            <section className="status">
              <div className="progress">
                <div className="row">
                  <BookOpen size={20} />
                  武汉万物图鉴{" "}
                  <span>
                    已点亮 <strong>{dex.unlocked_count}</strong> /{" "}
                    {dex.dex_size}
                  </span>
                </div>
                <progress max={dex.dex_size} value={dex.unlocked_count} />
                <small>
                  全市共 {dex.total_city_species.toLocaleString("en-US")} 种
                </small>
              </div>
              <details open>
                <summary>
                  <NotebookPen size={18} />
                  今日自然探索小任务{" "}
                  <b>
                    {done} / {dex.quests.length}
                  </b>
                  <ChevronDown size={17} />
                </summary>
                <div className="tasks">
                  {dex.quests.map((q) => (
                    <span key={q.id} className={q.done ? "done" : ""}>
                      {q.done ? <CheckCircle2 /> : <Circle />}
                      {q.title}
                    </span>
                  ))}
                </div>
              </details>
            </section>
            <section className="hero">
              {location}
              <h1>
                今天，会遇见谁<span>？</span>
              </h1>
              <p>把路过的花鸟虫鱼，记进你的武汉自然手账。</p>
              <label className="primary">
                <Camera />
                拍照 / 上传发现
                <input
                  className="sr-only"
                  type="file"
                  accept="image/*"
                  capture="environment"
                  disabled={disabled}
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    e.target.value = "";
                    if (file) {
                      if (mode === "demo") {
                        warn("上传识别需要连接服务");
                        retry.current = () => refresh();
                      } else identify(undefined, file);
                    }
                  }}
                />
              </label>
            </section>
            <section>
              <div className="sectionTitle">
                <h2>
                  <Sparkles size={21} />
                  一键体验武汉偶遇
                </h2>
                <small>点击样本，立即识别</small>
              </div>
              <div className="samples">
                {samples.map((s) => (
                  <button
                    className="sample"
                    disabled={disabled}
                    key={s.taxon_id}
                    onClick={() => identify(s)}
                  >
                    <Photo src={s.photo_url} />
                    <div className="row">
                      <Icon c={s.category} />
                      {s.name_zh}
                      <ArrowUpRight size={17} />
                    </div>
                    <i>{s.name_sci}</i>
                  </button>
                ))}
              </div>
            </section>
          </>
        ) : tab === 1 ? (
          <>
            <h2>武汉图鉴</h2>
            <div className="filters">
              {["全部", "鸟类", "植物", "昆虫", "其他", "仅看已点亮"].map(
                (c) => (
                  <button
                    key={c}
                    aria-pressed={category === c}
                    onClick={() => filter(c)}
                  >
                    {c}
                  </button>
                ),
              )}
              <select
                aria-label="稀有度"
                value={rarity}
                onChange={(e) => rank(e.target.value)}
              >
                {["全部", "N", "R", "SR", "SSR"].map((r) => (
                  <option value={r} key={r}>
                    {r === "全部" ? "全部稀有度" : r}
                  </option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
              {entries.map((e) => (
                <button
                  className="entry"
                  key={e.taxon_id}
                  disabled={!e.unlocked}
                  onClick={() => show(e)}
                >
                  <Photo
                    locked={!e.unlocked}
                    src={e.captures?.[0]?.photo_data || e.photo_url}
                  />
                  <div className="row">
                    <small>#{String(e.dex_no).padStart(3, "0")}</small>
                    <Badge r={e.rarity} />
                  </div>
                  <strong>{e.unlocked ? e.name_zh : "???"}</strong>
                  <small>
                    {e.unlocked
                      ? (e.nickname || e.name_zh) +
                        " · 相遇 ×" +
                        e.encounter_count
                      : e.zones?.[0] || "武汉"}
                  </small>
                </button>
              ))}
            </div>
            {!entries.length && <p>没有符合条件的物种，试试其他筛选。</p>}
          </>
        ) : (
          <MapPage
            atlas={map}
            entries={list}
            go={(p) => {
              move(p);
              nav(0);
              window.scrollTo(0, 0);
            }}
          />
        )}
      </main>
      {busy && !result && (
        <Dialog>
          <div className="scan">
            <Photo src={photo} />
            <ScanLine />
            {busy}
          </div>
        </Dialog>
      )}
      {result && (
        <Dialog close={busy ? undefined : close}>
          {result.is_reunion && (
            <div className="warm">
              ✨ 第 {result.previous_encounters + 1} 次重逢
              <small>{result.last_seen_hint}</small>
            </div>
          )}
          <div className="identity">
            <Photo src={photo || result.photo_url} />
            <div>
              <div className="row">
                <Icon c={result.category} />
                {result.category}
                <Badge r={result.rarity} />
              </div>
              {edit ? (
                <input
                  aria-label="物种名"
                  value={result.name_zh}
                  onChange={(e) => set({ ...result, name_zh: e.target.value })}
                />
              ) : (
                <h2>{result.name_zh}</h2>
              )}
              <i>{result.name_sci}</i>
              <button className="link" onClick={() => editing(!edit)}>
                {edit ? "完成修改" : "微调物种名"}
              </button>
            </div>
          </div>
          {result.is_shiny_offzone && <b className="warm">✨ 异地奇遇</b>}
          <small>
            {result.rarity_reason ||
              "武汉累计记录 " +
                result.wuhan_count +
                " 次 · " +
                result.rarity_label}
          </small>
          <blockquote>{result.poetic_quote}</blockquote>
          <p>生态小贴士 · {result.fun_fact}</p>
          <label>
            专属昵称
            <input
              value={nick}
              onChange={(e) => name(e.target.value)}
              placeholder="给它起个名字"
            />
          </label>
          <label>
            此刻心情
            <input
              value={note}
              onChange={(e) => write(e.target.value)}
              placeholder="写一句相遇时的心情…"
            />
          </label>
          <div>{place.zone}</div>
          <Recorder
            value={audio}
            change={sound}
            busy={recording}
            setBusy={record}
          />
          {notice}
          <button
            className="primary"
            disabled={!!busy || recording || !result.name_zh.trim()}
            onClick={save}
          >
            <BookOpen />
            {busy || "收入图鉴"}
          </button>
        </Dialog>
      )}
      {detail && (
        <Dialog close={close}>
          <h2>
            {detail.name_zh}
            <Badge r={detail.rarity} />
          </h2>
          <i>{detail.name_sci}</i>
          <div className="filters">
            {detail.zones?.map((z) => (
              <span key={z}>{z}</span>
            ))}
          </div>
          <h3>重逢时间线 · {detail.encounter_count}</h3>
          {[...(detail.captures || [])]
            .sort((a, b) => b.created_at.localeCompare(a.created_at))
            .map((c) => (
              <article key={c.id}>
                <small>
                  {c.created_at} · {c.zone}
                </small>
                <Photo src={c.photo_data || detail.photo_url} />
                <strong>{c.nickname || c.name_zh}</strong>
                <p>{c.note}</p>
                {c.audio_data && <audio controls src={c.audio_data} />}
              </article>
            ))}
        </Dialog>
      )}
      {toast && (
        <div role="status" className="toast">
          ✦ {toast}
        </div>
      )}
    </>
  );
}
createRoot(document.getElementById("root")!).render(<App />);

