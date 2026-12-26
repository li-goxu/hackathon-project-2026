import * as T from "three";
import { canvas, texture, pane, surface } from "./textures";
export function props(scene: T.Scene, dot: T.Texture, blocks: number[][]) {
  const cube = new T.BoxGeometry(),
    ball = new T.SphereGeometry(1, 20, 14),
    tube = new T.CylinderGeometry(1, 1, 1, 20);
  const paint = (color: number) => new T.MeshStandardMaterial({ color });
  const red = paint(0xba1a13),
    black = paint(0x191821),
    cream = paint(0xffebbc),
    brass = paint(0xd59443),
    wood = surface("wood"),
    gold = new T.MeshBasicMaterial({ color: new T.Color(4, 2, 0.5) });
  function part(
    parent: T.Object3D,
    m: T.Material,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    g: T.BufferGeometry = cube,
  ) {
    const o = new T.Mesh(g, m);
    o.position.set(x, y, z);
    o.scale.set(w, h, d);
    parent.add(o);
    return o;
  }
  function group(
    x: number,
    y: number,
    z: number,
    r = 0,
    parent: T.Object3D = scene,
  ) {
    const o = new T.Group();
    o.position.set(x, y, z);
    o.rotation.y = r;
    parent.add(o);
    return o;
  }
  function wire(parent: T.Object3D, m: T.Material, pts: number[][], r = 0.008) {
    const path = new T.CatmullRomCurve3(
      pts.map(([x, y, z]) => new T.Vector3(x, y, z)),
    );
    return part(
      parent,
      m,
      0,
      0,
      0,
      1,
      1,
      1,
      new T.TubeGeometry(path, 40, r, 6),
    );
  }
  function display(
    parent: T.Object3D,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
  ) {
    const c = canvas(768, 384),
      map = texture(c);
    part(parent, new T.MeshBasicMaterial({ map }), x, y, z, w, h, 0.012);
    return (a: string, b: string) => {
      c.fillStyle = "#123035";
      c.fillRect(0, 0, 768, 384);
      c.fillStyle = "#ffce82";
      c.font = "bold 44px Microsoft YaHei";
      c.fillText(a, 38, 120, 690);
      c.fillStyle = "#efffef";
      c.font = "48px Microsoft YaHei";
      c.fillText(b, 38, 265, 690);
      map.needsUpdate = true;
    };
  }
  const booth = group(-2.55, 0, 11, 0.99);
  blocks.push([-3.7, -1.42, 9.87, 12.13]);
  const glass = new T.MeshStandardMaterial({
    transparent: true,
    opacity: 0.16,
    color: 0xa3eeff,
    depthWrite: false,
  });
  for (const s of [-1, 1]) {
    for (const a of [-1, 1])
      part(booth, red, 0.56 * s, 1.18, 0.56 * a, 0.085, 2.36, 0.085);
    part(booth, glass, 0.56 * s, 1.2, 0, 0.025, 2, 1.06);
    for (const y of [0.26, 0.98, 1.83])
      part(booth, red, 0.56 * s, y, 0, 0.06, 0.046, 1.15);
    part(booth, red, 0.56 * s, 1.2, 0, 0.06, 2, 0.04);
  }
  for (const y of [0.09, 2.29]) part(booth, red, 0, y, 0, 1.26, 0.18, 1.26);
  part(booth, red, 0, 2.39, 0, 0.85, 0.17, 0.85, ball);
  part(booth, pane("公用电话"), 0, 2.28, 0.637, 1, 0.19, 0.02);
  part(booth, gold, 0, 2.18, 0, 0.35, 0.04, 0.35, tube);
  part(booth, red, 0, 1.16, -0.55, 1.1, 2.2, 0.07);
  part(booth, black, 0, 1.35, -0.27, 0.94, 1, 0.39);
  const phone = display(booth, 0.09, 1.54, -0.06, 0.71, 0.4);
  for (let i = 0; i < 12; i++)
    part(
      booth,
      brass,
      0.02 + (i % 3) * 0.1,
      1.23 - Math.floor(i / 3) * 0.085,
      -0.055,
      0.075,
      0.057,
      0.04,
    );
  part(booth, red, -0.36, 1.35, 0.055, 0.055, 0.33, 0.06, tube);
  for (const y of [1.17, 1.53])
    part(booth, red, -0.36, y, 0.05, 0.09, 0.082, 0.097, ball);
  wire(
    booth,
    black,
    [
      [-0.36, 1.14, 0.05],
      [-0.38, 0.58, 0.1],
      [-0.19, 0.48, 0.15],
      [-0.13, 0.87, 0],
    ],
    0.016,
  );
  const seat = group(3.64, 0.568, 8, -Math.PI / 2);
  const mobile = group(0, 0.075, 0, 0, seat);
  mobile.rotation.x = -1.18;
  part(mobile, black, 0, 0, 0, 0.34, 0.175, 0.025);
  const chat = display(mobile, 0, 0, 0.016, 0.32, 0.155);
  const steam: T.Sprite[] = [];
  function glow(parent: T.Object3D, x: number, y: number, z: number) {
    const s = new T.Sprite(
      new T.SpriteMaterial({
        map: dot,
        color: 0xffdfa2,
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending,
      }),
    );
    s.position.set(x, y, z);
    parent.add(s);
    return s;
  }
  for (const s of [-1, 1]) {
    const x = s * 0.56;
    part(
      seat,
      cream,
      x,
      0.13,
      0,
      0.086,
      0.26,
      0.086,
      new T.CylinderGeometry(1, 0.76, 1),
    );
    part(seat, red, x, 0.12, 0, 0.082, 0.09, 0.082, tube);
    part(seat, black, x, 0.265, 0, 0.092, 0.02, 0.092, tube);
    for (let i = 0; i < 4; i++) steam.push(glow(seat, x, 0.3, 0));
    wire(
      seat,
      s === 1 ? cream : black,
      [
        [0, 0.06, 0.08],
        [s * 0.32, 0.015, 0.18],
        [s * 0.4, 0.02, -0.11],
        [s * 0.23, 0.02, -0.13],
        [s * 0.31, 0.02, 0.13],
        [-s * 0.22, 0.03, 0.21],
      ],
      0.006,
    );
    for (const a of [0, 0.046])
      part(seat, cream, -s * 0.22 + a, 0.035, 0.21, 0.023, 0.023, 0.032, ball);
  }
  const can = group(-2.54, 0.34, 8.52);
  part(can, red, 0, 0, 0, 0.08, 0.15, 0.08, tube);
  for (const y of [-0.08, 0, 0.08])
    part(can, cream, 0, y, 0, 0.082, y ? 0.012 : 0.05, 0.082, tube);
  const box = group(-3.03, 0, -3.1, 1.17),
    paper = paint(0xb68251);
  blocks.push([-3.6, -2.04, -4, -2.2]);
  for (const s of [-1, 1]) {
    part(box, paper, s * 0.48, 0.39, 0, 0.036, 0.78, 0.9);
    part(box, paper, 0, s === 1 ? 0.78 : 0.035, 0, 1, 0.04, 0.93);
  }
  part(box, paper, 0, 0.39, -0.45, 1, 0.78, 0.04);
  part(box, paper, 0, 0.79, 0.59, 1, 0.035, 0.33).rotation.x = 0.17;
  part(box, wood, 0, 1.46, -0.4, 0.07, 2.92, 0.07);
  part(box, wood, 0, 2.85, 0, 1.9, 0.11, 1.95);
  const cat = group(-2.35, 0.05, -2.8, 1.17),
    fur = paint(0xff8621),
    stripe = paint(0x993510),
    pink = paint(0xff9089);
  function oval(
    m: T.Material,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
  ) {
    return part(cat, m, x, y, z, w, h, d, ball);
  }
  oval(fur, 0, 0.25, -0.07, 0.21, 0.25, 0.3);
  oval(cream, 0, 0.22, 0.115, 0.15, 0.19, 0.125);
  oval(fur, 0, 0.48, 0.12, 0.253, 0.216, 0.214);
  const tail = group(0, 0.22, -0.29, 0, cat);
  wire(
    tail,
    fur,
    [
      [0, 0, 0],
      [0.19, 0.04, -0.14],
      [0.33, 0.31, -0.16],
      [0.31, 0.45, -0.08],
    ],
    0.044,
  );
  part(tail, cream, 0.31, 0.45, -0.08, 0.046, 0.06, 0.046, ball);
  for (const s of [-1, 1]) {
    for (const j of [0, 1])
      part(
        cat,
        j ? pink : fur,
        0.16 * s,
        0.665,
        0.14 + j * 0.055,
        j ? 0.053 : 0.1,
        j ? 0.13 : 0.204,
        j ? 0.028 : 0.09,
        new T.ConeGeometry(1, 1, 4),
      ).rotation.z = -s * 0.27;
    oval(cream, s * 0.114, 0.074, 0.16, 0.075, 0.065, 0.114);
    oval(black, s * 0.095, 0.5, 0.314, 0.038, 0.048, 0.021);
    oval(gold, s * 0.095 - 0.008, 0.518, 0.335, 0.009, 0.01, 0.006);
    oval(cream, s * 0.045, 0.414, 0.32, 0.07, 0.059, 0.027);
    for (let i = -1; i <= 1; i++)
      part(
        cat,
        cream,
        s * 0.177,
        0.412 + i * 0.023,
        0.34,
        0.17,
        0.004,
        0.004,
      ).rotation.z = s * i * 0.15;
  }
  for (let i = -1; i <= 1; i++)
    oval(stripe, i * 0.058, 0.627, 0.261, 0.014, 0.05, 0.013);
  oval(pink, 0, 0.445, 0.353, 0.025, 0.017, 0.012);
  const pier = group(1, 0, -19);
  for (const s of [-1, 1]) {
    part(pier, wood, s * 1.65, 1.65, 0, 0.17, 3.3, 0.17);
    blocks.push([1 + s * 1.65 - 0.38, 1 + s * 1.65 + 0.38, -19.38, -18.62]);
    part(pier, brass, s * 1.65, 1, 0, 0.105, 0.13, 0.105, tube);
  }
  part(pier, wood, 0, 3.25, 0, 4.2, 0.18, 1.55);
  part(pier, pane("听潮渡"), 0, 2.93, 0.42, 1.35, 0.48, 0.09);
  const chimes = [-1.32, -1, 1, 1.32].map((x) => {
    const a = group(x, 3.16, 0.28, 0, pier);
    part(a, brass, 0, -0.25, 0, 0.009, 0.5, 0.009);
    part(a, gold, 0, -0.51, 0, 0.084, 0.11, 0.084, ball);
    part(a, cream, 0, -0.72, 0, 0.071, 0.3, 0.012);
    return a;
  });
  const beam = glow(pier, 0, 1.6, 0.2);
  beam.scale.set(3, 9, 1);
  const lights = [
    [-2, 1.95, 11],
    [3.51, 1.21, 8],
    [-2, 1, -3],
  ].map(([x, y, z]) => {
    const l = new T.PointLight(0xffac50, 2, 5);
    l.position.set(x, y, z);
    scene.add(l);
    return l;
  });
  const targets = [
    [-2, 1.43, 11, 1.85, 2.65, 1.65],
    [3.54, 0.76, 8, 1, 1.45, 2.6],
    [-2.71, 1.1, 8.52, 1, 2.25, 1.52],
    [-2.48, 0.55, -2.91, 1.85, 1.55, 1.8],
    [1, 1.48, -19, 3.5, 3.1, 1.4],
  ].map(([x, y, z, w, h, d]) => {
    const hit = part(
      scene,
      new T.MeshBasicMaterial({ visible: false, side: T.DoubleSide }),
      x,
      y,
      z,
      w,
      h,
      d,
    );
    const halo = glow(scene, x, y + 0.32, z + 0.18);
    const ring = part(
      scene,
      gold,
      x,
      y + 0.32,
      z + 0.18,
      0.071,
      0.071,
      0.071,
      new T.TorusGeometry(1, 0.075, 6, 32),
    );
    return { hit, halo, ring };
  });
  let elapsed = 0;
  return {
    targets,
    reset(act: number) {
      phone(
        ...((act === 1
          ? ["妈妈 · 未接来电", "武汉降温了，记得加衣"]
          : ["已保存 · 三天可见", "搜索  武汉降温穿什么"]) as [string, string]),
      );
      chat(
        "草稿箱",
        act === 1 ? "最近好累，出来吃宵夜吗" : "其实我也好想回去跟你们喝一顿",
      );
      cat.position.set(act === 3 ? 0.35 : -2.42, 0.05, act === 3 ? 15 : -2.79);
      elapsed = 0;
    },
    phone,
    chat,
    update(
      t: number,
      dt: number,
      camera: T.Camera,
      act: number,
      done: Set<number>,
      ready: boolean,
    ) {
      const p = camera.position;
      targets.forEach(({ hit, halo, ring }, i) => {
        ring.visible = halo.visible =
          act <= 3 &&
          !done.has(i) &&
          (i === 4 ? ready : act < 3 && (i !== 2 || act === 2));
        ring.quaternion.copy(camera.quaternion);
        halo.scale.setScalar(0.84 + 0.17 * Math.sin(t * 3));
        halo.material.opacity = 0.73;
        ring.visible &&= hit.position.distanceTo(p) > 2.2;
      });
      beam.visible = ready && act === 2;
      chimes.forEach((a, i) => (a.rotation.z = 0.14 * Math.sin(t * 2 + i)));
      steam.forEach((s, i) => {
        const f = (t * 0.66 + i * 0.25) % 1;
        s.position.y = 0.28 + f * 0.38;
        s.position.x = (i < 4 ? -0.56 : 0.56) + 0.04 * Math.sin(f * 6 + t);
        s.scale.set(0.14, 0.25, 1);
        s.material.opacity = 0.28 * (1 - f);
      });
      lights.forEach(
        (l, i) =>
          (l.intensity = T.MathUtils.damp(
            l.intensity,
            act > 1 && done.has(i) ? [16, 8, 2][i] : [3, 0.4, 2][i],
            3,
            dt,
          )),
      );
      const fed = done.has(3) && act > 1,
        follow = act >= 3;
      if (done.has(2)) elapsed += dt;
      can.visible = act === 2 && done.has(2) && (elapsed < 1 || fed);
      if (fed) can.position.set(-1.65, 0.1, -2.7);
      else
        can.position.set(
          -2.54,
          0.34 + Math.max(0, 0.4 - elapsed * elapsed * 3),
          8.52,
        );
      const hide =
        !follow &&
        !fed &&
        (act === 2 || p.distanceTo(box.position) < 3.8 || done.has(3));
      const goal = follow
        ? new T.Vector3(
            T.MathUtils.clamp(p.x + 0.86, -1.5, 4.1),
            0.05,
            T.MathUtils.clamp(p.z - 1.3, -19, 19),
          )
        : hide
          ? box.position.clone()
          : new T.Vector3(fed ? -1.91 : -2.39, 0.05, fed ? -2.54 : -2.79);
      goal.y = 0.05;
      const walking = cat.position.distanceTo(goal) > 0.15;
      if (follow && walking) cat.lookAt(goal);
      else
        cat.rotation.y = Math.atan2(p.x - cat.position.x, p.z - cat.position.z);
      cat.position.lerp(goal, 1 - Math.exp(-dt * 3));
      cat.position.y =
        0.05 + (walking ? 0.036 * Math.abs(Math.sin(t * 10)) : 0);
      cat.scale.y = 1 + 0.025 * Math.sin(t * 3);
      tail.rotation.y = Math.sin(t * (fed ? 5 : 2)) * 0.72;
    },
  };
}
