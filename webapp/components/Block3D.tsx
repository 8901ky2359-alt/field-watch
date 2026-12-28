'use client';

import { useEffect, useRef, useState } from 'react';

// 回せる杉のブロック（120×70×240mm）。正面は試作品の写真、ほかの面はその写真から作った仮の木目。
const W = 1.2, H = 2.4, D = 0.7, R = 0.05, TURN = Math.PI * 2;
const FONT = '"Hiragino Mincho ProN","Noto Serif JP","Noto Serif CJK JP","Yu Mincho",serif';

// through: 木目が厚みの方向に通っている。檜は長さの方向に通るので、横の面に正面の続きを折り返して貼る
export const WOODS = {
  rings: { label: '年輪', alt: '杉の年輪のブロック', through: true },
  hinoki: { label: '檜', alt: '檜のブロック', through: false },
  clt: { label: 'CLT', alt: '板を縦横に重ねて貼ったブロック', through: true },
} as const;
export type Wood = keyof typeof WOODS;

type View = { word: (w: string) => void; wood: (w: Wood) => Promise<void>; dispose: () => void };

const load = async (wood: Wood) => { const i = new Image(); i.src = `/img/${wood}.webp`; await i.decode(); return i; };

async function mount(box: HTMLElement, lying: boolean, first: Wood, onReady: () => void): Promise<View> {
  const T = await import('three');
  let img = await load(first), current = first, text = '';
  const r = new T.WebGLRenderer({ antialias: true, alpha: true });
  r.setPixelRatio(Math.min(devicePixelRatio, 2));
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(28, 1, 0.1, 60);

  // 撮影スタジオのような、やわらかい明かり
  const room = new T.Scene();
  room.background = new T.Color(0.62, 0.61, 0.6);
  for (const [x, y, z, w, h, k] of [[-5, 4, 4, 5, 5, 3.2], [6, 2, 3, 2, 6, 1.6], [0, 7, 0, 7, 7, 2]]) {
    const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(k, k * 0.98, k * 0.95), side: T.DoubleSide }));
    m.position.set(x, y, z); m.lookAt(0, 0, 0); room.add(m);
  }
  const pmrem = new T.PMREMGenerator(r);
  scene.environment = pmrem.fromScene(room, 0.05).texture;
  const key = new T.DirectionalLight(0xfff4e6, 1.5);
  key.position.set(-3.2, 3.5, 4); scene.add(key);

  // 角を丸めた箱。木目は厚みの方向にまっすぐ通るので、どの面も正面の位置で木目を決める
  const geo = new T.BoxGeometry(W, H, D, 48, 72, 28), { position: pos, uv, normal } = geo.attributes;
  const edge = (a: number, h: number) => { const t = Math.min(1, Math.abs(a) / h), flat = h - R * 1.6; return Math.sign(a) * (t < 0.8 ? (t / 0.8) * flat : flat + ((t - 0.8) / 0.2) * R * 1.6); };
  const v = new T.Vector3(), c = new T.Vector3(), n = new T.Vector3(), inner = (a: number, h: number) => T.MathUtils.clamp(a, R - h, h - R);
  for (let i = 0; i < pos.count; i++) {
    v.set(edge(pos.getX(i), W / 2), edge(pos.getY(i), H / 2), edge(pos.getZ(i), D / 2));
    c.set(inner(v.x, W / 2), inner(v.y, H / 2), inner(v.z, D / 2));
    n.copy(v).sub(c);
    if (n.lengthSq() > 1e-9) n.normalize(); else n.fromBufferAttribute(normal, i);
    v.copy(c).addScaledVector(n, R);
    pos.setXYZ(i, v.x, v.y, v.z); normal.setXYZ(i, n.x, n.y, n.z);
  }
  const layUv = (through: boolean) => {
    for (let i = 0; i < pos.count; i++) {
      // 箱の頂点は 右・左・上・下・表・裏 の順。最初の2面が長い横の面
      const isSide = !through && i < 2 * 29 * 73, x = isSide ? Math.sign(pos.getX(i)) * (W / 2 - D / 2 + pos.getZ(i)) : pos.getX(i);
      uv.setXY(i, 0.02 + 0.96 * (x / W + 0.5), 0.015 + 0.97 * (pos.getY(i) / H + 0.5));
    }
    uv.needsUpdate = true;
  };
  layUv(WOODS[first].through);

  const canvas = () => { const e = document.createElement('canvas'); e.width = 1024; e.height = 2048; e.getContext('2d')!.drawImage(img, 0, 0); return e; };
  const texture = (s: HTMLCanvasElement) => { const t = new T.CanvasTexture(s); t.colorSpace = T.SRGBColorSpace; t.anisotropy = r.capabilities.getMaxAnisotropy(); return t; };
  const face = canvas(), back = canvas(), plain = texture(back), front = texture(face);
  const grain = { value: WOODS[first].through ? 1 : 0 };
  const wood = (map: InstanceType<typeof T.CanvasTexture>) => new T.MeshStandardMaterial({ map, bumpMap: map, roughness: 0.62, envMapIntensity: 0.62, bumpScale: 1.4 });
  const side = wood(plain), faceMat = wood(front);
  // 側面に、厚みの方向へ流れる細い繊維を足す
  side.onBeforeCompile = (s) => {
    s.uniforms.uGrain = grain;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvP=position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vP;
uniform float uGrain;
float hash2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float grain(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash2(i),hash2(i+vec2(1,0)),f.x),mix(hash2(i+vec2(0,1)),hash2(i+1.),f.x),f.y);}`)
      .replace('#include <map_fragment>', `#include <map_fragment>
float e=vP.x*1.3+vP.y;
diffuseColor.rgb*=mix(1.,.86+.12*grain(vec2(e*90.,vP.z*3.))+.1*grain(vec2(e*24.,vP.z*1.4+7.)),uGrain*smoothstep(.35,.3,abs(vP.z)));`);
  };
  const block = new T.Mesh(geo, [side, side, side, side, faceMat, side]), spin = new T.Group();
  if (lying) block.rotation.z = Math.PI / 2;
  spin.add(block); scene.add(spin);

  // 床に落ちる影
  const sc = document.createElement('canvas'); sc.width = sc.height = 256;
  const q = sc.getContext('2d')!, g = q.createRadialGradient(128, 128, 0, 128, 128, 128);
  g.addColorStop(0, 'rgba(60,34,14,.42)'); g.addColorStop(0.45, 'rgba(60,34,14,.16)'); g.addColorStop(1, 'rgba(60,34,14,0)');
  q.fillStyle = g; q.fillRect(0, 0, 256, 256);
  const shadowMap = new T.CanvasTexture(sc);
  const shade = new T.Mesh(new T.PlaneGeometry(lying ? 3.7 : 2.7, 1.9), new T.MeshBasicMaterial({ map: shadowMap, transparent: true, depthWrite: false }));
  shade.rotation.x = -Math.PI / 2; shade.position.y = -(lying ? W : H) / 2 - 0.1; spin.add(shade);

  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let yaw = lying ? -0.25 : -0.62, goal = yaw, idle = !still && !lying, raf = 0, last = 0, seen = true;
  const wake = () => { if (!raf && seen && !document.hidden) raf = requestAnimationFrame(step); };
  function step(t: number) {
    const dt = Math.min(0.05, (t - last) / 1000 || 0.016); last = t; raf = 0;
    if (idle) goal += dt * 0.28;
    yaw += (goal - yaw) * (still ? 1 : 1 - Math.exp(-dt * 9));
    spin.rotation.set(0.12, yaw, 0); r.render(scene, cam);
    if (idle || Math.abs(goal - yaw) > 0.0008) wake();
  }
  const size = () => {
    const w = box.clientWidth, h = box.clientHeight;
    if (!w || !h) return;
    r.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix();
    const f = Math.tan((cam.fov * Math.PI) / 360) * 2;
    cam.position.z = Math.max((lying ? 1.9 : 3.0) / f, (lying ? 2.95 : 1.9) / (f * cam.aspect)) + 0.6;
    wake();
  };
  const turn = (by: number) => { idle = false; goal += by; wake(); };
  let drag: [number, number] | null = null;
  const down = (e: PointerEvent) => { drag = [e.clientX, goal]; idle = false; box.setPointerCapture(e.pointerId); };
  const move = (e: PointerEvent) => { if (drag) { goal = drag[1] + (e.clientX - drag[0]) * 0.011; wake(); } };
  const up = () => { drag = null; };
  const keydown = (e: KeyboardEvent) => { const d = e.key === 'ArrowLeft' ? -0.35 : e.key === 'ArrowRight' ? 0.35 : 0; if (d) { e.preventDefault(); turn(d); } };
  box.addEventListener('pointerdown', down); box.addEventListener('pointermove', move); box.addEventListener('pointerup', up); box.addEventListener('pointercancel', up); box.addEventListener('keydown', keydown);
  document.addEventListener('visibilitychange', wake);
  const ro = new ResizeObserver(size); ro.observe(box);
  const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; wake(); }); io.observe(box);
  r.domElement.className = 'absolute inset-0 h-full w-full';
  box.append(r.domElement); size(); onReady();

  const engrave = () => {
    const x = face.getContext('2d')!;
    x.setTransform(1, 0, 0, 1, 0, 0); x.globalCompositeOperation = 'source-over'; x.drawImage(img, 0, 0);
    if (text.trim()) {
      x.translate(512, 1024); x.rotate(Math.PI / 2); x.textAlign = 'center'; x.textBaseline = 'middle';
      x.font = `700 360px ${FONT}`; x.font = `700 ${Math.min(360, (360 * 1640) / x.measureText(text).width)}px ${FONT}`;
      x.fillStyle = 'rgba(255,226,190,.55)'; x.fillText(text, 4, 5);
      x.globalCompositeOperation = 'multiply'; x.fillStyle = '#5b3015'; x.fillText(text, 0, 0); x.fillText(text, 0, 0);
    }
    front.needsUpdate = true;
  };
  // 裏や横を向いていたら、正面を見せる
  const showFace = (at: number) => { goal = at + Math.round((goal - at) / TURN) * TURN; wake(); };

  return {
    word(w) { text = w; engrave(); idle = false; showFace(-0.25); },
    async wood(w) {
      current = w;
      const next = await load(w);
      if (current !== w) return; // 読み込み中に、別の種類が選ばれた
      img = next;
      back.getContext('2d')!.drawImage(img, 0, 0); plain.needsUpdate = true;
      layUv(WOODS[w].through); grain.value = WOODS[w].through ? 1 : 0;
      engrave(); showFace(lying ? -0.25 : -0.62);
    },
    dispose() {
      cancelAnimationFrame(raf); seen = false; ro.disconnect(); io.disconnect();
      box.removeEventListener('pointerdown', down); box.removeEventListener('pointermove', move); box.removeEventListener('pointerup', up); box.removeEventListener('pointercancel', up); box.removeEventListener('keydown', keydown);
      document.removeEventListener('visibilitychange', wake);
      geo.dispose(); shade.geometry.dispose(); shade.material.dispose(); [plain, front, shadowMap, side, faceMat, scene.environment!].forEach((x) => x.dispose()); pmrem.dispose();
      r.dispose(); r.forceContextLoss(); r.domElement.remove();
    },
  };
}

/** 画面に近づいてから3Dを読み込む。表示できない端末では、選んだ木の写真のままにする */
export default function Block3D({ wood, word, className = '' }: { wood: Wood; word?: string; className?: string }) {
  const ref = useRef<HTMLDivElement>(null), view = useRef<View | null>(null), latest = useRef({ word, wood });
  const [ready, setReady] = useState(false);
  const lying = word !== undefined;
  latest.current = { word, wood };
  useEffect(() => {
    const box = ref.current!;
    let gone = false;
    const near = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      near.disconnect();
      const first = latest.current.wood;
      mount(box, lying, first, () => !gone && setReady(true)).then((v) => {
        if (gone) return v.dispose();
        view.current = v;
        const now = latest.current;
        if (now.wood !== first) v.wood(now.wood).catch(() => {});
        if (now.word !== undefined) v.word(now.word);
      }).catch(() => { /* 3Dに対応していない端末 */ });
    }, { rootMargin: '400px' });
    near.observe(box);
    return () => { gone = true; near.disconnect(); view.current?.dispose(); view.current = null; };
  }, [lying]);
  useEffect(() => { if (word !== undefined) view.current?.word(word); }, [word]);
  useEffect(() => { view.current?.wood(wood).catch(() => { /* 通信できないときは前の木のまま */ }); }, [wood]);
  return (
    <div ref={ref} data-3d={ready ? 'on' : 'off'} tabIndex={ready ? 0 : undefined} role={ready ? 'application' : undefined} aria-label={ready ? `${WOODS[wood].alt}の3D表示。左右の矢印キーで回せます` : undefined}
      className={`relative touch-pan-y select-none ${ready ? 'cursor-grab active:cursor-grabbing' : ''} ${className}`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {!ready && <img src={`/img/${wood}.webp`} alt={WOODS[wood].alt} className={`absolute inset-0 m-auto rounded-lg object-contain ${lying ? 'h-[250px] rotate-90' : 'h-[82%]'}`} />}
    </div>
  );
}
