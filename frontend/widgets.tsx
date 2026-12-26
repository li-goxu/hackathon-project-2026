import { useEffect, useRef, useState, type ReactNode } from "react";
import { Bird, Bug, Leaf, Mic, PawPrint, X, Sprout } from "lucide-react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { point, type Atlas, type Point, type Entry, type Zone } from "./data";

export function Photo({
  src,
  locked = false,
}: {
  src?: string;
  locked?: boolean;
}) {
  const [bad, set] = useState("");
  return src && src !== bad ? (
    <img
      loading="lazy"
      className={locked ? "grayscale brightness-50 opacity-60" : ""}
      src={src}
      alt=""
      onError={() => set(src)}
    />
  ) : (
    <div className="fallback">
      <Sprout />
    </div>
  );
}
export function Badge({ r }: { r: string }) {
  return <b className={"badge " + r}>{r}</b>;
}
export function Icon({ c }: { c: string }) {
  const Glyph =
    ({ 鸟类: Bird, 植物: Leaf, 昆虫: Bug } as Record<string, typeof Bird>)[c] ||
    PawPrint;
  return <Glyph size={18} />;
}
export function Dialog({
  children,
  close,
}: {
  children: ReactNode;
  close?: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    ref.current?.showModal();
  }, []);
  return (
    <dialog
      ref={ref}
      onCancel={(e) => {
        e.preventDefault();
        close?.();
      }}
      onClick={(e) => {
        if (e.target === ref.current) close?.();
      }}
      aria-label="相遇手账"
    >
      <div className="sheet">
        {close && (
          <button className="close" aria-label="关闭" onClick={close}>
            <X />
          </button>
        )}
        {children}
      </div>
    </dialog>
  );
}
export function encode(file: Blob) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}
export async function compress(file: File) {
  const bitmap = await createImageBitmap(file);
  const ratio = Math.min(1, 1440 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = bitmap.width * ratio;
  canvas.height = bitmap.height * ratio;
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return canvas.toDataURL("image/jpeg", 0.84);
}
export function Recorder({
  value,
  change,
  busy,
  setBusy,
}: {
  value: string | null;
  change: (v: string | null) => void;
  busy: boolean;
  setBusy: (v: boolean) => void;
}) {
  const [msg, set] = useState("");
  const alive = useRef(true),
    stream = useRef<MediaStream | null>(null);
  function end() {
    stream.current?.getTracks().forEach((t) => t.stop());
  }
  useEffect(
    () => () => {
      alive.current = false;
      end();
    },
    [],
  );
  async function record() {
    setBusy(true);
    set("等待麦克风授权…");
    function fail() {
      end();
      set("麦克风不可用，请检查权限或使用 HTTPS。可跳过录音。");
      setBusy(false);
    }
    try {
      stream.current = await navigator.mediaDevices.getUserMedia({
        audio: true,
      });
      if (!alive.current) {
        end();
        return;
      }
      const recorder = new MediaRecorder(stream.current),
        chunks: Blob[] = [];
      recorder.ondataavailable = (e) => chunks.push(e.data);
      recorder.onerror = fail;
      recorder.onstop = async () => {
        end();
        if (!alive.current) return;
        try {
          const blob = new Blob(chunks, { type: recorder.mimeType });
          if (!blob.size) throw Error();
          change(await encode(blob));
          set("");
          setBusy(false);
        } catch {
          fail();
        }
      };
      recorder.start();
      set("正在录音 · 3 秒后结束");
      window.setTimeout(() => {
        if (recorder.state === "recording") recorder.stop();
      }, 3000);
    } catch {
      fail();
    }
  }
  return (
    <div>
      {value ? (
        <div className="row">
          <audio controls src={value} />
          <button onClick={() => change(null)}>清除</button>
        </div>
      ) : (
        <button disabled={busy} onClick={record}>
          <Mic size={17} />录 3 秒环境音 · 可选
        </button>
      )}
      <small role="status">{msg}</small>
    </div>
  );
}
export function MapPage({
  atlas,
  entries,
  go,
}: {
  atlas: Atlas;
  entries: Entry[];
  go: (p: Point) => void;
}) {
  const el = useRef<HTMLDivElement>(null);
  const [zone, select] = useState<Zone>(),
    [spot, choose] = useState<Point>(),
    [failed, fail] = useState(false);
  useEffect(() => {
    const map = L.map(el.current!).setView([30.52, 114.36], 11);
    const tiles = L.tileLayer(
      "https://webrd0{s}.is.autonavi.com/appmaptile?lang=zh_cn&size=1&scale=1&style=8&x={x}&y={y}&z={z}",
      { subdomains: ["1", "2", "3", "4"], attribution: "© 高德地图 · 武汉探索", maxZoom: 18 },
    ).addTo(map);
    tiles.once("tileerror", () => fail(true));
    tiles.on("tileload", () => fail(false));
    const { zones, captures } = atlas;
    map.fitBounds(
      L.latLngBounds(zones.map((z) => L.latLng(z.lat, z.lng))).pad(0.18),
      { maxZoom: 12 },
    );
    zones.forEach((z) => {
      const center = L.latLng(z.lat, z.lng);
      const open = () => {
        select(z);
        choose(point(z));
      };
      L.circle(center, {
        radius: z.radius_m,
        color: z.discovered ? "#21744d" : "#648083",
        dashArray: z.discovered ? "" : "5 5",
        weight: 2,
        fillOpacity: 0.26,
        bubblingMouseEvents: false,
      })
        .addTo(map)
        .on("click", open);
      const label = document.createElement("button");
      label.textContent = z.name;
      label.className = z.discovered ? "lit" : "";
      const anchorByZone: Record<string, [number, number]> = {
        "东湖绿道": [55, 34],
        "武汉植物园": [-10, -4],
        "珞珈山 · 武大": [95, -6],
        "喻家山 · 华科": [55, -14],
      };
      L.marker(center, {
        icon: L.divIcon({
          html: label,
          className: "zone",
          iconSize: [110, 26],
          iconAnchor: anchorByZone[z.name] || [55, -10],
        }),
      })
        .addTo(map)
        .on("click", open);
    });
    const pin = L.circleMarker([0, 0], { color: "#d97706", radius: 6 });
    map.on("click", (e) => {
      const z = zones.reduce((a, b) =>
        e.latlng.distanceTo(a) < e.latlng.distanceTo(b) ? a : b,
      );
      pin.setLatLng(e.latlng).addTo(map);
      select(z);
      choose({ zone: z.name, lat: e.latlng.lat, lng: e.latlng.lng });
    });
    const groups = new Map<string, typeof captures>();
    for (const c of captures) {
      const key = c.lat + "," + c.lng;
      groups.set(key, [...(groups.get(key) || []), c]);
    }
    groups.forEach((rows) => {
      const first = rows[0],
        box = document.createElement("div");
      for (const c of rows) {
        const entry = entries.find((e) => e.taxon_id === c.taxon_id);
        const img = document.createElement("img"),
          line = document.createElement("p");
        img.src =
          c.photo_data ||
          entry?.captures?.find((a) => a.id === c.id)?.photo_data ||
          entry?.photo_url ||
          "";
        line.textContent = [c.nickname || c.name_zh, c.note, c.created_at].join(
          " · ",
        );
        box.append(img, line);
      }
      L.marker(first, {
        icon: L.divIcon({
          className: "pin",
          html: String(rows.length > 1 ? rows.length : "✦"),
          iconSize: [28, 28],
          iconAnchor: [14, 28],
        }),
      })
        .addTo(map)
        .bindPopup(box, { maxHeight: 205, minWidth: 170 })
        .on("click", () => select(undefined));
    });
    return () => {
      map.remove();
    };
  }, [atlas, entries]);
  return (
    <>
      <h2>探索分布</h2>
      <p>绿色为已探索片区，虚线为待探索片区。点选地图上的任意位置开始探索。</p>
      {failed && <small>底图加载受限，仍可点选热区。</small>}
      <div className="atlas">
        <div ref={el} className="map" />
        {zone && spot && (
          <aside key={zone.name}>
            <button
              className="close"
              aria-label="关闭"
              onClick={() => select(undefined)}
            >
              <X />
            </button>
            <small>片区生态草丛情报</small>
            <h3>{zone.name}</h3>探索度 {zone.unlocked_in_zone} /{" "}
            {zone.total_featured}
            <div className="featured">
              {zone.featured_species.map((s) => (
                <div key={s.taxon_id} className="row">
                  <Photo
                    src={
                      entries.find((e) => e.taxon_id === s.taxon_id)?.photo_url
                    }
                    locked={!s.unlocked}
                  />
                  {s.unlocked ? s.name_zh : "???"} <Badge r={s.rarity} />
                </div>
              ))}
            </div>
            <button className="primary" onClick={() => go(spot)}>
              在此处探索拍照
            </button>
          </aside>
        )}
      </div>
    </>
  );
}
