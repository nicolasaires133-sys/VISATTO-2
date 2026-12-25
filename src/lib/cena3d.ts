// Acabamento da cena 3D, na tela e na câmera: textura nítida de lado, vapor dos pratos quentes e o prato "pousando" na mesa.
// Usa a cena interna do <model-viewer>. Se uma versão nova mudar por dentro, nada quebra: só fica sem o acabamento.
import { AdditiveBlending, Box3, DoubleSide, Mesh, NormalBlending, PlaneGeometry, ShaderMaterial, Vector3 } from "three";

type Scene = any;
export function sceneOf(el: any): Scene | null {
  if (!el) return null;
  for (let o = el; o; o = Object.getPrototypeOf(o)) {
    const s = Object.getOwnPropertySymbols(o).find((x) => x.description === "scene");
    if (s) return el[s] ?? null;
  }
  return null;
}

const calm = () => typeof matchMedia !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches;
const VAPOR = "visatto-vapor";

/** Mais nitidez quando o prato é visto quase de lado, que é o jeito de quem está sentado à mesa. */
function sharpen(scene: Scene) {
  scene.target?.traverse?.((o: any) => {
    for (const m of o.isMesh ? (Array.isArray(o.material) ? o.material : [o.material]) : []) {
      for (const k of ["map", "normalMap", "roughnessMap", "metalnessMap"]) {
        const t = m?.[k];
        if (t && t.anisotropy < 8) { t.anisotropy = 8; t.needsUpdate = true; }
      }
    }
  });
}

const VERT = `
uniform vec2 size; varying vec2 u;
void main() {
  u = uv;
  // sempre de frente para quem olha, sem deitar
  vec3 c = (modelMatrix * vec4(0., 0., 0., 1.)).xyz;
  vec3 v = cameraPosition - c; v.y = 0.; v = length(v) > 1e-4 ? normalize(v) : vec3(0., 0., 1.);
  float s = length((modelMatrix * vec4(1., 0., 0., 0.)).xyz);
  vec3 p = c + (cross(vec3(0., 1., 0.), v) * position.x * size.x + vec3(0., 1., 0.) * (position.y + .5) * size.y) * s;
  gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.);
}`;
const FRAG = `
uniform float t; uniform float k; uniform vec3 cor; varying vec2 u;
float h(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1., 0.)), f.x), mix(h(i + vec2(0., 1.)), h(i + vec2(1., 1.)), f.x), f.y); }
float fbm(vec2 p) { return n(p) * .55 + n(p * 2.1 + 7.) * .3 + n(p * 4.3 + 3.) * .15; }
void main() {
  vec2 p = u; p.x += (fbm(vec2(p.y * 1.6 - t * .16, 1.7)) - .5) * .55 * p.y;
  float a = 0.;
  for (int i = 0; i < 3; i++) {
    float j = float(i), x = p.x - (.3 + .2 * j) - .05 * sin(t * .5 + j * 2.1);
    float w = mix(.055, .15, p.y);
    float fio = exp(-x * x / (w * w));
    a += fio * smoothstep(.34, .8, fbm(vec2(p.x * 4. + j * 5., p.y * 2.2 - t * (.26 + .05 * j)))) ;
  }
  a *= smoothstep(0., .16, u.y) * (1. - smoothstep(.45, 1., u.y)) * smoothstep(0., .12, u.x) * smoothstep(0., .12, 1. - u.x);
  gl_FragColor = vec4(cor, clamp(a, 0., 1.) * k);
}`;

function steam(el: any, scene: Scene, strength: number, dark: boolean) {
  scene.target.children.filter((c: any) => c.name === VAPOR).forEach((c: any) => { scene.target.remove(c); c.geometry.dispose(); c.material.dispose(); });
  if (!strength || calm()) return;
  const b: Box3 = scene.boundingBox;
  if (!b || b.isEmpty()) return;
  const d = b.getSize(new Vector3()), c = b.getCenter(new Vector3());
  const w = Math.min(d.x, d.z) * 0.72, h = Math.min(0.2, Math.max(0.08, Math.max(d.x, d.z) * 0.5));
  const m = new ShaderMaterial({
    vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: false, side: DoubleSide, toneMapped: false,
    blending: dark ? AdditiveBlending : NormalBlending,
    uniforms: { t: { value: Math.random() * 40 }, k: { value: strength }, cor: { value: dark ? [0.55, 0.52, 0.5] : [1, 1, 1] }, size: { value: [w, h] } },
  });
  const mesh = new Mesh(new PlaneGeometry(1, 1), m);
  mesh.name = VAPOR;
  mesh.userData.noHit = true;
  mesh.frustumCulled = false;
  mesh.renderOrder = 10;
  // camada 1: a câmera que desenha a sombra só vê a camada 0, então o vapor não faz sombra
  mesh.layers.set(1);
  scene.camera?.layers?.enable?.(1);
  mesh.position.set(c.x, b.min.y + d.y * 0.72, c.z);
  const t0 = performance.now(), s0 = m.uniforms.t.value;
  mesh.onBeforeRender = () => { m.uniforms.t.value = s0 + (performance.now() - t0) / 1000; };
  scene.target.add(mesh);
}

/** Chamado sempre que um prato termina de carregar. */
export function finish(el: any, opts: { hot?: boolean; dark?: boolean; strength?: number }) {
  try {
    const scene = sceneOf(el);
    if (!scene) return;
    sharpen(scene);
    steam(el, scene, opts.hot ? opts.strength ?? 0.5 : 0, Boolean(opts.dark));
    scene.queueRender?.();
  } catch {}
}

/** Mantém o vapor se mexendo enquanto o prato está na tela (a câmera já desenha sozinha). Devolve a função que para. */
export function keepMoving(el: any) {
  const scene = sceneOf(el);
  if (!scene || calm()) return () => {};
  let on = true, seen = true, raf = 0, last = 0;
  const io = new IntersectionObserver((e) => { seen = e[e.length - 1].isIntersecting; });
  io.observe(el);
  const tick = (now: number) => {
    if (!on) return;
    if (seen && !document.hidden && now - last > 32) { last = now; try { scene.queueRender(); } catch {} }
    raf = requestAnimationFrame(tick);
  };
  raf = requestAnimationFrame(tick);
  return () => { on = false; cancelAnimationFrame(raf); io.disconnect(); };
}

/** O prato desce uns centímetros e assenta na mesa, no tamanho real desde o começo. */
export function land(el: any) {
  try {
    navigator.vibrate?.(14);
    const scene = sceneOf(el);
    if (!scene || calm()) return;
    const parts: any[] = [...(scene.models ?? scene._models ?? [])];
    if (!parts.length) return;
    const base = parts.map((c: any) => c.position.y);
    const t0 = performance.now(), H = 0.035, D = 420;
    const step = () => {
      const k = Math.min(1, (performance.now() - t0) / D), y = H * Math.pow(1 - k, 3);
      parts.forEach((c: any, i: number) => (c.position.y = base[i] + y));
      if (k < 1) setTimeout(step, 16);
    };
    step();
  } catch {}
}
