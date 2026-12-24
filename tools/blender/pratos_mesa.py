"""Massas, entradas, pratos brasileiros e japonesa."""
from pecas import *
from pratos_lanche import fried_egg, patty

def mat_sauce(a='#8d1d0a', b='#c8401a', rough=.22, bump=.16): g = Mat('molho', .1, (1, .25, .1)); n = g.noise(1.5, 7, .7); v = g.vor(1.6, vec=g.vec(warp=.5)); return g.done(g.ramp(g.add(g.mul(n, .75), g.mul(v, .25)), [(.28, a), (.55, b), (.8, '#dc6430')]), rough, g.add(n, g.mul(v, -.4)), bump)
def grow(o, k, z=.55):
    """aumenta a comida sem mexer na louça"""
    for x in o:
        if x.name in ('louca', 'prato', 'tabua'): continue
        x.scale = [q * k for q in x.scale]; x.location = [x.location[0] * k, x.location[1] * k, z + (x.location[2] - z) * k if x.location[2] else z * (1 - k)]
    return o
def basil(pts, z, seed=0, L=3.4): return obj('manjericao', join([leaf(L * k, L * .6 * k, .45, seed + i).rot('x', 10).rot('z', a).move(x, y, z + dz) for i, (x, y, dz, a, k) in enumerate(pts)]), mat_leaf())
def espaguete():
    rng = R3(4); o = [plate(12.4, 2.4)]; core, H = dome(6.3, 6.0, 3.6, 2, .62); ms = [core.scale(.95, .95, .9).move(0, 0, .5)]; ms[0].a[:] = .8
    for i in range(96):
        t = np.linspace(0, 1, 84); a0 = rng.uniform(0, 6.28); d = 1 if rng.random() < .8 else -1; r0 = rng.uniform(.3, 6.2); r1 = np.clip(r0 + rng.uniform(-3, 3), .3, 6.5); turns = rng.uniform(.5, 1.25); an = a0 + d * turns * 2 * np.pi * t; r = r0 + (r1 - r0) * t + .55 * np.sin(t * rng.uniform(5, 11) + a0); x, y = r * np.cos(an), r * np.sin(an) * .96
        z = H(x * .96, y * .96) + .55 + rng.uniform(.0, .42) + .16 * np.sin(t * 13 + i); out = np.maximum(np.hypot(x, y) - 6.0, 0); z = np.maximum(z - out * .3, .68); ms.append(tube(np.stack([x, y, z], 1), .125, 6).seed(rng.random()))
    g = Mat('espaguete', .2, (1, .7, .3)); n = g.noise(.5, 4); s = g.step(g.noise(.42, 5, .6), .5, .62); col = g.ramp(g.add(g.mul(n, .6), g.mul(g.attr('rnd'), .35)), [(.25, '#e3b258'), (.7, '#f4d48a')]); o.append(obj('espaguete', join(ms), g.done(g.mix(g.mul(s, .55), col, '#d2622a'), .26, n, .02)))
    sc, S = dome(4.6, 4.3, 1.3, 7, .55, .3, .8, wv=.45); o.append(obj('pomodoro', sc.move(.1, -.1, 3.75), mat_sauce())); ch = [box(*rng.uniform(.6, 1.1, 2), .55, (6, 6, 4), .2).bump(.12, 1.3, i, 2) for i in range(16)]; o.append(obj('tomate', join([m.rot('z', rng.uniform(0, 360)).move(*(lambda r, t: (r * math.cos(t), r * math.sin(t), 4.5 - .05 * r * r + .2))(3.6 * math.sqrt(rng.random()), rng.uniform(0, 6.28))).seed(rng.random()) for m in ch]), mat_simple('tomate_cubo', [(.3, '#a91c0c'), (.7, '#dc452a')], .18, 1.5, .05, .1)))
    o.append(shavings(46, 4.4, 4.2, 1.0, rng, 4.45, (.3, 1.0))); o.append(basil([(.5, .5, .1, 30, 1), (-.7, .1, .15, 150, .85), (.2, -.9, .1, -80, .7)], 5.2)); return grow(o, 1.2)
def nhoque():
    rng = R3(6); o = [dens(obj('louca', lathe([(8.6, 0), (9.4, 0), (9.7, .5), (10.4, 2.4), (10.9, 4.0), (11.2, 4.5), (11.0, 4.75), (10.5, 4.4), (10.0, 2.6), (9.2, .9), (.02, .7)], 120, 3, False), mat_china('#e9e2d4')), .5)]
    base, H = dome(10.1, 10.1, 1.1, 3, .5, .22, .7); o.append(obj('molho', base.move(0, 0, 2.7), mat_sauce()))
    def gn(i): m = ball(1, 26, 20).scale(1.35, .88, .8); m.v[:, 2] += .05 * np.sin(m.v[:, 0] * 11) * (m.v[:, 2] > 0) * 1.2; m.a = .5 + .5 * m.v[:, 2] / .85; return m.bump(.05, 1.1, i, 2)
    g = Mat('nhoque', .25, (1, .8, .5)); n = g.noise(1, 5); s = g.mul(g.step(g.add(g.noise(.6, 5, .6), g.mul(g.add(g.attr('a'), -.5), -.3)), .44, .6), .85); col = g.ramp(g.add(g.mul(n, .7), g.mul(g.attr('rnd'), .3)), [(.3, '#efca82'), (.7, '#f8e2ae')]); o.append(obj('nhoque', join(pile(82, gn, 8.7, 8.7, 1.1, rng, 22, .5, 3.4, 2, 0, 1.55)), g.done(g.mix(s, col, g.ramp(n, [(.3, '#b8391a'), (.7, '#dc6a38')])), .3, n, .04)))
    from pratos_pizza import mat_cheese; ch = []
    for i, (x, y, r) in enumerate(((-3.4, 2.8, 3.4), (3.6, 2.2, 3.6), (.2, -3.8, 3.7), (-5.6, -2.6, 2.3), (5.6, -3.0, 2.2), (.4, 6.4, 2.2))): b = blob(wob(r, .3, i + 3, 2.2), .42, 4.55 - .02 * (x * x + y * y), 26, 110, i, .3); b.v[:, 2] += .28 * n2(b.v[:, 0], b.v[:, 1], .55, i) - .25 * b.a ** 3; b.b = .25 + .5 * smooth(.6, 1, b.a); b.a[:] = .08; b.rest = b.v.copy(); ch.append(b.move(x, y, 0))
    o.append(obj('gratinado', join(ch), mat_cheese('mussarela'))); o.append(basil([(.4, .2, .3, 20, 1.1), (-1.0, -.3, .35, 160, .95), (.3, -1.3, .3, -90, .8)], 5.0, 3)); return o
def penne(L=4.3, R=.52):
    def tb(r, inn=0): return lambda U, V: (r * np.cos(U * 2 * np.pi), (V - .5) * L + r * np.sin(U * 2 * np.pi) * .95, r * np.sin(U * 2 * np.pi))
    f = tb(R); a = grid(lambda U, V: tuple(q * (1 + .025 * np.sin(U * 2 * np.pi * 14)) if k != 1 else q for k, q in enumerate(f(U, V))), 42, 12, True); b = grid(tb(R * .72), 42, 12, True); b.f = [x[::-1] for x in b.f]; j = join([a, b]); N = 42 * 12; j.b = np.r_[np.zeros(N), np.ones(N)]
    for i in range(42):
        p, q = i * 12, ((i + 1) % 42) * 12; j.f += [(p, p + N, q + N, q)[::-1], (p + 11, p + 11 + N, q + 11 + N, q + 11)]
    return j
def penne_pesto():
    rng = R3(8); o = [plate(12.4, 2.4)]; core, H = dome(5.2, 5.0, 2.6, 3, .6); g = Mat('fundo', .1); n = g.noise(1.2, 5); o.append(obj('fundo', core.move(0, 0, .5), g.done(g.ramp(n, [(.3, '#8a8a36'), (.7, '#c9bb6a')]), .3, n, .1)))
    g = Mat('penne', .2, (1, .8, .3)); n = g.noise(.9, 5, .6); s = g.step(g.noise(1.3, 7, .7), .5, .62); f = g.step(g.vor(3.2, vec=g.vec(warp=.4)), .25, .1); col = g.ramp(g.add(g.mul(n, .6), g.mul(g.attr('rnd'), .35)), [(.25, '#dcc06a'), (.7, '#eedb98')]); col = g.mix(g.mul(g.step(g.noise(.8, 5), .36, .56), .7), col, '#a9b84a'); col = g.mix(g.mul(s, .5), col, '#86a336'); col = g.mix(g.mul(f, .55), col, '#4b7a20'); col = g.mix(g.mul(g.attr('b'), .5), col, '#a88a3c'); o.append(obj('penne', join(pile(92, lambda i: penne(rng.uniform(3.8, 4.6)), 6.3, 6.0, 3.0, rng, 20, .62, 1.0, 3)), g.done(col, .24, g.add(g.mul(s, .3), g.mul(f, .6)), .05)))
    tm = [cherry(1.0, i, .03).move(x, y, 3.9 - .06 * (x * x + y * y)).seed(i * .2) for i, (x, y) in enumerate(((-2.6, 1.8), (2.4, 2.6), (3.4, -1.4), (-.6, -3.2), (-4.4, -1.6), (.4, .6)))]; o.append(obj('tomatinho', join(tm), mat_cherry(.35)))
    nt = [ball(1, 12, 8).scale(.62, .3, .28).bump(.05, 2, i) for i in range(20)]; o.append(obj('castanha', join([m.rot('z', rng.uniform(0, 360)).move(*(lambda r, t: (r * math.cos(t), r * math.sin(t), 4.3 - .075 * r * r))(5 * math.sqrt(rng.random()), rng.uniform(0, 6.28))).seed(rng.random()) for m in nt]), mat_simple('castanha', [(.3, '#cf9d56'), (.7, '#efd096')], .5, 2, .05, .1))); o.append(basil([(.9, 1.3, .3, 30, 1), (-.4, .9, .35, 140, .9), (.6, -.4, .3, -80, .8)], 4.6, 2)); return grow(o, 1.16)
def mat_toast():
    # a = raio (casca na borda), b = topo
    g, w, p, n = crumb('torrada', [(.3, '#ecd098'), (.7, '#f8e8c0')], '#c79a58', .8, dens_=.5); f = g.noise(2.4, 6, .7); big = g.noise(.4, 4); t = g.step(g.add(g.mul(big, .7), g.mul(f, .3)), .42, .62); col = g.mix(g.mul(t, .75), w, g.ramp(f, [(.3, '#a55f20'), (.7, '#d69a4c')])); col = g.mix(g.step(g.attr('a'), .93, .97), col, g.ramp(f, [(.3, '#6b3412'), (.7, '#b06a2a')])); return g.done(col, .78, g.add(g.mul(p, -.8), g.mul(f, .5)), .18)
def toast(L=9.5, W=5.8, h=1.5, seed=0): m = disc(5, h, 120, 24, .28); m.v[:, :2] /= 5; a = m.a.copy(); t = np.arctan2(m.v[:, 1], m.v[:, 0]); m.v[:, 0] *= L / 2 * (1 + .03 * np.sin(3 * t + seed)); m.v[:, 1] *= W / 2 * (1 + .04 * np.sin(2 * t + seed)); m.rest = m.v.copy(); m.bump(.09, .9, seed, 3); m.a = a; return m
def bruschetta():
    rng = R3(2); b = box(31, 16, 1.4, (60, 34, 4), .3); o = [dens(obj('tabua', b, mat_wood()), .5)]; T, C, G, B = [], [], [], []
    for i, (x, rz) in enumerate(((-10.4, 74), (-3.6, 68), (3.4, 76), (10.3, 70))):
        T.append(toast(12, 6.2, 1.6, i).rot('z', rz).move(x, 0, 1.4).seed(i * .23)); q = pile(46, lambda k: box(*rng.uniform(.75, 1.15, 2), rng.uniform(.6, .9), (5, 5, 4), .16).bump(.07, 1.4, k, 2), 4.7, 2.0, 1.2, rng, 25, .5, 3.0, 2, .1, .55); C += [m.rot('z', rz).move(x, 0, 0) for m in q]
        for k in range(9): r, t = math.sqrt(rng.random()), rng.uniform(0, 6.28); m = leaf(1.7, .8, .3, k + i).rot('x', rng.uniform(-20, 30)).rot('z', rng.uniform(0, 360)).move(4.2 * r * math.cos(t), 1.6 * r * math.sin(t), 4.45 - .7 * r * r); G.append(m.rot('z', rz).move(x, 0, 0))
        for k in range(7): B.append(box(.35, .3, .16, (3, 3, 2), .05).rot('z', rng.uniform(0, 360)).move(rng.uniform(-3.5, 3.5), rng.uniform(-1.3, 1.3), 4.3).rot('z', rz).move(x, 0, 0))
    return o + [obj('torradas', join(T), mat_toast()), obj('tomate', join(C), mat_simple('tomate_cubo', [(.3, '#a91c0c'), (.6, '#d23a20'), (.8, '#ea7a4e')], .14, 1.3, .05, .15)), obj('manjericao', join(G), mat_leaf()), obj('alho', join(B), mat_simple('alho', [(.3, '#efe0b4'), (.7, '#fdf5dc')], .4, 2, .02, .2))]
def burrata():
    rng = R3(5); o = [plate(13, 1.8)]; m = ball(4.3, 150, 100); h = m.v[:, 2]; t = np.arctan2(m.v[:, 1], m.v[:, 0]); m.v[:, 2] = np.where(h < 0, h * .55, h * .82); up = np.clip(h / 4.3, 0, 1); m.v[:, :2] *= (1 + .05 * up ** 3 * np.cos(9 * t + .4 * np.sin(3 * t)) - .1 * smooth(.75, .95, up))[:, None]; m.v[:, 2] += 1.0 * smooth(.86, .995, up); m.bump(.07, .5, 2, 3); o.append(obj('burrata', m.move(0, .6, 2.7), mat_simple('burrata', [(.3, '#f4ecd9'), (.7, '#fffcf3')], .2, .7, .04, .35)))
    knot = [ball(1.0, 40, 26).scale(1.05, .95, .62).bump(.12, 1.2, 4, 3).move(0, .6, 7.2)]; o.append(obj('no', join(knot), mat_simple('burrata2', [(.3, '#efe5cf'), (.7, '#fffaf0')], .26, 1.2, .06, .3)))
    pools = [blob(wob(r, .3, i, 1.7), .34, .48, 26, 130, i, .35).move(x, y) for i, (x, y, r) in enumerate(((5.6, -3.2, 1.7), (-5.8, -2.6, 1.6), (.4, -5.6, 1.9), (6.0, 3.6, 1.2), (-5.6, 4.0, 1.3)))]; g = Mat('pesto', .1, (.5, 1, .2)); n = g.noise(2.2, 7, .75); o.append(obj('pesto', join(pools), g.done(g.ramp(n, [(.3, '#3c5c14'), (.5, '#6b8f28'), (.72, '#a9b94c')]), .25, n, .22)))
    P = [(5.0, -.4), (-5.2, .8), (-3.2, -4.4), (3.2, -5.0), (6.6, -1.2), (-6.6, -.8), (2.2, 5.6), (-2.4, 5.9), (4.6, 3.9)]; o.append(obj('tomatinho', join([cherry(1.35 * rng.uniform(.9, 1.1), i, .07).rot('x', rng.uniform(-30, 30)).move(x, y, .6).seed(i * .13) for i, (x, y) in enumerate(P)]), mat_cherry(.6)))
    T = [toast(9, 5.2, 1.0, 5).rot('x', 24).rot('z', 60).move(-7.2, 5.6, 1.6).seed(.1), toast(9, 5.2, 1.0, 8).rot('x', 20).rot('z', 100).move(-9.0, 2.0, 1.6).seed(.6)]; o.append(obj('torradas', join(T), mat_toast())); o.append(basil([(1.1, .4, .0, -40, .9), (-.8, 1.0, .1, 120, .85)], 7.5, 4)); return o
def batata_frita():
    rng = R3(3); o = [bowl(7.0, 6.2, 0, .62, .35, mat_dark())]; F = []
    for i in range(74):
        r, t = 5.2 * math.sqrt(rng.random()), rng.uniform(0, 6.28); L = rng.uniform(5.2, 8.6); lean = 6 + 9 * r + rng.uniform(-22, 30); F.append(fry(L, rng.uniform(.78, .98), rng).rot('z', rng.uniform(0, 90)).rot('y', lean).rot('z', math.degrees(t) + rng.uniform(-35, 35)).move(r * math.cos(t) * .9, r * math.sin(t) * .9, 5.6 + rng.uniform(-1.4, .5) + (5.2 - r) * .3).seed(rng.random()))
    for i in range(48): r, t = 5.4 * math.sqrt(rng.random()), rng.uniform(0, 6.28); F.append(fry(rng.uniform(6, 8), .86, rng).rot('y', 90 + rng.uniform(-32, 32)).rot('z', rng.uniform(0, 360)).move(r * math.cos(t) * .8, r * math.sin(t) * .8, 6.7 + (5.4 - r) * .5 + rng.uniform(-.4, .5)).seed(rng.random()))
    rb = bowl(3.1, 2.5, 0, .7, .22, mat_china()); rb.location.x = 9.2; rb.location.y = -4.6; k = blob(wob(2.6, .02, 1), .25, 1.85, 24, 90, 2, .1); an = np.arctan2(k.v[:, 1], k.v[:, 0]); k.v[:, 2] += .12 * np.sin(k.a * 9 + an) * (1 - k.a); rb.name = 'prato'
    sl = [ball(.055, 5, 4).move(rng.uniform(-4, 4), rng.uniform(-4, 4), 8.6) for _ in range(6)]; return o + [obj('batata', join(F), mat_fry()), rb, obj('ketchup', k.move(9.2, -4.6), mat_simple('ketchup', [(.3, '#8f1006'), (.7, '#c4220f')], .12, 1, .02, .1))]
def beans_pool(R, z, n, rng, mat_b, mat_c, seed=1, h=.35, Ry=None):
    p = blob(wob(R, .06, seed), h, z, 26, 120, seed, .1); p.v[:, 1] *= (Ry or R) / R; ms = []
    for x, y in scatter(n, R * .93, .82, rng): ms.append(bean(rng.uniform(.5, .62)).rot('x', rng.uniform(-40, 40)).rot('y', rng.uniform(-25, 25)).rot('z', rng.uniform(0, 360)).move(x, y * (Ry or R) / R, z + h * .9 + rng.uniform(-.06, .16)).seed(rng.random()))
    return [obj('caldo', p, mat_c), obj('feijao', join(ms), mat_b)]
def steak(z, seed=2, Rx=5.6, Ry=3.9, h=1.35):
    m = disc(4, h, 140, 13, .36); m.v[:, :2] /= 4; a = m.a.copy(); t = np.arctan2(m.v[:, 1], m.v[:, 0]); w = 1 + .1 * n2(np.cos(t) * 1.6, np.sin(t) * 1.6, 1, seed, 3); m.v[:, 0] *= Rx * w; m.v[:, 1] *= Ry * w; m.v[:, 2] += .22 * n2(m.v[:, 0], m.v[:, 1], .4, seed, 2); m.rest = m.v.copy(); m.bump(.12, 1.3, seed, 3); m.a = a; m.c = m.v[:, 0] * .8 + m.v[:, 1] * .6
    g = Mat('bife', .05, (1, .3, .2)); fb = g.noise(1.0, 6, .65, g.vec((.7, 2.6, 1), warp=.4)); n = g.noise(1.1, 6, .7); col = g.ramp(g.add(g.mul(fb, .5), g.mul(n, .5)), [(.3, '#3f1c0f'), (.5, '#6e3a20'), (.72, '#96582f')]); mk = g.step(g.add(g.math('SINE', g.mul(g.attr('c'), 3.6)), g.mul(g.add(n, -.5), .8)), .72, .98); col = g.mix(g.mul(mk, .85), col, '#1c0c06'); fat = g.step(g.add(g.attr('a'), g.mul(g.add(n, -.5), .2)), .94, 1.0); col = g.mix(g.mul(fat, .25), col, '#a8764a'); return obj('bife', m.move(0, 0, z), g.done(col, g.mixf(g.step(n, .42, .6), .5, .2), g.add(g.mul(fb, .7), g.mul(mk, -.4)), .12))
def prato_feito():
    rng = R3(11); o = [plate(13.6, 2.0)]; r, H = rice(4.7, 4.2, 2.9, 3, 380, .5); o.append(obj('arroz', r.move(-5.0, 4.6, .6), mat_rice())); b = beans_pool(4.4, .6, 74, rng, mat_bean(), mat_broth('#5a2413', '#93482a'), 4, .75, 3.9)
    for x in b: x.location.x = 4.6; x.location.y = 5.2
    o += b; st = steak(.75, 2, 5.7, 3.9); st.location.x = -4.0; st.location.y = -4.4; o.append(st); eg = fried_egg(0, 3, 4.6); eg.scale = (.8, .8, .8); eg.location = (-4.2, -4.0, 2.15); o.append(eg)
    F = [fry(rng.uniform(5.5, 7.5), .82, rng).rot('y', 90 + rng.uniform(-9, 9)).rot('z', rng.uniform(-70, 30)).move(5.2 + rng.uniform(-1.5, 1.5), -2.6 + rng.uniform(-1.7, 1.5), 1.2 + rng.uniform(0, 1.6)).seed(rng.random()) for _ in range(24)]; o.append(obj('batata', join(F), mat_fry()))
    lv = [frill(5, 6, i, .5).rot('x', 12).rot('z', a).move(x, y, 1.5) for i, (x, y, a) in enumerate(((4.2, -7.0, 80), (6.8, -5.4, 40), (5.6, -6.6, 130)))]; o.append(obj('alface', join(lv), mat_lettuce())); o.append(obj('tomate', join([tomato(2.1, .5, i).rot('x', 16).rot('z', 30 * i).move(x, y, 2.2 + .2 * i).seed(i * .3) for i, (x, y) in enumerate(((4.4, -6.4), (6.9, -5.2)))]), mat_tomato())); o.append(specks(60, 4, 3.6, H, rng, GREEN, .75)); o[-1].location = (-5.0, 4.6, 0); return o
def feijoada():
    rng = R3(12); o = [dens(board(16.5, 1.4), .5)]; Z = 1.4; B = lambda R, h, x, y, m: (lambda b: (setattr(b, 'location', (x, y, Z)), b)[1])(bowl(R, h, 0, .58, .4, m))
    o.append(B(7.6, 6.0, -5.2, 0, mat_clay())); q = beans_pool(6.7, 4.5, 150, rng, mat_bean('#160a09', '#3b201b'), mat_broth('#1d0b07', '#46200f'), 5, .35)
    sg = [disc(1.5, 1.1, 50, 14, .25).rot('x', rng.uniform(-35, 35)).rot('z', rng.uniform(0, 360)).move(x, y, 4.6).seed(rng.random()) for x, y in ((-2.6, 2.6), (2.8, 1.6), (.6, -3.4), (-3.8, -1.4), (1.0, 4.2))]; q.append(obj('linguica', join(sg), mat_salame('calabresa')))
    mt = [box(*rng.uniform(1.9, 2.9, 2), 1.7, (14, 14, 9), .4).bump(.28, .9, i, 3).rot('x', rng.uniform(-20, 20)).rot('z', rng.uniform(0, 360)).move(x, y, 4.25).seed(rng.random()) for i, (x, y) in enumerate(((.2, .6), (3.8, -1.8), (-1.6, -1.2), (-4.2, 1.4)))]; g = Mat('carne_seca', .05); fb = g.noise(1.1, 6, .7, g.vec((.6, 2.4, 1), warp=.5)); q.append(obj('carne', join(mt), g.done(g.ramp(fb, [(.3, '#4b1f13'), (.5, '#7d3a24'), (.72, '#b1694a')]), .32, fb, .16))); q.append(specks(50, 5.6, 5.6, lambda x, y: 5.1, rng, GREEN, 0))
    for x in q: x.location = (-5.2, 0, Z)
    o += q; r, H = rice(3.1, 3.1, 1.7, 5, 230, .5); o.append(B(3.9, 3.0, 7.0, 6.4, mat_china())); a = obj('arroz', r.move(7.0, 6.4, Z + 2.3), mat_rice()); o.append(a)
    o.append(B(3.7, 2.8, 9.6, -1.2, mat_china())); fa, _ = dome(3.05, 3.05, 1.5, 6, .6, .35, 1.6); fr = pile(150, lambda i: box(*rng.uniform(.18, .42, 3), (2, 2, 2), .06), 2.9, 2.9, 1.5, rng, 80, .6, .02, 1); g = Mat('farofa', .05); n = g.noise(2.2, 7, .75); r_ = g.attr('rnd'); o.append(obj('farofa', join([fa] + fr).move(9.6, -1.2, Z + 2.0), g.done(g.ramp(g.add(g.mul(n, .7), g.mul(r_, .3)), [(.3, '#b5792c'), (.55, '#dcab58'), (.8, '#f3d791')]), .85, n, .2)))
    o.append(B(3.7, 2.8, 5.4, -7.8, mat_china())); cv = pile(120, lambda i: (lambda L: tube(np.stack([np.linspace(-L, L, 9), .35 * np.sin(np.linspace(0, 5, 9) + i), .25 * np.cos(np.linspace(0, 4, 9) + i)], 1), .24, 5, .18))(rng.uniform(.9, 1.6)), 2.6, 2.6, 1.7, rng, 25, .6, .3, 3); cv = join(cv); cv.a[:] = .4; o.append(obj('couve', cv.move(5.4, -7.8, Z + 1.7), mat_leaf('#1c4a14', '#3f8424')))
    s = [citrus(2.7, .6, 0).rot('x', 20).rot('z', 30).move(11.2, 3.4, Z + .5).seed(.1), citrus(2.7, .6, 0).rot('x', 14).rot('z', -50).move(1.0, -11.6, Z + .4).seed(.5), citrus(2.7, .6, 0).rot('x', 18).rot('z', 100).move(-1.8, -12.2, Z + .8).seed(.8)]
    o.append(obj('laranja', join(s), mat_citrus(*ORANGE))); return o
def strogonoff():
    rng = R3(14); o = [plate(14, 2.0)]; r, H = rice(5.0, 6.2, 3.0, 6, 420, .5); o.append(obj('arroz', r.move(-6.0, .6, .6), mat_rice())); g = Mat('molho_creme', .2, (1, .6, .3)); n = g.noise(.8, 5, .6); f = g.step(g.vor(3.6, vec=g.vec(warp=.4)), .12, .05); sm = g.done(g.mix(g.mul(f, .25), g.ramp(n, [(.3, '#d98a4c'), (.55, '#eaa869'), (.8, '#f4c58d')]), '#b4541f'), .2, n, .05)
    p = blob(wob(6.8, .09, 3, 1.6), 1.75, .55, 34, 170, 3, .16, .5); p.v[:, 0] *= .95; o.append(obj('creme', p.move(3.6, -.6), sm)); C = []
    for i, (x, y) in enumerate(scatter(26, 5.4, 1.75, rng)): m = box(rng.uniform(1.8, 2.8), rng.uniform(1.3, 1.9), rng.uniform(1.0, 1.5), (12, 10, 7), .45).bump(.18, .9, i, 3).rot('x', rng.uniform(-15, 15)).rot('z', rng.uniform(0, 360)).move(3.6 + x * .95, -.6 + y, 1.5 + .35 * (1 - math.hypot(x, y) / 5.4)).seed(rng.random()); C.append(m)
    g = Mat('frango_molho', .2, (1, .6, .3)); n = g.noise(1.2, 6, .65); s = g.step(g.noise(.7, 5), .34, .5); o.append(obj('frango', join(C), g.done(g.mix(g.mul(s, .9), g.ramp(n, [(.3, '#c68a45'), (.7, '#ecc58c')]), g.ramp(n, [(.3, '#d68a4c'), (.7, '#edae70')])), .22, n, .08))); M_ = []
    for i, (x, y) in enumerate(((2.0, -4.6), (6.6, -3.4), (3.0, 1.2), (6.8, 1.8), (.6, -1.6), (4.6, 4.0))):
        k = lathe([(.45, 0), (.45, .25), (.42, .5)], 20, 2, True); w = 1.25; u = np.linspace(0, 1, 40); cap = sheet(lambda U, V: ((U * 2 - 1) * w * (.35 + .65 * smooth(.42, .5, V)) , (V - .5) * 2.2 * np.where(V > .46, np.sqrt(np.clip(1 - .75 * (U * 2 - 1) ** 2, 0, 1)), 1), .12 * np.sin(U * 3)), 24, 30, .3); M_.append(cap.rot('x', rng.uniform(-20, 20)).rot('z', rng.uniform(0, 360)).move(x, y, 2.75).seed(i * .15))
    o.append(obj('cogumelo', join(M_), mat_simple('cogumelo', [(.3, '#c79c6a'), (.6, '#e8cda2'), (.8, '#f6e8cc')], .3, 1, .05, .2))); s = straw_fries(230, 3.6, 2.5, 1.7, rng, .8); s.location = (-1.0, 8.0, .2); s.rotation_euler = (0, 0, -.35); o.append(s); o.append(specks(70, 5, 5, lambda x, y: 2.5 + .0 * x, rng, GREEN, 0)); o[-1].location.x = 3.6; return o
def salada_caesar():
    rng = R3(15); o = [bowl(11.5, 6.6, 0, .5, .4, mat_china('#f3f0ea'))]; core, H = dome(8.6, 8.6, 2.2, 3, .5, .4, .5); g = Mat('fundo', .1); n = g.noise(1.6, 5); o.append(obj('fundo', core.move(0, 0, 3.1), g.done(g.ramp(n, [(.3, '#1f3a10'), (.7, '#4f7a2a')]), .4, n, .2))); L = []
    for i in range(56): r, t = 7.0 * math.sqrt(rng.random()), rng.uniform(0, 6.28); L.append(frill(rng.uniform(4.4, 6), rng.uniform(5, 7), i, .42, .7, 15, 26).rot('x', rng.uniform(-10, 35)).rot('z', math.degrees(t) + 90 + rng.uniform(-50, 50)).move(r * math.cos(t), r * math.sin(t), 5.6 + 2.2 * (1 - (r / 8.6) ** 2) + .05 * r + rng.uniform(-.4, .5)).seed(rng.random()))
    for i in range(34): t = i * 6.283 / 34 + rng.uniform(-.08, .08); r = rng.uniform(7.6, 8.5); L.append(frill(rng.uniform(4, 5.2), rng.uniform(4.2, 5.2), 100 + i, .42, .7, 14, 22).rot('x', rng.uniform(8, 34)).rot('z', math.degrees(t) - 90 + rng.uniform(-25, 25)).move(r * math.cos(t), r * math.sin(t), rng.uniform(4.9, 5.9)).seed(rng.random()))
    o.append(obj('alface', join(L), mat_lettuce())); top = lambda x, y: 7.9 - .022 * (x * x + y * y)
    ck = []
    for i in range(6): a = -.55 + i * .22; m = box(7.4 + .5 * math.sin(i * 2), 1.75, .95, (40, 12, 7), .3).bump(.2, .8, i, 3); ck.append(m.rot('x', 14).rot('z', 62 + 7 * i).move(-3.6 + i * 1.75, -.6 + .5 * math.sin(i), top(-3 + i, 0) + .5).seed(i * .17))
    g = Mat('frango_grelhado', .12, (1, .6, .4)); n = g.noise(1, 6, .65); s = g.sep()[0]; mk = g.step(g.add(g.math('SINE', g.mul(s, 4.2)), g.mul(g.add(n, -.5), .9)), .6, .95); o.append(obj('frango', join(ck), g.done(g.mix(g.mul(mk, .75), g.ramp(n, [(.3, '#b9742f'), (.5, '#dca25a'), (.8, '#f2d09a')]), '#4e230c'), .3, n, .1)))
    cr = [box(1.7, 1.6, 1.5, (9, 9, 8), .22).bump(.14, 1.1, i, 3).rot('x', rng.uniform(-40, 40)).rot('z', rng.uniform(0, 360)).move(x, y, top(x, y) + .1).seed(rng.random()) for i, (x, y) in enumerate(((-6.4, 3.4), (-4.4, 5.6), (-1.6, 6.4), (6.6, 2.6), (6.0, -4.2), (-6.8, -3.0), (1.8, 6.4), (3.4, -6.2), (-3.2, -6.0), (4.4, 4.6), (-.2, -6.8)))]; g, col, p, n = crumb('crouton', [(.3, '#c98a3c'), (.6, '#e6b768'), (.8, '#f5da9f')], '#8a4f18', 1.0); o.append(obj('croutons', join(cr), g.done(col, .8, g.add(g.mul(p, -.7), g.mul(n, .5)), .18)))
    o.append(shavings(30, 7.8, 7.8, 2.0, rng, 6.9, (1.6, 3.2), .8)); D = []
    for i in range(3): t = np.linspace(-6, 6, 90); y = -2.8 + i * 2.6 + 1.1 * np.sin(t * 1.4 + i); D.append(tube(np.stack([t, y, top(t, y) + .75 + .2 * np.sin(t * 2.3 + i)], 1), .2, 9, .7))
    o.append(obj('molho', join(D), mat_simple('caesar', [(.3, '#efe2bd'), (.7, '#fdf6de')], .16, 1, .02, .25))); return o
def mat_nori(): g = Mat('nori'); n = g.noise(1.8, 7, .75); return g.done(g.ramp(n, [(.3, '#0a1410'), (.7, '#20352a')]), .42, n, .07)
def mat_salmon():
    # c = posição ao longo do corte (listras de gordura)
    g = Mat('salmao', .25, (1, .4, .2)); n = g.noise(.8, 5, .6); s = g.math('SINE', g.add(g.mul(g.attr('c'), 8.5), g.mul(n, 2.2))); st = g.step(s, .72, .97); return g.done(g.mix(g.mul(st, .62), g.ramp(n, [(.3, '#e8622a'), (.7, '#f58a52')]), '#fbd3b2'), .16, g.add(g.mul(st, .3), g.mul(n, .3)), .03)
def sushi():
    rng = R3(16); o = [dens(obj('tabua', box(29, 17, 1.0, (60, 36, 3), .18).bump(.05, .7, 3, 3), mat_slate()), .5)]; Z = 1.0; R_, S, N, F, A, X = [], [], [], [], [], []
    for i in range(4):
        x = -10.4 + i * 3.5; T = lambda m: m.rot('z', 64).move(x, 3.9, Z); b = box(5.4, 2.4, 1.9, (40, 20, 14), .8); b.v[:, 0] *= 1; b.bump(.12, 2.4, i, 2); R_.append(T(b).seed(i * .1))
        s = box(7.0, 2.75, .5, (50, 18, 4), .2); u = s.v[:, 0] / 3.5; s.c = s.v[:, 0] * .5 + s.v[:, 1] * .32; s.v[:, 2] += 1.9 - .95 * np.abs(u) ** 2.6 - .28 * (s.v[:, 1] / 1.37) ** 2; s.v[:, 1] *= 1 - .12 * u; S.append(T(s).seed(i * .2))
    def roll(x, y, r, h, out, i):
        inn = disc(r, h, 60, 16, .12); inn.bump(.07, 2.6, i, 2); (R_).append(inn.move(x, y, Z).seed(.4 + i * .07))
        if out: ring = lathe([(r * .56, h - .1), (r * .56, h + .05), (r * .64, h + .05), (r * .64, h - .1)], 50, 1, False); N.append(ring.move(x, y, Z))
        else: sk = lathe([(r - .1, .02), (r + .1, .02), (r + .1, h * .5), (r + .1, h + .03), (r - .06, h + .03)], 60, 2, False); N.append(sk.move(x, y, Z))
        q = r * (.5 if out else .5); c = box(q * 1.25, q * .95, .35, (8, 8, 3), .15); c.c = c.v[:, 0] * .9 + c.v[:, 1] * .4; S.append(c.rot('z', 40 * i).move(x - .12 * out, y, Z + h - .18).seed(i * .13))
        if out: F.append(box(q * .7, q * .6, .35, (7, 7, 3), .15).rot('z', 40 * i).move(x + .55 * math.cos(i), y + .55 * math.sin(i) + .3, Z + h - .15).seed(i * .2)); A.append(box(q * .7, q * .55, .33, (7, 7, 3), .15).rot('z', 40 * i + 70).move(x - .5, y - .55, Z + h - .14).seed(i * .2))
    k = 0
    for i in range(4): roll(-10.2 + i * 4.3, -4.4, 1.95, 2.2, True, k); k += 1
    for i in range(4): roll(5.4 + (i % 2) * 3.4, 5.4 - (i // 2) * 3.5, 1.45, 2.3, False, k); k += 1
    for i in range(4):
        for _ in range(46): t, z = rng.uniform(0, 6.28), rng.uniform(.15, 2.1); X.append(ball(1, 7, 5).scale(.06, .13, .2).rot('x', rng.uniform(-60, 60)).rot('z', math.degrees(t)).move(-10.2 + i * 4.3 + 1.98 * math.cos(t), -4.4 + 1.98 * math.sin(t), Z + z).seed(rng.random()))
    o += [obj('arroz', join(R_), mat_rice()), obj('salmao', join(S), mat_salmon()), obj('nori', join(N), mat_nori()), obj('cream', join(F), mat_simple('cream', [(.3, '#f7efdc'), (.7, '#fffdf6')], .3, 1.5, .03, .3)), obj('pepino', join(A), mat_simple('pepino', [(.3, '#a8c96a'), (.7, '#dbe8b0')], .22, 1.6, .03, .2)), obj('gergelim', join(X), mat_simple('gergelim', [(.3, '#e6cf96'), (.7, '#fbf0d0')], .5, 3, .01))]
    w = ball(1.25, 40, 26).scale(1, .9, .72).bump(.16, 1.3, 2, 3).move(12.4, -5.6, Z + .7); o.append(obj('wasabi', w, mat_simple('wasabi', [(.3, '#84a93c'), (.7, '#b5cf6c')], .55, 2, .08, .15))); G = [sheet(lambda U, V, i=i: ((U - .5) * 2.6 * (1 - .3 * V), (V - .5) * 1.9, .35 * np.sin(U * 6 + i) + .2 * np.sin(V * 5)), 20, 12, .06).rot('x', rng.uniform(-15, 30)).rot('z', rng.uniform(0, 360)).move(9.0 + rng.uniform(-.8, .8), -5.5 + rng.uniform(-.7, .7), Z + .5 + i * .2).seed(i * .1) for i in range(8)]; o.append(obj('gengibre', join(G), mat_simple('gengibre', [(.3, '#efb79c'), (.7, '#f9ddc4')], .2, 1.2, .03, .35))); return o
