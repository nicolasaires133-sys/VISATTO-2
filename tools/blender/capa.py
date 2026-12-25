"""Mesa posta: foto de capa do cardápio de exemplo e da página inicial. Uso: python3 capa.py ../../public/demo saida.jpg [amostras] [largura] [cantina|burger|cafe]"""
import sys, math, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy, numpy as np, mathutils, kit, pecas
from kit import *
src, out = sys.argv[1:3]; amostras = int(sys.argv[3]) if len(sys.argv) > 3 else 48; larg = int(sys.argv[4]) if len(sys.argv) > 4 else 2000
cena = sys.argv[5] if len(sys.argv) > 5 else 'cantina'
s = kit.reset(); w = bpy.data.worlds.new('w'); s.world = w; w.use_nodes = True; b = w.node_tree.nodes['Background']; b.inputs[0].default_value = (1, .9, .78, 1); b.inputs[1].default_value = .22
def luz(loc, size, power, col, alvo=(0, 0, 0)):
    l = bpy.data.lights.new('l', 'AREA'); l.size = size; l.energy = power; l.color = col; o = bpy.data.objects.new('l', l); o.location = loc; bpy.context.collection.objects.link(o); o.rotation_euler = (mathutils.Vector(alvo) - mathutils.Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
luz((-95, 70, 85), 34, 260000, (1, .9, .76)); luz((95, -30, 70), 60, 26000, (.8, .9, 1)); luz((20, 130, 50), 60, 80000, (1, .93, .82))
# mesa de tábuas largas
for i in range(-5, 7):
    t = bpy.data.objects.new
    m = box(330, 19.7, 3, (40, 12, 3), .12); m.rest = m.v + np.array([i * 91.7, i * 47.3, 0]); o = obj('mesa', m, {'cantina': pecas.mat_mesa, 'cafe': pecas.mat_mesa_clara, 'burger': lambda i: pecas.mat_ardosia_mesa()}[cena](i), flat=True); o.location = (i * 13 % 40, i * 20, -3)
def prato(nome, x, y, giro=0, z=0):
    bpy.ops.object.select_all(action='DESELECT'); bpy.ops.import_scene.gltf(filepath=f'{src}/{nome}.glb'); n = bpy.context.selected_objects; p = bpy.data.objects.new(nome, None); bpy.context.collection.objects.link(p)
    for o in n:
        if o.parent is None: o.parent = p
    p.scale = (100, 100, 100); p.location = (x, y, z); p.rotation_euler = (0, 0, math.radians(giro))
CENAS = {
    'cantina': (('pizza-margherita', -34, 4, 20), ('burger-x-tudo', 1, -10, -15), ('feijoada', 37, 6, 12), ('batata-frita', 8, 22, 0), ('caipirinha', -9, 14, 40), ('sushi', 70, -10, -14), ('espaguete', -74, -8, 0), ('petit-gateau', 72, 26, 25), ('suco-laranja', 27, 29, 10), ('salada-caesar', -66, 30, 0), ('morango-do-amor', -28, 41, 0), ('lasanha', 44, 46, 0), ('cappuccino', 24, -18, 30)),
    'burger': (('burger-x-tudo', 0, -5, -15), ('burger-x-bacon', -30, 4, 25), ('burger-x-salada', 30, 5, -30), ('batata-frita', 13, 21, 0), ('refrigerante', -14, 20, 30), ('hot-dog', 56, -11, -18), ('combo-burger', -62, -4, 14), ('batata-frita', -40, 32, 60), ('burger-x-egg', 46, 34, 40), ('refrigerante', 27, 33, -20), ('burger-x-burger', -8, 46, 0), ('brownie', 76, 18, 0), ('donuts', -74, 28, 0)),
    'cafe': (('cappuccino', 0, -7, 20), ('croissant', -25, 4, -20), ('cheesecake', 25, 5, 25), ('cafe-espresso', 9, 18, -40), ('pao-de-queijo', -13, 22, 0), ('cookies', 47, -9, 0), ('bolo-cenoura', -49, -6, 20), ('misto-quente', 48, 22, 15), ('pao-na-chapa', -40, 27, -15), ('donuts', 15, 40, 0), ('tiramisu', 72, 6, 0), ('coxinha', -72, 14, 0), ('cappuccino', -14, 44, 90)),
}
for a in CENAS[cena]: prato(*a)
cam = bpy.data.cameras.new('c'); cam.lens = 62; cam.clip_end = 5000; cam.dof.use_dof = True; cam.dof.aperture_fstop = 5.6; c = bpy.data.objects.new('c', cam); bpy.context.collection.objects.link(c); s.camera = c
alvo = mathutils.Vector((0, 6, 2)); c.location = (0, -150, 128); c.rotation_euler = (alvo - c.location).to_track_quat('-Z', 'Y').to_euler(); cam.dof.focus_distance = (alvo - c.location).length
s.render.engine = 'CYCLES'; s.render.resolution_x = larg; s.render.resolution_y = int(larg * .43); s.cycles.samples = amostras; s.cycles.use_denoising = True; s.cycles.max_bounces = 7; s.view_settings.view_transform = 'Khronos PBR Neutral'; s.view_settings.exposure = .05
s.render.image_settings.file_format = 'JPEG'; s.render.image_settings.quality = 92; s.render.filepath = os.path.abspath(out); bpy.ops.render.render(write_still=True)
