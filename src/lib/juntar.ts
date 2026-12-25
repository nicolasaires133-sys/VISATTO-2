// Junta pratos em 3D num modelo só, no próprio celular: pizza meio a meio, dois tamanhos lado a lado ou o pedido inteiro.
// O resultado é um arquivo comum, então gira na tela e também vai para a mesa pela câmera, em tamanho real.
import { Box3, BufferGeometry, Float32BufferAttribute, Group, Matrix3, Mesh, SRGBColorSpace, Vector3, type Material, type Texture } from "three";
import { liteGlb } from "./demoModels";

type Peca = { group: Group; w: number; d: number };
const cache = new Map<string, Promise<Group>>();

async function abrir(url: string): Promise<Group> {
  const lite = liteGlb(url);
  if (!cache.has(lite)) {
    cache.set(lite, (async () => {
      const [{ GLTFLoader }, { MeshoptDecoder }] = await Promise.all([import("three/examples/jsm/loaders/GLTFLoader.js"), import("three/examples/jsm/libs/meshopt_decoder.module.js")]);
      const l = new GLTFLoader();
      l.setMeshoptDecoder(MeshoptDecoder);
      const load = (u: string) => l.loadAsync(u).then((g) => g.scene as Group);
      return load(lite).catch((e) => (lite === url ? Promise.reject(e) : load(url)));
    })().catch((e) => { cache.delete(lite); throw e; }));
    // no máximo 10 pratos na memória
    if (cache.size > 10) cache.delete(cache.keys().next().value!);
  }
  return cache.get(lite)!;
}

/** Geometria em metros, sem compressão, já na posição final e centralizada (base em y = 0). */
function solta(scene: Group, half?: "esq" | "dir"): Peca {
  scene.updateMatrixWorld(true);
  const box = new Box3().setFromObject(scene), c = box.getCenter(new Vector3()), s = box.getSize(new Vector3());
  const group = new Group(), n3 = new Matrix3(), v = new Vector3();
  scene.traverse((o) => {
    const m = o as Mesh;
    if (!m.isMesh) return;
    const g = m.geometry, P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv, ix = g.index;
    n3.getNormalMatrix(m.matrixWorld);
    const total = P.count, pos = new Float32Array(total * 3), nor = new Float32Array(total * 3), uv = U ? new Float32Array(total * 2) : null;
    for (let i = 0; i < total; i++) {
      v.fromBufferAttribute(P, i).applyMatrix4(m.matrixWorld);
      pos[i * 3] = v.x - c.x; pos[i * 3 + 1] = v.y - box.min.y; pos[i * 3 + 2] = v.z - c.z;
      if (N) { v.fromBufferAttribute(N, i).applyMatrix3(n3).normalize(); nor[i * 3] = v.x; nor[i * 3 + 1] = v.y; nor[i * 3 + 2] = v.z; }
      if (uv) { uv[i * 2] = U.getX(i); uv[i * 2 + 1] = U.getY(i); }
    }
    const idx = ix ? Uint32Array.from({ length: ix.count }, (_, i) => ix.getX(i)) : Uint32Array.from({ length: total }, (_, i) => i);
    const geo = half ? corta(pos, nor, uv, idx, half === "esq" ? -1 : 1) : monta(pos, nor, uv, idx);
    if (geo) group.add(new Mesh(geo, m.material));
  });
  return { group, w: s.x, d: s.z };
}
function monta(p: ArrayLike<number>, n: ArrayLike<number>, u: ArrayLike<number> | null, i: ArrayLike<number>) {
  const g = new BufferGeometry();
  g.setAttribute("position", new Float32BufferAttribute(p as any, 3));
  g.setAttribute("normal", new Float32BufferAttribute(n as any, 3));
  if (u) g.setAttribute("uv", new Float32BufferAttribute(u as any, 2));
  g.setIndex(Array.from(i));
  return g;
}
/** Fica só com a metade do lado pedido (x negativo ou positivo); os triângulos no meio são cortados certinho. */
function corta(p: Float32Array, n: Float32Array, u: Float32Array | null, idx: Uint32Array, lado: -1 | 1) {
  const P: number[] = [], N: number[] = [], U: number[] = [], I: number[] = [], novo = new Map<number, number>(), meio = new Map<string, number>();
  const pega = (i: number) => {
    let k = novo.get(i);
    if (k === undefined) {
      k = P.length / 3; novo.set(i, k);
      P.push(p[i * 3], p[i * 3 + 1], p[i * 3 + 2]); N.push(n[i * 3], n[i * 3 + 1], n[i * 3 + 2]);
      if (u) U.push(u[i * 2], u[i * 2 + 1]);
    }
    return k;
  };
  const corte = (a: number, b: number) => {
    const key = a < b ? `${a}_${b}` : `${b}_${a}`;
    let k = meio.get(key);
    if (k === undefined) {
      const xa = p[a * 3], xb = p[b * 3], t = xa / (xa - xb), mix = (arr: Float32Array, z: number, o: number) => arr[a * z + o] + (arr[b * z + o] - arr[a * z + o]) * t;
      k = P.length / 3; meio.set(key, k);
      P.push(0, mix(p, 3, 1), mix(p, 3, 2)); N.push(mix(n, 3, 0), mix(n, 3, 1), mix(n, 3, 2));
      if (u) U.push(mix(u, 2, 0), mix(u, 2, 1));
    }
    return k;
  };
  for (let t = 0; t < idx.length; t += 3) {
    const v = [idx[t], idx[t + 1], idx[t + 2]], dentro = v.map((i) => p[i * 3] * lado >= 0);
    const q = Number(dentro[0]) + Number(dentro[1]) + Number(dentro[2]);
    if (!q) continue;
    if (q === 3) { I.push(pega(v[0]), pega(v[1]), pega(v[2])); continue; }
    const poly: number[] = [];
    for (let k = 0; k < 3; k++) {
      const a = v[k], b = v[(k + 1) % 3];
      if (dentro[k]) poly.push(pega(a));
      if (dentro[k] !== dentro[(k + 1) % 3]) poly.push(corte(a, b));
    }
    for (let k = 1; k + 1 < poly.length; k++) I.push(poly[0], poly[k], poly[k + 1]);
  }
  return I.length ? monta(P, N, u ? U : null, I) : null;
}

/** Copia o material com imagens menores (vários pratos juntos não podem pesar na memória do celular). */
function leve(m: Material, max: number, feitos: Map<Material, Material>) {
  if (feitos.has(m)) return feitos.get(m)!;
  const c = m.clone() as any, tx = new Map<Texture, Texture>();
  for (const k of ["map", "normalMap", "roughnessMap", "metalnessMap", "aoMap", "emissiveMap"]) {
    const t: Texture | null = c[k];
    if (!t?.image) continue;
    if (!tx.has(t)) {
      const im = t.image as { width: number; height: number }, z = Math.min(1, max / Math.max(im.width, im.height)), cv = document.createElement("canvas");
      cv.width = Math.max(1, Math.round(im.width * z)); cv.height = Math.max(1, Math.round(im.height * z));
      cv.getContext("2d")!.drawImage(im as any, 0, 0, cv.width, cv.height);
      const n = t.clone();
      n.image = cv; n.needsUpdate = true;
      // foto comum: JPEG, que grava muito mais rápido que PNG
      n.userData = { ...n.userData, mimeType: "image/jpeg" };
      if (k === "map") n.colorSpace = SRGBColorSpace;
      tx.set(t, n);
    }
    c[k] = tx.get(t);
  }
  feitos.set(m, c);
  return c as Material;
}

async function grava(root: Group, max: number): Promise<string> {
  const feitos = new Map<Material, Material>();
  root.traverse((o) => { const m = o as Mesh; if (m.isMesh) m.material = leve(m.material as Material, max, feitos); });
  const { GLTFExporter } = await import("three/examples/jsm/exporters/GLTFExporter.js");
  const buf = (await new GLTFExporter().parseAsync(root, { binary: true })) as ArrayBuffer;
  root.traverse((o) => (o as Mesh).geometry?.dispose());
  feitos.forEach((m) => { for (const k of ["map", "normalMap", "roughnessMap", "metalnessMap"]) (m as any)[k]?.dispose?.(); m.dispose(); });
  return URL.createObjectURL(new Blob([buf], { type: "model/gltf-binary" }));
}

function duas(x: Group, y: Group): Peca {
  const A = solta(x, "esq"), B = solta(y, "dir"), group = new Group();
  // a mesma massa: se uma pizza é um pouco maior, ela se ajusta à outra
  const k = A.w / B.w;
  if (Math.abs(k - 1) < 0.06) B.group.scale.setScalar(k);
  group.add(A.group, B.group);
  return { group, w: A.w, d: A.d };
}
/** Pizza com a metade esquerda de um sabor e a direita de outro. */
export async function meioAMeio(a: string, b: string) {
  const [x, y] = await Promise.all([abrir(a), abrir(b)]);
  return { glb: await grava(duas(x, y).group, 1536) };
}

export type NaMesa = { glb: string; nome: string; qtd?: number; /** a outra metade, na pizza meio a meio */ meia?: string };
export const MAX_NA_MESA = 9;
/** Vários pratos arrumados na mesma mesa, com um espaço entre eles. Devolve também onde está cada um, para os nomes. */
export async function juntos(list: NaMesa[]) {
  const un: NaMesa[] = [], chave = (u: NaMesa) => `${u.glb}|${u.meia ?? ""}`;
  // um de cada primeiro; as repetições entram enquanto couber
  for (let r = 0; un.length < MAX_NA_MESA; r++) { const add = list.filter((l) => (l.qtd ?? 1) > r); if (!add.length) break; un.push(...add.slice(0, MAX_NA_MESA - un.length)); }
  const tipos = [...new Map(un.map((u) => [chave(u), u])).values()], src = new Map<string, Peca>();
  // um por vez: o celular não precisa abrir todos os arquivos ao mesmo tempo
  for (const u of tipos) src.set(chave(u), u.meia ? duas(await abrir(u.glb), await abrir(u.meia)) : solta(await abrir(u.glb)));
  const pecas = un.map((u) => ({ ...u, ...src.get(chave(u))! })).sort((a, b) => b.w * b.d - a.w * a.d);
  const GAP = 0.035, larga = Math.max(...pecas.map((p) => p.w), Math.min(0.9, Math.sqrt(pecas.reduce((s, p) => s + (p.w + GAP) * (p.d + GAP), 0)) * 1.25));
  const filas: (typeof pecas)[] = [];
  for (const p of pecas) {
    const f = filas.find((x) => x.reduce((s, q) => s + q.w + GAP, 0) + p.w <= larga);
    if (f) f.push(p); else filas.push([p]);
  }
  const root = new Group(), pins: { t: string; p: [number, number, number]; n: [number, number, number] }[] = [];
  const fundo = filas.reduce((s, f) => s + Math.max(...f.map((p) => p.d)) + GAP, -GAP);
  let z = -fundo / 2;
  const nomes = new Set<string>();
  for (const f of filas) {
    const h = Math.max(...f.map((p) => p.d)), w = f.reduce((s, p) => s + p.w + GAP, -GAP);
    let x = -w / 2;
    for (const p of f) {
      const g = p.group.clone();
      g.position.set(x + p.w / 2, 0, z + h / 2);
      root.add(g);
      if (!nomes.has(p.nome)) {
        nomes.add(p.nome);
        const top = new Box3().setFromObject(g);
        pins.push({ t: p.nome, p: [g.position.x, top.max.y + 0.004, g.position.z], n: [0, 1, 0] });
      }
      x += p.w + GAP;
    }
    z += h + GAP;
  }
  return { glb: await grava(root, tipos.length > 3 ? 768 : 1024), pins, total: un.length };
}
