import * as T from "three";
import { Reflector } from "three/examples/jsm/objects/Reflector.js";
import { canvas, texture, pane, surface } from "./textures";

export function street(scene: T.Scene) {
  const rand = Math.random,
    sin = Math.sin;
  const stone = surface("stone"),
    wood = surface("wood"),
    brick = surface("brick"),
    wall = surface("wall");
  const solid = (color: number) => new T.MeshStandardMaterial({ color });
  const iron = solid(0x25282a),
    leaf = solid(0x244834),
    clay = solid(0x92492e),
    roof = solid(0x29343a);
  const glow = (r: number, g: number, b: number) =>
    new T.MeshBasicMaterial({ color: new T.Color(r, g, b) });
  const amber = glow(5, 1.65, 0.36),
    red = glow(2.1, 0.045, 0.009),
    ice = glow(0.66, 2, 2.6),
    glass = pane();
  const cube = new T.BoxGeometry(),
    ball = new T.SphereGeometry(1, 16, 12),
    pole = new T.CylinderGeometry(1, 1, 1, 12);
  const batches = new Map<T.BufferGeometry, Map<T.Material, T.Matrix4[]>>();
  function put(
    m: T.Material,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    g: T.BufferGeometry = cube,
    rz = 0,
    ry = 0,
  ) {
    const obj = new T.Object3D();
    obj.position.set(x, y, z);
    obj.scale.set(w, h, d);
    obj.rotation.set(0, ry, rz);
    obj.updateMatrix();
    if (!batches.has(g)) batches.set(g, new Map());
    const group = batches.get(g)!;
    if (!group.has(m)) group.set(m, []);
    group.get(m)!.push(obj.matrix);
  }
  const blocks: number[][] = [];
  function block(x: number, z: number, w: number, d: number) {
    blocks.push([
      x - w / 2 - 0.29,
      x + w / 2 + 0.29,
      z - d / 2 - 0.29,
      z + d / 2 + 0.29,
    ]);
  }
  const lamps: T.PointLight[] = [],
    lanterns: T.Group[] = [];
  function light(
    x: number,
    y: number,
    z: number,
    power: number,
    color = 0xff943e,
  ) {
    const l = new T.PointLight(color, power, 8, 2);
    l.position.set(x, y, z);
    scene.add(l);
    lamps.push(l);
  }
  for (let i = -5; i < 5; i++) {
    put(stone, -1, -0.1, i * 4 + 2, 6, 0.2, 4);
    put(wood, 3.5, -0.1, i * 4 + 2, 3, 0.2, 4);
  }
  for (let z = -20; z <= 20; z += 2) {
    put(wood, 4.89, 0.51, z, 0.14, 1.1, 0.14);
    put(iron, 4.89, 1.08, z, 0.18, 0.07, 0.18);
    if (z < 20)
      for (const y of [0.38, 0.96]) put(wood, 4.89, y, z + 1, 0.09, 0.1, 2);
  }
  for (const z of [-20, 20]) put(wood, 0.5, 0.9, z, 9, 0.12, 0.12);
  for (let i = 0; i < 4; i++) {
    const z = 13 - i * 9,
      x = -4 - rand() * 0.65,
      H = [6, 7.2, 6.4, 7.6][i];
    for (let j = 0; j < 2; j++)
      for (const dz of [-2.12, 2.12])
        put(
          i % 2 ? wall : brick,
          x - 2,
          H * (0.25 + j * 0.5),
          z + dz,
          4,
          H / 2,
          4.24,
        );
    for (const side of [-1, 1]) {
      put(
        roof,
        x - 2 + side * 1.23,
        H + 0.44,
        z,
        2.94,
        0.18,
        9,
        cube,
        -side * 0.39,
      );
      for (let k = -17; k <= 17; k++)
        put(
          iron,
          x - 2 + side * 1.23,
          H + 0.54,
          z + k * 0.25,
          2.96,
          0.08,
          0.07,
          cube,
          -side * 0.39,
        );
    }
    put(wood, x + 0.12, H - 0.15, z, 0.35, 0.26, 8.7);
    for (const dz of [-4, -1.39, 1.39, 4])
      put(wood, x + 0.04, H / 2, z + dz, 0.24, H, 0.21);
    for (const dz of [-2.7, 0, 2.7])
      for (const y of [1.62, H - 1.56]) {
        if (!dz && y === 1.62) continue;
        put(wood, x + 0.1, y, z + dz, 0.19, 1.85, 2.43);
        put(glass, x + 0.21, y, z + dz, 0.05, 1.62, 2.2);
        put(wood, x + 0.22, y - 0.91, z + dz, 0.44, 0.12, 2.55);
      }
    put(wood, x + 0.15, 1.42, z, 0.26, 2.85, 2);
    put(glass, x + 0.3, 1.94, z, 0.05, 1.13, 1.56);
    for (const dz of [-0.65, 0, 0.65])
      put(iron, x + 0.31, 1.36, z + dz, 0.08, 2.7, 0.06);
    put(amber, x + 0.34, 1.14, z + 0.18, 0.045, 0.08, 0.045, ball);
    for (let k = 0; k < 2; k++)
      put(stone, x + 0.37 + k * 0.34, 0.07, z, 0.52, 0.36 - 0.17 * k, 2.4);
    block(x + 0.52, z, 1, 2.5);
    put(roof, x + 0.69, 3.24, z, 1.78, 0.16, 8.95, cube, -0.23);
    put(wood, x + 1.53, 3, z, 0.15, 0.21, 8.9);
    put(
      pane(["茶　舍", "渡　口", "听　雨", "江　月"][i]),
      x + 1.63,
      3.14,
      z,
      0.12,
      0.8,
      2.18,
    );
    light(x + 1.66, 2.32, z, 15);
    for (const dz of [-3.68, -1.49, 1.49, 3.68]) {
      const a = new T.Group();
      a.position.set(x + 1.39, 3, z + dz);
      scene.add(a);
      lanterns.push(a);
      function part(
        g: T.BufferGeometry,
        m: T.Material,
        y: number,
        w: number,
        h: number,
      ) {
        const o = new T.Mesh(g, m);
        o.scale.set(w, h, w);
        o.position.y = y;
        a.add(o);
      }
      part(ball, (i % 2 ? amber : red).clone(), -0.58, 0.255, 0.34);
      part(pole, iron, -0.14, 0.012, 0.3);
      part(pole, red, -1.04, 0.026, 0.25);
      for (const y of [-0.9, -0.26]) part(pole, iron, y, 0.119, 0.072);
      for (let j = -2; j <= 2; j++)
        part(
          pole,
          clay,
          -0.58 + j * 0.095,
          0.26 * Math.sqrt(1 - ((j * 0.095) / 0.34) ** 2),
          0.009,
        );
    }
    for (const dz of [-3.29, 2.85]) {
      const px = x + 0.64,
        pz = z + dz;
      put(clay, px, 0.24, pz, 0.31, 0.48, 0.31, pole);
      block(px, pz, 0.64, 0.64);
      for (let j = 0; j < 16; j++)
        put(
          leaf,
          px + rand() * 0.47 - 0.24,
          0.68 + rand() * 0.31,
          pz + rand() * 0.47 - 0.24,
          0.075,
          0.38,
          0.08,
          ball,
          rand() * 2 - 1,
        );
    }
  }
  for (const z of [-16, -6, 4, 14]) {
    const x = 2.11;
    block(x, z, 0.44, 0.44);
    put(iron, x, 1.65, z, 0.066, 3.3, 0.066, pole);
    put(iron, x, 0.28, z, 0.14, 0.56, 0.14, pole);
    put(amber, x, 3.3, z, 0.34, 0.58, 0.34);
    for (const dx of [-0.18, 0.18])
      for (const dz of [-0.18, 0.18])
        put(iron, x + dx, 3.3, z + dz, 0.035, 0.63, 0.035);
    put(iron, x, 3, z, 0.49, 0.09, 0.49);
    put(
      iron,
      x,
      3.72,
      z,
      0.46,
      0.3,
      0.46,
      new T.ConeGeometry(1, 1, 4),
      0,
      0.785,
    );
    put(iron, x, 3.93, z, 0.065, 0.11, 0.065, ball);
    light(x, 3.18, z, 29);
  }
  for (const z of [-10, 8]) {
    block(3.58, z, 0.82, 2.54);
    for (let j = 0; j < 5; j++)
      put(wood, 3.32 + j * 0.14, 0.52, z, 0.125, 0.09, 2.5);
    for (let j = 0; j < 3; j++)
      put(wood, 3.27, 0.72 + j * 0.15, z, 0.09, 0.126, 2.5);
    for (const dz of [-0.92, 0.92])
      for (const x of [3.27, 3.88])
        put(
          iron,
          x,
          x < 3.5 ? 0.5 : 0.25,
          z + dz,
          0.085,
          x < 3.5 ? 1 : 0.5,
          0.09,
        );
  }
  block(-3.22, 8.52, 1.05, 1.49);
  put(iron, -3.24, 1.09, 8.52, 1, 2.18, 1.48);
  put(ice, -2.72, 1.52, 8.52, 0.05, 1.07, 1.26);
  for (let j = 0; j < 3; j++) {
    put(iron, -2.65, 1 + j * 0.34, 8.52, 0.12, 0.055, 1.28);
    for (let k = 0; k < 7; k++)
      put(
        [red, wall, clay, amber][(k + j) % 4],
        -2.64,
        1.16 + j * 0.34,
        8.02 + k * 0.166,
        0.052,
        0.218,
        0.052,
        pole,
      );
  }
  put(ice, -2.72, 0.74, 8.93, 0.05, 0.13, 0.22);
  put(roof, -2.72, 0.33, 8.52, 0.08, 0.21, 0.86);
  light(-2.35, 1.53, 8.52, 5, 0x78edff);
  for (const z of [-18, -1, 11.8, 18]) {
    block(4.37, z, 0.82, 0.82);
    put(wood, 4.37, 2, z, 0.145, 4, 0.145, pole);
    for (let j = 0; j < 12; j++) {
      const a = rand() * 5 - 2.5;
      put(wood, 4.37 + a * 0.45, 3.64, z, 0.054, 2.45, 0.054, pole, -a * 0.45);
      put(
        leaf,
        4.37 + a,
        4.3 + rand() * 1.7,
        z + rand() * 4 - 2,
        1.34,
        0.86,
        1.21,
        ball,
      );
    }
  }
  const city = solid(0x182835),
    lit = glow(2.3, 1.14, 0.42);
  for (let i = 0; i < 110; i++) {
    const x = rand() * 110 - 28,
      z = i < 60 ? -38 - rand() * 29 : rand() * 105 - 45,
      h = 4 + rand() ** 2 * 21;
    const X = i < 60 ? x : 39 + rand() * 27;
    put(city, X, h / 2, z, 4, h, 4);
    for (let k = 0; k < 18; k++) {
      const y = 1 + Math.floor(rand() * (h - 1)),
        off = Math.floor(rand() * 5) * 0.65 - 1.3;
      if (y < h)
        put(
          lit,
          X + (i < 60 ? off : -2.02),
          y,
          z + (i < 60 ? 2.02 : off),
          i < 60 ? 0.37 : 0.04,
          0.19,
          i < 60 ? 0.04 : 0.37,
        );
    }
  }
  // Distant bridge across the channel
  put(city, 25, 3, -26, 60, 0.62, 2);
  for (let x = 1; x < 54; x += 6) put(city, x, 1, -26, 0.85, 4, 1);
  for (let x = 0; x < 54; x += 1.5)
    put(amber, x, 3.46, -25, 0.063, 0.063, 0.063, ball);
  batches.forEach((materials, g) =>
    materials.forEach((ms, mat) => {
      const mesh = new T.InstancedMesh(g, mat, ms.length);
      ms.forEach((m, i) => mesh.setMatrixAt(i, m));
      mesh.receiveShadow = true;
      mesh.castShadow = !(mat instanceof T.MeshBasicMaterial) && mat !== city;
      scene.add(mesh);
    }),
  );
  const mirror = new Reflector(new T.PlaneGeometry(260, 260), {
    textureWidth: 1024,
    textureHeight: 640,
    multisample: 0,
  });
  mirror.rotation.x = -Math.PI / 2;
  mirror.position.y = 0.006;
  scene.add(mirror);
  const shader = mirror.material as T.ShaderMaterial;
  mirror.renderOrder = -2;
  shader.transparent = true;
  shader.depthWrite = false;
  shader.uniforms.warm = { value: 0 };
  shader.uniforms.clock = { value: 0 };
  shader.uniforms.wet = { value: stone.roughnessMap };
  shader.vertexShader =
    "varying vec2 p;\n" +
    shader.vertexShader.replace(
      "void main() {",
      "void main() { p=position.xy;",
    );
  shader.fragmentShader = `
 varying vec2 p; varying vec4 vUv; uniform sampler2D tDiffuse,wet; uniform float clock,warm;
 void main(){
 bool water=p.x>5.||abs(p.y)>20.||p.x< -4.;
 vec2 uv=vUv.xy/vUv.w;
 float t=clock;
 float n=sin(27.*p.y+3.*sin(p.x*4.+t)+t*2.)+sin(51.*p.y+7.*p.x-t*3.)*.6+sin(107.*p.y+t*4.+p.x*13.)*.34;
 float rough=texture2D(wet,vec2((p.x+4.)/6.,p.y/4.)).g;
 uv+=water?vec2(.002*sin(p.x*16.+p.y*8.+t),.012*n):vec2(.001,.007)*(rough-.32)*n;
 vec3 col=texture2D(tDiffuse,uv).rgb;
 gl_FragColor=water?vec4(col*vec3(.56,.71,.79)+vec3(.006,.022,.035)+warm*vec3(.75,.37,.08)*pow(max(0.,n*.5),5.),1.):vec4(col,.56*(1.-smoothstep(.08,.61,rough))*(p.x>2.?.36:1.));
 }`;
  const halo = canvas(128),
    grad = halo.createRadialGradient(64, 64, 0, 64, 64, 64);
  grad.addColorStop(0, "white");
  grad.addColorStop(0.24, "#ffffff46");
  grad.addColorStop(1, "#ffffff00");
  halo.fillStyle = grad;
  halo.fillRect(0, 0, 128, 128);
  const dot = texture(halo);
  for (const l of lamps) {
    const s = new T.Sprite(
      new T.SpriteMaterial({
        map: dot,
        color: l.color,
        opacity: 0.18,
        blending: T.AdditiveBlending,
        depthWrite: false,
      }),
    );
    s.position.copy(l.position);
    s.scale.setScalar(2.6);
    scene.add(s);
  }
  return {
    blocks,
    lamps,
    update(t: number, level: number) {
      shader.uniforms.warm.value = level >= 2 ? 1 : 0;
      lanterns.forEach((a, i) => {
        const m = (
          a.children[0] as T.Mesh<T.BufferGeometry, T.MeshBasicMaterial>
        ).material;
        m.color
          .copy(Math.floor(i / 4) % 2 ? amber.color : red.color)
          .multiplyScalar(level < 0 ? 0.72 : i < level * 8 ? 1.55 : 0.11);
      });
      shader.uniforms.clock.value = t;
      lanterns.forEach((l, i) => (l.rotation.z = 0.08 * sin(t * 1.33 + i)));
    },
    dot,
  };
}
