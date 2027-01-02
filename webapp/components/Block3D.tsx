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

/** stand 立てて置く / lying 横に寝かせて文字を見せる / story 画面に留まり、スクロールに合わせて 回る→年輪に近づく→横になって刻む */
type Mode = 'stand' | 'lying' | 'story';
type View = { word: (w: string) => void; look: (yaw: number, size: boolean) => void; wood: (w: Wood) => Promise<void>; dispose: () => void };

/** 焼いたような文字を、いまの座標の中心に書く。単位は、長さ2048 */
export function carve(x: CanvasRenderingContext2D, text: string) {
  if (!text.trim()) return;
  x.save(); x.textAlign = 'center'; x.textBaseline = 'middle';
  x.font = `700 360px ${FONT}`; x.font = `700 ${Math.min(360, (360 * 1640) / x.measureText(text).width)}px ${FONT}`;
  x.fillStyle = 'rgba(255,226,190,.55)'; x.fillText(text, 4, 5);
  x.globalCompositeOperation = 'multiply'; x.fillStyle = '#5b3015'; x.fillText(text, 0, 0); x.fillText(text, 0, 0);
  x.restore();
}

export const load = async (wood: Wood) => { const i = new Image(); i.src = `/img/${wood}.webp`; await i.decode(); return i; };

async function mount(box: HTMLElement, mode: Mode, first: Wood, onReady: () => void): Promise<View> {
  const T = await import('three'), lying = mode === 'lying', story = mode === 'story';
  let img = await load(first), current = first, chosen = first, shown = first, text = '';
  const images: Partial<Record<Wood, HTMLImageElement>> = { [first]: img };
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

  // 大きさの線と数字。「大きさ」を押したときだけ出す
  const ruler = new T.Group(), ink = new T.MeshBasicMaterial({ color: 0x7d4a1a, transparent: true, opacity: 0 }), tags: InstanceType<typeof T.SpriteMaterial>[] = [];
  const bar = (x: number, y: number, z: number, w: number, h: number, d: number) => { const m = new T.Mesh(new T.BoxGeometry(w, h, d), ink); m.position.set(x, y, z); ruler.add(m); };
  const tag = (label: string, x: number, y: number, z: number) => {
    const e = document.createElement('canvas'); e.width = 320; e.height = 128;
    const t = e.getContext('2d')!; t.font = '700 84px -apple-system,"Hiragino Sans","Noto Sans JP",sans-serif'; t.textAlign = 'center'; t.textBaseline = 'middle'; t.fillStyle = '#6f4120'; t.fillText(label, 160, 66);
    const map = new T.CanvasTexture(e); map.colorSpace = T.SRGBColorSpace;
    const m = new T.SpriteMaterial({ map, transparent: true, opacity: 0, depthTest: false }), s = new T.Sprite(m); s.scale.set(0.6, 0.24, 1); s.position.set(x, y, z); tags.push(m); ruler.add(s);
  };
  if (story) {
    const t = 0.014, k = 0.1, left = -W / 2 - 0.13, top = H / 2 + 0.13, right = W / 2 + 0.02;
    bar(left, 0, D / 2, t, H, t); for (const y of [-H / 2, H / 2]) bar(left, y, D / 2, k, t, t);
    bar(0, top, D / 2, W, t, t); for (const x of [-W / 2, W / 2]) bar(x, top, D / 2, t, k, t);
    bar(right, top, 0, t, t, D - 0.08); bar(right, top, -D / 2, t, k, t);
    tag(`${H * 10}cm`, left - 0.35, 0, D / 2); tag(`${W * 10}cm`, 0, top + 0.16, D / 2); tag(`${D * 10}cm`, right + 0.12, top + 0.16, -0.05);
    ruler.visible = false; spin.add(ruler);
  }

  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let yaw = lying ? -0.25 : -0.62, goal = yaw, idle = !still && !lying, raf = 0, last = 0, seen = true;
  const wake = () => { if (!raf && seen && !document.hidden) raf = requestAnimationFrame(step); };
  function step(t: number) {
    const dt = Math.min(0.05, (t - last) / 1000 || 0.016); last = t; raf = 0;
    const spinning = idle && p < 0.05, k = still ? 1 : 1 - Math.exp(-dt * 9), to = story ? where() : 0;
    if (spinning) goal += dt * 0.28;
    yaw += (goal - yaw) * k; p += (to - p) * k; sized += (+sizeOn - sized) * k;
    if (story) pose(); else spin.rotation.set(0.12, yaw, 0);
    r.render(scene, cam);
    if (spinning || Math.abs(goal - yaw) + Math.abs(to - p) + Math.abs(+sizeOn - sized) > 0.0008) wake();
  }

  // story: p は 0 = 回る、1 = 年輪に近づく、2 = 横になって文字を刻む
  let p = 0, sizeOn = false, sized = 0, cut = false, wide = false, room0 = { at: 0.5, part: 0.5 }, room2 = { at: 0.3, part: 0.4 };
  const ease = (t: number) => t * t * (3 - 2 * t), mix = (a: number, b: number, t: number) => a + (b - a) * t;
  const where = () => { const h = box.clientHeight, y = -box.parentElement!.getBoundingClientRect().top; return Math.max(0, Math.min(2, y < h * 1.65 ? y / h > 1 ? 1 : y / h : 1 + (y - h * 1.65) / (h * 0.75))); };
  function pose() {
    const a = ease(Math.min(1, p)), b = ease(Math.max(0, p - 1)), f = Math.tan((cam.fov * Math.PI) / 360) * 2;
    // 進むほど正面を向く。指で回した分は、もとの向きに戻す
    spin.rotation.set(mix(0.1, 0.05, a), mix(yaw, Math.round(goal / TURN) * TURN - 0.16, a) + b * 0.3, 0);
    block.rotation.z = (b * Math.PI) / 2;
    const z0 = wide ? 6.6 + sized * 0.5 : Math.max((2.75 + sized * 0.55) / (f * room0.part), (2.1 + sized * 0.5) / (f * cam.aspect)), z2 = wide ? 6.6 : Math.max(1.5 / (f * room2.part), 2.9 / (f * cam.aspect));
    const z = (cam.position.z = mix(mix(z0, wide ? 3.1 : 3, a), z2, b)), hh = f * z, ww = hh * cam.aspect;
    spin.position.set(mix(mix(wide ? ww * 0.2 : 0, wide ? ww * 0.22 : 0.1, a), wide ? ww * 0.2 : 0, b), wide ? 0 : hh * mix(mix(0.5 - room0.at, 0.12, a), 0.5 - room2.at, b), 0);
    shade.material.opacity = 1 - Math.max(a, b);
    const seenSize = sized * Math.max(0, 1 - a * 5); ruler.visible = seenSize > 0.01; ink.opacity = seenSize; tags.forEach((m) => { m.opacity = seenSize; });
    // 近づいた木に重ならないよう、回し方の案内は先に消す
    parts[1].style.opacity = String(Math.max(0, 1 - a * 5)); parts[1].style.visibility = a > 0.2 ? 'hidden' : '';
    if (cut !== p > 1.35) { cut = !cut; paint(); }
  }
  // 文章と重ならないよう、空いている高さに合わせてブロックの大きさと位置を決める
  const parts = story ? [...box.parentElement!.querySelectorAll<HTMLElement>('[data-part]')] : [];
  const measure = () => {
    const h = box.clientHeight, [head, foot, card] = parts, top = head.offsetTop + head.offsetHeight, low = foot.offsetTop;
    const free = card.offsetParent!.clientHeight - card.offsetTop, gap = h - free;
    room0 = { at: (top + low) / 2 / h, part: Math.max(0.2, (low - top) / h) };
    room2 = { at: gap / 2 / h, part: Math.max(0.15, gap / h) };
  };
  const size = () => {
    const w = box.clientWidth, h = box.clientHeight;
    if (!w || !h) return;
    r.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix();
    if (story) { wide = w >= 820; measure(); return wake(); }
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
  if (story) addEventListener('scroll', wake, { passive: true });
  const ro = new ResizeObserver(size); [box, ...parts].forEach((e) => ro.observe(e));
  const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; wake(); }); io.observe(box);
  r.domElement.className = 'absolute inset-0 h-full w-full';
  box.append(r.domElement); size(); onReady();

  function engrave() {
    const x = face.getContext('2d')!;
    x.setTransform(1, 0, 0, 1, 0, 0); x.globalCompositeOperation = 'source-over'; x.drawImage(img, 0, 0);
    if (!story || cut) { x.translate(512, 1024); x.rotate(Math.PI / 2); carve(x, text); }
    front.needsUpdate = true;
  }
  /** 木を貼り替える。story の前半は年輪の話なので、選んだ木に変わるのは文字を刻む場面だけ */
  function paint() {
    const w = story && !cut ? first : chosen;
    if (w !== shown) {
      shown = w; img = images[w]!;
      back.getContext('2d')!.drawImage(img, 0, 0); plain.needsUpdate = true;
      layUv(WOODS[w].through); grain.value = WOODS[w].through ? 1 : 0;
    }
    engrave();
  }
  // 裏や横を向いていたら、正面を見せる
  const showFace = (at: number) => { goal = at + Math.round((goal - at) / TURN) * TURN; wake(); };

  return {
    word(w) { text = w; engrave(); if (story) wake(); else { idle = false; showFace(-0.25); } },
    look(at, size) { idle = false; sizeOn = size; showFace(at); },
    async wood(w) {
      current = w;
      images[w] ??= await load(w);
      if (current !== w) return; // 読み込み中に、別の種類が選ばれた
      chosen = w;
      paint(); if (story) wake(); else showFace(lying ? -0.25 : -0.62);
    },
    dispose() {
      cancelAnimationFrame(raf); seen = false; ro.disconnect(); io.disconnect();
      box.removeEventListener('pointerdown', down); box.removeEventListener('pointermove', move); box.removeEventListener('pointerup', up); box.removeEventListener('pointercancel', up); box.removeEventListener('keydown', keydown);
      document.removeEventListener('visibilitychange', wake); removeEventListener('scroll', wake);
      ruler.children.forEach((m) => { if (m instanceof T.Mesh) m.geometry.dispose(); }); ink.dispose(); tags.forEach((m) => { m.map?.dispose(); m.dispose(); });
      geo.dispose(); shade.geometry.dispose(); shade.material.dispose(); [plain, front, shadowMap, side, faceMat, scene.environment!].forEach((x) => x.dispose()); pmrem.dispose();
      r.dispose(); r.forceContextLoss(); r.domElement.remove();
    },
  };
}

/** 画面に近づいてから3Dを読み込む。表示できない端末では、選んだ木の写真のままにする */
export default function Block3D({ wood, word, story, look, className = '' }: { wood: Wood; word?: string; story?: boolean; look?: { yaw: number; size?: boolean }; className?: string }) {
  const ref = useRef<HTMLDivElement>(null), view = useRef<View | null>(null), latest = useRef({ word, wood });
  const [ready, setReady] = useState(false);
  const mode: Mode = story ? 'story' : word !== undefined ? 'lying' : 'stand', lying = mode === 'lying';
  latest.current = { word, wood };
  useEffect(() => {
    const box = ref.current!;
    let gone = false;
    const near = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      near.disconnect();
      const first = mode === 'story' ? 'rings' : latest.current.wood;
      mount(box, mode, first, () => !gone && setReady(true)).then((v) => {
        if (gone) return v.dispose();
        view.current = v;
        const now = latest.current;
        if (now.wood !== first) v.wood(now.wood).catch(() => {});
        if (now.word !== undefined) v.word(now.word);
      }).catch(() => { /* 3Dに対応していない端末 */ });
    }, { rootMargin: '400px' });
    near.observe(box);
    return () => { gone = true; near.disconnect(); view.current?.dispose(); view.current = null; };
  }, [mode]);
  useEffect(() => { if (word !== undefined) view.current?.word(word); }, [word]);
  useEffect(() => { if (look) view.current?.look(look.yaw, !!look.size); }, [look]);
  useEffect(() => { view.current?.wood(wood).catch(() => { /* 通信できないときは前の木のまま */ }); }, [wood]);
  return (
    <div ref={ref} data-3d={ready ? 'on' : 'off'} tabIndex={ready ? 0 : undefined} role={ready ? 'application' : undefined} aria-label={ready ? `${WOODS[wood].alt}の3D表示。左右の矢印キーで回せます` : undefined}
      className={`${story ? 'sticky top-0 h-[100svh]' : 'relative'} touch-pan-y select-none ${ready ? 'cursor-grab active:cursor-grabbing' : ''} ${className}`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {!ready && <img src={`/img/${wood}.webp`} alt={WOODS[wood].alt} className={`absolute inset-0 m-auto rounded-lg object-contain ${story ? 'h-[38%] min-[820px]:mr-[16%] min-[820px]:h-[66%]' : lying ? 'h-[250px] rotate-90' : 'h-[82%]'}`} />}
    </div>
  );
}
