import { useState, useEffect } from "react";
import { createRoot } from "react-dom/client";
import {
  Camera,
  BookOpen,
  Globe2,
  Leaf,
  ChevronDown,
  Search,
} from "lucide-react";
import {
  api,
  demo,
  wuhan,
  useBook,
  useSearch,
  type Species,
  type Capture,
  type City,
  type Dex,
} from "./data";
import { Dialog, Photo, Badge, Icon, Recorder } from "./widgets";
import { Viewfinder } from "./Camera";
import { Distribution } from "./Distribution";
import "./style.css";

function App() {
  const [cities, setCities] = useState([wuhan]),
    [city, change] = useState(27985),
    [revision, refresh] = useState(0);
  const [rows, store] = useState<Capture[]>([]),
    [remote, update] = useState<Dex>(),
    [loading, wait] = useState(true);
  const [tab, nav] = useState(0),
    [modal, show] = useState<Species>(),
    [selected, select] = useState<Species>();
  const dex = remote ?? demo(rows);
  useEffect(() => {
    api<City[] | { cities: City[] }>("cities")
      .then((r) => {
        const list = Array.isArray(r) ? r : r.cities;
        if (list?.length) setCities(list);
      })
      .catch(() => {});
  }, [revision]);
  const [failed, fail] = useState(false);
  useEffect(() => {
    let active = true;
    wait(true);
    fail(false);
    api<Dex>("dex?city_id=" + city)
      .then((d) => {
        if (!active) return;
        if (!d.entries || !d.presets) throw Error();
        update({
          ...d,
          presets: d.presets.map((p) => ({
            ...d.entries.find((e) => e.taxon_id === p.taxon_id),
            ...p,
          })),
        });
      })
      .catch(() => {
        if (active) {
          fail(true);
        }
      })
      .finally(() => {
        if (active) wait(false);
      });
    return () => {
      active = false;
    };
  }, [city, revision]);
  function go(i: number) {
    nav(i);
    window.scrollTo(0, 0);
  }
  function reload() {
    refresh((n) => n + 1);
  }
  function offline(s: Species) {
    const id = String(Date.now());
    const c = {
      id,
      taxon_id: s.taxon_id,
      created_at: new Date().toLocaleString(),
      name_zh: s.name_zh,
      nickname: "",
      note: "",
      audio_data: null,
      photo_data: s.photo_url,
    };
    store([c, ...rows]);
    show({
      ...s,
      capture_id: id,
      is_reunion: s.unlocked,
      encounter_count: (s.encounter_count || 0) + 1,
    });
  }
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
          <span className="subtitle">城市自然手账</span>
          <nav>
            {["拍照识物", "城市图鉴", "时空分布"].map((t, i) => {
              const Glyph = [Camera, BookOpen, Globe2][i];
              return (
                <button
                  key={t}
                  aria-current={tab === i ? "page" : undefined}
                  onClick={() => go(i)}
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
        {failed && (
          <div className="notice">
            {remote
              ? "图鉴更新失败，显示上次数据"
              : "离线演示 · 样本记录仅本页有效"}
            <button onClick={reload}>重新连接</button>
          </div>
        )}
        {tab === 0 ? (
          <Viewfinder
            dex={loading && !remote ? { ...dex, presets: [] } : dex}
            offline={offline}
            found={(s) => {
              show(s);
              reload();
            }}
          />
        ) : tab === 1 ? (
          <Catalogue
            key={city}
            dex={dex}
            cities={cities}
            city={city}
            change={(n) => {
              change(n);
              select(undefined);
            }}
            show={show}
            loading={loading}
          />
        ) : (
          <Distribution
            dex={dex}
            species={
              (!!selected?.demo === !!dex.demo ? selected : undefined) ??
              dex.presets[0] ??
              dex.entries[0]
            }
            select={select}
          />
        )}
      </main>
      {modal && (
        <Details
          species={modal}
          dex={dex}
          close={() => show(undefined)}
          jump={(s) => {
            show(undefined);
            select(s);
            go(2);
          }}
          saved={(fields) => {
            if (modal.demo)
              store(
                rows.map((c) =>
                  c.id === modal.capture_id ? { ...c, ...fields } : c,
                ),
              );
            else reload();
            show({ ...modal, ...fields });
          }}
        />
      )}
    </>
  );
}
function Catalogue({
  dex,
  cities,
  city,
  change,
  show,
  loading,
}: {
  dex: Dex;
  cities: City[];
  city: number;
  change: (n: number) => void;
  show: (s: Species) => void;
  loading: boolean;
}) {
  const [q, search] = useState(""),
    [category, filter] = useState("全部"),
    [rarity, rank] = useState("全部");
  const { list, error } = useSearch(dex, q);
  const entries = list.filter(
    (e) =>
      (rarity === "全部" || e.rarity === rarity) &&
      (category === "全部" ||
        (category === "已解锁"
          ? e.unlocked
          : category === "其他"
            ? !["鸟类", "植物", "昆虫"].includes(e.category)
            : category === e.category)),
  );
  return (
    <>
      <div className="row toolbar">
        <label className="location">
          <select
            className="appearance-none"
            aria-label="切换城市"
            value={loading ? city : dex.city_id}
            onChange={(e) => change(+e.target.value)}
          >
            {cities.map((c) => (
              <option key={c.place_id} value={c.place_id}>
                {c.name}
              </option>
            ))}
          </select>
          <ChevronDown size={16} />
        </label>
        <label className="search row">
          <Search size={18} />
          <input
            type="search"
            placeholder="搜索全城物种百科"
            value={q}
            onChange={(e) => search(e.target.value)}
          />
        </label>
      </div>
      {loading && city !== dex.city_id ? (
        <p>正在读取城市名录…</p>
      ) : (
        <>
          <div className="progress">
            {dex.city}图鉴已解锁 <strong>{dex.unlocked_count}</strong> /{" "}
            {dex.dex_size} · 全城记录 {dex.total_city_species.toLocaleString()}{" "}
            种<progress max={dex.dex_size || 1} value={dex.unlocked_count} />
          </div>
          <div className="filters">
            {["全部", "鸟类", "植物", "昆虫", "其他", "已解锁"].map((c) => (
              <button
                key={c}
                aria-pressed={category === c}
                onClick={() => filter(c)}
              >
                {c}
              </button>
            ))}
          </div>
          <div className="filters">
            {["全部", "N", "R", "SR", "SSR"].map((r) => (
              <button
                key={r}
                aria-pressed={rarity === r}
                onClick={() => rank(r)}
              >
                {r}
              </button>
            ))}
          </div>
          {error && <p>全城检索暂不可用，仅显示本页匹配结果。</p>}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
            {entries.map((e) => (
              <button
                className="entry"
                key={e.taxon_id}
                onClick={() => show(e)}
              >
                <Photo
                  locked={!e.unlocked}
                  src={e.captures?.[0]?.photo_data || e.photo_url}
                />
                <div className="row">
                  <small>
                    #{String(e.dex_no ?? e.taxon_id).padStart(3, "0")}
                  </small>
                  <Badge r={e.rarity} />
                </div>
                <strong>{e.unlocked || q.trim() ? e.name_zh : "???"}</strong>
                <small>
                  {e.unlocked
                    ? (e.nickname || e.name_zh) +
                      " · 相遇 ×" +
                      e.encounter_count
                    : e.category + " · 查看百科"}
                </small>
              </button>
            ))}
          </div>
          {!entries.length && <p>没有符合条件的物种</p>}
        </>
      )}
    </>
  );
}
type Notes = Pick<Capture, "name_zh" | "nickname" | "note" | "audio_data">;
function Details({
  species,
  dex,
  jump,
  close,
  saved,
}: {
  species: Species;
  dex: Dex;
  jump: (s: Species) => void;
  close: () => void;
  saved: (n: Notes) => void;
}) {
  const result = species.capture_id != null;
  const { item, status } = useBook(species, dex.city_id, result);
  const s = result ? species : item;
  const [name, rename] = useState(s.name_zh),
    [nick, setNick] = useState(s.nickname || ""),
    [note, write] = useState(""),
    [audio, sound] = useState<string | null>(null),
    [recording, record] = useState(false),
    [busy, wait] = useState(false),
    [message, tell] = useState("");
  const captures = s.user_captures?.length ? s.user_captures : s.captures || [];
  async function save() {
    const fields = {
      name_zh: name.trim(),
      nickname: nick.trim(),
      note,
      audio_data: audio,
    };
    wait(true);
    try {
      if (!s.demo) await api("captures/" + s.capture_id, fields, "PATCH");
      saved(fields);
      tell("手账已保存");
    } catch {
      tell("保存失败，请重试");
    } finally {
      wait(false);
    }
  }
  return (
    <Dialog close={busy ? undefined : close}>
      <b className="warm">
        {result
          ? s.is_reunion
            ? "✨ 第 " + s.encounter_count + " 次重逢"
            : "✓ 已自动解锁入库"
          : "自然博物百科"}
        {s.demo && " · 演示"}
      </b>
      <div className="identity">
        <Photo src={s.photo_url} />
        <div>
          <div className="row">
            <Icon c={s.category} />
            {s.category}
            <Badge r={s.rarity} />
          </div>
          <h2>{s.name_zh}</h2>
          <i>{s.name_sci}</i>
        </div>
      </div>
      {status && <small>{status}</small>}
      <small>
        {s.rarity_label} ·{" "}
        {s.rarity_reason ||
          dex.city +
            "目击 " +
            s.city_count +
            " 次 · 全城排第 " +
            s.rank +
            " 名"}
      </small>
      {!result && (
        <>
          <p>
            {s.taxonomy
              ?.map((t) => t.rank + " · " + (t.name_zh || t.name_sci))
              .join(" › ")}
          </p>
          <strong>
            全球目击 {s.global_observations?.toLocaleString() ?? "—"} 次 · IUCN{" "}
            {s.conservation_status || "暂无评估"}
          </strong>
        </>
      )}
      <p>{s.summary}</p>
      <div>
        <h3>辨认要点</h3>
        {s.identification_tips?.slice(0, 3).map((tip, i) => (
          <p key={i}>
            {i + 1}. {tip}
          </p>
        ))}
      </div>
      {s.habitat_season && (
        <div>
          <h3>生境与季节</h3>
          <p>{s.habitat_season}</p>
        </div>
      )}
      {s.gentle_reminder && (
        <blockquote>温柔相处 · {s.gentle_reminder}</blockquote>
      )}
      {result ? (
        <details>
          <summary>
            补充此刻手账（可选）
            <ChevronDown size={17} />
          </summary>
          <label>
            物种名
            <input value={name} onChange={(e) => rename(e.target.value)} />
          </label>
          <label>
            专属昵称
            <input value={nick} onChange={(e) => setNick(e.target.value)} />
          </label>
          <label>
            此刻心情
            <input value={note} onChange={(e) => write(e.target.value)} />
          </label>
          <Recorder
            value={audio}
            change={sound}
            busy={recording}
            setBusy={record}
          />
          <button
            className="link"
            disabled={busy || recording || !name.trim()}
            onClick={save}
          >
            保存手账
          </button>
          <small role="status">{message}</small>
        </details>
      ) : (
        <>
          <div className="row link">
            <a
              target="_blank"
              rel="noreferrer"
              href={
                s.wikipedia_url ||
                "https://zh.wikipedia.org/wiki/" + encodeURIComponent(s.name_zh)
              }
            >
              维基百科 ↗
            </a>
            {!s.demo && (
              <a
                target="_blank"
                rel="noreferrer"
                href={"https://www.inaturalist.org/taxa/" + s.taxon_id}
              >
                iNaturalist ↗
              </a>
            )}
          </div>
          {!!captures.length && <h3>重逢时间线</h3>}
          {captures.map((c, i) => (
            <article key={c.id ?? i}>
              <small>
                {c.created_at} · {c.nickname || c.name_zh}
              </small>
              <Photo src={c.photo_data || s.photo_url} />
              <p>{c.note}</p>
              {c.audio_data && <audio controls src={c.audio_data} />}
            </article>
          ))}
        </>
      )}
      <button className="primary" disabled={busy} onClick={() => jump(s)}>
        🌍{" "}
        {result ? "查看它的时空分布与四季变化" : "在地图上看它的分布与时间轴"}
      </button>
    </Dialog>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
