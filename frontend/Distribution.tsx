import { useEffect, useRef, useState } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { Search } from "lucide-react";
import { useBook, useSearch, type Dex, type Species } from "./data";
import { Icon, Badge } from "./widgets";

export function Distribution({
  dex,
  species,
  select,
}: {
  dex: Dex;
  species: Species;
  select: (s: Species) => void;
}) {
  const [q, search] = useState(""),
    [open, toggle] = useState(false);
  const { list, error } = useSearch(dex, q);
  if (!species) return <p>暂无物种数据</p>;
  function choose(s: Species) {
    select(s);
    toggle(false);
    search("");
  }
  return (
    <section className="distribution">
      <div className="row picker">
        <h2>
          <Icon c={species.category} />
          {species.name_zh}
          <Badge r={species.rarity} />
        </h2>
        <label className="row search">
          <Search size={17} />
          <input
            placeholder="搜索切换物种"
            type="search"
            value={q}
            onFocus={() => toggle(true)}
            onBlur={() => toggle(false)}
            onKeyDown={(e) => {
              if (e.key === "Escape") toggle(false);
              if (e.key === "Enter" && list[0]) choose(list[0]);
            }}
            onChange={(e) => {
              toggle(true);
              search(e.target.value);
            }}
          />
        </label>
        {open && (
          <div className="options" onMouseDown={(e) => e.preventDefault()}>
            {error && <small>仅显示本地结果</small>}
            {list.map((s) => (
              <button key={s.taxon_id} onClick={() => choose(s)}>
                {s.name_zh} <i>{s.name_sci}</i>
              </button>
            ))}
            {!list.length && "暂无匹配"}
          </div>
        )}
      </div>
      <div className="filters shortcuts">
        {dex.presets.map((s, i) => (
          <button
            key={s.taxon_id}
            aria-pressed={species.taxon_id === s.taxon_id}
            onClick={() => choose(s)}
          >
            {s.category === "植物"
              ? "🌸 植物花果"
              : i === 0
                ? "🪽 候鸟迁徙"
                : s.name_zh === "鹊鸲" || i === 2
                  ? "🐦 " + dex.city + "留鸟"
                  : "✦ 精选"}{" "}
            · {s.name_zh}
          </button>
        ))}
      </div>
      <Atlas key={species.taxon_id} species={species} dex={dex} />
    </section>
  );
}
function Atlas({ species, dex }: { species: Species; dex: Dex }) {
  const { item: s, status } = useBook(species, dex.city_id);
  const el = useRef<HTMLDivElement>(null),
    map = useRef<L.Map | null>(null),
    current = useRef<L.TileLayer | null>(null);
  const [annual, mode] = useState(false),
    [index, set] = useState(0),
    [phase, filter] = useState(0),
    [playing, play] = useState(false);
  const [baseError, baseFail] = useState(false),
    [heatError, heatFail] = useState(false);
  const dual = s.category === "植物" && !annual;
  const start = annual ? 2016 : 1,
    count = annual ? 11 : 12,
    time = start + index,
    t = s.timeline;
  const url =
    "https://api.inaturalist.org/v1/colored_heatmap/{z}/{x}/{y}.png?taxon_id=" +
    s.taxon_id +
    (annual ? "&year=" : "&month=") +
    time +
    (dual && phase ? "&term_id=12&term_value_id=" + phase : "");
  useEffect(() => {
    const m = (map.current = L.map(el.current!, {
      minZoom: 2,
      maxZoom: 16,
    }).setView([35, 105], 4));
    L.tileLayer(
      "https://webrd0{s}.is.autonavi.com/appmaptile?lang=zh_cn&size=1&scale=1&style=8&x={x}&y={y}&z={z}",
      {
        subdomains: ["1", "2", "3", "4"],
        className: "paperTiles",
        attribution: "© 高德地图 · iNaturalist",
      },
    )
      .on("tileerror", () => baseFail(true))
      .on("tileload", () => baseFail(false))
      .addTo(m);
    const resize = new ResizeObserver(() => m.invalidateSize());
    resize.observe(el.current!);
    return () => {
      resize.disconnect();
      m.remove();
      current.current = null;
    };
  }, []);
  useEffect(() => {
    if (s.demo) return;
    const m = map.current!;
    const layer = L.tileLayer(url, { opacity: 0, zIndex: 5 });
    let errors = false;
    layer.on("tileerror", () => {
      errors = true;
    });
    layer.once("load", () => {
      heatFail(errors);
      const old = current.current;
      current.current = layer;
      layer.setOpacity(0.87);
      if (old) {
        old.setOpacity(0);
        setTimeout(() => old.remove(), 260);
      }
    });
    layer.addTo(m);
    return () => {
      if (current.current !== layer) layer.remove();
    };
  }, [url, s.demo]);
  useEffect(() => {
    const group = L.layerGroup().addTo(map.current!);
    for (const c of s.user_captures?.length
      ? s.user_captures
      : s.captures || []) {
      if (typeof c.lat !== "number" || typeof c.lng !== "number") continue;
      const label = document.createElement("span");
      label.textContent = [c.created_at, c.nickname, c.note]
        .filter(Boolean)
        .join(" · ");
      L.marker([c.lat, c.lng], {
        icon: L.divIcon({
          className: "pin",
          iconSize: [22, 22],
          iconAnchor: [11, 24],
        }),
      })
        .bindPopup(label)
        .addTo(group);
    }
    return () => {
      group.remove();
    };
  }, [s.user_captures, s.captures]);
  useEffect(() => {
    if (!playing) return;
    const timer = setInterval(() => set((i) => (i + 1) % count), 1200);
    return () => clearInterval(timer);
  }, [playing, count]);
  const points = Array.from({ length: count }, (_, i) => {
    const k = start + i;
    return dual
      ? [t?.phenology?.flowering?.[k] ?? 0, t?.phenology?.fruiting?.[k] ?? 0]
      : [(annual ? t?.yearly_city : t?.monthly_global)?.[k] ?? 0];
  });
  const max = Math.max(1, ...points.flat());
  return (
    <>
      <div className="atlas">
        <div ref={el} className="map" />
        <div className="views">
          <button onClick={() => map.current?.setView([dex.lat, dex.lng], 11)}>
            当前城市
          </button>
          <button onClick={() => map.current?.setView([35, 105], 4)}>
            全中国
          </button>
          <button onClick={() => map.current?.setView([25, 50], 2)}>
            全球
          </button>
        </div>
        {(baseError || heatError || s.demo) && (
          <small className="mapNote">
            {s.demo
              ? "离线演示 · 无实时热力"
              : baseError
                ? "底图加载受限"
                : "部分热力瓦片未加载"}
          </small>
        )}
      </div>
      <section className="timeline">
        <div className="filters">
          {["四季月份", "历年变迁"].map((v, i) => (
            <button
              key={v}
              aria-pressed={annual === !!i}
              onClick={() => {
                mode(!!i);
                set(0);
                filter(0);
              }}
            >
              {v}
            </button>
          ))}
          {dual &&
            [0, 13, 14].map((p, i) => (
              <button
                key={p}
                aria-pressed={p === phase}
                onClick={() => filter(p)}
              >
                {["全部", "🌸 开花", "🍒 结果"][i]}
              </button>
            ))}
        </div>
        <div className="row state">
          <b>
            {time}
            {annual ? "年" : "月"} ·{" "}
            {status ||
              (annual
                ? dex.city + "观测"
                : t?.month_labels?.[time] || "物种活动")}
          </b>
          <small>
            {dual ? "开花 / 结果" : annual ? dex.city : "全球"}{" "}
            {points[index].join(" / ")} 次
          </small>
        </div>
        <svg
          className="chart"
          viewBox={`0 0 ${count * 28} 50`}
          preserveAspectRatio="none"
          aria-label="观测次数"
        >
          {points.map((values, i) => (
            <g key={i} opacity={i === index ? 1 : 0.48} onClick={() => set(i)}>
              <rect
                x={28 * i}
                width="28"
                height="50"
                fill={i === index ? "#f6eaca" : "transparent"}
                rx="4"
              />
              {values.map((v, j) => {
                const h = (44 * v) / max;
                return (
                  <rect
                    key={j}
                    x={28 * i + (dual ? 6 + j * 9 : 8)}
                    width={dual ? 7 : 12}
                    y={49 - h}
                    height={h}
                    rx="2"
                    fill={
                      dual
                        ? j
                          ? "#779443"
                          : "#ef866c"
                        : i === index
                          ? "#d97706"
                          : "#38775d"
                    }
                  >
                    <title>
                      {start + i} · {v} 次
                    </title>
                  </rect>
                );
              })}
            </g>
          ))}
        </svg>
        <input
          type="range"
          aria-label={annual ? "年份" : "月份"}
          min={start}
          max={start + count - 1}
          value={time}
          onChange={(e) => set(+e.target.value - start)}
        />
        <div className="ticks">
          {points.map((_, i) => (
            <button key={i} onClick={() => set(i)}>
              {annual ? String(start + i).slice(2) : i + 1}
            </button>
          ))}
        </div>
        <button className="primary play" onClick={() => play(!playing)}>
          {playing ? "⏸ 暂停" : "▶ 播放"}
        </button>
      </section>
    </>
  );
}
