import { useEffect, useState } from "react";
export type City = { place_id: number; name: string; lat: number; lng: number };
export const wuhan: City = {
  place_id: 27985,
  name: "武汉",
  lat: 30.59,
  lng: 114.3,
};
export type Capture = {
  id: string;
  taxon_id: number;
  name_zh: string;
  created_at: string;
  nickname: string;
  note: string;
  audio_data: string | null;
  photo_data: string;
  lat?: number;
  lng?: number;
};
type Series = Record<number, number>;
export type Timeline = {
  monthly_global: Series;
  monthly_city: Series;
  yearly_city: Series;
  phenology?: { flowering: Series; fruiting: Series };
  month_labels: Partial<Record<number, string>>;
};
export type Species = {
  taxon_id: number;
  name_zh: string;
  name_sci: string;
  category: string;
  photo_url: string;
  rarity: string;
  rarity_label: string;
  rarity_reason: string;
  city_count: number;
  rank: number;
  dex_no?: number;
  unlocked?: boolean;
  encounter_count?: number;
  nickname?: string;
  captures?: Capture[];
  user_captures?: Capture[];
  summary?: string;
  identification_tips?: string[];
  gentle_reminder?: string;
  habitat_season?: string;
  wikipedia_url?: string;
  global_observations?: number;
  conservation_status?: string;
  taxonomy?: { rank: string; name_zh: string; name_sci: string }[];
  timeline?: Timeline;
  capture_id?: string;
  is_reunion?: boolean;
  demo?: boolean;
};
export type Dex = {
  city_id: number;
  city: string;
  lat: number;
  lng: number;
  total_city_species: number;
  dex_size: number;
  unlocked_count: number;
  presets: Species[];
  entries: Species[];
  demo?: boolean;
};
export async function api<T>(
  path: string,
  body?: unknown,
  method = "POST",
): Promise<T> {
  const res = await fetch("/api/" + path, {
    signal: AbortSignal.timeout(body ? 45000 : 15000),
    ...(body
      ? {
          method,
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        }
      : {}),
  });
  if (!res.ok) throw Error();
  return res.status === 204 ? (undefined as T) : res.json();
}
export function useBook(s: Species, city: number, skip = false) {
  const [book, set] = useState<Species>();
  const [failed, fail] = useState(false);
  useEffect(() => {
    let active = true;
    set(undefined);
    fail(false);
    if (!skip && !s.demo)
      api<Species>("species/" + s.taxon_id + "/encyclopedia?city_id=" + city)
        .then((b) => {
          if (active) set(b);
        })
        .catch(() => {
          if (active) fail(true);
        });
    return () => {
      active = false;
    };
  }, [s.taxon_id, s.demo, city, skip]);
  return {
    item: book?.taxon_id === s.taxon_id ? { ...s, ...book } : s,
    status:
      skip || s.demo || book ? "" : failed ? "百科暂不可用" : "正在读取百科…",
  };
}
export function useSearch(dex: Dex, q: string) {
  const [results, set] = useState<Species[]>();
  const [error, warn] = useState(false);
  useEffect(() => {
    let active = true;
    set(undefined);
    warn(false);
    if (!q.trim() || dex.demo) return;
    const timer = setTimeout(
      () =>
        api<Dex>(
          "dex?city_id=" + dex.city_id + "&q=" + encodeURIComponent(q.trim()),
        )
          .then((d) => {
            if (active) set(d.entries);
          })
          .catch(() => {
            if (active) warn(true);
          }),
      300,
    );
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [dex, q]);
  const local = dex.entries.filter((s) =>
    (s.name_zh + " " + s.name_sci)
      .toLowerCase()
      .includes(q.trim().toLowerCase()),
  );
  return { list: results ?? local, error };
}
export function demo(rows: Capture[]): Dex {
  const entries: Species[] = [
    [
      "白鹭",
      "Egretta garzetta",
      "鸟类",
      "R",
      "修长的白色涉禽，常在浅水中缓步觅食。",
      "通体白羽|黑色长嘴|黑腿黄脚",
      "湖滨、稻田和河口，部分种群随季节迁移。",
    ],
    [
      "荷花",
      "Nelumbo nucifera",
      "植物",
      "N",
      "挺出水面的圆叶，能让雨珠滚动。",
      "叶片近圆形|叶柄着生于叶片中央|花托呈莲蓬状",
      "池塘和缓流水域，夏季开花，夏秋结实。",
    ],
    [
      "鹊鸲",
      "Copsychus saularis",
      "鸟类",
      "SR",
      "喜欢翘着尾巴在低枝和地面间跳跃。",
      "翅上白斑|尾羽较长|腹部白色",
      "四季可见于城市庭园，春季鸣声尤其活跃。",
    ],
    [
      "柑橘凤蝶",
      "Papilio xuthus",
      "昆虫",
      "SSR",
      "幼虫以柑橘等芸香科植物为食。",
      "黄黑相间|后翅有尾突|后翅边缘有橙斑",
      "春夏常访花，喜欢林缘与果园。",
    ],
  ].map<Species>(
    (
      [name_zh, name_sci, category, rarity, summary, tips, habitat_season],
      i,
    ) => {
      const taxon_id = [14410, 76459, 144455, 50973][i],
        captures = rows.filter((c) => c.taxon_id === taxon_id);
      const series = (values: number[]) =>
        Object.fromEntries(values.map((n, k) => [k + 1, n]));
      return {
        demo: true,
        taxon_id,
        name_zh,
        name_sci,
        category,
        rarity,
        summary,
        habitat_season,
        identification_tips: tips.split("|"),
        gentle_reminder: "保持距离，安静观察，别打扰它的生活。",
        photo_url: "/sample" + [3, 1, 0, 2][i] + ".svg",
        dex_no: i + 1,
        rarity_label: "演示",
        rarity_reason: "离线样本 · 频率和时间轴仅供演示",
        city_count: 0,
        rank: 0,
        captures,
        nickname: captures[0]?.nickname,
        unlocked: !!captures.length,
        encounter_count: captures.length,
        timeline: {
          monthly_global: series([2, 3, 6, 8, 9, 7, 5, 6, 10, 8, 5, 3]),
          monthly_city: {},
          yearly_city: Object.fromEntries(
            Array.from({ length: 11 }, (_, j) => [2016 + j, j * 3 + 2]),
          ),
          phenology: {
            flowering: series([0, 0, 0, 0, 2, 6, 9, 6, 2, 0, 0, 0]),
            fruiting: series([0, 0, 0, 0, 0, 1, 3, 6, 8, 4, 0, 0]),
          },
          month_labels: i === 1 ? { 7: "🌸 盛花期", 9: "🍒 盛果期" } : {},
        },
      };
    },
  );
  return {
    city_id: 27985,
    city: "武汉",
    lat: wuhan.lat,
    lng: wuhan.lng,
    presets: entries,
    entries,
    unlocked_count: entries.filter((s) => s.unlocked).length,
    total_city_species: 4,
    dex_size: 4,
    demo: true,
  };
}
