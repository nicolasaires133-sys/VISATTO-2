"""Oficina 3D do Visatto: geometria em numpy, materiais procedurais e gravação (bake) no Blender (pip install bpy).
Tudo em centímetros; a exportação passa para metros. 1 prato = 1 malha + 1 atlas de texturas (cor, normal, rugosidade/oclusão)."""
import bpy, math, os, numpy as np

# ---------- ruído ----------
def _hash(ix, iy, iz, seed):
    h = (ix * 374761393 + iy * 668265263 + iz * 2147483647 + seed * 1274126177) & 0xFFFFFFFF
    h = ((h ^ (h >> 13)) * 1274126177) & 0xFFFFFFFF
    return ((h ^ (h >> 16)) & 0xFFFFFF) / 0xFFFFFF
def noise(p, scale=1.0, seed=0, oct=1, gain=.5):
    """ruído suave em [-1,1] para um vetor de pontos (N,3)"""
    p = np.asarray(p, float) * scale; out = np.zeros(len(p)); a = 1; tot = 0
    for o in range(oct):
        q = p * 2 ** o + 17.3 * o; i = np.floor(q).astype(np.int64); f = q - i; u = f * f * f * (f * (f * 6 - 15) + 10); v = 0
        for dx in (0, 1):
            for dy in (0, 1):
                for dz in (0, 1):
                    w = (u[:, 0] if dx else 1 - u[:, 0]) * (u[:, 1] if dy else 1 - u[:, 1]) * (u[:, 2] if dz else 1 - u[:, 2])
                    v = v + w * _hash(i[:, 0] + dx, i[:, 1] + dy, i[:, 2] + dz, seed + o)
        out += a * (v * 2 - 1); tot += a; a *= gain
    return out / tot
def n2(x, y, scale=1, seed=0, oct=1): 
    x = np.asarray(x, float); return noise(np.stack([x.ravel(), np.broadcast_to(y, x.shape).ravel(), 0 * x.ravel()], 1), scale, seed, oct).reshape(x.shape)
def smooth(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)

# ---------- malha ----------
class M:
    """v: vértices, f: faces (tri/quad), rest: coordenada local para a textura, rnd: número por pedaço, a..c: máscaras livres"""
    def __init__(s, v, f, rest=None, rnd=0., a=0., b=0., c=0.):
        s.v = np.asarray(v, float); s.f = [tuple(x) for x in f]; n = len(s.v)
        s.rest = s.v.copy() if rest is None else np.asarray(rest, float)
        for k, x in (('rnd', rnd), ('a', a), ('b', b), ('c', c)): setattr(s, k, np.broadcast_to(np.asarray(x, float), (n,)).copy())
    def copy(s): return M(s.v.copy(), s.f, s.rest.copy(), s.rnd, s.a, s.b, s.c)
    def move(s, x=0, y=0, z=0): s.v = s.v + [x, y, z]; return s
    def scale(s, x, y=None, z=None): s.v = s.v * [x, x if y is None else y, x if z is None else z]; return s
    def rot(s, ax, deg):
        t = math.radians(deg); c, n = math.cos(t), math.sin(t)
        R = {'x': [[1, 0, 0], [0, c, -n], [0, n, c]], 'y': [[c, 0, n], [0, 1, 0], [-n, 0, c]], 'z': [[c, -n, 0], [n, c, 0], [0, 0, 1]]}[ax]
        s.v = s.v @ np.array(R).T; return s
    def flip(s): s.f = [x[::-1] for x in s.f]; return s
    def seed(s, r): s.rnd[:] = r; s.rest = s.rest + r * 97.; return s
    def bump(s, amp, scale, seed=0, oct=2, axis=None):
        """irregularidade ao longo da normal (ou de um eixo)"""
        d = noise(s.rest, scale, seed, oct) * amp
        s.v = s.v + (np.outer(d, axis) if axis is not None else normals(s) * d[:, None]); return s
def normals(m):
    n = np.zeros_like(m.v)
    for k in (3, 4):
        F = np.array([f for f in m.f if len(f) == k])
        if len(F):
            c = np.cross(m.v[F[:, 2]] - m.v[F[:, 0]], m.v[F[:, k - 1]] - m.v[F[:, 1]] if k == 4 else m.v[F[:, 1]] - m.v[F[:, 0]] )
            if k == 3: c = -c
            for j in range(k): np.add.at(n, F[:, j], c)
    _, ix = np.unique(np.round(m.v, 5), axis=0, return_inverse=True); ix = ix.ravel(); s = np.zeros((ix.max() + 1, 3)); np.add.at(s, ix, n); n = s[ix]  # pontos no mesmo lugar (emendas e pontas) andam juntos
    return n / np.maximum(np.linalg.norm(n, axis=1), 1e-9)[:, None]
def join(ms):
    o = 0; v = []; f = []
    for m in ms: v.append(m.v); f += [tuple(i + o for i in x) for x in m.f]; o += len(m.v)
    r = M(np.concatenate(v), f, np.concatenate([m.rest for m in ms]))
    for k in 'rnd', 'a', 'b', 'c': setattr(r, k, np.concatenate([getattr(m, k) for m in ms]))
    return r
def grid(fn, nu, nv, wrap=False, caps=False):
    """superfície paramétrica fn(u,v)->(x,y,z); u em volta (fecha se wrap), v de baixo para cima"""
    u = np.arange(nu) / (nu if wrap else nu - 1); v = np.arange(nv) / (nv - 1); U, V = np.meshgrid(u, v, indexing='ij')
    x, y, z = fn(U, V); P = np.stack([np.broadcast_to(q, U.shape) for q in (x, y, z)], -1).reshape(-1, 3); f = []
    for i in range(nu if wrap else nu - 1):
        j = (i + 1) % nu
        for k in range(nv - 1): f.append((i * nv + k, j * nv + k, j * nv + k + 1, i * nv + k + 1))
    if caps:
        for k, s in ((0, -1), (nv - 1, 1)):
            P = np.vstack([P, P[[i * nv + k for i in range(nu)]].mean(0)]); c = len(P) - 1
            for i in range(nu): a, b = i * nv + k, ((i + 1) % nu) * nv + k; f.append((c, a, b) if s > 0 else (c, b, a))
    return M(P, f)
def lathe(prof, seg=64, sub=4, caps=True):
    """gira um perfil [(raio, z)...] de baixo/fora para cima; suaviza com spline"""
    p = np.array(prof, float)
    if sub > 1:
        t = np.arange(len(p)); T = np.linspace(0, len(p) - 1, (len(p) - 1) * sub + 1); P = np.vstack([2 * p[0] - p[1], p, 2 * p[-1] - p[-2]]); q = []
        for x in T:
            i = min(int(x), len(p) - 2); s = x - i; a, b, c, d = P[i:i + 4]
            q.append(.5 * (2 * b + (c - a) * s + (2 * a - 5 * b + 4 * c - d) * s * s + (3 * b - a - 3 * c + d) * s ** 3))
        p = np.array(q); p[:, 0] = np.maximum(p[:, 0], 0)
    n = len(p); r, z = p[:, 0], p[:, 1]
    def fn(U, V): k = np.rint(V * (n - 1)).astype(int); t = U * 2 * np.pi; return r[k] * np.cos(t), r[k] * np.sin(t), z[k]
    return grid(fn, seg, n, True, caps)
def ball(r=1, seg=24, rings=14, sq=1.):
    def fn(U, V):
        t = U * 2 * np.pi; p = (V * .98 + .01 - .5) * np.pi; c = np.cos(p) ** sq; return r * c * np.cos(t), r * c * np.sin(t), r * np.sin(p)
    return grid(fn, seg, rings, True, True)
def disc(R, h, seg=48, rings=8, edge=.15, top=None):
    """rodela com borda arredondada (R raio, h altura); a = raio relativo"""
    e = min(edge, h / 2 * .98); pr = [(R * k / rings * .97, 0) for k in range(1, rings)] + [(R - e, 0), (R - e * .3, e * .3), (R, e), (R, h - e), (R - e * .3, h - e * .3), (R - e, h)] + [(R * k / rings * .97, h) for k in range(rings - 1, 0, -1)]
    m = lathe(pr, seg, 1); m.a = np.hypot(m.v[:, 0], m.v[:, 1]) / R; return m
def box(x, y, z, n=8, r=.15):
    """bloco com quinas arredondadas; n = divisões por lado (ou tupla)"""
    nx, ny, nz = (n,) * 3 if isinstance(n, int) else n; vs, fs, idx = [], [], {}
    def add(i, j, k):
        if (i, j, k) not in idx: idx[i, j, k] = len(vs); vs.append((i / nx - .5, j / ny - .5, k / nz - .5))
        return idx[i, j, k]
    for i in range(nx):
        for j in range(ny): fs += [(add(i, j, 0), add(i, j + 1, 0), add(i + 1, j + 1, 0), add(i + 1, j, 0)), (add(i, j, nz), add(i + 1, j, nz), add(i + 1, j + 1, nz), add(i, j + 1, nz))]
        for k in range(nz): fs += [(add(i, 0, k), add(i + 1, 0, k), add(i + 1, 0, k + 1), add(i, 0, k + 1)), (add(i, ny, k), add(i, ny, k + 1), add(i + 1, ny, k + 1), add(i + 1, ny, k))]
    for j in range(ny):
        for k in range(nz): fs += [(add(0, j, k), add(0, j, k + 1), add(0, j + 1, k + 1), add(0, j + 1, k)), (add(nx, j, k), add(nx, j + 1, k), add(nx, j + 1, k + 1), add(nx, j, k + 1))]
    P = np.array(vs) * [x, y, z]; H = np.array([x, y, z]) / 2; r = min(r, H.min() * .95); Q = np.clip(P, -(H - r), H - r); d = P - Q; l = np.linalg.norm(d, axis=1); k = l > 1e-9
    P[k] = Q[k] + d[k] / l[k, None] * r; P[:, 2] += z / 2; return M(P, fs)
def tube(path, rad, seg=12, flat=1., side=None):
    """tubo ao longo de um caminho (N,3); rad número ou por ponto; flat achata em z"""
    p = np.array(path, float); n = len(p); rad = np.broadcast_to(rad, (n,)); t = np.gradient(p, axis=0); t /= np.linalg.norm(t, axis=1)[:, None]
    up = np.array([0, 0, 1.]); s = np.cross(t, up) if side is None else np.tile(np.array(side, float), (n, 1)); bad = np.linalg.norm(s, axis=1) < 1e-3; s[bad] = [1, 0, 0]; s /= np.linalg.norm(s, axis=1)[:, None]; w = np.cross(s, t)
    def fn(U, V):
        k = np.rint(V * (n - 1)).astype(int); a = U * 2 * np.pi; P = p[k] + (s[k] * np.cos(a)[..., None] + w[k] * np.sin(a)[..., None] * flat) * rad[k][..., None]; return P[..., 0], P[..., 1], P[..., 2]
    m = grid(fn, seg, n, True, True); m.f = [x[::-1] for x in m.f]; return m
def sheet(fn, nu, nv, th=.2):
    """folha com espessura (fecha as bordas)"""
    m = grid(fn, nu, nv); n = normals(m); N = len(m.v); v = np.vstack([m.v, m.v - n * th]); f = list(m.f) + [tuple(i + N for i in x[::-1]) for x in m.f]
    ed = [i * nv for i in range(nu)] + [(nu - 1) * nv + k for k in range(1, nv)] + [i * nv + nv - 1 for i in range(nu - 2, -1, -1)] + [k for k in range(nv - 2, 0, -1)]
    for a, b in zip(ed, ed[1:] + ed[:1]): f.append((b, a, a + N, b + N))
    r = np.vstack([m.rest, m.rest]); return M(v, f, r)
def scatter(n, R, dmin, rng, rmin=0, tries=4000):
    p = []
    for _ in range(tries):
        if len(p) >= n: break
        r = math.sqrt(rng.uniform((rmin / R) ** 2, 1)) * R; t = rng.uniform(0, 2 * math.pi); q = (r * math.cos(t), r * math.sin(t))
        if all(math.hypot(q[0] - a, q[1] - b) >= dmin for a, b in p): p.append(q)
    return p

# ---------- cena ----------
def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True); s = bpy.context.scene; s.render.engine = 'CYCLES'; s.cycles.device = 'CPU'; s.render.threads_mode = 'AUTO'; return s
def obj(name, m, mat, flat=False, sub=0):
    me = bpy.data.meshes.new(name); me.from_pydata(m.v.tolist(), [], m.f); 
    at = me.attributes.new('rest', 'FLOAT_VECTOR', 'POINT'); at.data.foreach_set('vector', m.rest.ravel())
    for k in 'rnd', 'a', 'b', 'c': me.attributes.new(k, 'FLOAT', 'POINT').data.foreach_set('value', getattr(m, k))
    me.polygons.foreach_set('use_smooth', [not flat] * len(me.polygons)); me.validate(); o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o)
    me.materials.append(mat)
    if sub: o.modifiers.new('s', 'SUBSURF').levels = sub; o.modifiers['s'].render_levels = sub
    return o

# ---------- materiais ----------
def srgb(h):
    h = h.lstrip('#'); c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]; return tuple(x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4 for x in c) + (1,)
class Mat:
    """atalho para montar nós: g.noise(), g.ramp()... cada um devolve uma saída"""
    def __init__(s, name, sss=0, sssr=(1, .5, .3), coat=0, trans=0):
        s.m = bpy.data.materials.new(name); s.m.use_nodes = True; s.t = s.m.node_tree; s.b = s.t.nodes['Principled BSDF']; s.m['sss'] = sss
        s.b.inputs['Subsurface Weight'].default_value = sss; s.b.inputs['Subsurface Radius'].default_value = sssr; s.b.inputs['Subsurface Scale'].default_value = .5; s.b.inputs['Coat Weight'].default_value = coat; s.b.inputs['Coat Roughness'].default_value = .15
        s.rest = s.attr('rest', 'Vector')
    def n(s, t, **k):
        x = s.t.nodes.new(t)
        for a, v in k.items(): setattr(x, a, v)
        return x
    def set(s, sock, v):
        if isinstance(v, bpy.types.NodeSocket): s.t.links.new(v, sock)
        elif v is not None: sock.default_value = srgb(v) if isinstance(v, str) else v
    def attr(s, k, out='Fac'): return s.n('ShaderNodeAttribute', attribute_name=k).outputs[out]
    def vec(s, sc=(1, 1, 1), src=None, warp=0, wscale=1):
        m = s.n('ShaderNodeMapping'); s.set(m.inputs[0], src or s.rest); m.inputs['Scale'].default_value = sc; o = m.outputs[0]
        if warp:
            w = s.n('ShaderNodeTexNoise'); s.set(w.inputs['Vector'], s.rest); w.inputs['Scale'].default_value = wscale; w.inputs['Detail'].default_value = 3
            a = s.n('ShaderNodeVectorMath', operation='MULTIPLY_ADD'); s.set(a.inputs[0], w.outputs['Color']); a.inputs[1].default_value = (warp,) * 3; s.set(a.inputs[2], o); o = a.outputs[0]
        return o
    def noise(s, scale=1, detail=4, rough=.55, vec=None, dist=0):
        x = s.n('ShaderNodeTexNoise'); s.set(x.inputs['Vector'], vec or s.rest); x.inputs['Scale'].default_value = scale; x.inputs['Detail'].default_value = detail; x.inputs['Roughness'].default_value = rough; x.inputs['Distortion'].default_value = dist
        o = x.outputs[0]; return o
    def vor(s, scale=1, feature='F1', vec=None, out='Distance', rand=1):
        x = s.n('ShaderNodeTexVoronoi', feature=feature); s.set(x.inputs['Vector'], vec or s.rest); x.inputs['Scale'].default_value = scale; x.inputs['Randomness'].default_value = rand; return x.outputs[out]
    def math(s, op, a, b=0., c=None, clamp=False):
        x = s.n('ShaderNodeMath', operation=op, use_clamp=clamp); s.set(x.inputs[0], a); s.set(x.inputs[1], b)
        if c is not None: s.set(x.inputs[2], c)
        return x.outputs[0]
    def add(s, a, b): return s.math('ADD', a, b)
    def mul(s, a, b): return s.math('MULTIPLY', a, b)
    def step(s, x, a, b, lo=0., hi=1.):
        """0 antes de a, 1 depois de b, suave"""
        r = s.n('ShaderNodeMapRange', interpolation_type='SMOOTHSTEP'); s.set(r.inputs[0], x)
        for i, v in enumerate((a, b, lo, hi)): r.inputs[i + 1].default_value = v
        return r.outputs[0]
    def ramp(s, x, stops):
        r = s.n('ShaderNodeValToRGB'); s.set(r.inputs[0], x); e = r.color_ramp.elements
        while len(e) < len(stops): e.new(.5)
        for q, (p, c) in zip(e, stops): q.position = p; q.color = srgb(c)
        return r.outputs[0]
    def mix(s, f, a, b, mode='MIX'):
        x = s.n('ShaderNodeMix', data_type='RGBA', blend_type=mode); s.set(x.inputs[0], f); s.set(x.inputs[6], a); s.set(x.inputs[7], b); return x.outputs[2]
    def mixf(s, f, a, b): x = s.n('ShaderNodeMix', data_type='FLOAT'); s.set(x.inputs[0], f); s.set(x.inputs[2], a); s.set(x.inputs[3], b); return x.outputs[0]
    def sep(s, v=None): x = s.n('ShaderNodeSeparateXYZ'); s.set(x.inputs[0], v or s.rest); return x.outputs
    def done(s, color, rough=.5, height=None, dist=.05, metal=0., spec=None):
        s.set(s.b.inputs['Base Color'], color); s.set(s.b.inputs['Roughness'], rough); s.set(s.b.inputs['Metallic'], metal)
        if spec is not None: s.b.inputs['Specular IOR Level'].default_value = spec
        if height is not None: b = s.n('ShaderNodeBump'); s.set(b.inputs['Height'], height); b.inputs['Distance'].default_value = dist; b.inputs['Strength'].default_value = 1; s.set(s.b.inputs['Normal'], b.outputs[0])
        return s.m

# ---------- luz e foto ----------
def dens(o, k): o['uvs'] = k; return o

def studio(s, bg='#efe9df'):
    w = bpy.data.worlds.new('w'); s.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (1, .97, .93, 1); w.node_tree.nodes['Background'].inputs[1].default_value = .5
    def area(loc, size, power, col=(1, 1, 1)):
        l = bpy.data.lights.new('l', 'AREA'); l.size = size; l.energy = power; l.color = col; o = bpy.data.objects.new('l', l); o.location = loc; bpy.context.collection.objects.link(o)
        import mathutils; o.rotation_euler = (mathutils.Vector((0, 0, 0)) - mathutils.Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); o['studio'] = 1; return o
    area((-50, 55, 60), 26, 78000, (1, .95, .87)); area((70, -10, 50), 40, 11000, (.93, .97, 1)); area((10, 90, 25), 40, 24000, (1, .97, .92))
def horizonte(pl, po, cor=(.955, .875, .735)):
    m = pl.materials[0]; nt = m.node_tree; N = nt.nodes; out = next(x for x in N if x.type == 'OUTPUT_MATERIAL' and x.is_active_output); lk = out.inputs['Surface'].links[0]; sh = lk.from_socket
    em = N.new('ShaderNodeEmission'); em.inputs[0].default_value = (*cor, 1); g = N.new('ShaderNodeNewGeometry'); ln = N.new('ShaderNodeVectorMath'); ln.operation = 'LENGTH'; nt.links.new(g.outputs['Position'], ln.inputs[0])
    r = N.new('ShaderNodeMapRange'); r.interpolation_type = 'SMOOTHERSTEP'; r.inputs[1].default_value = 16; r.inputs[2].default_value = 62; nt.links.new(ln.outputs['Value'], r.inputs[0])
    mx = N.new('ShaderNodeMixShader'); nt.links.new(r.outputs[0], mx.inputs[0]); nt.links.new(sh, mx.inputs[1]); nt.links.new(em.outputs[0], mx.inputs[2]); nt.links.new(mx.outputs[0], out.inputs['Surface'])
    w = bpy.data.meshes.new('parede'); w.from_pydata([(-900, 390, -5), (900, 390, -5), (900, 390, 900), (-900, 390, 900)], [], [(0, 1, 2, 3)]); wo = bpy.data.objects.new('parede', w); bpy.context.collection.objects.link(wo)
    wm = bpy.data.materials.new('parede'); wm.use_nodes = True; wm.node_tree.nodes.clear(); a = wm.node_tree.nodes.new('ShaderNodeEmission'); a.inputs[0].default_value = (*cor, 1); b = wm.node_tree.nodes.new('ShaderNodeOutputMaterial'); wm.node_tree.links.new(a.outputs[0], b.inputs[0]); w.materials.append(wm); wo.visible_diffuse = wo.visible_glossy = False; return wo
def photo(s, path, objs, px=800, samples=48, elev=38, azim=0, fill=.86, bg='#efe9df', focal=70):
    import mathutils
    pl = bpy.data.meshes.new('chao'); R = 400; pl.from_pydata([(-R, -R, 0), (R, -R, 0), (R, R, 0), (-R, R, 0)], [], [(0, 1, 2, 3)]); po = bpy.data.objects.new('chao', pl); bpy.context.collection.objects.link(po)
    m = Mat('chao'); pl.materials.append(m.done(bg, .9, spec=.1))
    wl = horizonte(pl, po) if elev < 30 else None  # câmera baixa vê longe: o chão clareia até virar fundo infinito, sem linha do horizonte
    P = np.concatenate([np.array([o.matrix_world @ v.co for v in o.data.vertices]) for o in objs]); c = (P.min(0) + P.max(0)) / 2
    cam = bpy.data.cameras.new('c'); cam.lens = focal; cam.clip_end = 5000; co = bpy.data.objects.new('c', cam); bpy.context.collection.objects.link(co); s.camera = co
    e, a = math.radians(elev), math.radians(azim); d = np.array([math.cos(e) * math.sin(a), -math.cos(e) * math.cos(a), math.sin(e)]); rot = mathutils.Vector(-d).to_track_quat('-Z', 'Y'); R3 = np.array(rot.to_matrix()); q = (P - c) @ R3; t = 18 / focal
    D = (np.abs(q[:, :2]).max(1) / (t * fill) + q[:, 2]).max(); co.location = c + d * D; co.rotation_euler = rot.to_euler()
    s.render.resolution_x = s.render.resolution_y = px; s.cycles.samples = samples; s.cycles.use_denoising = True; s.view_settings.view_transform = 'Khronos PBR Neutral'; s.view_settings.exposure = 0
    s.cycles.max_bounces = 6; s.render.image_settings.file_format = 'JPEG'; s.render.image_settings.quality = 90; s.render.filepath = path; bpy.ops.render.render(write_still=True)
    bpy.data.objects.remove(po); bpy.data.objects.remove(co)
    if wl: bpy.data.objects.remove(wl)

# ---------- gravação (bake) e exportação ----------
def _bake(s, objs, img, kind, samples):
    for m in {m for o in objs for m in o.data.materials}:
        n = m.node_tree.nodes.get('alvo') or m.node_tree.nodes.new('ShaderNodeTexImage'); n.name = 'alvo'; n.image = img; m.node_tree.nodes.active = n
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs: o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]; s.cycles.samples = samples; s.cycles.use_denoising = False
    kw = dict(type=kind, margin=12, use_clear=True)
    if kind == 'DIFFUSE': kw['pass_filter'] = {'COLOR'}
    bpy.ops.object.bake(**kw)
def _arr(img): a = np.empty(img.size[0] * img.size[1] * 4, np.float32); img.pixels.foreach_get(a); return a.reshape(img.size[1], img.size[0], 4)
def export(s, objs, name, out, budget=42000, tex=2048, scale=None, q=88, ao=.32, weights=None, clear=None, ntex=None):
    """objs (opacos) viram uma malha só com atlas; clear = objetos de vidro/líquido exportados com material simples"""
    import cv2
    for o in [x for x in bpy.data.objects if x.get('studio')]: o.hide_render = True
    # 1. aplica modificadores, move para a origem e reduz cada peça ao orçamento
    tot = sum(len(o.data.polygons) for o in objs) * 2
    for o in objs + (clear or []):
        bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o; bpy.ops.object.transform_apply()
    def tris(o): return sum(len(p.vertices) - 2 for p in o.data.polygons)
    fix = [o for o in objs if o.name in ('prato', 'louca', 'rodela', 'penne')]; budget -= sum(tris(o) for o in fix)  # louça fica inteira: borda redonda de verdade
    T = {o.name: tris(o) for o in objs}; w = {o.name: T[o.name] * (weights or {}).get(o.name, 1) for o in objs if o not in fix}; k = min(1, budget / sum(w.values()))
    for o in objs:
        if o in fix: continue
        r = min(1, k * w[o.name] / T[o.name])
        if r < .98: d = o.modifiers.new('d', 'DECIMATE'); d.ratio = r; bpy.context.view_layer.objects.active = o; bpy.ops.object.modifier_apply(modifier='d')
    for o in objs:
        n = len(o.data.vertices); co = np.empty(n * 3, np.float32); o.data.vertices.foreach_get('co', co); o.data.attributes.new('co0', 'FLOAT_VECTOR', 'POINT').data.foreach_set('vector', co)
        o.data.vertices.foreach_set('co', co * o.get('uvs', 1.))
    # 2. junta as peças (cada uma mantém o material procedural) e abre um UV só
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs: o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    if len(objs) > 1: bpy.ops.object.join()
    J = bpy.context.view_layer.objects.active; J.name = 'prato'; J.data.validate(); objs = [J]
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.uv.smart_project(angle_limit=math.radians(72), island_margin=.0015, area_weight=.3, correct_aspect=True, scale_to_bounds=False)
    bpy.ops.object.mode_set(mode='OBJECT')
    co = np.empty(len(J.data.vertices) * 3, np.float32); J.data.attributes['co0'].data.foreach_get('vector', co); J.data.vertices.foreach_set('co', co); J.data.attributes.remove(J.data.attributes['co0']); J.data.update()
    # 3. grava
    def new(n, data=True, z=tex): i = bpy.data.images.new(n, z, z, alpha=False, float_buffer=False); i.colorspace_settings.name = 'Non-Color' if data else 'sRGB'; return i
    mats = {m for o in objs for m in o.data.materials}
    for m in mats: m.node_tree.nodes['Principled BSDF'].inputs['Subsurface Weight'].default_value = 0
    I = {}
    for kind, n, sz in (('DIFFUSE', 3, tex), ('ROUGHNESS', 2, tex // 2), ('NORMAL', 4, tex), ('AO', 16, tex // 2)):
        I[kind] = new(name + kind, kind != 'DIFFUSE', sz); s.world.light_settings.distance = 6; _bake(s, objs, I[kind], kind, n)
    A = {k: np.clip(_arr(v)[::-1, :, :3], 0, 1) for k, v in I.items()}
    occ = cv2.bilateralFilter(A['AO'][..., 0].astype(np.float32), 7, .2, 3); big = cv2.resize(occ, (tex, tex), interpolation=cv2.INTER_CUBIC).clip(0, 1); col = A['DIFFUSE'] * (1 - ao + ao * big[..., None] ** np.array([.8, 1, 1.1]))
    orm = np.stack([occ, np.clip(A['ROUGHNESS'][..., 0], .08, 1), 0 * occ], -1)
    os.makedirs(out, exist_ok=True); F = {}
    for k, a, qq, sz in (('cor', col, q, tex), ('orm', orm, 80, ntex or tex // 2), ('normal', A['NORMAL'], 78, ntex or tex)):
        F[k] = f'{out}/{name}-{k}.jpg'; im = (np.clip(a, 0, 1) * 255 + .5).astype(np.uint8)[:, :, ::-1]
        if sz != im.shape[0]: im = cv2.resize(im, (sz, sz), interpolation=cv2.INTER_AREA)
        cv2.imwrite(F[k], im, [cv2.IMWRITE_JPEG_QUALITY, qq, cv2.IMWRITE_JPEG_SAMPLING_FACTOR, 0x111111 if k == 'normal' else 0x221111])
    # 4. junta tudo num material de verdade
    g = bpy.data.materials.new('prato'); g.use_nodes = True; t = g.node_tree; b = t.nodes['Principled BSDF']; g.use_backface_culling = True
    def tx(p, data): n = t.nodes.new('ShaderNodeTexImage'); n.image = bpy.data.images.load(os.path.abspath(p)); n.image.colorspace_settings.name = 'Non-Color' if data else 'sRGB'; return n
    c = tx(F['cor'], 0); o_ = tx(F['orm'], 1); n_ = tx(F['normal'], 1); sp = t.nodes.new('ShaderNodeSeparateColor'); nm = t.nodes.new('ShaderNodeNormalMap'); L = t.links.new
    L(c.outputs[0], b.inputs['Base Color']); L(o_.outputs[0], sp.inputs[0]); L(sp.outputs[1], b.inputs['Roughness']); L(n_.outputs[0], nm.inputs['Color']); L(nm.outputs[0], b.inputs['Normal'])
    J.data.materials.clear(); J.data.materials.append(g); J.data.polygons.foreach_set('material_index', [0] * len(J.data.polygons)); allo = [J] + (clear or [])
    for o in allo:
        for a in ('rest', 'rnd', 'a', 'b', 'c'):
            if a in o.data.attributes: o.data.attributes.remove(o.data.attributes[a])
    for o in clear or []: o.hide_render = False
    # 5. centraliza, põe na mesa (z=0), cm -> m
    P = np.concatenate([np.array([v.co for v in o.data.vertices]) for o in allo]); lo, hi = P.min(0), P.max(0); d = -np.array([(lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2, lo[2]]); k = scale or 1
    for o in allo:
        n = len(o.data.vertices); a = np.empty(n * 3); o.data.vertices.foreach_get('co', a); a = ((a.reshape(-1, 3) + d) * k * .01).ravel(); o.data.vertices.foreach_set('co', a); o.data.update()
    dims = [round(float(x), 1) for x in (hi - lo) * k]
    bpy.ops.object.select_all(action='DESELECT')
    for o in allo: o.select_set(True)
    # oclusão entra no canal certo do glTF pelo grupo especial do exportador
    gr = bpy.data.node_groups.new('glTF Material Output', 'ShaderNodeTree'); gr.interface.new_socket('Occlusion', in_out='INPUT', socket_type='NodeSocketFloat'); gn = t.nodes.new('ShaderNodeGroup'); gn.node_tree = gr; L(sp.outputs[0], gn.inputs[0])
    bpy.ops.export_scene.gltf(filepath=f'{out}/{name}.glb', export_format='GLB', use_selection=True, export_image_format='AUTO', export_apply=False, export_yup=True, export_animations=False)
    bpy.ops.wm.usd_export(filepath=f'{out}/{name}.usdc', selected_objects_only=True, export_animation=False, export_hair=False, export_materials=True, generate_preview_surface=True, export_textures_mode='NEW', overwrite_textures=True, convert_orientation=True, export_global_forward_selection='NEGATIVE_Z', export_global_up_selection='Y', meters_per_unit=1, convert_world_material=False, export_lights=False, export_cameras=False, root_prim_path='/prato', evaluation_mode='RENDER')
    return dims, sum(tris(o) for o in allo)
