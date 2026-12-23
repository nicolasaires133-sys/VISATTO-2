import sys, time; sys.path.insert(0, '.')
import kit, importlib, bpy
mod, fn, out = sys.argv[1:4]; px = int(sys.argv[4]) if len(sys.argv) > 4 else 700
s = kit.reset(); t = time.time(); o = getattr(importlib.import_module(mod), fn)(); 
if mod == 'pratos_pizza':
    from pratos_pizza import board
    for q in o: q.location.z = 1.5
    o.append(board())
print('tris', {q.name: sum(len(p.vertices) - 2 for p in q.data.polygons) for q in o}, time.time() - t)
bpy.context.view_layer.update(); kit.studio(s); kit.photo(s, out, o, px, 24); print('t', time.time() - t)
