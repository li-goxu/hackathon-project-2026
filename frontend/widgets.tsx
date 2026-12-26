import { useEffect, useRef, useState, type ReactNode } from "react";
import { Bird, Bug, Leaf, Mic, PawPrint, X, Sprout } from "lucide-react";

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
