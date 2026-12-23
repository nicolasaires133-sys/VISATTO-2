import numpy as np, math
from kit import *

def mat_wood():
    g = Mat('madeira'); v = g.vec((.09, 1.15, .6), warp=.5, wscale=.12); r = g.noise(1.1, 6, .6, v, .6); f = g.noise(3, 5, .7, g.vec((.12, 7, 3)))
    ring = g.math('FRACT', g.mul(r, 7)); ring = g.math('ABSOLUTE', g.add(ring, -.5)); col = g.ramp(g.add(g.mul(ring, .9), g.mul(f, .45)), [(.1, '#6d4526'), (.38, '#8f6038'), (.62, '#a9784a'), (.9, '#bd8f5e')])
    return g.done(col, g.step(f, .3, .7, .5, .68), g.add(g.mul(f, .5), g.mul(ring, .3)), .03)
def mat_dough():
    # a = quanto assou (altura/borda)   b = máscara da borda
    g = Mat('massa', .1, (1, .6, .3)); bake = g.attr('a'); n = g.noise(.35, 5, .6); f = g.noise(3.2, 6, .65); x = g.add(g.add(g.mul(bake, .42), g.mul(n, .62)), g.mul(f, .24))
    col = g.ramp(x, [(.3, '#ead0a0'), (.46, '#deb273'), (.6, '#c98a43'), (.76, '#9c5a22'), (.95, '#5f3013')])
    leo = g.math('MULTIPLY', g.step(g.vor(1.15, vec=g.vec(warp=.5, wscale=1.4)), .25, .08), g.step(n, .5, .64)); leo = g.mul(leo, g.step(bake, .45, .85)); col = g.mix(g.mul(leo, .85), col, '#2c170c')
    flour = g.mul(g.step(g.noise(1.6, 8, .75), .56, .74), .38); col = g.mix(flour, col, '#f4e6cb')
    return g.done(col, g.mixf(flour, .62, .92), g.add(g.mul(f, .5), g.mul(g.noise(9, 3), .18)), .11)
def mat_cheese(kind='mussarela'):
    # a = vão do molho (0..1)  b = tostado extra
    pal = {'mussarela': ('#f6dc98', '#edbf60', '#dc9638'), 'quatro': ('#f9e6b0', '#efca78', '#dc9c42'), 'cheddar': ('#f7d98c', '#efb550', '#dd8f2f')}[kind]
    g = Mat('queijo', .12, (1, .7, .4)); big = g.noise(.32, 4, .55, dist=.6); mid = g.noise(1.1, 5, .6, dist=.4); fine = g.noise(4.5, 4, .6)
    col = g.ramp(g.add(g.mul(big, .6), g.mul(mid, .4)), [(.33, pal[0]), (.5, pal[1]), (.68, pal[2])])
    bl = g.vor(.62, 'SMOOTH_F1', g.vec(warp=.9, wscale=.8)); hot = g.mul(g.step(bl, .52, .2), g.step(big, .42, .6)); hot = g.math('ADD', hot, g.mul(g.attr('b'), g.step(mid, .4, .62)), clamp=True)
    col = g.mix(g.mul(hot, .72), col, g.ramp(g.add(g.mul(fine, .6), g.mul(hot, .4)), [(.3, '#d18a35'), (.55, '#a9561c'), (.8, '#6a2e10')]))
    sauce = g.step(g.add(g.attr('a'), g.mul(g.add(mid, -.5), .9)), .5, .68); col = g.mix(sauce, col, g.ramp(g.noise(2.2, 6, .7), [(.3, '#701006'), (.55, '#9c1d0b'), (.75, '#bb3312')]))
    oil = g.step(g.noise(.8, 3, .5), .48, .62); rough = g.mixf(oil, .46, .2); col = g.mix(g.mul(oil, .16), col, '#e07a1c')
    h = g.add(g.mul(mid, .55), g.add(g.mul(fine, .14), g.mul(hot, .25))); return g.done(col, g.mixf(hot, rough, .5), g.math('SUBTRACT', h, g.mul(sauce, .35)), .22)
def mat_salame(kind='calabresa'):
    # a = raio relativo
    cal = kind == 'calabresa'; g = Mat(kind, .08, (1, .3, .2)); w = g.vec(warp=.12, wscale=5); n = g.noise(1.6, 5, .6); fat = g.step(g.vor(3.1 if cal else 4.6, vec=w), .3 if cal else .24, .13); fat = g.mul(fat, g.step(g.noise(2.4, 2), .4, .55))
    col = g.ramp(n, [(.3, '#6b1a0c' if cal else '#7c130a'), (.55, '#962c14' if cal else '#a51e0f'), (.75, '#b84a22' if cal else '#c0371c')]); col = g.mix(g.mul(fat, .75), col, '#e3a77c' if cal else '#dd8a66')
    rim = g.step(g.add(g.attr('a'), g.mul(g.add(n, -.5), .25)), .8, 1.02); col = g.mix(g.mul(rim, .8), col, '#3d0f07'); toast = g.mul(g.step(g.noise(.9, 4), .56, .7), .55); col = g.mix(toast, col, '#4b1609')
    return g.done(col, g.mixf(g.step(n, .4, .6), .42, .2), g.add(g.mul(g.noise(5, 5, .65), .6), g.mul(fat, .3)), .09)
def mat_onion():
    g = Mat('cebola', .2, (.9, .5, .9)); e = g.attr('a'); n = g.noise(2.5, 4); col = g.mix(g.step(g.add(e, g.mul(g.add(n, -.5), .5)), .35, .8), g.ramp(n, [(.3, '#efdce0'), (.7, '#d9b2c4')]), g.ramp(n, [(.3, '#6d1c49'), (.7, '#9a3a6c')]))
    return g.done(g.mix(g.mul(g.step(g.noise(1.2, 3), .58, .72), .6), col, '#8c4a1c'), .26, g.noise(4, 3), .03)
def mat_olive(black=True):
    g = Mat('azeitona', .05); n = g.noise(2, 4); c = [(.3, '#120d12'), (.7, '#2e2230')] if black else [(.3, '#5d6420'), (.7, '#8c9238')]
    return g.done(g.mix(g.step(g.attr('a'), .5, .7), '#4a3a34' if black else '#a9a75a', g.ramp(n, c)), .2, n, .04)
def mat_speck(name, stops, density=9, size=.22, rough=.8):
    g = Mat(name); return g.done(g.ramp(g.noise(2.5, 3), stops), rough, g.noise(6, 2), .03)
def mat_leaf(dark='#1d4a17', light='#4b8a2c'):
    # a = distância da nervura central  b = ao longo
    g = Mat('folha', .1, (.4, 1, .2)); n = g.noise(1.4, 4); col = g.ramp(n, [(.3, dark), (.7, light)]); vein = g.step(g.attr('a'), .09, .02); s = g.math('SINE', g.add(g.mul(g.attr('b'), 38), g.mul(g.attr('a'), -14))); side = g.mul(g.step(s, .9, 1), .5)
    v = g.math('MAXIMUM', vein, side); col = g.mix(g.mul(v, .5), col, '#8db561'); col = g.mix(g.mul(g.step(g.noise(1.1, 4), .62, .74), .5), col, '#3a2a10'); return g.done(col, .38, g.add(g.mul(v, -.6), g.mul(n, .5)), .06)

def leaf(L=4.2, W=2.4, curl=.5, seed=0):
    def fn(U, V):
        y = (V - .5) * L; w = W / 2 * np.sin(np.pi * np.clip(V, 0.001, .999) ** .8) ** .8 * (1 - .15 * V); x = (U * 2 - 1) * w
        z = .28 * np.abs(U * 2 - 1) ** 1.5 * W / 2 + curl * np.sin(V * 2.6 - .4) + .12 * np.sin(V * 16 + 4 * U) * np.abs(U * 2 - 1) + .15 * n2(U * 4, V * 4, 1, seed); return x, y, z
    m = sheet(fn, 15, 28, .05); u = np.repeat(np.arange(15) / 14, 28); v = np.tile(np.arange(28) / 27, 15); m.a = np.tile(np.abs(u * 2 - 1), 2); m.b = np.tile(v, 2); return m

class Pizza:
    """disco de massa + queijo como relevo contínuo; os recheios assentam no relevo"""
    def __init__(s, R=17.5, seed=1, crust=2.3, hole=.35, puff=1.):
        s.R, s.seed, s.crust, s.hole, s.puff = R, seed, crust, hole, puff; s.lift = []
    def edge(s, t): return s.R * (1 + .012 * np.sin(3 * t + s.seed) + .008 * np.sin(7 * t + 2 * s.seed) + .012 * n2(np.cos(t) * 3, np.sin(t) * 3, 1, s.seed))
    def height(s, x, y):
        x, y = np.asarray(x, float), np.asarray(y, float); r = np.hypot(x, y); t = np.arctan2(y, x); E = s.edge(t); inner = E - s.crust * (1 + .16 * n2(np.cos(t) * 4, np.sin(t) * 4, 1, s.seed + 5)); q = np.clip((r - inner) / (E - inner), 0, 1)
        ch = 1.0 + .13 * n2(x, y, .35, s.seed + 1, 2) + .07 * n2(x, y, 1.2, s.seed + 2, 2)
        for px, py, pr, ph in s.lift: ch = ch + ph * np.exp(-((x - px) ** 2 + (y - py) ** 2) / (2 * (pr * .8) ** 2))
        pf = 2.15 * s.puff * (1 + .2 * n2(np.cos(t) * 5, np.sin(t) * 5, 1, s.seed + 7) + .1 * n2(x, y, .9, s.seed + 8, 2)); cr = ch * (1 - smooth(0, .3, q)) + (.35 + (pf - .35) * np.sqrt(np.clip(1 - ((q - .5) / .52) ** 2, 0, 1))) * smooth(0, .3, q); return np.where(q > 0, np.maximum(cr, ch * (q < .15)), ch), q
    def build(s, cheese, dough=None, nr=150, nt=300):
        dough = dough or mat_dough(); out = []
        def top(U, V):
            t = U * 2 * np.pi; E = s.edge(t); r = V * E * .985; x, y = r * np.cos(t), r * np.sin(t); return x, y, s.height(x, y)[0]
        # queijo: miolo até entrar na borda
        kc = int(nr * .9)
        def ch(U, V):
            t = U * 2 * np.pi; E = s.edge(t); r = V * (E - s.crust * .55); x, y = r * np.cos(t), r * np.sin(t); z, q = s.height(x, y); return x, y, z + .05 - .5 * smooth(.02, .34, q + .1 * n2(x, y, 1.1, s.seed + 3, 2))
        c = grid(ch, nt, kc, True).flip(); r = np.hypot(c.v[:, 0], c.v[:, 1]); _, q = s.height(c.v[:, 0], c.v[:, 1]); edge = r / s.R
        c.a = np.clip(s.hole * (.6 + .8 * n2(c.v[:, 0], c.v[:, 1], .4, s.seed + 9, 2)) + .75 * smooth(.76, .9, edge), 0, 1); c.b = smooth(.45, .8, edge) * .55
        # massa: relevo de fora + lateral + fundo
        nb = 52
        def do(U, V):
            t = U * 2 * np.pi; E = s.edge(t); w = s.crust * .56; xc = E - w; k = np.clip((V - .12) / .88, 0, 1); ang = k * np.pi * 1.5; pf = s.height(xc * np.cos(t), xc * np.sin(t))[0]
            r = np.where(V < .12, xc * (.7 + .3 * V / .12), xc + w * np.sin(ang)); z = pf / 2 * (1 - np.cos(ang)); x, y = r * np.cos(t), r * np.sin(t)
            g = smooth(.05, .35, k); b = .2 * n2(x, y, .45, s.seed + 8, 2) + .1 * n2(x, y, 1.5, s.seed + 18, 2); z = z + g * b; r = r + g * b * np.sin(ang) * .6; return r * np.cos(t), r * np.sin(t), z
        d = grid(do, nt, nb, True, False); d.f = d.f; r = np.hypot(d.v[:, 0], d.v[:, 1]); d.a = np.clip(smooth(.3, 2.3, d.v[:, 2]) * .85 + .15 * noise(d.rest, .5, s.seed) , 0, 1)
        return [obj('queijo', c, cheese), obj('massa', d, dough)]
    def put(s, m, x, y, up=0, tilt=True, rz=0):
        """assenta uma peça no queijo, inclinada conforme o relevo"""
        m = m.copy().rot('z', rz); r = max(np.hypot(m.v[:, 0], m.v[:, 1]).max(), .3); h = lambda a, b: float(s.height(np.array([a]), np.array([b]))[0][0])
        if tilt: gx = (h(x + r * .7, y) - h(x - r * .7, y)) / (1.4 * r); gy = (h(x, y + r * .7) - h(x, y - r * .7)) / (1.4 * r); m.v[:, 2] += gx * m.v[:, 0] + gy * m.v[:, 1]
        return m.move(x, y, h(x, y) + up)

def board(R=19.5, h=1.5):
    m = disc(R, h, 96, 10, .35); m.rest = m.v.copy(); o = obj('tabua', m, mat_wood()); return o
def oregano(p, rng, n=260):
    g = mat_speck('oregano', [(.3, '#2f3d17'), (.7, '#5d6a2c')]); ms = []
    for x, y in scatter(n, p.R - p.crust - .3, .1, rng):
        b = box(rng.uniform(.12, .32), rng.uniform(.08, .16), .04, (3, 2, 1), .02); b.v[:, 2] += .15 * b.v[:, 0] ** 2; ms.append(p.put(b.rot('x', rng.uniform(-25, 25)), x, y, .03, False, rng.uniform(0, 360)).seed(rng.random()))
    return obj('oregano', join(ms), g)
def slices(p, rng, pts, R, h, mat, name, cup=.12, sink=.12):
    ms = []
    for x, y in pts:
        r = R * rng.uniform(.92, 1.06); m = disc(r, h, 40, 9, h * .4); q = np.hypot(m.v[:, 0], m.v[:, 1]) / r; th = np.arctan2(m.v[:, 1], m.v[:, 0]); ph = rng.uniform(0, 6)
        m.v[:, 0:2] *= (1 + .035 * np.sin(2 * th + ph) + .02 * np.sin(5 * th + ph))[:, None]; m.v[:, 2] += cup * q ** 3 * (1 + .6 * np.sin(2 * th + ph)) + .05 * np.sin(3 * th + ph) * q ** 2
        ms.append(p.put(m, x, y, -sink, True, rng.uniform(0, 360)).seed(rng.random()))
    return obj(name, join(ms), mat)
def rings(p, rng, n, name='cebola'):
    ms = []
    for x, y in scatter(n, p.R - p.crust - 2, 2.2, rng):
        R = rng.uniform(1.1, 2.3); a0 = rng.uniform(0, 6.28); arc = rng.uniform(3.2, 6.1); k = 40; t = np.linspace(a0, a0 + arc, k); e = rng.uniform(.75, 1); path = np.stack([R * np.cos(t), R * e * np.sin(t), .1 + .08 * np.sin(3 * t + a0)], 1)
        m = tube(path, .15, 10, 1.5); d = np.hypot(m.v[:, 0], m.v[:, 1] / e) - R; m.a = np.clip(.5 + d / .3, 0, 1); q = p.put(m, x, y, .0, False)
        z0 = p.height(q.v[:, 0], q.v[:, 1])[0]; q.v[:, 2] = z0 + m.v[:, 2] - .02; ms.append(q.seed(rng.random()))
    return obj(name, join(ms), mat_onion())
def olives(p, rng, n, black=True):
    ms = []
    for x, y in scatter(n, p.R - p.crust - 1.4, 3, rng):
        def fn(U, V): a = U * 2 * np.pi; b = V * 2 * np.pi; rr = .62 + .24 * np.cos(b); return rr * np.cos(a), rr * np.sin(a), .22 * np.sin(b) + .2
        m = grid(fn, 26, 13, True); q = np.hypot(m.v[:, 0], m.v[:, 1]); m.a = smooth(.45, .75, q); ms.append(p.put(m.scale(rng.uniform(.85, 1.1)), x, y, -.06).seed(rng.random()))
    return obj('azeitona', join(ms), mat_olive(black))

def calabresa():
    rng = np.random.default_rng(3); p = Pizza(seed=3, hole=.42); pts = scatter(26, p.R - p.crust - 1.9, 3.35, rng); p.lift = [(x, y, 2, .1) for x, y in pts]
    o = p.build(mat_cheese()); o += [slices(p, rng, pts, 1.75, .42, mat_salame('calabresa'), 'calabresa'), rings(p, rng, 13), olives(p, rng, 7), oregano(p, rng)]
    return o

# ---------- demais recheios ----------
class Spots:
    """evita uma peça em cima da outra"""
    def __init__(s, rng): s.rng = rng; s.p = []
    def take(s, n, R, r, gap=.15, rmin=0):
        out = []
        for _ in range(6000):
            if len(out) >= n: break
            q = math.sqrt(s.rng.uniform((rmin / R) ** 2, 1)) * R; t = s.rng.uniform(0, 6.2832); x, y = q * math.cos(t), q * math.sin(t)
            if all(math.hypot(x - a, y - b) > r + c + gap for a, b, c in s.p): s.p.append((x, y, r)); out.append((x, y))
        return out
def melt(p, rng, pts, R, h, mat, name, amp=.16):
    from base import blob, wob
    ms = []
    for x, y in pts:
        r = R * rng.uniform(.75, 1.2); sd = int(rng.integers(999)); m = blob(wob(r, amp, sd), h * rng.uniform(.8, 1.15), 0, 18, 60, sd, .08, h * .3, 4); z = p.height(m.v[:, 0] + x, m.v[:, 1] + y)[0]; m.v[:, 2] += z - .06 - .12 * m.a ** 6; ms.append(m.move(x, y).seed(rng.random()))
    return obj(name, join(ms), mat)
def mat_milk(name='bufala', tint='#fbf6e8', brown=.6):
    g = Mat(name, .2, (1, .8, .6)); n = g.noise(.9, 5, .6); f = g.noise(4, 4); col = g.ramp(n, [(.3, tint), (.7, '#f3e4bd')]); hot = g.mul(g.step(g.noise(.55, 4, .6, dist=.5), .54, .7), brown); return g.done(g.mix(hot, col, g.ramp(f, [(.35, '#d99a45'), (.7, '#9b541d')])), g.mixf(g.step(n, .4, .6), .38, .22), g.add(g.mul(n, .6), g.mul(f, .12)), .12)
def mat_tomato():
    # a = raio relativo; textura polar pela coordenada local
    g = Mat('tomate', .2, (1, .3, .2)); x, y, z = g.sep(); ang = g.math('ARCTAN2', g.attr('b'), g.attr('c')); n = g.noise(1.3, 4); a = g.attr('a')
    loc = g.math('SINE', g.add(g.mul(ang, 5), g.mul(n, 2.2))); gel = g.mul(g.step(loc, -.1, .45), g.mul(g.step(a, .26, .36), g.step(a, .84, .74))); col = g.ramp(n, [(.3, '#c5301d'), (.7, '#dd5636')]); col = g.mix(gel, col, g.ramp(n, [(.3, '#a51c0c'), (.7, '#c9421a')]))
    sd = g.mul(gel, g.step(g.vor(2.3, vec=g.vec((1, 1, .01))), .22, .14)); col = g.mix(sd, col, '#ecc777'); col = g.mix(g.step(a, .9, .97), col, '#a8160d'); return g.done(col, g.mixf(gel, .34, .12), g.add(g.mul(gel, -.7), g.add(g.mul(sd, .5), g.mul(n, .3))), .08)
def tomato(R, h, seed=0):
    m = disc(R, h, 48, 12, h * .4); m.b = m.v[:, 1].copy(); m.c = m.v[:, 0].copy(); t = np.arctan2(m.b, m.c); m.v[:, :2] *= (1 + .025 * np.sin(5 * t + seed) + .02 * np.sin(2 * t))[:, None]; return m
def shreds(p, rng, n, mat, name='frango', R=None):
    """frango desfiado: fiapos chatos e irregulares, quase na mesma direção dentro de cada montinho"""
    ms = []; R = R or p.R - p.crust - 1.6
    for hx, hy in scatter(int(n / 5.5), R, 1.3, rng):
        d = rng.uniform(0, 180); q = rng.integers(5, 9)
        for i in range(q):
            l = rng.uniform(1.2, 3.4); k = 9; t = np.linspace(-1, 1, k); c = rng.normal(0, .5); sd = int(rng.integers(999)); w = rng.uniform(.2, .37) * (1 - .8 * np.abs(t) ** 4) * (1 + .55 * n2(t * l, t * 0 + sd, 1.3, sd, 2))
            m = tube(np.stack([t * l / 2, c * t ** 2 * .5 + .12 * n2(t * l, t * 0 + sd, .9, sd + 1), .09 * n2(t * l, t * 0, 1.1, sd + 2)], 1), w, 6, rng.uniform(.4, .6)); m.bump(.05, 2.6, sd, 2); m = m.rot('x', rng.uniform(-35, 35)).rot('z', d + rng.normal(0, 24))
            x, y = hx + rng.normal(0, .55), hy + rng.normal(0, .55); f = min(1, (R + .7) / max(np.hypot(x, y), 1e-6)); x *= f; y *= f; z = p.height(m.v[:, 0] + x, m.v[:, 1] + y)[0]; m.v[:, 2] += z + .02 + .3 * i / q * rng.random(); ms.append(m.move(x, y).seed(rng.random()))
    return obj(name, join(ms), mat)
def mat_chicken():
    g = Mat('frango', .15, (1, .6, .4)); f = g.noise(1.1, 6, .7, g.vec((.5, 7, 7))); n = g.noise(.8, 4); col = g.ramp(g.add(g.mul(f, .6), g.mul(n, .4)), [(.3, '#eeb368'), (.46, '#fbdca6'), (.68, '#fff4da')]); col = g.mix(g.mul(g.mul(g.step(g.attr('rnd'), .5, 1), .7), g.step(n, .42, .62)), col, '#c0752f'); return g.done(col, .5, f, .1)
def mat_bacon():
    # a = posição na largura da tira (0..1), senão usa a coordenada local
    g = Mat('bacon', .1, (1, .4, .3)); n = g.noise(.9, 5, .6, dist=.4); w = g.add(g.attr('a'), g.mul(g.add(n, -.5), .3)); s = g.math('SINE', g.mul(w, 15)); fat = g.step(s, .15, .75); f = g.noise(3, 5, .65)
    col = g.mix(fat, g.ramp(f, [(.3, '#5f160b'), (.6, '#8f2a16'), (.85, '#a93c22')]), g.ramp(f, [(.3, '#cf8a52'), (.7, '#e8bd8a')])); burn = g.step(g.noise(.7, 4), .55, .7); col = g.mix(g.mul(burn, .6), col, '#371007'); return g.done(col, g.mixf(fat, .36, .24), g.add(g.mul(f, .5), g.mul(fat, .35)), .1)
def bits(p, rng, n, mat, name, sx=(.55, 1.), sy=(.5, .9), sz=(.3, .5), bump=.12, R=None, up=-.08, gap=.7):
    ms = []
    for x, y in scatter(n, (R or p.R - p.crust - 1), gap, rng):
        a, b, c = rng.uniform(*sx), rng.uniform(*sy), rng.uniform(*sz); m = box(a, b, c, (5, 5, 3), .14); m.a = (m.v[:, 1] / b + .5) * .5 + rng.random() * .5; m.bump(bump, 1.6, int(rng.integers(999))); m = m.rot('x', rng.uniform(-14, 14)).rot('y', rng.uniform(-14, 14)); ms.append(p.put(m, x, y, up, True, rng.uniform(0, 360)).seed(rng.random()))
    return obj(name, join(ms), mat)
def basil(p, rng, pts):
    ms = []
    for x, y in pts: k = rng.uniform(.8, 1.15); m = leaf(4 * k, 2.5 * k, .35, int(rng.integers(99))).rot('x', rng.uniform(-6, 6)).rot('z', rng.uniform(0, 360)); z = p.height(m.v[:, 0] + x, m.v[:, 1] + y)[0]; m.v[:, 2] += .55 * z + .45 * z.mean() + .46; ms.append(m.move(x, y).seed(rng.random()))
    return obj('manjericao', join(ms), mat_leaf())

def calabresa():
    rng = np.random.default_rng(3); p = Pizza(seed=3, hole=.42); sp = Spots(rng); pts = sp.take(30, p.R - p.crust - 1.8, 1.55, .12); p.lift = [(x, y, 2, .1) for x, y in pts]
    ol = Spots(rng); ol.p = [(x, y, 1.6) for x, y in pts]; o = p.build(mat_cheese()); o += [slices(p, rng, pts, 1.75, .42, mat_salame('calabresa'), 'calabresa'), rings(p, rng, 13), oregano(p, rng)]; return o
def pepperoni():
    rng = np.random.default_rng(8); p = Pizza(seed=8, hole=.45); pts = Spots(rng).take(44, p.R - p.crust - 1.5, 1.32, .08); p.lift = [(x, y, 1.6, .12) for x, y in pts]
    return p.build(mat_cheese()) + [slices(p, rng, pts, 1.6, .24, mat_salame('pepperoni'), 'pepperoni', cup=.17), oregano(p, rng, 120)]
def margherita(R=17.5, k=1., seed=5, crust=2.5):
    rng = np.random.default_rng(seed); p = Pizza(R, seed=seed, hole=1.05, crust=crust, puff=1.1); sp = Spots(rng); q = sp.take(int(17 * k), R - crust - 2.7, 1.9, .3); b = Spots(rng).take(int(8 * k), R - crust - 2, 2.2, .8)
    return p.build(mat_cheese()) + [melt(p, rng, q, 2.15, .36, mat_milk(), 'mussarela', .2), basil(p, rng, b), oregano(p, rng, 50)]
def broto(): return margherita(12.5, .5, 12, 2.1)
def mussarela():
    rng = np.random.default_rng(21); p = Pizza(seed=21, hole=.3); sp = Spots(rng); pts = sp.take(10, p.R - p.crust - 2.8, 2.6, .5); ol = sp.take(16, p.R - p.crust - 1.2, .9, .3); ms = [p.put(tomato(2.75 * rng.uniform(.92, 1.06), .42, i), x, y, -.12, True, rng.uniform(0, 360)).seed(rng.random()) for i, (x, y) in enumerate(pts)]
    return p.build(mat_cheese()) + [obj('tomate', join(ms), mat_tomato()), olives_at(p, rng, ol), oregano(p, rng, 420)]
def olives_at(p, rng, pts, black=True, k=1.15):
    ms = []
    for x, y in pts:
        def fn(U, V): a = U * 2 * np.pi; b = V * 2 * np.pi; rr = .58 + .27 * np.cos(b); return rr * np.cos(a), rr * np.sin(a), .24 * np.sin(b) + .2
        m = grid(fn, 26, 13, True); q = np.hypot(m.v[:, 0], m.v[:, 1]); m.a = smooth(.42, .3, np.abs(q - .4)) * (q < .62); m.a = smooth(.6, .4, q); m.a = 1 - m.a; ms.append(p.put(m.scale(k * rng.uniform(.88, 1.1)), x, y, -.05).seed(rng.random()))
    return obj('azeitona', join(ms), mat_olive_in(black))
def mat_olive_in(black):
    g = Mat('azeitona2', .05); n = g.noise(2, 4); c = [(.3, '#17101a'), (.7, '#372a3c')] if black else [(.3, '#5d6420'), (.7, '#8c9238')]; return g.done(g.mix(g.attr('a'), '#6b574b' if black else '#b5b266', g.ramp(n, c)), .2, n, .04)
def quatro():
    rng = np.random.default_rng(31); p = Pizza(seed=31, hole=.12); sp = Spots(rng); cat = sp.take(11, p.R - p.crust - 2, 1.7, .4); gor = scatter(80, p.R - p.crust - .8, .9, rng); g = Mat('gorgonzola', .1); n = g.noise(1.5, 4); bl = g.step(g.noise(1.7, 5, .7, dist=1), .47, .55); m = g.done(g.mix(bl, g.ramp(n, [(.3, '#f0e4bd'), (.7, '#fbf5e1')]), g.ramp(n, [(.3, '#27454f'), (.7, '#5b8288')])), .45, n, .1)
    return p.build(mat_cheese('quatro')) + [melt(p, rng, cat, 1.8, .55, mat_milk('catupiry', '#fdf7e6', .3), 'catupiry', .14), bits(p, rng, 95, m, 'gorgonzola', (.7, 1.5), (.6, 1.2), (.25, .45), .26), oregano(p, rng, 90)]
def catupiry_dots(p, rng, n=26):
    pts = Spots(rng).take(n, p.R - p.crust - 1.4, 1.25, .5); ms = []
    for x, y in pts:
        # bico de confeitar: gota com voltas
        def fn(U, V): t = U * 2 * np.pi; r = 1.3 * (1 - V) ** .62 * (1 + .1 * np.cos(6 * t + 5 * V)); return r * np.cos(t), r * np.sin(t), 1.0 * V ** .85 + .07 * np.sin(V * 17) * (1 - V)
        m = grid(fn, 40, 22, True).bump(.1, 1.1, int(rng.integers(999))).scale(rng.uniform(.85, 1.15)); m.v[:, 2] *= .85; ms.append(p.put(m, x, y, -.1, True, rng.uniform(0, 360)).seed(rng.random()))
    return obj('catupiry', join(ms), mat_milk('catupiry', '#fdf8ea', .35))
def frango_catupiry():
    rng = np.random.default_rng(41); p = Pizza(seed=41, hole=.25); return p.build(mat_cheese()) + [shreds(p, rng, 420, mat_chicken()), catupiry_dots(p, rng), oregano(p, rng, 200)]
def frango_bacon():
    rng = np.random.default_rng(43); p = Pizza(seed=43, hole=.3); return p.build(mat_cheese()) + [shreds(p, rng, 330, mat_chicken()), bits(p, rng, 120, mat_bacon(), 'bacon', up=.12), oregano(p, rng, 160)]
def bacon_cheddar():
    rng = np.random.default_rng(47); p = Pizza(seed=47, hole=.2); R = p.R - p.crust - .7; ms = []; ys = np.arange(-R + 1, R, 2.5)
    for i, y in enumerate(ys):
        h = math.sqrt(max(R * R - y * y, .5)); x = np.linspace(-h, h, max(20, int(h * 9))); yy = y + .8 * np.sin(x * 1.0 + i) + .25 * n2(x, x * 0 + i, .8, 4); m = tube(np.stack([x, yy, 0 * x], 1), .34 * (1 + .3 * n2(x, x * 0 + i, .9, 9, 2)), 10, .62); k = p.height(m.v[:, 0], m.v[:, 1])[0]; m.v[:, 2] += k + .1; ms.append(m.seed(rng.random()))
    g = Mat('cheddar', .15, (1, .5, .2)); n = g.noise(1.2, 4); ch = g.done(g.ramp(n, [(.3, '#e07a0e'), (.7, '#f5a324')]), .2, n, .05)
    return p.build(mat_cheese()) + [bits(p, rng, 190, mat_bacon(), 'bacon', gap=.95), obj('cheddar', join(ms).rot('z', 24), ch)]
def mat_egg():
    g = Mat('ovo', .25, (1, .8, .5)); a = g.attr('a'); n = g.noise(2, 4); return g.done(g.mix(g.step(g.add(a, g.mul(g.add(n, -.5), .05)), .5, .54), g.ramp(n, [(.3, '#eba62a'), (.7, '#f7c955')]), g.ramp(n, [(.3, '#f4efe2'), (.7, '#fffdf6')])), g.mixf(g.step(a, .5, .54), .6, .3), n, .04)
def portuguesa():
    rng = np.random.default_rng(53); p = Pizza(seed=53, hole=.28); sp = Spots(rng); eg = sp.take(9, p.R - p.crust - 2.2, 2.0, .5); ol = sp.take(14, p.R - p.crust - 1.1, .85, .2); ms = []
    for i, (x, y) in enumerate(eg): m = disc(2.05 * rng.uniform(.9, 1.08), .42, 44, 14, .14); m.v[:, 1] *= 1.12; q = m.a; m.v[:, 2] += .1 * smooth(.5, .3, q) * (m.v[:, 2] > .2); ms.append(p.put(m, x, y, -.02, True, rng.uniform(0, 360)).seed(rng.random()))
    g = Mat('presunto', .2, (1, .5, .4)); n = g.noise(1.2, 5); ham = g.done(g.ramp(n, [(.3, '#d0776f'), (.6, '#e39c90'), (.8, '#efbbad')]), .35, n, .06); pe = Mat('ervilha', .15, (.5, 1, .2)); n = pe.noise(1.5, 3); pea = pe.done(pe.ramp(n, [(.3, '#4f7d1c'), (.7, '#86b13c')]), .3, pe.noise(3, 3), .03)
    peas = [p.put(ball(.36 * rng.uniform(.9, 1.1), 14, 10).move(0, 0, .26), x, y, -.05, False).seed(rng.random()) for x, y in scatter(70, p.R - p.crust - .8, 1, rng)]
    return p.build(mat_cheese()) + [bits(p, rng, 120, ham, 'presunto', (1.1, 1.9), (.4, .7), (.16, .26), .08, up=0), obj('ovo', join(ms), mat_egg()), obj('ervilha', join(peas), pea), olives_at(p, rng, ol), rings(p, rng, 13), oregano(p, rng, 160)]
def brigadeiro():
    rng = np.random.default_rng(59); p = Pizza(seed=59, hole=0); g = Mat('ganache', .05); n = g.noise(.7, 5, .6, dist=.5); choc = g.done(g.ramp(n, [(.3, '#35160b'), (.6, '#54260f'), (.8, '#6b3416')]), g.mixf(g.step(n, .4, .6), .3, .16), n, .2); from base import mat_simple
    spk = mat_simple('granulado', [(.3, '#1f0c06'), (.7, '#47200f')], .28); ms = []
    def stick(rr=.075, l=.42): return box(l * rng.uniform(.75, 1.2), rr * 2, rr * 2, (2, 2, 2), rr * .9).move(0, 0, -rr)
    for x, y in scatter(950, p.R - p.crust - .3, .12, rng): ms.append(p.put(stick().rot('y', rng.uniform(-22, 22)), x, y, .08, False, rng.uniform(0, 360)).seed(rng.random()))
    bs = []; pts = [(9.3 * math.cos(t), 9.3 * math.sin(t)) for t in np.arange(8) * math.pi / 4 + .39] + [(3.2 * math.cos(t), 3.2 * math.sin(t)) for t in np.arange(3) * 2.094]
    for x, y in pts:
        z = float(p.height(np.array([x]), np.array([y]))[0][0]); bs.append(ball(1.3, 26, 18).bump(.05, 1, 3).move(x, y, z + 1.05).seed(rng.random()))
        for _ in range(115):
            v = rng.normal(size=3); v[2] = abs(v[2]) * 1.0 - .35; v /= np.linalg.norm(v); m = stick(.08, .4).rot('z', rng.uniform(0, 360)); a = np.cross([0, 0, 1], v); c = v[2]; K = np.array([[0, -a[2], a[1]], [a[2], 0, -a[0]], [-a[1], a[0], 0]]); m.v = m.v @ (np.eye(3) + K + K @ K / (1 + c + 1e-6)).T + v * 1.32; ms.append(m.move(x, y, z + 1.05).seed(rng.random()))
    return p.build(choc) + [obj('bolinhas', join(bs), choc), obj('granulado', join(ms), spk)]
