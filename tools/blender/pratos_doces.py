from base import *

def coffee_bean(): 
    m = ball(1, 24, 16).scale(.62, .42, .3); up = m.v[:, 2] > 0; m.v[:, 2] -= up * np.exp(-((m.v[:, 1] - .03 * np.sin(m.v[:, 0] * 6)) / .05) ** 2) * .14; return m.move(0, 0, .28)
def tiramisu():
    z = .55; X, Y = 9, 7; o = [plate(11, 1.6)]; cr, bi = [], []
    for i in range(2):
        for j in range(4):
            b = box(X + .1, Y / 4 + .04, 1.15, (50, 9, 6), .42); b.bump(.07, 1.3, i * 5 + j, 3); bi.append(b.move(0, (j - 1.5) * Y / 4, z).seed(.1 * j + .5 * i))
        z += 1.05; c = box(X + .12, Y + .12, 1.5, (56, 44, 8), .4); t = np.arctan2(c.v[:, 1], c.v[:, 0]); c.v[:, :2] *= (1 + .018 * n2(np.cos(t) * 4, np.sin(t) * 4, 1, i, 3) * np.sin(np.clip(c.v[:, 2] / 1.5, 0, 1) * np.pi))[:, None]; c.v[:, 2] -= (c.v[:, 2] < .3) * .25 * np.clip(n2(np.cos(t) * 7, np.sin(t) * 7, 1, i + 4, 2), 0, 1); c.bump(.07, .8, i, 3); cr.append(c.move(0, 0, z).seed(i * .4)); z += 1.45
    g, col, p, n = crumb('biscoito', [(.3, '#6b3d1c'), (.55, '#95602f'), (.8, '#c08f52')], '#3d1f0c', .9); ed = g.step(g.noise(.7, 4), .45, .65); col = g.mix(g.mul(ed, .55), col, '#4a2610'); o.append(obj('biscoito', join(bi), g.done(col, .6, g.add(g.mul(p, -.7), g.mul(n, .5)), .16)))
    o.append(obj('creme', join(cr), mat_simple('mascarpone', [(.3, '#f3e6c6'), (.7, '#fdf7e6')], .42, .9, .08, .2)))
    top = coat(rect(X + .1, Y + .1), z + .1, drips(.12, .35, 6, 3), .14, seed=4, nt=240, nv=50, rough=.05); g = Mat('cacau'); n = g.noise(1.3, 8, .8); f = g.noise(9, 4, .8); o.append(obj('cacau', top, g.done(g.ramp(g.add(g.mul(n, .6), g.mul(f, .4)), [(.35, '#2c1409'), (.5, '#4d2712'), (.68, '#6f3f20')]), .97, g.add(n, f), .1, spec=.15)))
    be = join([coffee_bean().rot('z', a).move(x, y, .5) for a, x, y in ((20, 5.6, -3.6), (100, 6.3, -2.5), (-40, 4.7, -4.5))]); o.append(obj('graos', be, mat_simple('cafe', [(.3, '#2a140a'), (.7, '#4c2a16')], .3, 2, .03))); o.append(obj('hortela', mint(2.4, 3, 2).move(1.8, 1.2, z + .05), mat_mint()))
    rng = np.random.default_rng(2); po = [ball(.05 * rng.uniform(.5, 1.4), 6, 4).move(*(rng.normal(0, 1, 2) * [4.6, 3.8]), .57) for _ in range(160)]; po = [q for q in po if np.hypot(*q.v.mean(0)[:2]) < 6.6]; o.append(obj('po', join(po), mat_simple('po', [(.3, '#3b1c0c'), (.7, '#5e3218')], .95))); return o
def berries(spots, rng, z, sizes=1.):
    r, b, s = [], [], []
    for k, x, y, *h in spots:
        zz = z + (h[0] if h else 0)
        if k == 'f': r.append(raspberry(.95 * sizes, int(rng.integers(999))).rot('x', rng.uniform(-35, 35)).rot('z', rng.uniform(0, 360)).move(x, y, zz))
        elif k == 'm': b.append(blueberry(.68 * sizes * rng.uniform(.9, 1.12), int(rng.integers(9))).rot('x', rng.uniform(-30, 30)).rot('z', rng.uniform(0, 360)).move(x, y, zz))
        else: s.append(strawberry_half(1.25 * sizes, int(rng.integers(9))).rot('y', 180 if k == 'S' else 0).rot('x', rng.uniform(10, 38)).rot('z', rng.uniform(0, 360)).move(x, y, zz + .2))
    return [obj(n, join(m), f()) for n, m, f in (('framboesas', r, mat_raspberry), ('mirtilos', b, mat_blueberry), ('morangos', s, mat_strawberry)) if m]
def mat_berry_sauce(): g = Mat('calda', .1, (1, .1, .1)); n = g.noise(1.1, 5, .6); return g.done(g.ramp(n, [(.3, '#5b0514'), (.6, '#8e0c22'), (.8, '#b3223a')]), .1, n, .07)
def pannacotta():
    z = .5; rng = np.random.default_rng(3); o = [plate(10, 1.5)]; m = lathe([(3.0, 0), (3.85, .02), (3.95, .3), (3.75, 1.6), (3.45, 3.2), (3.2, 4.1), (2.75, 4.35), (1.4, 4.4), (.02, 4.4)], 110, 7, False).bump(.03, .5, 1); o.append(obj('creme', m.move(0, 0, z), mat_simple('creme', [(.3, '#f6ecd4'), (.7, '#fffaf0')], .24, .8, .02, .3)))
    c = coat(circ(3.15), z + 4.3, drips(.5, 2.9, 2.6, 5, 1.3), .2, seed=2, nt=220, nv=70, rough=.05); w = np.clip((z + 4.3 - c.v[:, 2]) / 4.3, 0, 1); c.v[:, :2] *= (1 + .22 * w)[:, None]; pool = blob(wob(6, .16, 9, 1.4), .26, .5, 26, 160, 3, .03); o.append(obj('calda', join([c, pool]), mat_berry_sauce()))
    o += berries([('f', -.6, .1, 4.55), ('m', .9, .6, 4.5), ('m', .7, -.8, 4.5), ('f', 4.6, -1.9), ('m', 3.6, -3.4), ('m', 5.3, -.5), ('f', -4.6, -2.2), ('m', -3.7, -3.5)], rng, z); return o + [obj('hortela', mint(2.0, 3, 4).move(-.2, 1.1, z + 4.6), mat_mint())]
def mat_custard():
    # a = altura relativa
    g = Mat('pudim', .3, (1, .6, .2)); n = g.noise(.8, 5); h = g.add(g.attr('a'), g.mul(g.add(n, -.5), .16)); col = g.ramp(h, [(.0, '#fad998'), (.7, '#f5c877'), (.88, '#d08a2c'), (1., '#8f4a10')]); po = g.mul(g.step(g.vor(2.8, vec=g.vec(warp=.5)), .11, .05), g.step(n, .5, .6)); col = g.mix(g.mul(po, .6), col, '#c28e42'); return g.done(col, .2, g.add(g.mul(po, -.6), g.mul(n, .3)), .06)
def mat_caramel(): g = Mat('caramelo', .1, (1, .4, .1)); n = g.noise(.8, 4); return g.done(g.ramp(n, [(.3, '#6a2c08'), (.6, '#94470f'), (.8, '#b8691e')]), .07, n, .04)
def pudim():
    H = 6.2; o = [plate(10.5, 1.6)]; m = box(6, 7.4, H, (36, 40, 34), .35); h = m.v[:, 2] / H; m.a = h; m.v[:, 1] -= .7 * h * (m.v[:, 1] / 7.4 - .1) * 1.0; m = wedge(m, 6, 7.4, 46, 3.2); m.a = h; m.bump(.05, .5, 2, 2); m.a = h; o.append(obj('pudim', m.move(0, 0, .55), mat_custard()))
    t = np.linspace(0, 2 * np.pi, 721)[:-1]; P = m.v[h > .96]; hull = lambda q: np.max(P[:, 0][None] * np.cos(q)[:, None] + P[:, 1][None] * np.sin(q)[:, None], 1)
    def outl(q):
        # raio do contorno do topo na direção q
        k = q.ravel()[::q.shape[1]] if q.ndim == 2 else q; r = np.zeros(len(k)); s = np.linspace(0, 2 * np.pi, 180, endpoint=False); Hs = hull(s)
        for i, a in enumerate(k): c = np.cos(a - s); r[i] = np.min(np.where(c > .05, Hs / np.maximum(c, .05), 1e9))
        r = np.repeat(r[:, None], q.shape[1], 1) if q.ndim == 2 else r; return r * np.cos(q), r * np.sin(q)
    c = coat(outl, H + .5, drips(.35, 3.4, 3, 8, 1.4), .16, seed=5, nt=260, nv=60, rough=.03); pool = blob(wob(6.4, .13, 4, 1.4), .24, .5, 26, 160, 2, .02); return o + [obj('caramelo', join([c, pool]), mat_caramel())]
def ice_ball(r, seed=1):
    m = ball(r, 90, 60); m.bump(.16, .9, seed, 3); m.bump(.1, 2.6, seed + 4, 2); s = blob(wob(r * 1.02, .1, seed, 4), .55, 0, 20, 110, seed, .25); return join([m.move(0, 0, r * .86), s])
def mat_ice(c=('#f1e0b0', '#fcf3d8')): g = Mat('sorvete', .3, (1, .8, .5)); n = g.noise(1.4, 7, .72); f = g.noise(5, 5, .7); return g.done(g.ramp(n, [(.3, c[0]), (.7, c[1])]), .5, g.add(n, g.mul(f, .5)), .2)
def choc_over(r, z, seed=3):
    def fn(U, V):
        t = U * 2 * np.pi; e = (.75 + .75 * np.clip(n2(np.cos(t) * 2.4, np.sin(t) * 2.4, 1, seed, 2) * 1.5 + .35, 0, 1.2)); p = V * e; k = np.sqrt(np.clip(1 - V ** 6, 0, 1)); R = r + .16 * k + .06 * (V > .7) * k - .05 + .05 * n2(np.cos(t) * V * 3, np.sin(t) * V * 3, 1, 5, 2); return R * np.sin(p) * np.cos(t), R * np.sin(p) * np.sin(t), z + R * np.cos(p)
    return grid(fn, 180, 44, True).flip()
def brownie():
    z = .55; o = [plate(11, 1.6)]; m = box(7.8, 7.8, 3.3, (70, 70, 26), .22); h = m.v[:, 2] / 3.3; m.v[:, 2] += (h > .95) * (.16 * n2(m.v[:, 0], m.v[:, 1], .5, 1, 3)); m.bump(.09, 1.1, 3, 3); m.a = (h > .9) * 1.; m = m.rot('z', 28)
    g, col, p, n = crumb('brownie', [(.3, '#1f0c06'), (.55, '#3b1b0e'), (.8, '#5a2d17')], '#150703', .8, sss=.03); w = g.vec(warp=.5, wscale=.8); ed = g.vor(.75, 'DISTANCE_TO_EDGE', w); cr = g.step(ed, .06, .015); top = g.ramp(g.add(g.noise(1, 6, .65), g.mul(ed, .2)), [(.35, '#5c3019'), (.6, '#84502c'), (.8, '#a06a40')]); top = g.mix(cr, top, '#2a120a'); a = g.attr('a'); col = g.mix(a, col, top)
    o.append(obj('brownie', m.move(0, 0, z), g.done(col, g.mixf(a, .72, .4), g.math('SUBTRACT', g.add(g.mul(p, -.7), g.mul(n, .5)), g.mul(g.mul(cr, a), .9)), .2))); r = 2.75; zi = z + 3.3; o.append(obj('sorvete', ice_ball(r, 2).move(-.2, .2, zi), mat_ice())); co = choc_over(r, zi + r * .86).move(-.2, .2)
    pool = blob(wob(2.6, .3, 4, 2), .2, 0, 18, 90, 1, .03); path = np.array([[5.2 * math.cos(t), 5.2 * math.sin(t) * .95, .56 + .02] for t in np.linspace(3.6, 6.4, 60)]); dots = [blob(wob(rr, .08, i), .16, .54, 10, 40, i, .01).move(6.1 * math.cos(a), 6.1 * math.sin(a)) for i, (rr, a) in enumerate(((.6, -.9), (.42, -.6), (.3, -.38)))]
    run = coat(circ(2.9), zi + .05, drips(-.05, .2, 4, 3), .14, seed=3, nt=140, nv=20).move(-.2, .2); st = [tube(np.stack([np.linspace(0, .25, 14) + 3.95 * math.cos(a), 3.95 * math.sin(a) + 0 * np.linspace(0, 1, 14), zi + .05 - np.linspace(0, l, 14)], 1), .24, 10) for a, l in ()]
    o.append(obj('calda', join([co, run] + dots + st), mat_choc(.1, ('#241009', '#45200f')))); return o + [obj('hortela', mint(2.0, 3, 1).move(-.2, .3, zi + r * 1.86 + .1), mat_mint())]
def cup_clear(rb, rt, h, th=.14):
    m = lathe([(rb * .9, .35), (rb * .98, 0), (rb, .1), (rb + (rt - rb) * .5, h * .5), (rt, h - .1), (rt - .02, h), (rt - th, h - .08), (rb + (rt - rb) * .5 - th, h * .5), (rb - th, .5), (rb * .5, .45), (.02, .45)], 72, 3, False); g = Mat('copo'); b = g.b.inputs; b['Base Color'].default_value = (.95, .97, 1, 1); b['Roughness'].default_value = .05; b['Alpha'].default_value = .07; g.m['clear'] = 1; g.m.surface_render_method = 'BLENDED'; o = obj('copo', m, g.m); o['clear'] = 1; return o
def acai():
    rb, rt, h = 3.3, 4.6, 11.5; rad = lambda z: rb + (rt - rb) * z / h - .17; rng = np.random.default_rng(8); zt = 10.6
    m = lathe([(rad(.5) * .9, .5), (rad(.6), .62)] + [(rad(z), z) for z in (2, 4, 6, 8, 9.6)] + [(rad(10.2), 10.25), (rad(10.3) * .8, 10.75), (rad(10.3) * .4, 11.1), (.02, 11.2)], 120, 8, True); m.bump(.05, .9, 3, 3); up = m.v[:, 2] > 10; m.v[:, 2] += up * .3 * n2(m.v[:, 0], m.v[:, 1], .7, 4, 3)
    g = Mat('acai', .15, (.6, .2, .6)); n = g.noise(1.2, 7, .72); f = g.noise(5, 5, .7); o = [obj('acai', m, g.done(g.ramp(g.add(g.mul(n, .7), g.mul(f, .3)), [(.3, '#2a0d2b'), (.5, '#481a42'), (.72, '#6b2f5c')]), g.mixf(g.step(n, .4, .6), .6, .42), g.add(n, g.mul(f, .4)), .14))]
    H = lambda x, y: 11.15 - .06 * (x * x + y * y)
    ban = []
    for i, (a, q) in enumerate(((2.6, 2.8), (3.2, 2.9), (3.8, 2.7), (2.9, 1.5))): b = disc(1.38, .42, 40, 12, .1); b.v[:, 0] *= 1.06; x, y = q * math.cos(a), q * math.sin(a); ban.append(b.rot('x', rng.uniform(-14, 14)).rot('y', -22).rot('z', math.degrees(a)).move(x, y, H(x, y) + .12 + .12 * i).seed(i * .2))
    g = Mat('banana', .3, (1, .8, .4)); a = g.attr('a'); n = g.noise(1.6, 5); col = g.ramp(g.add(a, g.mul(g.add(n, -.5), .18)), [(.05, '#d9b46a'), (.3, '#f3d99a'), (.8, '#fbeabf'), (1, '#e9c778')]); sd = g.mul(g.step(g.math('ABSOLUTE', g.add(a, -.2)), .07, .02), g.step(g.noise(3.5, 2), .52, .6)); o.append(obj('banana', join(ban), g.done(g.mix(sd, col, '#4a2c12'), .4, n, .04)))
    o += berries([('S', 1.9, 1.9, 10.95), ('S', 3.0, .1, 10.75), ('s', 1.5, .3, 10.75), ('S', 2.2, -1.7, 11.0), ('S', .7, -1.0, 11.3)], rng, .3, .95); gr = []
    for _ in range(330):
        a = rng.normal(-1.75, .75); q = 3.6 * math.sqrt(rng.random()); x, y = q * math.cos(a), q * math.sin(a); b = box(rng.uniform(.25, .7), rng.uniform(.2, .45), rng.uniform(.12, .32), (4, 3, 2), .09).bump(.07, 2.5, int(rng.integers(999))); gr.append(b.rot('x', rng.uniform(-60, 60)).rot('z', rng.uniform(0, 360)).move(x, y, H(x, y) + rng.uniform(0, .55)).seed(rng.random()))
    g = Mat('granola', .1); n = g.noise(2, 5); r = g.attr('rnd'); o.append(obj('granola', join(gr), g.done(g.mix(g.step(r, .82, .86), g.ramp(g.add(g.mul(n, .5), g.mul(r, .5)), [(.2, '#8a5220'), (.5, '#c08a44'), (.8, '#e6c385')]), '#4a2412'), .6, n, .08)))
    t = np.linspace(-3.3, 3.3, 150); zig = np.stack([t, 1.5 * np.sin(t * 3.4) * np.sqrt(np.clip(1 - (t / 4) ** 2, 0, 1)), 0 * t], 1); zig = zig[np.hypot(zig[:, 0], zig[:, 1]) < 3.6]; zig[:, 2] = H(zig[:, 0], zig[:, 1]) + .62 + .06 * np.sin(t[:len(zig)] * 9); lc = tube(zig, .13, 10, .8); o.append(obj('leite_condensado', lc, mat_simple('lc', [(.3, '#f3dfae'), (.7, '#fdf3d6')], .1, 1, .01, .3))); return o + [cup_clear(rb, rt, h)]
