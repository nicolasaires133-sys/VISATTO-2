from base import *
from pratos_pizza import mat_tomato, tomato, mat_bacon, mat_chicken

def mat_bun():
    # a = altura relativa, b = 1 na parte cortada
    g = Mat('pao', .08, (1, .6, .3)); n = g.noise(.5, 5, .6); f = g.noise(3.5, 6, .7); x = g.add(g.add(g.mul(g.attr('a'), .55), g.mul(n, .4)), g.mul(f, .1)); col = g.ramp(x, [(.18, '#e9c27c'), (.36, '#d3933f'), (.58, '#b0661f'), (.82, '#7f3f10')])
    cr = g.ramp(g.noise(3, 6, .7), [(.3, '#d9a765'), (.6, '#f0d6a4')]); col = g.mix(g.attr('b'), col, cr); sp = g.step(g.vor(1.6, vec=g.vec(warp=.4)), .12, .05); col = g.mix(g.mul(sp, .25), col, '#7a3c10')
    return g.done(col, g.mixf(g.attr('b'), g.mixf(g.step(n, .35, .65), .36, .24), .9), g.add(g.mul(f, .35), g.mul(g.noise(12, 2), .08)), .05)
def bun_top(z, sesame=True, seed=2, R=5.5):
    k = R / 5.5; m = lathe([(4.7 * k, .12), (5.15 * k, .05), (5.45 * k, .55), (5.5 * k, 1.25), (5.25 * k, 2.1), (4.6 * k, 2.95), (3.5 * k, 3.65), (2 * k, 4.1), (.02, 4.22)], 110, 7, False); m.a = np.clip(m.v[:, 2] / 4.2, 0, 1); m.bump(.16, .28, seed, 3)
    m.v[:, 0] *= 1.015; under = disc(4.95 * k, .3, 60, 8, .1); under.b[:] = 1; under.bump(.05, 1.4, 4); o = [obj('pao', join([m, under]).move(0, 0, z), mat_bun())]
    if sesame:
        rng = np.random.default_rng(seed); N = normals(m); idx = np.where((m.v[:, 2] > 1.7))[0]; pk = []; ms = []
        for i in rng.permutation(idx):
            q = m.v[i]
            if len(pk) > 150: break
            if all(np.linalg.norm(q - a) > .5 for a in pk):
                pk.append(q); s = ball(1, 12, 8).scale(.2, .125, .07); s.v[:, 1] *= 1 - .45 * s.v[:, 0] / .2; s.rot('z', rng.uniform(0, 360)); v = N[i]; v = v if v[2] > 0 else -v; a = np.cross([0, 0, 1], v); K = np.array([[0, -a[2], a[1]], [a[2], 0, -a[0]], [-a[1], a[0], 0]]); s.v = s.v @ (np.eye(3) + K + K @ K / (1 + v[2])).T + q + v * .035; ms.append(s.seed(rng.random()))
        o.append(obj('gergelim', join(ms).move(0, 0, z), mat_simple('gergelim', [(.3, '#ecd9a8'), (.7, '#fbf2d8')], .45, 3, .01)))
    return o
def bun_bottom(z, R=5.5):
    k = R / 5.5; m = lathe([(4.6 * k, 0), (5.1 * k, .05), (5.45 * k, .5), (5.45 * k, 1.05), (5.2 * k, 1.45), (4.8 * k, 1.5)], 110, 7, False); m.a = np.clip(.15 + .3 * m.v[:, 2] / 1.5, 0, 1); m.bump(.1, .3, 7, 3); t = disc(4.95 * k, .2, 60, 8, .08).move(0, 0, 1.36); t.b[:] = 1; b = disc(4.7 * k, .1, 60, 6, .03).move(0, 0, .01); b.a[:] = .8; return obj('pao_base', join([m, t, b]).move(0, 0, z), mat_bun())
def patty(z, R=5.55, h=1.55, seed=1):
    m = disc(R, h, 150, 20, .55); t = np.arctan2(m.v[:, 1], m.v[:, 0]); m.v[:, :2] *= (1 + .03 * np.sin(3 * t + seed) + .025 * n2(np.cos(t) * 5, np.sin(t) * 5, 1, seed, 2))[:, None]; m.bump(.2, 1.0, seed, 2); m.bump(.12, 2.6, seed + 3, 2)
    g = Mat('carne', .03); w = g.vec(warp=.4, wscale=2); v = g.vor(1.7, vec=w); n = g.noise(1.2, 6, .7); col = g.ramp(g.add(g.mul(n, .7), g.mul(v, .3)), [(.3, '#2b140b'), (.5, '#4d2614'), (.7, '#6f3b20'), (.88, '#8a5130')]); ch = g.step(g.noise(.6, 4), .54, .68); col = g.mix(g.mul(ch, .7), col, '#1d0d07')
    return obj('carne', m.move(0, 0, z), g.done(col, g.mixf(g.step(g.noise(.9, 3), .42, .6), .55, .24), g.add(g.mul(v, -.5), g.mul(n, .7)), .16))
def drape(z, side, R=5.6, th=.22, rot=0, seed=0, n=64, hang=1., wav=.12, corner=.4):
    """fatia quadrada (ou redonda) que derrete por cima da carne"""
    def fn(U, V):
        x, y = (U - .5) * side, (V - .5) * side; k = np.hypot(x, y); t = np.arctan2(y, x); Rt = R * (1 + .02 * np.sin(3 * t + seed)); s = np.maximum(k - Rt, 0); c = 1.0; arc = np.clip(s / c, 0, np.pi / 2 * hang); r = np.where(s > 0, Rt + c * np.sin(arc) * .55 + .05, k); d = np.where(s > 0, c * (1 - np.cos(arc)) * .75 + np.maximum(s - c * np.pi / 2 * hang, 0), 0)
        q = np.where(k > 0, r / np.maximum(k, 1e-6), 1); zz = z + th - d + wav * n2(x, y, .5, seed, 2) * (1 + s); return x * q, y * q, zz
    return sheet(fn, n, n, th).rot('z', rot)
def mat_slice(name='cheddar', a='#e8951c', b='#f7bb45'):
    g = Mat(name, .2, (1, .6, .2)); n = g.noise(.7, 4); return g.done(g.ramp(n, [(.3, a), (.7, b)]), g.mixf(g.step(n, .4, .6), .36, .22), g.noise(1.4, 3), .06)
def lettuce(z, R=6.5, seed=1, amp=.62):
    def fn(U, V):
        t = U * 2 * np.pi; r = 1.5 + (R - 1.5) * V * (1 + .06 * np.sin(5 * t + seed)); g = V ** 3; w = amp * g * (np.sin(17 * t + 2 * np.sin(3 * t + seed)) * .65 + .5 * np.sin(31 * t + seed + 3 * V) * V); r = r + .22 * g * np.cos(23 * t + seed); return r * np.cos(t), r * np.sin(t), z + .25 + w - .55 * g + .12 * n2(r * np.cos(t), r * np.sin(t), .9, seed, 2)
    m = grid(fn, 420, 26, True).flip(); V = np.tile(np.arange(26) / 25, 420); U = np.repeat(np.arange(420) / 420, 26); m.a = V; m.b = U; n = len(m.v); N = normals(m); b = m.copy(); b.v = b.v - N * .07; b.f = [x[::-1] for x in b.f]; j = join([m, b])
    j.f += [(i * 26 + 25, i * 26 + 25 + n, ((i + 1) % 420) * 26 + 25 + n, ((i + 1) % 420) * 26 + 25) for i in range(420)]
    g = Mat('alface', .25, (.5, 1, .3)); x = g.noise(.8, 5); a = g.attr('a'); col = g.ramp(g.add(g.mul(a, .75), g.mul(x, .35)), [(.2, '#e3ebb4'), (.55, '#a9ca5c'), (.8, '#6ea233'), (1, '#4a8022')]); u = g.mul(g.attr('b'), 150); v = g.step(g.math('SINE', g.add(u, g.mul(g.noise(.9, 4), 9))), .82, 1); v2 = g.step(g.vor(1.5, 'DISTANCE_TO_EDGE', g.vec(warp=.4)), .07, .01); vv = g.math('MAXIMUM', g.mul(v, .6), g.mul(v2, .7)); col = g.mix(g.mul(vv, .55), col, '#dfe9a8')
    return obj('alface', j, g.done(col, .32, g.add(g.mul(vv, -.6), g.mul(x, .5)), .09))
def bacon(z, seed=0, L=13.5, W=2.7, rot=0, y=0, amp=.32, R=5.4):
    def fn(U, V):
        x = (U - .5) * L; w = (V - .5) * W * (1 + .1 * np.sin(x * .9 + seed)); zz = z + .15 + amp * np.sin(x * 1.25 + seed) * (1 + .3 * np.sin(V * 3)) + .12 * n2(x, w, .8, seed, 2); o = np.maximum(np.abs(x) - R, 0); zz = zz - .32 * o ** 1.6; return x, w + y + .25 * np.sin(x * .55 + seed), zz
    m = sheet(fn, 90, 16, .2); V = np.tile(np.arange(16) / 15, 90); m.a = np.tile(V, 2); return m.rot('z', rot).seed(seed * .13)
def fried_egg(z, seed=3, R=5.7):
    nr, nt = 46, 150; rf = wob(R, .13, seed, 1.7)
    def fn(U, V):
        t = U * 2 * np.pi; r = rf(t) * V; x, y = r * np.cos(t), r * np.sin(t); d = np.hypot(x - .3, y + .2); yk = np.clip(1 - (d / 2.0) ** 2, 0, 1) ** .5; h = .34 * np.sqrt(np.clip(1 - V ** 8, 0, 1)) + .3 * np.exp(-(d / 2.7) ** 4) + 1.0 * yk; o = np.maximum(np.hypot(x, y) - 5.1, 0); return x, y, z + h + .09 * n2(x, y, .9, seed, 3) * (yk == 0) - .5 * o ** 1.3
    m = grid(fn, nt, nr, True).flip(); d = np.hypot(m.v[:, 0] - .3, m.v[:, 1] + .2); m.a = np.tile(np.arange(nr) / (nr - 1), nt); m.b = smooth(2.1, 1.93, d); g = Mat('ovo_frito', .25, (1, .8, .5)); n = g.noise(1.3, 5); w = g.ramp(n, [(.3, '#fbf6e8'), (.7, '#fffef9')]); br = g.step(g.add(g.attr('a'), g.mul(g.add(n, -.5), .22)), .92, 1.03); w = g.mix(g.mul(br, .8), w, g.ramp(g.noise(3, 4), [(.3, '#8a4a16'), (.7, '#cf9447')])); y = g.ramp(g.noise(.7, 3), [(.3, '#f09a12'), (.7, '#fbbd2c')]); return obj('ovo', m, g.done(g.mix(g.attr('b'), w, y), g.mixf(g.attr('b'), .3, .14), g.mul(n, g.math('SUBTRACT', 1., g.attr('b'))), .07))
def mayo(z, seed=5, R=5.2, c=('#f5ecca', '#fdf8e4')):
    m = blob(wob(R, .14, seed, 2.5), .4, z, 20, 120, seed, .1); o = np.maximum(np.hypot(m.v[:, 0], m.v[:, 1]) - 5.1, 0); m.v[:, 2] -= o * .9; return obj('molho', m, mat_simple('maionese', [(.3, c[0]), (.7, c[1])], .2, 1, .03, .15))
def tray(R=8.6): return dens(board(R, 1.3), .55)
def burger(kind):
    B = 1.3; o = [tray(), bun_bottom(B)]; z = B + 1.5
    if kind in ('salada', 'tudo'): o += [lettuce(z - .1, 6.6, 3)]; z += .4; o.append(obj('tomate', join([tomato(3.0, .55, i).rot('z', 40 * i).move(2.55 * math.cos(a), 2.55 * math.sin(a), z + .06 * i).seed(i * .3) for i, a in enumerate((-1.2, .9, 3.0))]), mat_tomato())); z += .55
    o.append(patty(z)); z += 1.55; ch = [drape(z - .05, 10.6, rot=20, seed=2)]
    if kind in ('burger', 'tudo'): ch.append(drape(z + .14, 10.4, rot=62, seed=5))
    o.append(obj('queijo', join([m.seed(.2 * i) for i, m in enumerate(ch)]), mat_slice())); z += .3 + .1 * len(ch)
    if kind == 'tudo':
        g = Mat('presunto', .2, (1, .5, .4)); n = g.noise(1.0, 5); o.append(obj('presunto', drape(z - .05, 11.2, th=.16, rot=5, seed=9, wav=.3), g.done(g.ramp(n, [(.3, '#d47f76'), (.7, '#edb1a2')]), .34, n, .05))); z += .25
    if kind in ('bacon', 'tudo'): o.append(obj('bacon', join([bacon(z + .1, 1, y=-2.0, rot=8), bacon(z + .16, 4, y=1.3, rot=-9)] + ([bacon(z + .5, 7, y=0, rot=75)] if kind == 'bacon' else [])), mat_bacon())); z += .75
    if kind in ('egg', 'tudo'): o.append(fried_egg(z)); z += .85
    if kind == 'salada': o.append(mayo(z - .05)); z += .3
    o += bun_top(z - .1); return o
def x_burger(): return burger('burger')
def x_salada(): return burger('salada')
def x_egg(): return burger('egg')
def x_bacon(): return burger('bacon')
def x_tudo(): return burger('tudo')

def lasanha():
    z = .55; X, Y = 10.5, 8; o = [plate(13.5)]; rng = np.random.default_rng(4); past, rag, bec = [], [], []
    for i in range(5):
        m = box(X + rng.uniform(-.2, .2), Y + rng.uniform(-.2, .2), .26, (40, 30, 2), .1); m.v[:, 2] += .1 * n2(m.v[:, 0], m.v[:, 1], .45, i, 2); past.append(m.move(rng.uniform(-.12, .12), rng.uniform(-.12, .12), z).seed(i * .2)); z += .24
        if i < 4:
            r = box(X + .25, Y + .25, .85, (64, 50, 6), .3); r.bump(.24, 1.1, i, 2); r.bump(.14, 2.6, i + 9, 2); rag.append(r.move(0, 0, z - .06).seed(i * .3)); z += .62; b = box(X + .1, Y + .1, .3, (60, 46, 3), .13); t = np.arctan2(b.v[:, 1], b.v[:, 0]); b.v[:, 2] -= (b.v[:, 2] < .16) * .3 * np.clip(n2(np.cos(t) * 5, np.sin(t) * 5, 1, i, 2), 0, 1); b.bump(.09, 1, i); bec.append(b.move(0, 0, z).seed(i * .7)); z += .2
    g = Mat('massa_fresca', .15, (1, .7, .4)); n = g.noise(1, 4); o.append(obj('massas', join(past), g.done(g.ramp(n, [(.3, '#e2b45c'), (.7, '#f3d58c')]), .38, n, .04)))
    g = Mat('ragu', .06, (1, .3, .2)); v = g.vor(2.0, vec=g.vec(warp=.5)); n = g.noise(1.6, 6, .7); o.append(obj('ragu', join(rag), g.done(g.ramp(g.add(g.mul(n, .75), g.mul(v, .3)), [(.3, '#4a1409'), (.5, '#8a2611'), (.68, '#a93a18'), (.85, '#7b3f22')]), g.mixf(g.step(n, .4, .6), .5, .24), g.add(g.mul(v, -.5), n), .15))); o.append(obj('bechamel', join(bec), mat_simple('bechamel', [(.3, '#f3e3b8'), (.7, '#fdf5dc')], .3, 1.2, .06, .15)))
    c = coat(rect(X + .3, Y + .3), z, drips(.35, 1.6, 4, 3), .42, seed=2, nt=280, nv=60, rough=.32, dome=.15); c.b = smooth(.1, .5, c.a) * .5 + .2; from pratos_pizza import mat_cheese; c.a[:] = .12; o.append(obj('gratinado', c, mat_cheese('mussarela')))
    pool = blob(wob(6.9, .2, 7, 1.9), .3, .52, 30, 170, 3, .22); pool.v[:, 0] *= 1.08; g = Mat('molho', .08, (1, .2, .1)); n = g.noise(1.4, 6, .65); o.append(obj('molho', pool, g.done(g.ramp(n, [(.3, '#7d1a0a'), (.6, '#b0300f'), (.8, '#c9481c')]), .24, n, .1)))
    lv = join([leaf(3.6, 2.2, .4, 1).rot('z', 30).move(.5, .3, z + .75), leaf(2.8, 1.8, .4, 5).rot('z', -70).move(-.7, -.2, z + .8)]); return o + [obj('manjericao', lv, mat_leaf())]
def shawarma():
    o = [plate(13)]; rng = np.random.default_rng(6); parts = []; fills = {k: [] for k in ('frango', 'alface', 'tomate', 'cebola', 'pepino')}
    def roll(L, R, cut):
        # pão enrolado; a ponta da frente (y negativo) é cortada na diagonal
        def fn(U, V): t = U * 2 * np.pi; y = -L / 2 + V * L + (1 - V) ** 2 * cut * np.sin(t); e = np.clip((V - .9) / .1, 0, 1); r = R * (1 + .04 * np.sin(2 * t + 3 * V) + .035 * n2(np.cos(t) * 2, V * 9, 1, 3, 3)) * np.sqrt(1 - e ** 2 * .96); return r * np.cos(t), y, R * .86 + r * .86 * np.sin(t)
        m = grid(fn, 90, 80, True, False).flip(); inn = grid(lambda U, V: (lambda a: (a[0] * .93, a[1] + .02, R * .86 + (a[2] - R * .86) * .93))(fn(U, V * .25)), 90, 12, True); lip = []
        for i in range(90): a, b = i * 80, ((i + 1) % 90) * 80; c, d = len(m.v) + i * 12, len(m.v) + ((i + 1) % 90) * 12; lip.append((a, b, d, c))
        j = join([m, inn]); j.f += lip; return j
    for k, (x, rz, L) in enumerate(((-2.7, 14, 11.5), (3.0, -10, 10.5))):
        R = 2.65; r = roll(L, R, 1.1).rot('z', rz).move(x, .4, .55); parts.append(r.seed(k * .4))
        for i in range(120):
            q = math.sqrt(rng.random()) * R * .8; t = rng.uniform(0, 6.28); px, pz = q * math.cos(t), R * .86 + q * .86 * math.sin(t); y = -L / 2 + 1.0 * math.sin(t) * q / R + rng.uniform(-.1, .8); kind = rng.choice(['frango'] * 9 + ['alface'] * 4 + ['tomate'] * 3 + ['cebola'] * 2 + ['pepino'] * 3)
            if kind == 'frango': m = box(rng.uniform(.8, 1.5), rng.uniform(.9, 1.6), rng.uniform(.4, .7), (7, 8, 4), .2).bump(.18, 1.4, i, 3)
            elif kind == 'tomate': m = box(.8, .9, .7, (5, 5, 5), .15).bump(.08, 1.4, i)
            elif kind == 'pepino': m = disc(.75, .28, 24, 6, .08); 
            elif kind == 'cebola': tt = np.linspace(0, 3.4, 22); m = tube(np.stack([.8 * np.cos(tt), .8 * np.sin(tt), 0 * tt], 1), .1, 8, 1.8); m.a[:] = .6
            else: m = sheet(lambda U, V: ((U - .5) * 1.8, (V - .5) * 1.3, .2 * np.sin(U * 13 + i) * V + .15 * np.sin(V * 9)), 22, 10, .05); m.a = .3 + .7 * rng.random() + 0 * m.a
            fills[kind].append(m.rot('x', rng.uniform(0, 180)).rot('y', rng.uniform(-60, 60)).move(px, y, pz).rot('z', rz).move(x, .4, .55).seed(rng.random()))
    g = Mat('pao_sirio', .1, (1, .7, .4)); n = g.noise(.7, 5, .6); f = g.noise(3, 5, .7); sp = g.mul(g.step(g.vor(.75, 'SMOOTH_F1', g.vec(warp=.7, wscale=1)), .38, .15), g.step(n, .4, .58)); col = g.ramp(g.add(g.mul(n, .7), g.mul(f, .3)), [(.3, '#ecd3a2'), (.7, '#f7e9c9')]); col = g.mix(g.mul(sp, .85), col, g.ramp(f, [(.3, '#6b3511'), (.7, '#b4702c')])); o.append(obj('pao', join(parts), g.done(col, .75, g.add(g.mul(n, .5), g.mul(f, .4)), .1)))
    cx = Mat('pepino', .2, (.6, 1, .4)); a = cx.attr('a'); n = cx.noise(2, 3); pep = cx.done(cx.mix(cx.step(a, .86, .93), cx.ramp(cx.add(a, cx.mul(n, .2)), [(.2, '#dfe8b4'), (.8, '#c3d98a')]), '#2f5a1e'), .25, n, .03); al = mat_leaf('#6f9f35', '#b7d468')
    M_ = {'frango': mat_chicken(), 'alface': al, 'tomate': mat_simple('tomate_cubo', [(.3, '#b3200f'), (.7, '#dc4a2e')], .22, 1.5, .05, .1), 'cebola': mat_onion(), 'pepino': pep}
    return o + [obj(k, join(v), M_[k]) for k, v in fills.items() if v]
