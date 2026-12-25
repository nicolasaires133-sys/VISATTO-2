// Service worker do Visatto.
// Painel: só permite instalar como app; pedidos nunca são guardados.
// Cardápio do cliente: o que ele já abriu continua abrindo sem internet (sinal ruim no salão). Com internet, a versão nova sempre vem primeiro.
const V = "visatto-2", FIXO = `${V}-fixo`, MENU = `${V}-menu`, LIMITE = 140;
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith("visatto-") && !k.startsWith(V)) await caches.delete(k);
  await self.clients.claim();
})()));

const SEM_NET = () => new Response(
  '<!doctype html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Sem internet</title><body style="font-family:sans-serif;text-align:center;padding:40px;background:#fbf7f1"><h2>Sem internet</h2><p>Confira a conexão e tente de novo.</p><button onclick="location.reload()" style="padding:12px 20px;border-radius:12px;border:0;background:#b83c16;color:#fff;font-weight:700">Tentar de novo</button></body></html>',
  { status: 503, headers: { "Content-Type": "text/html; charset=utf-8" } });

async function guarda(nome, req, res, limite) {
  try {
    const c = await caches.open(nome);
    await c.put(req, res);
    const ks = await c.keys();
    for (let i = 0; i < ks.length - limite; i++) await c.delete(ks[i]);
  } catch {} // celular sem espaço: segue sem guardar
}
/** Rede primeiro; se falhar (ou demorar demais e já houver cópia), usa o que está guardado. */
async function redeAntes(e, chave) {
  const c = await caches.open(MENU);
  const velho = () => c.match(chave, { ignoreSearch: true });
  const rede = fetch(e.request).then((r) => { if (r.ok) e.waitUntil(guarda(MENU, chave, r.clone(), 12)); return r; });
  const espera = new Promise((ok) => setTimeout(async () => { const v = await velho(); if (v) ok(v); }, 7000));
  try {
    const r = await Promise.race([rede, espera]);
    return r.status >= 500 ? (await velho()) || r : r;
  } catch {
    return (await velho()) || (e.request.mode === "navigate" ? SEM_NET() : Response.error());
  }
}
self.addEventListener("fetch", (e) => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== "GET" || r.headers.has("range")) return;
  const nosso = u.origin === self.location.origin;
  // página do cardápio e os dados dele; pedido, conta, fila e painel ficam sempre na rede
  if (nosso && !u.searchParams.has("casa") && ((r.mode === "navigate" && /^\/r\/[\w-]+$/.test(u.pathname)) || /^\/api\/r\/[\w-]+$/.test(u.pathname))) return e.respondWith(redeAntes(e, u.origin + u.pathname));
  if (r.mode === "navigate") return e.respondWith(fetch(r).catch(SEM_NET));
  const fixo = nosso ? /^\/(_next\/static|demo|mesas|luz)\//.test(u.pathname) : /\.public\.blob\.vercel-storage\.com$/.test(u.hostname);
  if (!fixo) return;
  e.respondWith((async () => {
    const c = await caches.open(FIXO), tem = await c.match(r);
    if (tem) return tem;
    const res = await fetch(r);
    if (res.ok && res.type !== "opaque") e.waitUntil(guarda(FIXO, r, res.clone(), LIMITE));
    return res;
  })());
});
