"""Produz os arquivos finais: python3 produzir.py saida nome [nome...]  (nome = arquivo em public/demo)"""
import sys, time, os, json, subprocess; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
P = {**{f'pizza-{a}': ('pratos_pizza', b) for a, b in (('pepperoni', 'pepperoni'), ('margherita', 'margherita'), ('mussarela', 'mussarela'), ('quatro-queijos', 'quatro'), ('frango-catupiry', 'frango_catupiry'), ('frango-bacon', 'frango_bacon'), ('bacon-cheddar', 'bacon_cheddar'), ('portuguesa', 'portuguesa'), ('brigadeiro', 'brigadeiro'), ('broto', 'broto'))}, 'pizza': ('pratos_pizza', 'calabresa'),
     **{f'burger-x-{k}': ('pratos_lanche', f'x_{k}') for k in ('burger', 'salada', 'egg', 'bacon', 'tudo')}, 'lasanha': ('pratos_lanche', 'lasanha'), 'shawarma': ('pratos_lanche', 'shawarma'), **{k: ('pratos_doces', k) for k in ('tiramisu', 'pannacotta', 'pudim', 'brownie', 'acai')},
     **{a: ('pratos_cafe', b) for a, b in (('cafe-espresso', 'espresso'), ('cappuccino', 'cappuccino'), ('pao-de-queijo', 'paes_de_queijo'), ('croissant', 'croissant'), ('coxinha', 'coxinha'), ('misto-quente', 'misto_quente'), ('bolo-cenoura', 'bolo_cenoura'), ('cheesecake', 'cheesecake'), ('pao-na-chapa', 'pao_na_chapa'), ('cookies', 'cookies'))}}
P.update({k: ('pratos_mesa', k.replace('-', '_')) for k in ('espaguete', 'nhoque', 'penne-pesto', 'bruschetta', 'burrata', 'batata-frita', 'prato-feito', 'feijoada', 'strogonoff', 'salada-caesar', 'sushi')})
P.update({k: ('pratos_festa', k.replace('-', '_')) for k in ('hot-dog', 'pastel', 'petit-gateau', 'donuts', 'morango-do-amor', 'suco-laranja', 'refrigerante', 'caipirinha', 'vinho', 'combo-burger')})
BUDGET = {'espaguete': 56000, 'feijoada': 60000, 'salada-caesar': 60000, 'sushi': 52000, 'combo-burger': 64000, 'penne-pesto': 52000, 'prato-feito': 52000}
ELEV = {'suco': 20, 'refrigerante': 20, 'caipirinha': 26, 'vinho': 24, 'combo': 28, 'batata': 30, 'hot': 30, 'morango': 28, 'espaguete': 34, 'pizza': 46, 'acai': 30, 'burger': 24, 'cafe': 40, 'cappuccino': 44}
def one(name, out):
    import kit, importlib, bpy; mod, fn = P[name]; s = kit.reset(); o = getattr(importlib.import_module(mod), fn)(); t = time.time()
    if mod == 'pratos_pizza':
        from pratos_pizza import board
        for x in o: x.location.z = 1.5
        o.append(kit.dens(board(14.5 if fn == 'broto' else 19.5), .6))
    bpy.context.view_layer.update(); kit.studio(s); kit.photo(s, f'{out}/{name}.jpg', o, 800, 26, ELEV.get(name.split('-')[0], 36), fill=.93)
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
