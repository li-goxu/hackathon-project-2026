import { useRef, useState, useEffect } from "react";
import { Images, Camera, ScanLine, MapPin, Focus, Feather } from "lucide-react";
import { Photo, compress, Dialog } from "./widgets";
import { api, type Dex, type Species } from "./data";

export function Viewfinder({
  dex,
  found,
  offline,
}: {
  dex: Dex;
  found: (s: Species) => void;
  offline: (s: Species) => void;
}) {
  const video = useRef<HTMLVideoElement>(null),
    album = useRef<HTMLInputElement>(null),
    native = useRef<HTMLInputElement>(null);
  const [live, setLive] = useState(false),
    [attempt, retry] = useState(0),
    [busy, scan] = useState(false),
    [preview, setPhoto] = useState(""),
    [msg, warn] = useState("");
  const [coords, locate] = useState<{ lat: number; lng: number }>();
  useEffect(() => {
    let gone = false,
      stream: MediaStream | undefined;
    function stop() {
      stream?.getTracks().forEach((t) => t.stop());
    }
    async function start() {
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: "environment" },
        });
        if (gone) return stop();
        const player = video.current!;
        player.srcObject = stream;
        await player.play();
        if (!gone) {
          setLive(true);
          stream.getVideoTracks()[0].onended = () => setLive(false);
        }
      } catch {
        stop();
        if (!gone && attempt) warn("可在浏览器中允许相机访问，或从相册选图。");
      }
    }
    start();
    return () => {
      gone = true;
      stop();
    };
  }, [attempt]);
  async function identify(preset?: Species, file?: File) {
    if (busy) return;
    if (!preset && !file && !live) {
      native.current?.click();
      return;
    }
    warn("");
    scan(true);
    setPhoto(preset?.photo_url || "");
    try {
      let image_base64 = "";
      if (file) image_base64 = await compress(file);
      else if (!preset) {
        const v = video.current!,
          canvas = document.createElement("canvas");
        const scale = Math.min(1, 1440 / Math.max(v.videoWidth, v.videoHeight));
        canvas.width = v.videoWidth * scale;
        canvas.height = v.videoHeight * scale;
        canvas
          .getContext("2d")!
          .drawImage(v, 0, 0, canvas.width, canvas.height);
        image_base64 = canvas.toDataURL("image/jpeg", 0.85);
      }
      if (image_base64) setPhoto(image_base64);
      if (preset?.demo) {
        await new Promise((r) => setTimeout(r, 450));
        offline(preset);
        return;
      }
      const result = await api<Species>("identify", {
        image_base64,
        city_id: dex.city_id,
        preset_taxon_id: preset?.taxon_id ?? null,
        lat: coords?.lat ?? null,
        lng: coords?.lng ?? null,
        place_label: coords ? "现场定位" : dex.city,
      });
      if (!result.taxon_id || result.capture_id == null) throw Error();
      found({
        ...preset,
        ...result,
        photo_url: image_base64 || result.photo_url || preset?.photo_url || "",
      });
    } catch {
      warn("未能完成识别，请检查连接或换张照片再试。");
    } finally {
      scan(false);
    }
  }
  function pick(input: HTMLInputElement) {
    const file = input.files?.[0];
    input.value = "";
    if (file) identify(undefined, file);
  }
  return (
    <section className="camera">
      <div className="finder">
        <video ref={video} playsInline muted autoPlay hidden={!live} />
        {!live && (
          <button className="guide" onClick={() => album.current?.click()}>
            <Focus size={44} strokeWidth={1.25} />
            <h1>今天，会遇见谁？</h1>
            <span>轻触取景框，上传一张自然照片</span>
          </button>
        )}
        <div className="corners">
          <b />
          <b />
          <b />
          <b />
        </div>
        <span className="geo row">
          <MapPin size={15} />
          {dex.city}
        </span>
        <span className="film">{live ? "● LIVE" : "FIELD NOTES"}　/　01</span>
        {!live && (
          <button
            className="enable"
            onClick={() => {
              warn("");
              retry((a) => a + 1);
            }}
          >
            <Camera size={17} />
            开启相机
          </button>
        )}
      </div>
      <div className="controls">
        <input
          hidden
          type="file"
          accept="image/*"
          ref={album}
          onChange={(e) => pick(e.currentTarget)}
        />
        <input
          hidden
          type="file"
          accept="image/*"
          capture="environment"
          ref={native}
          onChange={(e) => pick(e.currentTarget)}
        />
        <button onClick={() => album.current?.click()}>
          <Images />
          相册上传
        </button>
        <button
          className="shutter"
          aria-label="拍照识物"
          onClick={() => identify()}
        >
          <Camera size={29} />
        </button>
        <button
          aria-pressed={!!coords}
          onClick={() => {
            if (coords) return locate(undefined);
            const fail = () => warn("暂时无法定位，仍可拍照识别。");
            if (!navigator.geolocation) return fail();
            navigator.geolocation.getCurrentPosition(
              (p) => {
                warn("");
                locate({ lat: p.coords.latitude, lng: p.coords.longitude });
              },
              fail,
              { timeout: 6000 },
            );
          }}
        >
          <MapPin />
          {coords ? "已定位" : "记录位置"}
        </button>
      </div>
      {msg && <p role="status">{msg}</p>}
      <div className="sectionTitle">
        <h2>
          <Feather size={20} />
          {dex.city}精选
        </h2>
        <small>轻点样本，体验识物</small>
      </div>
      <div className="samples">
        {dex.presets.slice(0, 4).map((s) => (
          <button
            className="sample"
            key={s.taxon_id}
            onClick={() => identify(s)}
          >
            <Photo src={s.photo_url} />
            <strong>{s.name_zh}</strong>
            <i>{s.name_sci}</i>
          </button>
        ))}
      </div>
      {busy && (
        <Dialog>
          <div className="scan">
            <Photo src={preview} />
            <ScanLine />
            正在辨认物种…
          </div>
        </Dialog>
      )}
    </section>
  );
}
