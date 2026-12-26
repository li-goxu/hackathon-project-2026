import * as T from "three";
export function weather(scene: T.Scene, dot: T.Texture) {
  const random = Math.random,
    N = 3400;
  const pos = new T.BufferAttribute(new Float32Array(N * 6), 3);
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", pos);
  const lines = new T.LineSegments(
    geo,
    new T.LineBasicMaterial({
      color: 0xc7e5ff,
      transparent: true,
      opacity: 0.083,
      depthWrite: false,
    }),
  );
  lines.frustumCulled = false;
  lines.renderOrder = 3;
  scene.add(lines);
  const drops = Array.from({ length: N }, () => [
    random() * 20 - 6,
    random() * 11,
    random() * 48 - 24,
    6 + random() * 5,
  ]);
  const rings = new T.InstancedMesh(
    new T.RingGeometry(0.94, 1, 20),
    new T.MeshBasicMaterial({
      color: 0xadd5df,
      transparent: true,
      opacity: 0.24,
      depthWrite: false,
    }),
    180,
  );
  rings.renderOrder = 2;
  rings.frustumCulled = false;
  scene.add(rings);
  const dummy = new T.Object3D();
  dummy.rotation.x = -Math.PI / 2;
  const centers = Array.from({ length: rings.count }, () => [
    random() * 14 - 4,
    random() * 40 - 20,
    random(),
  ]);
  const dust = new T.BufferAttribute(new Float32Array(650 * 3), 3),
    d = new T.BufferGeometry();
  d.setAttribute("position", dust);
  const points = new T.Points(
    d,
    new T.PointsMaterial({
      map: dot,
      color: new T.Color(2.3, 1.22, 0.35),
      size: 0.09,
      transparent: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
    }),
  );
  points.frustumCulled = false;
  points.renderOrder = 4;
  scene.add(points);
  return (t: number, r: number, mode: number) => {
    lines.visible = rings.visible = mode !== 2;
    lines.material.opacity = mode === 0 ? 0.155 : 0.066;
    geo.setDrawRange(0, mode === 0 ? 6800 : 2100);
    rings.count = mode === 0 ? 180 : 48;
    points.visible = mode === 2;
    drops.forEach(([x, y, z, s], i) => {
      const h = 11 - ((y + r * s) % 11);
      pos.setXYZ(i * 2, x + h * 0.07, h, z);
      pos.setXYZ(i * 2 + 1, x + h * 0.07 + 0.013, h + 0.021 * s, z);
    });
    pos.needsUpdate = true;
    centers.forEach((a, i) => {
      const phase = (r * 1.6 + a[2]) % 1;
      dummy.position.set(
        a[0] + Math.sin(Math.floor(r * 1.6 + a[2]) * 33 + i),
        0.018,
        a[1],
      );
      dummy.scale.setScalar(0.17 * phase);
      dummy.updateMatrix();
      rings.setMatrixAt(i, dummy.matrix);
    });
    rings.instanceMatrix.needsUpdate = true;
    for (let i = 0; i < dust.count; i++)
      dust.setXYZ(
        i,
        4 * Math.sin(i * 123) + Math.sin(t * 0.37 + i),
        (i * 47.31 + t * 0.29) % 6,
        19 * Math.sin(i * 98) + Math.cos(t * 0.3 + i),
      );
    dust.needsUpdate = true;
  };
}
