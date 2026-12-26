import { props } from "./props";
import "./style.css";
import * as T from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import { street } from "./scene";
import { weather } from "./weather";
import * as audio from "./audio";

const renderer = new T.WebGLRenderer({ antialias: true });
renderer.toneMapping = T.ACESFilmicToneMapping;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = T.PCFSoftShadowMap;
const view = renderer.domElement;
document.body.append(view);
const scene = new T.Scene(),
  camera = new T.PerspectiveCamera(68, 1, 0.045, 240);
scene.add(camera);
camera.position.set(-0.68, 1.63, 16.8);
const env = new T.PMREMGenerator(renderer),
  room = new RoomEnvironment();
scene.environment = env.fromScene(room, 0.04).texture;
room.dispose();
env.dispose();
const fog = (scene.fog = new T.FogExp2(0x304967, 0.026));
scene.background = fog.color;
const world = street(scene),
  rain = weather(scene, world.dot);
const sun = new T.DirectionalLight(),
  fill = new T.HemisphereLight(0x9fcaff, 0x453644, 0.6);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, {
  left: -24,
  right: 24,
  bottom: -24,
  top: 24,
  near: 0.1,
  far: 100,
});
sun.shadow.normalBias = 0.025;
sun.shadow.bias = -0.00025;
scene.add(sun, fill);
const sky = new T.Mesh(
  new T.SphereGeometry(155, 48, 28),
  new T.ShaderMaterial({
    side: T.BackSide,
    depthWrite: false,
    uniforms: {
      horizon: { value: fog.color },
      zenith: { value: new T.Color(0x071127) },
      dir: { value: sun.position },
      tint: { value: sun.color },
      power: { value: 0.36 },
    },
    vertexShader: `varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec3 v;uniform vec3 horizon,zenith,dir,tint;uniform float power;
 void main(){vec3 d=normalize(v);float a=length(d-normalize(dir));vec3 c=mix(horizon,zenith,smoothstep(.0,.57,d.y));
 c+=tint*power*(.24*exp(-a*5.)+2.8*(1.-smoothstep(.027,.029,a)));
 gl_FragColor=vec4(c,1.);}`,
  }),
);
scene.add(sky);
const torch = new T.SpotLight(0xffffff, 0, 19, 0.38, 0.72);
torch.target.position.z = -1;
camera.add(torch, torch.target);
const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
composer.addPass(new UnrealBloomPass(new T.Vector2(1, 1), 0.31, 0.46, 0.94));
composer.addPass(new OutputPass());
function resize() {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setPixelRatio(
    Math.min(
      1.5,
      devicePixelRatio,
      Math.sqrt(2300000 / (innerWidth * innerHeight)),
    ),
  );
  renderer.setSize(innerWidth, innerHeight);
  composer.setPixelRatio(renderer.getPixelRatio());
  composer.setSize(innerWidth, innerHeight);
}
resize();
window.addEventListener("resize", resize);
const modes = [
  ["雨夜暖灯", 0x395775, 0x08102a, 0x9fcaff, 0.034, 0.155, 0.53, 15, 24, -32],
  ["温柔黄昏", 0xffad6a, 0x58567d, 0xffac5e, 0.019, 0.37, 3.6, 17, 5, -38],
  ["破晓晨光", 0xffdeac, 0x509ace, 0xffe1ab, 0.014, 0.78, 4.5, 32, 9, -20],
] as const;
let mode = 0,
  frozen = false,
  flash = 0,
  muted = false,
  active = false,
  yaw = -0.026,
  pitch = -0.078;
const hud = document.querySelector("aside")!,
  hint = document.getElementById("hint")!,
  nav = document.querySelector("nav")!;
const codes = ["T", "P", "F", "H", "M"];
function labels() {
  const names = [
    modes[mode][0],
    frozen ? "恢复降雨" : "冻结雨滴",
    ["手电关闭", "手电冷白", "手电暖黄"][flash],
    "隐藏界面",
    muted ? "开启声音" : "静音",
  ];
  nav.innerHTML = names
    .map(
      (n, i) =>
        '<button data-key="' +
        codes[i] +
        '"><kbd>' +
        codes[i] +
        "</kbd>" +
        n +
        "</button>",
    )
    .join("");
}
const el = (id: string) => document.getElementById(id)!;
const objects = props(scene, world.dot, world.blocks),
  hits = objects.targets.map((o) => o.hit),
  ray = new T.Raycaster();
const keys = new Set<string>(),
  done = new Set<number>();
let act = 1,
  busy = false,
  drag = false,
  travel = 0,
  snap = true,
  hold = -1,
  transition = 0,
  crouch = 0,
  feed = -1,
  captionTimer = 0,
  ending = false;
const ready = () =>
  act >= 3 || [0, 1, 3].filter((i) => done.has(i)).length >= act + 1;
const names = ["电话亭", "长椅手机", "贩卖机", "屋檐下的小橘猫", "听潮渡"];
function say(line: string, duration = 5600) {
  clearTimeout(captionTimer);
  el("caption").textContent = line;
  el("caption").classList.toggle("show", !!line);
  captionTimer = window.setTimeout(
    () => el("caption").classList.remove("show"),
    duration,
  );
}
function mix() {
  torch.intensity = flash ? 13 : 0;
  torch.color.set(flash === 1 ? 0xd9edff : 0xffb65a);
  audio.mix(muted, frozen, mode);
  labels();
}
function cancel() {
  hold = -1;
  el("circle").style.strokeDashoffset = "100";
}
function chapter(n: number, instant = true) {
  act = n;
  mode = n - 1;
  flash = n === 2 ? 2 : 0;
  frozen = busy = ending = drag = false;
  snap = instant;
  keys.clear();
  cancel();
  done.clear();
  feed = -1;
  crouch = 0;
  velocity.setScalar(0);
  if (n === 3) for (let i = 0; i < 4; i++) done.add(i);
  objects.reset(n);
  yaw = -0.026;
  pitch = -0.078;
  camera.position.set(-0.68, 1.63, 16.8);
  hud.hidden = false;
  el("end").hidden = true;
  el("veil").style.opacity = "0";
  el("inventory").hidden = true;
  el("chapter").textContent = [
    "第一幕 · 雨夜低头",
    "第二幕 · 学会停留",
    "第三幕 · 天亮了",
  ][n - 1];
  say(
    instant
      ? ""
      : n === 2
        ? "雨小了。口袋里，那串号码还记得。"
        : "脚边多了一串小小的脚印。",
  );
  if (active) {
    audio.score(n === 1 ? 0 : n === 2 ? 1 : 3);
    mix();
    if (n === 3) audio.cue(5);
  }
  labels();
}
function enter() {
  active = true;
  hint.hidden = true;
  audio.start();
}
function pick(x = 0, y = 0) {
  if (busy || act === 4) return -1;
  ray.setFromCamera(new T.Vector2(x, y), camera);
  ray.far = 4.7;
  const hit = ray.intersectObjects(hits, false)[0];
  if (hit) return hits.indexOf(hit.object as (typeof hits)[number]);
  // Allow keyboard-only walks along the center of the lane.
  if (x || y) return -1;
  return hits.findIndex(
    (o, i) =>
      !done.has(i) &&
      i !== 4 &&
      (i !== 2 || act === 2) &&
      Math.abs(o.position.z - camera.position.z) < 1.65 &&
      o.position.distanceTo(camera.position) < 4.8,
  );
}
function focus() {
  const i = pick();
  const goal = ready()
    ? 4
    : [0, 1, 2, 3].find((j) => !done.has(j) && (j !== 2 || act === 2))!;
  const offset = hits[goal].position
    .clone()
    .sub(camera.position)
    .applyQuaternion(camera.quaternion.clone().invert());
  const dir =
    offset.z > 0
      ? "回头"
      : Math.abs(offset.x) < 1
        ? "向前"
        : offset.x < 0
          ? "左前方"
          : "右前方";
  const count = [0, 1, 3].filter((j) => done.has(j)).length;
  const tip =
    act === 4
      ? "自由漫步　·　小橘猫在身旁"
      : dir +
        " · " +
        names[goal] +
        "　" +
        (ready()
          ? act === 3
            ? "留住晨光"
            : act === 2
              ? "迎接天亮"
              : "再走一遍"
          : (goal === 2 ? "取小鱼干　" : "") + count + "/3");
  if (el("goal").textContent !== tip) el("goal").textContent = tip;
  const text =
    i < 0
      ? ""
      : i === 4 && act === 3
        ? "[ 长按 E 2秒 ]　把这一刻，留给所爱与自己"
        : "[ E ]　" +
          names[i] +
          " · " +
          (done.has(i)
            ? "回想"
            : i === 4
              ? ready()
                ? "走向江面"
                : "查看归途"
              : act === 1
                ? "看看"
                : [
                    "拨给妈妈",
                    "发送消息",
                    "取小鱼干",
                    done.has(2) ? "蹲下喂它" : "靠近",
                  ][i]);
  if (el("prompt").textContent !== text) el("prompt").textContent = text;
  el("aim").classList.toggle("lit", i >= 0);
}
function interact(i: number) {
  if (i < 0 || busy || act === 4) return;
  if (i === 4) {
    if (!ready())
      return say(
        act === 1
          ? "再去看看街边的光点吧，至少停留两处。"
          : "还有没做完的事。沿着光点回去看看。",
      );
    if (act === 3) {
      hold = performance.now();
      return;
    }
    busy = frozen = true;
    transition = performance.now();
    keys.clear();
    mix();
    audio.cue(4);
    say(
      act === 1 ? "如果允许自己慢下来，再走一遍这条街呢？" : "听，雨停了。",
      3500,
    );
    return;
  }
  if (done.has(i))
    return say(
      [
        "妈妈说，记得加衣。",
        "江风吹过，耳机里还有熟悉的声音。",
        "罐子还留着掌心的温度。",
        act === 1 ? "它还在躲雨。" : "这次，它认得我了。",
      ][i],
    );
  if (act === 1) {
    if (i === 2) return say("小鱼干。会有谁需要它呢？");
    say(
      [
        "妈妈 · 未接来电　「武汉降温了，记得加衣」\n算了，打过去除了说“挺好的”也不知道说什么，别让他们担心。",
        "「最近好累，出来吃宵夜吗」　已删除\n毕业后大家都忙，还是别打扰了吧。",
        "",
        "连一只小猫也不愿靠近吗……",
      ][i],
      7400,
    );
    if (i === 1) objects.chat("草稿箱", "已删除");
  } else {
    if (i === 3 && !done.has(2))
      return say("它好像饿了。去贩卖机取一罐小鱼干吧。");
    audio.cue(i);
    if (i === 0) {
      objects.phone("妈妈", "通话中  · · ·");
      say(
        "妈妈保存了我“三天可见”的朋友圈截图，还搜过「武汉降温穿什么」\n妈，今天其实有点累……但听见你的声音好多了。",
        8500,
      );
    }
    if (i === 1) {
      objects.chat("已读 · 刚刚", "别走！我就在江边，马上下楼找你！");
      say(
        "老友的草稿箱　「其实我也好想回去跟你们喝一顿」\n已发送。　“别走！我就在江边，马上下楼找你！”",
        7600,
      );
    }
    if (i === 2) {
      el("inventory").hidden = false;
      say("咔哒。带上这罐小鱼干，去屋檐下看看。");
    }
    if (i === 3) {
      feed = performance.now();
      el("inventory").hidden = true;
      say("慢慢吃。我也不赶时间了。");
    }
  }
  done.add(i);
  if (act === 2) audio.score(ready() ? 3 : done.has(0) || done.has(1) ? 2 : 1);
}
function advance(now: number, dt: number) {
  crouch = T.MathUtils.damp(
    crouch,
    feed >= 0 && now - feed < 2400 ? 0.74 : 0,
    5,
    dt,
  );
  if (hold >= 0) {
    if (pick() !== 4) cancel();
    else {
      const f = (now - hold) / 2000;
      el("circle").style.strokeDashoffset = String(100 * (1 - f));
      if (f >= 1) {
        busy = ending = true;
        transition = now;
        keys.clear();
        cancel();
        say("");
        hud.hidden = true;
        document.exitPointerLock?.();
        audio.score(4);
        audio.cue(5);
      }
    }
  }
  if (!busy) return;
  const age = now - transition;
  if (ending) {
    yaw = T.MathUtils.damp(yaw, -1.02, 1.4, dt);
    pitch = T.MathUtils.damp(pitch, 0.14, 1.1, dt);
    if (age > 1400) el("end").hidden = false;
    return;
  }
  const fade = age - (act === 1 ? 1500 : 1000);
  if (fade > 0) el("veil").style.opacity = String(Math.min(1, fade / 580));
  if (fade > 1100) chapter(act + 1, false);
}
function action(key: string) {
  if (/^[123]$/.test(key)) {
    chapter(Number(key));
    return;
  }
  if (busy) return;
  if (key === "E") {
    interact(pick());
    return;
  }
  if (!codes.includes(key)) return;
  if (key === "T") mode = (mode + 1) % 3;
  if (key === "P") frozen = !frozen;
  if (key === "H") hud.hidden = !hud.hidden;
  if (key === "M") muted = !muted;
  if (key === "F") flash = (flash + 1) % 3;
  mix();
  audio.sound("mode");
}
nav.onclick = (e) => {
  enter();
  action((e.target as HTMLElement).closest("button")?.dataset.key ?? "");
};
window.onkeydown = (e) => {
  if (e.repeat) return;
  enter();
  action(e.code.replace(/^(Key|Digit|Numpad)/, ""));
  if (!busy) keys.add(e.code);
};
window.onkeyup = (e) => {
  keys.delete(e.code);
  if (e.code === "KeyE") cancel();
};
window.onblur = () => {
  keys.clear();
  drag = false;
  cancel();
};
let pressed = -1;
view.onpointerdown = (e) => {
  if (e.button || busy) return;
  enter();
  drag = true;
  travel = 0;
  pressed = document.pointerLockElement
    ? pick()
    : pick((e.clientX / innerWidth) * 2 - 1, 1 - (e.clientY / innerHeight) * 2);
  if (pressed === 4 && act === 3) {
    yaw = Math.atan2(camera.position.x - 1, camera.position.z + 19);
    pitch = 0;
    interact(4);
  }
  if (!document.pointerLockElement) view.setPointerCapture(e.pointerId);
};
window.onpointermove = (e) => {
  if (busy || (!drag && !document.pointerLockElement)) return;
  travel += Math.abs(e.movementX) + Math.abs(e.movementY);
  yaw -= e.movementX * 0.0023;
  pitch = T.MathUtils.clamp(pitch - e.movementY * 0.0023, -1.5, 1.5);
};
view.onpointerup = () => {
  if (drag && travel < 5 && hold < 0) {
    if (pressed >= 0) interact(pressed);
    else if (!document.pointerLockElement)
      view.requestPointerLock?.()?.catch(() => {});
  }
  drag = false;
  cancel();
};
view.onpointercancel = () => {
  drag = false;
  cancel();
};
document.onpointerlockchange = () => {
  drag = false;
  keys.clear();
};
el("again").onclick = () => chapter(1);
el("walk").onclick = () => {
  act = 4;
  busy = ending = false;
  hud.hidden = false;
  el("end").hidden = true;
  audio.score(3);
  el("chapter").textContent = "听潮巷 · 清晨";
};

function free(x: number, z: number) {
  return (
    x > -3.35 &&
    x < 4.52 &&
    Math.abs(z) < 19.6 &&
    !world.blocks.some(([l, r, b, f]) => x > l && x < r && z > b && z < f)
  );
}
let time = 0,
  wetTime = 0,
  stride = 0,
  last = performance.now();
const color = new T.Color(),
  vec = new T.Vector3(),
  velocity = new T.Vector3();
function tick(now: number) {
  const dt = Math.min(0.055, (now - last) / 1000);
  last = now;
  advance(now, dt);
  time += dt;
  if (!frozen) wetTime += dt * (mode === 1 ? 0.52 : 1);
  const [, horizon, top, tint, density, ibl, strength, x, y, z] = modes[mode];
  const k = snap || time < 0.1 ? 1 : 1 - Math.exp(-dt * 2.1);
  snap = false;
  fog.color.lerp(color.set(horizon), k);
  fog.density += (density - fog.density) * k;
  sky.material.uniforms.zenith.value.lerp(color.set(top), k);
  sky.material.uniforms.power.value +=
    (strength - sky.material.uniforms.power.value) * k;
  sun.color.lerp(color.set(tint), k);
  sun.position.lerp(vec.set(x, y, z), k);
  sun.intensity += (strength - sun.intensity) * k;
  scene.environmentIntensity += (ibl - scene.environmentIntensity) * k;
  const down = (a: string, b: string) => Number(keys.has(a) || keys.has(b));
  vec
    .set(
      down("KeyD", "ArrowRight") - down("KeyA", "ArrowLeft"),
      0,
      down("KeyS", "ArrowDown") - down("KeyW", "ArrowUp"),
    )
    .normalize()
    .multiplyScalar(
      busy ? 0 : keys.has("ShiftLeft") ? 3.25 : act === 3 ? 1.58 : 1.16,
    )
    .applyAxisAngle(camera.up, yaw);
  velocity.lerp(vec, 1 - Math.exp(-dt * 14));
  const p = camera.position,
    ox = p.x,
    oz = p.z;
  if (free(p.x + velocity.x * dt, p.z)) p.x += velocity.x * dt;
  if (free(p.x, p.z + velocity.z * dt)) p.z += velocity.z * dt;
  const prev = stride;
  stride += Math.hypot(p.x - ox, p.z - oz);
  if (Math.floor(prev / 0.86) !== Math.floor(stride / 0.86))
    audio.sound(p.x > 2 ? "wood" : "stone");
  p.y =
    1.63 -
    crouch +
    0.012 * Math.sin(time * 1.44) +
    0.011 * velocity.length() * Math.sin(stride * 7.306);
  camera.rotation.set(
    pitch + (active ? 0 : 0.009 * Math.sin(time * 0.5)),
    yaw + (active ? 0 : 0.092 * Math.sin(time * 0.19)),
    0,
    "YXZ",
  );
  sky.position.copy(p);
  camera.updateMatrixWorld();
  objects.update(time, dt, camera, act, done, ready());
  focus();
  world.update(time, act === 1 ? -1 : done.has(1) ? 2 : done.has(0) ? 1 : 0);
  rain(time, wetTime, mode);
  composer.render();
}
renderer.setAnimationLoop(tick);
chapter(1);
