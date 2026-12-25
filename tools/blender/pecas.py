"""Peças dos pratos salgados: montes, arroz, feijão, batata, massas, folhas, copos."""
from base import *
from pratos_pizza import mat_tomato, tomato, mat_bacon, mat_chicken, mat_salame, mat_milk, mat_olive
R3 = np.random.default_rng
def dome(Rx, Ry, h, seed=0, p=.75, rough=.12, k=.9, nt=120, nr=36, wv=.05):
    """monte de comida; H(x,y) devolve a altura para assentar peças"""
    def H(x, y): q = np.clip((np.asarray(x) / Rx) ** 2 + (np.asarray(y) / Ry) ** 2, 0, 1); return h * (1 - q) ** p
    def fn(U, V): t = U * 2 * np.pi; w = 1 + wv * n2(np.cos(t) * 2, np.sin(t) * 2, 1, seed, 2); x, y = Rx * V * np.cos(t), Ry * V * np.sin(t); return x * w, y * w, H(x, y) + rough * n2(x, y, k, seed, 3)
    return grid(fn, nt, nr, True).flip(), H
def pile(n, make, Rx, Ry, h, rng, tilt=35, p=.75, z0=0., layers=2, sink=.0, dmin=0.):
    """peças soltas empilhadas em monte"""
    ms = []; P = []
    for i in range(n * 6):
        if len(ms) >= n: break
        r, t = math.sqrt(rng.random()), rng.uniform(0, 6.283); x, y = Rx * r * math.cos(t), Ry * r * math.sin(t); lv = rng.integers(layers) / max(layers - 1, 1) if layers > 1 else 1
        z = h * (1 - r * r) ** p * (.45 + .55 * lv) + z0 - sink
        if dmin and any((x - a) ** 2 + (y - b) ** 2 + (z - c) ** 2 < dmin ** 2 for a, b, c in P): continue
        P.append((x, y, z)); ms.append(make(i).rot('x', rng.uniform(-tilt, tilt)).rot('y', rng.uniform(-tilt, tilt)).rot('z', rng.uniform(0, 360)).move(x, y, z).seed(rng.random()))
    return ms
def bowl(R, h, z=0, foot=.5, th=.35, c=None, name='louca'):
    f = R * foot; pr = [(f * .9, 0), (f, 0), (f * 1.02, .3), (R * .82, h * .4), (R * .97, h * .78), (R, h - .12), (R - th * .5, h), (R - th, h - .15), (R * .95 - th, h * .78), (R * .8 - th, h * .42), (f * .8, .55), (.02, .5)]
    return dens(obj(name, lathe(pr, 104, 3, False).move(0, 0, z), mat_china(c) if isinstance(c, str) or c is None and False else (c or mat_china())), .5)
def mat_clay(a='#3b2118', b='#6a3a24'): g = Mat('barro'); n = g.noise(.6, 6, .65); f = g.noise(6, 4, .7); return g.done(g.ramp(g.add(g.mul(n, .7), g.mul(f, .3)), [(.3, a), (.7, b)]), g.mixf(g.step(n, .4, .6), .28, .4), g.add(g.mul(f, .4), g.mul(n, .3)), .04)
def mat_dark(a='#1d222b', b='#2c3340', rough=.42): g = Mat('escuro'); n = g.noise(.8, 4); return g.done(g.ramp(n, [(.3, a), (.7, b)]), rough, g.noise(5, 3), .015)
def mat_slate(): g = Mat('ardosia'); n = g.noise(.5, 7, .7, g.vec((1, 1, 3))); f = g.noise(5, 5, .7); return g.done(g.ramp(n, [(.3, '#1b1e22'), (.7, '#33383e')]), .62, g.add(n, g.mul(f, .5)), .06)
# arroz
def mat_rice(): g = Mat('arroz', .12, (1, .85, .6)); n = g.noise(1.4, 4); r = g.attr('rnd'); v = g.vor(4.2, vec=g.vec((1, 1.6, 1), warp=.2, wscale=2)); return g.done(g.mix(g.mul(g.step(v, .3, .55), .3), g.ramp(g.add(g.mul(n, .5), g.mul(r, .4)), [(.15, '#fdf3dd'), (.6, '#fffcf4')]), '#f6e8c8'), .5, n, .02)
def mat_rice2(): return mat_rice()
def rice(Rx, Ry, h, seed=1, n=420, p=.55):
    n = int(n * 1.7)
    rng = R3(seed); m, H = dome(Rx, Ry, h, seed, p, .14, 1.3); ms = [m]
    for i in range(n):
        r, t = math.sqrt(rng.random()) * .99, rng.uniform(0, 6.283); x, y = Rx * r * math.cos(t), Ry * r * math.sin(t); g = ball(1, 6, 4).scale(.36, .12, .12); ms.append(g.rot('y', rng.uniform(-28, 28)).rot('z', rng.uniform(0, 360)).move(x, y, float(H(x, y)) + rng.uniform(.0, .1)).seed(rng.random()))
    return join(ms), H
def bean(r=.55): m = ball(1, 14, 9).scale(r * 1.45, r * .85, r * .75); m.v[:, 1] += .16 * r * (m.v[:, 0] / r) ** 2; return m
def mat_bean(a='#4a1c10', b='#8a4126'): g = Mat('feijao', .08, (1, .4, .2)); n = g.noise(1.1, 5); r = g.attr('rnd'); return g.done(g.ramp(g.add(g.mul(n, .6), g.mul(r, .4)), [(.25, a), (.75, b)]), .2, n, .03)
def mat_broth(a='#33120a', b='#6b2a14'): g = Mat('caldo', .05); n = g.noise(.9, 6, .6); return g.done(g.ramp(n, [(.3, a), (.7, b)]), g.mixf(g.step(g.noise(1.4, 3), .45, .6), .24, .08), n, .05)
# batata
def fry(L, w=.88, rng=None):
    m = box(w, w, L, (4, 4, 14), .1); z = m.v[:, 2] / L - .5; k = rng.uniform(-.5, .5); m.v[:, 0] += k * (z * z - .25) * 1.6; m.v[:, 2] -= L / 2; m.a = np.clip(np.abs(z) * 2, 0, 1) ** 4; m.bump(.05, 1.3, int(rng.integers(99)), 2); return m
def mat_fry(): g = Mat('batata', .15, (1, .7, .3)); n = g.noise(.8, 5, .6); f = g.noise(4.5, 5, .7); x = g.add(g.add(g.mul(n, .55), g.mul(f, .25)), g.mul(g.attr('a'), .3)); x = g.add(x, g.mul(g.add(g.attr('rnd'), -.5), .18)); return g.done(g.ramp(x, [(.25, '#f6d98a'), (.45, '#eebb52'), (.65, '#d38d2a'), (.85, '#96530f')]), .46, g.add(g.mul(f, .6), g.mul(n, .3)), .07)
def straw_fries(n, Rx, Ry, h, rng, z0=0.):
    def mk(i): L = rng.uniform(1.6, 3.4); t = np.linspace(-.5, .5, 5); return tube(np.stack([t * L, rng.uniform(-.5, .5) * (t * t) * L, rng.uniform(-.6, .6) * (t * t)], 1), rng.uniform(.07, .1), 4)
    return obj('batata_palha', join(pile(n, mk, Rx, Ry, h, rng, 30, .8, z0, 3)), mat_fry())
# folhas soltas
def frill(W, L, seed, amp=.5, cup=.6, nu=26, nv=44):
    def fn(U, V): u = U * 2 - 1; w = W / 2 * (np.sin(np.pi * (V * .82 + .12)) ** .6); e = np.abs(u) ** 2.2; return u * w * (1 + .06 * np.sin(V * 23 + seed)), (V - .5) * L, cup * u * u + amp * e * (np.sin(V * 17 + seed + 2 * u) * .75 + .28 * np.sin(V * 31 + seed * 2)) + .5 * np.sin(V * 2.4) + .1 * n2(U * 5, V * 5, 1, seed)
    m = sheet(fn, nu, nv, .06); u = np.repeat(np.arange(nu) / (nu - 1), nv); v = np.tile(np.arange(nv) / (nv - 1), nu); m.a = np.tile(np.abs(u * 2 - 1), 2); m.b = np.tile(v, 2); return m
def mat_lettuce(dark='#4f8a26', light='#d9e6a4'):
    g = Mat('alface', .2, (.5, 1, .3)); a = g.attr('a'); n = g.noise(.9, 5); col = g.ramp(g.add(g.mul(a, .8), g.mul(n, .35)), [(.12, '#eef0cc'), (.35, light), (.7, '#86b645'), (1, dark)]); s = g.step(g.math('SINE', g.add(g.mul(g.attr('b'), 46), g.mul(a, -10))), .86, 1); v = g.math('MAXIMUM', g.mul(s, .5), g.step(a, .1, .02)); return g.done(g.mix(g.mul(v, .5), col, '#e8efc4'), .34, g.add(g.mul(v, -.6), g.mul(n, .5)), .08)
def cherry(r, seed=0, wrinkle=.0):
    m = ball(r, 26, 18); m.v[:, 2] *= .93; m.bump(.02 + wrinkle, 1.6, seed, 3); return m.move(0, 0, r * .9)
def mat_cherry(roast=0.): g = Mat('tomatinho', .15, (1, .2, .1)); n = g.noise(1.0, 5, .6); c = g.ramp(n, [(.3, '#9d1409'), (.6, '#cf2a17'), (.85, '#e4552e')]); return g.done(g.mix(g.mul(g.step(g.noise(1.5, 4), .56, .7), roast), c, '#3f0f08'), .14, n, .02 + .03 * roast)
def shavings(n, Rx, Ry, h, rng, z0=0., L=(1., 2.4), p=.75, name='parmesao'):
    def mk(i): a, b = rng.uniform(*L), rng.uniform(.5, 1.1); c = rng.uniform(.3, 1.); return sheet(lambda U, V: ((U - .5) * a, (V - .5) * b * (1 + .3 * np.sin(U * 7 + i)), c * .3 * np.sin(U * 3)), 10, 5, .05)
    return obj(name, join(pile(n, mk, Rx, Ry, h, rng, 25, p, z0, 1)), mat_simple('parmesao', [(.3, '#f1dfa6'), (.7, '#fbf0cd')], .5, 2, .04, .2))
def specks(n, Rx, Ry, H, rng, stops, z0=0., s=(.12, .3), name='oregano'):
    ms = []
    for _ in range(n): r, t = math.sqrt(rng.random()), rng.uniform(0, 6.283); x, y = Rx * r * math.cos(t), Ry * r * math.sin(t); ms.append(box(rng.uniform(*s), rng.uniform(*s) * .6, .05, (2, 2, 1), .02).rot('x', rng.uniform(-30, 30)).rot('z', rng.uniform(0, 360)).move(x, y, float(H(x, y)) + z0).seed(rng.random()))
    return obj(name, join(ms), mat_simple(name, stops, .7, 3, .02))
GREEN = [(.3, '#2f5a1a'), (.7, '#6d9c36')]
# copos
def mat_glass(alpha=.09, tint=(.42, .47, .5, 1)):
    g = Mat('copo'); b = g.b.inputs; b['Base Color'].default_value = tint; b['Roughness'].default_value = .04; b['Alpha'].default_value = alpha; g.m['clear'] = 1; g.m.surface_render_method = 'BLENDED'; return g.m
def clear(name, m, mat=None): o = obj(name, m, mat or mat_glass()); o['clear'] = 1; return o
def tumbler(rb, rt, h, th=.16, base=.9):
    """copo: pontos mais juntos na boca e no fundo, para a curva não dobrar"""
    r = lambda z: rb + (rt - rb) * z / h; k = .98
    pr = [(rb * .86, .02), (rb * .93, .04), (rb * k, .13), (r(.35), .35), (r(1), 1), (r(h * .5), h * .5), (r(h - 1), h - 1), (r(h - .35), h - .35), (rt, h - .12), (rt - th * .18, h - .03), (rt - th * .5, h), (rt - th * .82, h - .03), (rt - th, h - .12), (r(h - .35) - th, h - .35), (r(h - 1) - th, h - 1), (r(h * .5) - th, h * .5), (r(base + 1) - th, base + 1), (r(base + .35) - th, base + .35), (rb * .9 - th, base + .1), (rb * .75, base + .02), (rb * .5, base), (.02, base)]
    return clear('copo', lathe(pr, 80, 2, False))
def drink(rb, rt, h, z0, z1, mat, th=.18, name='bebida', dome_=.0):
    r = lambda z: rb + (rt - rb) * z / h - th - .02; m = lathe([(r(z0) * .7, z0), (r(z0) * .97, z0 + .08)] + [(r(z), z) for z in np.linspace(z0 + .4, z1 - .15, 7)] + [(r(z1), z1), (r(z1) * .9, z1 - .05 + dome_ * .3), (r(z1) * .5, z1 - .06 + dome_), (.02, z1 - .06 + dome_)], 100, 4, True); m.a = np.clip((m.v[:, 2] - z0) / (z1 - z0), 0, 1); m.b = (m.v[:, 2] > z1 - .1) * 1.; return obj(name, m, mat)
def ice(s, seed): return box(s, s * .92, s * .86, (12, 12, 11), s * .16).bump(.07, .8, seed, 3)
def mat_icecube(tint=('#d8e6ea', '#f6fbfc')): g = Mat('gelo', .2, (.8, .9, 1)); n = g.noise(.9, 6, .7); return g.done(g.ramp(n, [(.35, tint[0]), (.7, tint[1])]), .08, n, .08)
def citrus(R, h, seed=0, nu=96, nr=26):
    m = disc(R, h, nu, nr, h * .3); m.c = np.arctan2(m.v[:, 1], m.v[:, 0]) / (2 * np.pi) + .5; m.a = np.hypot(m.v[:, 0], m.v[:, 1]) / R; return m
def mat_citrus(pulp, rind, n_=10):
    """a = raio, c = ângulo: casca, parte branca e gomos"""
    g = Mat('citrico', .2, (1, .7, .3)); a = g.attr('a'); s = g.math('ABSOLUTE', g.add(g.math('FRACT', g.mul(g.attr('c'), n_)), -.5)); wall = g.mul(g.step(g.mul(g.add(.5, g.mul(s, -1.)), a), .035, .015), g.step(a, .06, .12)); n = g.noise(2.2, 6, .7, dist=.6); v = g.vor(2.6, vec=g.vec(warp=.3)); col = g.ramp(g.add(g.mul(n, .6), g.mul(v, .4)), [(.25, pulp[0]), (.55, pulp[1]), (.8, pulp[2])]); w = '#f6eed2'; col = g.mix(g.mul(wall, .85), col, w); col = g.mix(g.step(a, .06, .03), col, w); col = g.mix(g.step(a, .84, .88), col, w); col = g.mix(g.step(a, .92, .95), col, g.ramp(g.noise(3, 4), [(.3, rind[0]), (.7, rind[1])])); return g.done(col, .22, g.add(g.mul(v, .5), g.mul(wall, .4)), .06)
ORANGE = (('#f28a10', '#f9ac2c', '#fdc95c'), ('#e8820e', '#f6a022')); LIME = (('#a9c94a', '#c6dc74', '#dfeba2'), ('#3f7a1c', '#6da62e'))
def straw(x, y, z0, z1, lean=(1.2, .4), c=('#c2342a', '#dc4a3c'), r=.32):
    t = np.linspace(0, 1, 20); return obj('canudo', tube(np.stack([x + lean[0] * t, y + lean[1] * t, z0 + (z1 - z0) * t], 1), r, 18), mat_simple('canudo', [(.3, c[0]), (.7, c[1])], .35, 1, .0))

def mat_mesa(i=0):
    """tábua de mesa de madeira escura, com veio comprido"""
    g = Mat(f'mesa{i}'); r = g.noise(.35, 7, .6, g.vec((.07, 1, 1), warp=.8, wscale=.06), .8); f = g.noise(1.6, 6, .72, g.vec((.05, 6, 3)))
    ring = g.math('ABSOLUTE', g.add(g.math('FRACT', g.mul(r, 6)), -.5)); k = .06 * (i % 3 - 1)
    col = g.ramp(g.add(g.add(g.mul(ring, .7), g.mul(f, .55)), k), [(.15, '#33190d'), (.4, '#52301b'), (.65, '#6f4629'), (.95, '#8d613b')]); return g.done(col, g.step(f, .3, .7, .38, .6), g.add(g.mul(f, .6), g.mul(ring, .25)), .05)

def mat_mesa_clara(i=0):
    """tábua de madeira clara (cafeteria)"""
    g = Mat(f'clara{i}'); r = g.noise(.35, 7, .6, g.vec((.07, 1, 1), warp=.8, wscale=.06), .8); f = g.noise(1.6, 6, .72, g.vec((.05, 6, 3)))
    ring = g.math('ABSOLUTE', g.add(g.math('FRACT', g.mul(r, 6)), -.5)); k = .05 * (i % 3 - 1)
    return g.done(g.ramp(g.add(g.add(g.mul(ring, .6), g.mul(f, .55)), k), [(.15, '#a97c4f'), (.4, '#c29a6b'), (.65, '#d6b487'), (.95, '#e6cda6')]), g.step(f, .3, .7, .42, .62), g.add(g.mul(f, .5), g.mul(ring, .2)), .04)
def mat_marmore():
    """mármore branco com veios cinza"""
    g = Mat('marmore'); v = g.vec((.010, .018, .015), warp=.55, wscale=.025); n = g.noise(1.0, 10, .56, v, .5); veio = g.math('ABSOLUTE', g.add(n, -.5)); fino = g.math('ABSOLUTE', g.add(g.noise(2.4, 10, .58, v, .8), -.5)); nuv = g.noise(.03, 6, .6); f = g.noise(.05, 4)
    c = g.ramp(nuv, [(.3, '#e6e3de'), (.7, '#f6f4f0')]); c = g.mix(g.mul(g.step(veio, .02, .0), g.step(f, .35, .65, .1, .7)), c, '#8c8a8b'); c = g.mix(g.mul(g.step(fino, .010, .0), .35), c, '#a59c90'); return g.done(c, .22)
def mat_ardosia_mesa():
    """pedra escura fosca"""
    g = Mat('ardosia'); n = g.noise(.12, 9, .68); f = g.noise(1.4, 6, .7); return g.done(g.ramp(g.add(g.mul(n, .7), g.mul(f, .3)), [(.36, '#15181b'), (.5, '#2a2e33'), (.64, '#4a5056')]), g.step(f, .3, .7, .45, .65), g.add(g.mul(n, .7), g.mul(f, .4)), .12)
