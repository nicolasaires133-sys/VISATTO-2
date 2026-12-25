"""Mesas que aparecem embaixo do prato no 3D (só a cor, vista de cima). Uso: python3 superficies.py ../../public/mesas"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy, numpy as np, kit, pecas
from kit import *
from PIL import Image
out = sys.argv[1]; os.makedirs(out, exist_ok=True); LADO = 90  # cm
def faz(nome, montar):
    s = kit.reset(); w = bpy.data.worlds.new('w'); s.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[1].default_value = 1.0; w.node_tree.nodes['Background'].inputs[0].default_value = (1, 1, 1, 1); montar()
    cam = bpy.data.cameras.new('c'); cam.type = 'ORTHO'; cam.ortho_scale = LADO; c = bpy.data.objects.new('c', cam); bpy.context.collection.objects.link(c); c.location = (0, 0, 100); s.camera = c
    s.render.engine = 'CYCLES'; s.cycles.samples = 24; s.cycles.use_denoising = False; s.cycles.max_bounces = 1; s.render.resolution_x = s.render.resolution_y = 1024; s.view_settings.view_transform = 'Standard'; s.render.image_settings.file_format = 'PNG'; s.render.filepath = f'/tmp/{nome}.png'; bpy.ops.render.render(write_still=True)
    Image.open(f'/tmp/{nome}.png').convert('RGB').save(f'{out}/{nome}.webp', quality=82, method=6)
def tabuas(mat):
    def f():
        g = Mat('vao'); obj('vao', box(330, 330, 1, (2, 2, 2), .1), g.done('#1a0f08', .9), flat=True).location = (0, 0, -5)
        for i in range(-3, 4): m = box(330, 14.8, 3, (40, 12, 3), .12); m.rest = m.v + np.array([i * 91.7, i * 47.3, 0]); o = obj('mesa', m, mat(i), flat=True); o.location = (i * 13 % 40, i * 15, -3)
    return f
def lisa(mat):
    def f(): o = obj('mesa', box(330, 330, 3, (4, 4, 2), .1), mat(), flat=True); o.location = (0, 0, -3)
    return f
for n, f in (('madeira', tabuas(pecas.mat_mesa)), ('clara', tabuas(pecas.mat_mesa_clara)), ('marmore', lisa(pecas.mat_marmore)), ('ardosia', lisa(pecas.mat_ardosia_mesa))):
    if len(sys.argv) < 3 or n in sys.argv[2:]: faz(n, f)
