import * as T from "three";
export function canvas(w = 512, h = w) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return c.getContext("2d")!;
}
export function texture(c: CanvasRenderingContext2D, color = true) {
  const t = new T.CanvasTexture(c.canvas);
  if (color) t.colorSpace = T.SRGBColorSpace;
  t.wrapS = t.wrapT = T.RepeatWrapping;
  t.anisotropy = 8;
  return t;
}
export function surface(kind: "brick" | "wood" | "stone" | "wall") {
  const c = canvas(),
    b = canvas(),
    r = canvas();
  const [w, h, base] = (
    {
      brick: [128, 48 + 16, [132, 65, 44]],
      wood: [512, 64, [94, 59, 37]],
      stone: [256, 128, [83, 96, 103]],
      wall: [512, 512, [159, 149, 129]],
    } as const
  )[kind];
  const data = [c, b, r].map((ctx) => ctx.createImageData(512, 512));
  for (let y = 0; y < 512; y++)
    for (let x = 0; x < 512; x++) {
      const row = Math.floor(y / h),
        u = (x + (row * w) / 2) % w,
        v = y % h;
      const joint =
        kind === "wall" ? 1 : Math.min(1, Math.min(u, v, w - u, h - v) / 3);
      const grain =
        kind === "wood"
          ? 15 * Math.sin(y * 3 + Math.sin(x * 0.04 + y * 0.1) * 2) +
            7 * Math.sin(y * 0.6 + x * 0.02)
          : 0;
      const noise =
        (Math.random() - 0.5) * 28 +
        grain +
        6 * Math.sin(x * 0.13 + Math.sin(y * 0.18)) +
        10 * Math.cos(row * 43 + Math.floor((x + (row * w) / 2) / w) * 31);
      const pool =
        Math.sin(x * 0.02454) +
        Math.cos(y * 0.03682 + 2 * Math.sin(x * 0.01227)) +
        Math.sin((x + y) * 0.06136) * 0.32;
      const i = (y * 512 + x) * 4;
      for (let j = 0; j < 3; j++) {
        data[0].data[i + j] = (base[j] + noise) * (0.38 + 0.62 * joint);
        data[1].data[i + j] = (160 + noise) * joint;
        data[2].data[i + j] =
          kind === "stone"
            ? Math.max(28, Math.min(160, 88 + pool * 79)) + noise * 0.4
            : 155 + noise;
      }
      for (const d of data) d.data[i + 3] = 255;
    }
  [c, b, r].forEach((ctx, i) => ctx.putImageData(data[i], 0, 0));
  return new T.MeshStandardMaterial({
    map: texture(c),
    bumpMap: texture(b, false),
    bumpScale: 0.055,
    roughnessMap: texture(r, false),
  });
}
export function pane(label = "") {
  const c = canvas(512, 256);
  const g = c.createLinearGradient(0, 0, 0, 256);
  g.addColorStop(0, "#9b471b");
  g.addColorStop(0.65, "#ffbf65");
  g.addColorStop(1, "#d67732");
  c.fillStyle = g;
  c.fillRect(0, 0, 512, 256);
  c.fillStyle = "#25140f";
  if (label) {
    c.font = "bold 100px KaiTi,serif";
    c.textAlign = "center";
    c.fillText(label, 256, 159);
    c.strokeStyle = c.fillStyle;
    c.lineWidth = 6;
    c.strokeRect(12, 12, 488, 232);
  } else {
    for (let i = 0; i <= 512; i += 64) c.fillRect(i - 5, 0, 10, 256);
    for (const y of [5, 48, 62, 185, 199, 251]) c.fillRect(0, y - 5, 512, 10);
  }
  return new T.MeshBasicMaterial({
    map: texture(c),
    color: new T.Color().setScalar(2.25),
  });
}
