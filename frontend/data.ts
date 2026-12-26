export type Point = { zone: string; lat: number; lng: number };
export type Species = {
  taxon_id: number;
  name_zh: string;
  name_sci: string;
  category: string;
  rarity: string;
  photo_url: string;
  dex_no: number;
  wuhan_count: number;
  rarity_label: string;
};
export type Capture = Point &
  Pick<Species, "taxon_id" | "name_zh" | "name_sci" | "category" | "rarity"> & {
    id: string;
    created_at: string;
    nickname: string;
    note: string;
    photo_data: string;
    audio_data: string | null;
    poetic_quote: string;
    fun_fact: string;
  };
export type Entry = Species & {
  zones: string[];
  unlocked: boolean;
  encounter_count: number;
  nickname: string;
  captures: Capture[];
};
export type Result = Species & {
  is_reunion: boolean;
  previous_encounters: number;
  last_seen_hint: string;
  is_shiny_offzone: boolean;
  rarity_reason: string;
  suggested_nickname: string;
  poetic_quote: string;
  fun_fact: string;
};
type Quest = { id: string; title: string; done: boolean };
export type Dex = {
  entries: Entry[];
  quests: Quest[];
  unlocked_count: number;
  dex_size: number;
  total_city_species: number;
  presets?: Species[];
};
export type Zone = {
  name: string;
  lat: number;
  lng: number;
  radius_m: number;
  discovered: boolean;
  unlocked_in_zone: number;
  total_featured: number;
  featured_species: Pick<
    Entry,
    "taxon_id" | "name_zh" | "rarity" | "unlocked"
  >[];
};
export type Atlas = { zones: Zone[]; captures: Capture[] };
export const point = (z: Zone) => ({ zone: z.name, lat: z.lat, lng: z.lng });
export async function api<T>(path: string, body?: unknown): Promise<T> {
  const res = await fetch("/api/" + path, {
    signal: AbortSignal.timeout(body ? 45000 : 8000),
    ...(body
      ? {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        }
      : {}),
  });
  if (!res.ok) throw Error();
  return res.json();
}
const locations: [string, number, number][] = [
  ["光谷大悦城周边", 30.498, 114.488],
  ["东湖绿道", 30.553, 114.412],
  ["珞珈山/武大", 30.54, 114.36],
  ["喻家山/华科", 30.52, 114.416],
  ["汉口江滩", 30.598, 114.302],
  ["武汉植物园", 30.545, 114.43],
];
export function demo(captures: Capture[]) {
  const entries = [
    [
      "鹊鸲",
      "Copsychus saularis",
      "鸟类",
      "N",
      "清晨的小歌手",
      "我翘起尾巴，给你唱一段清晨。",
      "常在低枝和地面之间跳跃觅食。",
    ],
    [
      "荷花",
      "Nelumbo nucifera",
      "植物",
      "R",
      "湖边小荷",
      "风吹过来，我把一湖清香分给你。",
      "荷叶表面的微小结构能让水珠滚落。",
    ],
    [
      "柑橘凤蝶",
      "Papilio xuthus",
      "昆虫",
      "SR",
      "橘子邮差",
      "今天的信，写在我的翅膀上。",
      "幼虫喜食柑橘等芸香科植物。",
    ],
    [
      "白鹭",
      "Egretta garzetta",
      "鸟类",
      "SSR",
      "白袜子",
      "我轻轻落脚，怕惊醒水里的云。",
      "浅水觅食时会用脚搅动泥沙。",
    ],
  ].map(
    (
      [
        name_zh,
        name_sci,
        category,
        rarity,
        suggested_nickname,
        poetic_quote,
        fun_fact,
      ],
      i,
    ) => {
      const rows = captures.filter((c) => c.taxon_id === i + 1);
      return {
        name_zh,
        name_sci,
        category,
        rarity,
        suggested_nickname,
        poetic_quote,
        fun_fact,
        dex_no: i + 1,
        taxon_id: i + 1,
        photo_url: "/sample" + i + ".svg",
        wuhan_count: 0,
        rarity_label: "演示",
        captures: rows,
        nickname: rows[0]?.nickname,
        encounter_count: rows.length,
        unlocked: !!rows.length,
        zones: locations.filter((_, j) => (i + j) % 3 !== 0).map((l) => l[0]),
      };
    },
  );
  const zones = locations.map(([name, lat, lng]) => {
    const featured_species = entries.filter((e) => e.zones.includes(name));
    return {
      name,
      lat,
      lng,
      radius_m: 1450,
      featured_species,
      discovered: captures.some((c) => c.zone === name),
      total_featured: featured_species.length,
      unlocked_in_zone: featured_species.filter((e) => e.unlocked).length,
    };
  });
  const quests = [
    "遇见一位鸟类朋友",
    "发现 R 级及以上的生物",
    "和一位老朋友重逢",
  ].map((title, i) => ({
    title,
    id: String(i),
    done: [
      captures.some((c) => c.category === "鸟类"),
      captures.some((c) => c.rarity !== "N"),
      entries.some((e) => e.encounter_count > 1),
    ][i],
  }));
  return {
    samples: entries,
    dex: {
      entries,
      quests,
      dex_size: 150,
      total_city_species: 5244,
      unlocked_count: entries.filter((e) => e.unlocked).length,
    } as Dex,
    map: { zones, captures } as Atlas,
  };
}
