"""folha de contato rápida: python3 folha.py saida.jpg modulo.fn modulo.fn ..."""
import sys, time; sys.path.insert(0, '.')
import kit, importlib, bpy, numpy as np
from PIL import Image
out, px, names = sys.argv[1], int(sys.argv[2]), sys.argv[3:]; n = len(names); c = min(4, n); im = Image.new('RGB', (c * px, -(-n // c) * px))
for i, q in enumerate(names):
    mod, fn = q.split('.'); s = kit.reset(); o = getattr(importlib.import_module(mod), fn)(); o = o if isinstance(o, list) else [o]
    if mod == 'pratos_pizza':
        import pratos_pizza as pp
        for x in o: x.location.z = 1.5
        R = 14.5 if fn == 'broto' else 19.5; o.append(pp.board(R))
    bpy.context.view_layer.update(); kit.studio(s); kit.photo(s, '/tmp/_f.jpg', [x for x in o], px, 10, 36); im.paste(Image.open('/tmp/_f.jpg'), (i % c * px, i // c * px)); print(q, sum(sum(len(p.vertices) - 2 for p in x.data.polygons) for x in o), flush=True); im.save(out, quality=88)
