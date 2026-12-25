"""Produz os arquivos finais: python3 produzir.py saida nome [nome...]  (nome = arquivo em public/demo)"""
import sys, time, os, json, subprocess; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
P = {**{f'pizza-{a}': ('pratos_pizza', b) for a, b in (('pepperoni', 'pepperoni'), ('margherita', 'margherita'), ('mussarela', 'mussarela'), ('quatro-queijos', 'quatro'), ('frango-catupiry', 'frango_catupiry'), ('frango-bacon', 'frango_bacon'), ('bacon-cheddar', 'bacon_cheddar'), ('portuguesa', 'portuguesa'), ('brigadeiro', 'brigadeiro'), ('broto', 'broto'))}, 'pizza': ('pratos_pizza', 'calabresa'),
     **{f'burger-x-{k}': ('pratos_lanche', f'x_{k}') for k in ('burger', 'salada', 'egg', 'bacon', 'tudo')}, 'lasanha': ('pratos_lanche', 'lasanha'), 'shawarma': ('pratos_lanche', 'shawarma'), **{k: ('pratos_doces', k) for k in ('tiramisu', 'pannacotta', 'pudim', 'brownie', 'acai')},
     **{a: ('pratos_cafe', b) for a, b in (('cafe-espresso', 'espresso'), ('cappuccino', 'cappuccino'), ('pao-de-queijo', 'paes_de_queijo'), ('croissant', 'croissant'), ('coxinha', 'coxinha'), ('misto-quente', 'misto_quente'), ('bolo-cenoura', 'bolo_cenoura'), ('cheesecake', 'cheesecake'), ('pao-na-chapa', 'pao_na_chapa'), ('cookies', 'cookies'))}}
P.update({k: ('pratos_mesa', k.replace('-', '_')) for k in ('espaguete', 'nhoque', 'penne-pesto', 'bruschetta', 'burrata', 'batata-frita', 'prato-feito', 'feijoada', 'strogonoff', 'salada-caesar', 'sushi')})
P.update({k: ('pratos_festa', k.replace('-', '_')) for k in ('hot-dog', 'pastel', 'petit-gateau', 'donuts', 'morango-do-amor', 'suco-laranja', 'refrigerante', 'caipirinha', 'vinho', 'combo-burger')})
BUDGET = {'espaguete': 56000, 'feijoada': 60000, 'salada-caesar': 60000, 'sushi': 52000, 'combo-burger': 64000, 'penne-pesto': 52000, 'prato-feito': 52000}
ELEV = {'suco': 20, 'refrigerante': 20, 'caipirinha': 26, 'vinho': 24, 'combo': 28, 'batata': 30, 'hot': 30, 'morango': 28, 'espaguete': 34, 'pizza': 46, 'acai': 30, 'burger': 24, 'cafe': 40, 'cappuccino': 44}
def assenta(objs):
    """nada atravessa o prato: o que passar por baixo da louça sobe até encostar nela (na câmera do celular o prato é visto de lado)"""
    import numpy as np
    pr = next((x for x in objs if x.name.split('.')[0] == 'prato'), None)
    if not pr: return
    W = lambda x: np.array(x.matrix_world); V = lambda x: np.array([v.co for v in x.data.vertices]) @ W(x)[:3, :3].T + W(x)[:3, 3]
    p = V(pr); r = np.hypot(p[:, 0], p[:, 1]); R = r.max(); B = np.linspace(0, R, 60); k = np.digitize(r, B); topo = np.array([p[k == i, 2].max() if (k == i).any() else np.nan for i in range(1, 61)]); c = (B + R / 118); ok = ~np.isnan(topo); piso = lambda q: np.interp(q, c[ok], topo[ok])
    for x in objs:
        if x is pr or x.name.split('.')[0] in ('louca', 'copo', 'tabua') or x.get('clear'): continue
        v = V(x); q = np.hypot(v[:, 0], v[:, 1]); b = (q < R * .985) & (v[:, 2] < piso(q) + .02)
        if not b.any(): continue
        v[b, 2] = piso(q[b]) + .02; m = np.linalg.inv(W(x)); x.data.vertices.foreach_set('co', (v @ m[:3, :3].T + m[:3, 3]).ravel()); x.data.update()
def do_avesso(objs):
    """peça modelada pelo lado de dentro (volume negativo) fica escura e sem sombra: vira as faces para fora"""
    import numpy as np
    for x in objs:
        if x.get('clear'): continue
        me = x.data; me.calc_loop_triangles(); T = np.array([t.vertices for t in me.loop_triangles]); I = np.array([t.polygon_index for t in me.loop_triangles]); V = np.array([v.co for v in me.vertices]); par = list(range(len(V)))
        def f(a):
            while par[a] != a: par[a] = par[par[a]]; a = par[a]
            return a
        for a, b, c in T.tolist(): a, b, c = f(a), f(b), f(c); par[b] = a; par[c] = a
        r = np.array([f(a) for a in T[:, 0].tolist()]); u, k = np.unique(r, return_inverse=True); n = np.bincount(k); c = np.stack([np.bincount(k, V[T].mean(1)[:, i]) for i in range(3)], 1) / n[:, None]
        A = V[T] - c[k][:, None]; vol = np.bincount(k, np.einsum('ij,ij->i', A[:, 0], np.cross(A[:, 1], A[:, 2]))); ruins = set(I[(vol < 0)[k]].tolist())
        for i in ruins: me.polygons[i].flip()
        if ruins: me.update(); print('do avesso:', x.name, len(ruins), flush=True)
def one(name, out):
    import kit, importlib, bpy; mod, fn = P[name]; s = kit.reset(); o = getattr(importlib.import_module(mod), fn)(); t = time.time()
    if mod == 'pratos_pizza':
        from pratos_pizza import board
        for x in o: x.location.z = 1.5
        o.append(kit.dens(board(14.5 if fn == 'broto' else 19.5), .6))
    bpy.context.view_layer.update(); assenta(o); do_avesso(o); bpy.context.view_layer.update(); kit.studio(s); kit.photo(s, f'{out}/{name}.jpg', o, 800, 26, ELEV.get(name.split('-')[0], 36), fill=.93)
    if os.environ.get('SO_FOTO'): return print('PRONTO', name, 'foto')
    clear = [x for x in o if x.get('clear')]; o = [x for x in o if not x.get('clear')]
    for x in clear: x.hide_render = True
    w = {'arroz': 1.3, 'batata_palha': .8, 'farelo': .4, 'casquinha': 1.6, 'gelo': .6,  'granulado': .5, 'gergelim': .7, 'tabua': .5, 'prato': .7, 'louca': .8, 'po': .2, 'massa': 1.5, 'framboesas': .7, 'azeitona': 2.2, 'ovo': 1.3, 'ervilha': 1.3, 'frango': 1.9}
    d, n = kit.export(s, o, name, out, clear=clear, weights=w, budget=BUDGET.get(name, 42000), ao=.14 if 'frango' in name else .32); print('PRONTO', json.dumps([name, dict(w=d[0], d=d[1], h=d[2]), n, os.path.getsize(f'{out}/{name}.glb') // 1024, round(time.time() - t)]), flush=True)
if __name__ == '__main__':
    out = sys.argv[1]; os.makedirs(out, exist_ok=True)
    if len(sys.argv) == 3 and sys.argv[2] in P: one(sys.argv[2], out)
    else:
        for n in (sys.argv[2:] or list(P)):
            if os.path.exists(f'{out}/{n}.usdc'): continue
            r = subprocess.run([sys.executable, __file__, out, n], capture_output=True, text=True); print(*[l for l in r.stdout.splitlines() if l.startswith('PRONTO')] or [n, 'FALHOU', r.stderr[-600:], r.stdout[-300:]], flush=True)
