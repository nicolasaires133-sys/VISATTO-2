"""Lanches, doces e bebidas novos."""
from pecas import *
from pratos_doces import ice_ball, mat_ice, berries, mat_berry_sauce
from pratos_cafe import liquid
from pratos_mesa import grow
import pratos_lanche as pl

def zigzag(L, W, n, z, r=.17, y0=0., x0=0.):
    t = np.linspace(-1, 1, 40 * n); y = W * np.sin(t * np.pi * n); x = t * L / 2; return tube(np.stack([x0 + x, y0 + y, z(x, y) if callable(z) else z + 0 * t], 1), r, 9, .85)
def hot_dog():
    rng = R3(21); o = [dens(obj('tabua', box(24, 13, 1.3, (50, 28, 3), .3), mat_wood()), .5)]; Z = 1.3; L = 17.5
    def half(s):
        def fn(U, V): a = U * 2 * np.pi; k = V * 2 - 1; e = (1 - np.abs(k) ** 5.5) ** .5; r = 2.35 * e; y = s * 2.0 * 1 + r * np.cos(a) * .92; z = 2.3 + r * np.sin(a) * np.where(np.sin(a) < 0, .95, 1.05); return k * L / 2, y, z
        m = grid(fn, 60, 90, True, False).flip(); m.bump(.12, .35, 3 + s, 3); m.a = np.clip(m.v[:, 2] / 4.8, 0, 1); inn = smooth(.35, -.4, m.v[:, 1] * s - .4) * smooth(1.8, 3.4, m.v[:, 2]); m.b = inn; return m
    bt = box(L * .88, 4.4, 1.5, (50, 16, 6), .7).bump(.08, .5, 2); bt.a[:] = .25; o.append(obj('pao', join([half(1), half(-1), bt]).move(0, 0, Z), pl.mat_bun()))
    t = np.linspace(-1, 1, 70); Ls = 19.4; r = 1.5 * (1 - np.abs(t) ** 14) ** .5 + .01; sg = tube(np.stack([t * Ls / 2, .12 * np.sin(t * 3), 4.25 + .22 * t * t], 1), r, 40); sg.bump(.04, .8, 3, 3); g = Mat('salsicha', .1, (1, .3, .2)); n = g.noise(1, 6, .65, g.vec((.6, 1, 1))); o.append(obj('salsicha', sg.move(0, 0, Z), g.done(g.ramp(n, [(.3, '#7f2a13'), (.55, '#ab4323'), (.8, '#c96a3e')]), .2, n, .03)))
    top = lambda x, y: Z + 4.4 + np.sqrt(np.clip(1.5 ** 2 - y ** 2, .0, 9)) + .1; o.append(obj('mostarda', zigzag(15.5, .85, 7, top, .2), mat_simple('mostarda', [(.3, '#dd9c08'), (.7, '#f7c62c')], .14, 1, .01, .1))); o.append(obj('ketchup', zigzag(15.0, -.8, 6, lambda x, y: top(x, y) + .12, .2), mat_simple('ketchup', [(.3, '#950f07'), (.7, '#c9230f')], .12, 1, .01, .1)))
    bp = pile(170, lambda i: (lambda q: tube(np.stack([np.linspace(-q, q, 5), .1 * np.sin(np.linspace(0, 3, 5) + i), .15 * np.cos(np.linspace(0, 3, 5) + i)], 1), .075, 4))(rng.uniform(.7, 1.4)), 7.6, 2.5, .3, rng, 30, .5, 0, 1)
    ms = []
    for m in bp: x, y = m.v[:, 0].mean(), m.v[:, 1].mean(); s = 1 if y > 0 else -1; m.move(0, s * 1.45, Z + 4.75 - .35 * abs(y)); ms.append(m)
    o.append(obj('batata_palha', join(ms), mat_fry())); o.append(specks(50, 7.5, 1.6, lambda x, y: float(top(np.array(x), np.array(y))) + .12, rng, GREEN)); return o
def pastel():
    rng = R3(22); o = [plate(12, 1.7)]; ms = []
    for i, (x, y, rz, z, tx) in enumerate(((-.8, 1.6, 12, 0, 0), (.6, -1.8, -14, 1.5, -13))):
        W, H = 14.5, 9.2
        def sd(s):
            def fn(U, V): u, v = U * 2 - 1, V * 2 - 1; e = np.minimum(1 - np.abs(u), (1 - np.abs(v)) * H / W); q = smooth(.075, .34, e); h = 1.75 * q * (1 + .22 * n2(u * 2.4, v * 2, 1, i * 3 + s, 2)) + .14; cr = (e < .07) * .07 * np.sin((u * W + v * H) * 7); return u * W / 2 * (1 - .02 * v * v), v * H / 2 * (1 - .03 * u * u), s * h + cr
            m = grid(fn, 110, 80); m.b = np.repeat(np.linspace(-1, 1, 110), 80); return m if s > 0 else m.flip()
        a, b = sd(1), sd(-1); m = join([a, b]); m.bump(.12, 1.25, i, 3); m.bump(.06, 3.4, i + 4, 2); e = np.minimum(1 - np.abs(m.rest[:, 0]) / (W / 2), (1 - np.abs(m.rest[:, 1]) / (H / 2)) * H / W); m.a = smooth(.12, .0, e); ms.append(m.rot('x', tx).rot('z', rz).move(x, y, .55 + 1.75 + z).seed(i * .4))
    g = Mat('pastel', .1, (1, .7, .3)); n = g.noise(.55, 5, .62); f = g.noise(3.4, 6, .7); v = g.vor(1.7, vec=g.vec(warp=.5, wscale=1.4)); bb = g.step(v, .34, .1); x = g.add(g.add(g.mul(n, .55), g.mul(f, .25)), g.add(g.mul(g.attr('a'), .16), g.mul(bb, .1))); return o + [obj('pastel', join(ms), g.done(g.ramp(x, [(.26, '#f3cd7c'), (.42, '#e2a448'), (.6, '#c27a26'), (.82, '#8a4a12')]), .38, g.add(g.mul(bb, .9), g.mul(f, .4)), .12))]
def petit_gateau():
    rng = R3(23); o = [plate(12, 1.7)]; H = 4.3; z = .55; m = lathe([(3.5, 0), (3.95, .05), (4.0, .4), (3.75, 2.2), (3.5, 3.8), (3.1, 4.25), (1.5, 4.35), (.02, 4.38)], 120, 9, False); t = np.arctan2(m.v[:, 1], m.v[:, 0]); d = np.abs((t + np.pi / 2 + .35 + np.pi) % (2 * np.pi) - np.pi); cut = smooth(.62, .3, d + .1 * n2(m.v[:, 2], t, 1.5, 3, 2)) * smooth(.3, 1.2, m.v[:, 2]) * smooth(4.36, 3.6, m.v[:, 2]); m.v[:, :2] *= (1 - .38 * cut)[:, None]; m.bump(.12, 1, 3, 3); m.a = cut
    g, col, p, n = crumb('bolinho', [(.3, '#200d06'), (.55, '#40200f'), (.8, '#5f3219')], '#160803', .9, sss=.03); col = g.mix(g.step(g.attr('a'), .3, .7), col, '#2a1008'); o.append(obj('bolinho', m.move(-3.0, .4, z), g.done(col, g.mixf(g.step(g.attr('a'), .3, .7), .82, .12), g.add(g.mul(p, -.7), g.mul(n, .5)), .18)))
    def flow(U, V):
        s = U * 2 - 1; w = 1.35 + 1.0 * smooth(.35, 1, V) + .12 * np.sin(V * 9); r = 2.3 + V * 4.6; h = np.where(r < 4.05, 2.7 * (1 - (r - 2.3) / 2.6) ** 1.0 + .5, .5 * np.sqrt(np.clip(1 - np.clip((r - 4.05) / 2.9, 0, 1) ** 2.2, 0, 1)) + .02) + .02; a = -np.pi / 2 - .35; e = np.sqrt(np.clip(1 - np.abs(s) ** 2.4, 0, 1)); lx = s * w * np.sqrt(np.clip(1 - np.clip((V - .8) / .2, 0, 1) ** 2 * .9, 0, 1)); return r * np.cos(a) - lx * np.sin(a) - 3.0, r * np.sin(a) + lx * np.cos(a) + .4, z + h * (.35 + .65 * e) - .35 * (1 - e)
    f = grid(flow, 40, 70); f = f if normals(f)[:, 2].mean() > 0 else f.flip(); pool = blob(wob(2.7, .16, 4, 1.6), .32, .5, 26, 110, 2, .02).move(-5.0, -4.4); o.append(obj('calda', join([f.bump(.04, .7, 2), pool]), mat_choc(.08, ('#1f0d06', '#432010'))))
    pw = [ball(.05 * rng.uniform(.5, 1.5), 5, 4).move(-3.0 + a, .4 + b, z + 4.42) for a, b in rng.normal(0, 1.4, (260, 2)) if math.hypot(a, b) < 3]; o.append(obj('po', join(pw), mat_simple('acucar', [(.3, '#f4efe6'), (.7, '#ffffff')], .9)))
    cr = [box(*rng.uniform(.25, .7, 3), (3, 3, 3), .1).bump(.08, 2, i).rot('x', rng.uniform(0, 90)).move(4.6 + a, .6 + b, .62).seed(rng.random()) for i, (a, b) in enumerate(rng.normal(0, 1.5, (110, 2))) if math.hypot(a, b) < 3.6]; o.append(obj('farelo', join(cr), mat_choc(.8, ('#2c150a', '#5a3019')))); o.append(obj('sorvete', ice_ball(2.7, 6).move(4.6, .6, .7), mat_ice())); o += berries([('S', 1.0, -4.6), ('S', 2.8, -5.6), ('m', 4.6, -4.8), ('m', 6.4, 4.4), ('f', 3.9, 5.2)], rng, .55); return o + [obj('hortela', mint(2.4, 3, 2).move(4.6, .7, 5.7), mat_mint())]
def donuts():
    rng = R3(24); o = [plate(12.5, 1.7)]; D, G, S = [], {0: [], 1: [], 2: []}, []
    for i, (x, y, z, tx, rz) in enumerate(((-4.4, 2.4, .55, 0, 0), (4.5, 1.8, .55, 0, 40), (-.2, -3.6, 1.3, 14, 100))):
        R, r = 3.05, 1.75; rf = lambda a: 1 + .03 * np.sin(3 * a + i) + .02 * np.sin(5 * a)
        def tor(U, V, k=0., s=1.): a, b = U * 2 * np.pi, V * 2 * np.pi; rr = (r + k) * s; return (R * rf(a) + rr * np.cos(b)) * np.cos(a), (R * rf(a) + rr * np.cos(b)) * np.sin(a), 1.5 + rr * .86 * np.sin(b)
        N1, N2 = 120, 48; m = grid(tor, N1, N2 + 1, True); m.b = np.tile(np.sin(np.linspace(0, 2 * np.pi, N2 + 1)), N1); m.bump(.05, .8, i, 3)
        def gl(U, V): a = U * 2 * np.pi; lo = .26 + .3 * n2(np.cos(a) * 3, np.sin(a) * 3, 1, i + 3, 2); hi = np.pi - .32 - .25 * n2(np.cos(a) * 3, np.sin(a) * 3, 1, i + 8, 2); b = lo + (hi - lo) * V; k = .19 * np.sqrt(np.clip(1 - np.abs(V * 2 - 1) ** 9, 0, 1)); return tor(U, b / (2 * np.pi), k - .02)
        q = grid(gl, 160, 40, True); q = q if normals(q)[:, 2].mean() > 0 else q.flip(); F = lambda w: w.rot('x', tx).rot('z', rz).move(x, y, z); D.append(F(m if normals(m)[np.argmax(m.v[:, 2]), 2] > 0 else m.flip()).seed(i * .3)); G[i].append(F(q))
        if i != 2:
            for _ in range(95):
                a, b = rng.uniform(0, 6.28), rng.normal(np.pi / 2, .5); 
                if not .55 < b < 2.55: continue
                px, py, pz = tor(np.array(a / (2 * np.pi)), np.array(b / (2 * np.pi)), .2); L = .32; s = tube(np.stack([np.linspace(-L, L, 4), np.zeros(4), np.zeros(4)], 1), .085, 6); S.append(F(s.rot('z', rng.uniform(0, 360)).rot('y', math.degrees(np.pi / 2 - b) * math.cos(a)).rot('x', -math.degrees(np.pi / 2 - b) * math.sin(a)).move(float(px), float(py), float(pz) + .03)).seed(rng.integers(6) / 6 + .05))
        else:
            t = np.linspace(-1, 1, 260); X, Y = t * 4.5, 0 * t; w = 4.6 * np.sin(t * 26); rr = np.hypot(X, w); h = np.where((rr > R - r * .8) & (rr < R + r * .8), 1.5 + .86 * np.sqrt(np.clip((r + .22) ** 2 - (rr - R) ** 2, 0, 9)), -9); seg = []; cur = []
            for p, zz in zip(np.stack([X, w, h], 1), h):
                if zz > 0: cur.append(p)
                elif len(cur) > 4: seg.append(np.array(cur)); cur = []
                else: cur = []
            G.setdefault(3, []); G[3] += [F(tube(q_, .15, 8, .8)) for q_ in seg if len(q_) > 4]
    g = Mat('donut', .1, (1, .7, .4)); n = g.noise(.7, 5, .6); f = g.noise(3.4, 6, .7); b = g.attr('b'); band = g.step(g.math('ABSOLUTE', g.add(b, .02)), .22, .06); col = g.ramp(g.add(g.mul(n, .65), g.mul(f, .3)), [(.28, '#e0a354'), (.5, '#c37c30'), (.75, '#935319')]); o.append(obj('massa_donut', join(D), g.done(g.mix(g.mul(band, .8), col, '#f3d7a0'), .55, g.add(f, g.mul(n, .5)), .06)))
    o.append(obj('cob_choc', join(G[0]), mat_choc(.12, ('#2c140a', '#4e2816')))); o.append(obj('cob_rosa', join(G[1]), mat_simple('rosa', [(.3, '#ee8fae'), (.7, '#fbb9cd')], .14, .8, .02, .15))); o.append(obj('cob_branca', join(G[2]), mat_simple('branca', [(.3, '#f3ead6'), (.7, '#fffaf0')], .14, .8, .02, .2))); o.append(obj('fios', join(G[3]), mat_choc(.14)))
    g = Mat('confeito'); return o + [obj('granulado', join(S), g.done(g.ramp(g.attr('rnd'), [(.0, '#e8453c'), (.2, '#f7b733'), (.4, '#fdf6e3'), (.58, '#4fa3d8'), (.75, '#6bbf59'), (.92, '#e86fa8')]), .3))]
def morango_do_amor():
    o = [plate(9.6, 1.5)]; Z = .55; sh = [(.02, 0), (1.0, .12), (1.75, .75), (2.25, 1.75), (2.4, 2.75), (2.2, 3.7), (1.6, 4.35), (.8, 4.6), (.02, 4.62)]
    m = lathe(sh, 100, 6, False); m.bump(.05, .55, 2, 3); hold = blob(wob(2.3, .12, 3, 2), .22, 0, 18, 90, 2, .03); A = join([m, hold]).move(-3.6, 1.6, Z); B_ = join([lathe(sh, 100, 6, False).bump(.05, .55, 5, 3), hold.copy()]).move(2.4, 3.4, Z)
    g = Mat('caramelo_vermelho', .12, (1, .1, .1)); n = g.noise(.6, 5); o.append(obj('casquinha', join([A, B_]), g.done(g.ramp(n, [(.3, '#8f0510'), (.6, '#bd0f1b'), (.85, '#d9303a')]), .05, g.noise(.9, 4), .03)))
    # cortado ao meio, com as camadas à mostra
    hm = lathe(sh, 90, 6, False); k = hm.v[:, 1] > 0; hm.v[:, 1] = np.where(k, hm.v[:, 1], 0); hm.f = [f for f in hm.f if max(hm.v[i, 1] for i in f) > 0]; pr = np.array(sh); 
    def cut(U, V): zz = V * 4.6 + .01; w = np.interp(zz, pr[:, 1], pr[:, 0]); s = U * 2 - 1; return s * w, 0 * U - .0 + .03 * n2(s * 3, V * 3, 1, 2), zz
    c = grid(cut, 80, 80); u = np.repeat(np.linspace(-1, 1, 80), 80); v = np.tile(np.linspace(0, 1, 80), 80); zz = v * 4.6; w = np.interp(zz, pr[:, 1], pr[:, 0]); x = u * w; de = np.minimum(w - np.abs(x), np.minimum(zz, 4.6 - zz) * 1.0); de = np.minimum(de, 2.4 - np.hypot(x * .98, (zz - 2.35))); c.a = np.clip(de / 2.3, 0, 1); T = lambda q: q.rot('x', -62).rot('z', 16).move(1.6, -4.4, Z + 2.0)
    c = c if normals(c)[:, 1].mean() < 0 else c.flip(); o.append(obj('casquinha2', T(hm), o[-1].data.materials[0])); g = Mat('corte', .2, (1, .3, .2)); a = g.attr('a'); n = g.noise(1.5, 5, .65); d = g.add(a, g.mul(g.add(n, -.5), .05)); st = g.ramp(g.add(g.mul(a, .9), g.mul(g.add(n, -.5), .3)), [(.3, '#b9141c'), (.45, '#dd3f3a'), (.7, '#f0978a'), (.95, '#f9ddcf')]); col = g.mix(g.step(d, .26, .3), '#f6e9d0', st); col = g.mix(g.step(d, .07, .04), col, '#a10a16'); o.append(obj('corte', T(c), g.done(col, .24, n, .04)))
    st = [tube(np.array([[x, y, Z + 4.3], [x + .1, y, Z + 6.5], [x + .3, y + .1, Z + 9.2]]), .19, 12) for x, y in ((-3.6, 1.6), (2.4, 3.4))]; o.append(obj('palito', join(st), mat_simple('palito', [(.3, '#cfa46a'), (.7, '#ecd3a2')], .6, 2, .03))); return o
def suco_laranja():
    h = 14.5; g = Mat('suco', .25, (1, .6, .2)); n = g.noise(.7, 6, .65); f = g.step(g.vor(4.5, vec=g.vec(warp=.4)), .2, .07); a = g.attr('a'); col = g.ramp(g.add(g.mul(n, .5), g.mul(a, .35)), [(.2, '#ee8a0a'), (.5, '#f8a51c'), (.85, '#fcbf44')]); col = g.mix(g.mul(g.attr('b'), g.add(.35, g.mul(f, .5))), col, '#ffe2a0'); o = [drink(2.9, 3.7, h, .95, 12.4, g.done(col, .2, g.mul(g.mul(f, g.attr('b')), .4), .03))]
    s = citrus(3.0, .55).rot('x', 90).rot('z', 28).move(2.9, -.9, h + .4); o.append(obj('rodela', s, mat_citrus(*ORANGE))); o.append(obj('gelo', join([ice(2.0, i).rot('x', 20 * i).rot('z', 50 * i).move(x, y, 11.5) for i, (x, y) in enumerate(((-1.2, .8), (.9, 1.3), (-.3, -1.3)))]), mat_icecube(('#f3c97a', '#fdebc4')))); o.append(straw(-1.2, .6, 3, 19.5, (-1.0, .5), ('#2f7a4a', '#4da36c'))); return o + [tumbler(2.9, 3.7, h)]
def refrigerante():
    h = 14; g = Mat('cola', .03); n = g.noise(.8, 5); a = g.attr('a'); b = g.attr('b'); f = g.vor(3.8, vec=g.vec(warp=.3)); col = g.ramp(g.add(g.mul(n, .3), g.mul(a, .6)), [(.2, '#160705'), (.6, '#2c0f08'), (.9, '#54200e')]); fo = g.ramp(f, [(.1, '#e9cfa6'), (.5, '#a8794a')]); col = g.mix(g.mul(b, .75), col, fo); o = [drink(2.8, 3.6, h, .95, 12.2, g.done(col, .1, g.mul(g.mul(f, b), -.6), .06))]
    o.append(obj('gelo', join([ice(2.1, i).rot('x', 25 * i).rot('z', 40 * i).move(x, y, 11.2 + .3 * i) for i, (x, y) in enumerate(((-1.1, .9), (1.1, .9), (.1, -1.3)))]), mat_icecube(('#b98a62', '#f0dfc8')))); o.append(obj('limao', citrus(2.5, .5).rot('x', 90).rot('z', -30).move(-2.7, -1.0, h + .2), mat_citrus(*LIME))); o.append(straw(1.2, .6, 3, 19, (1.0, .5))); return o + [tumbler(2.8, 3.6, h)]
def no_vidro(m, a, z, giro=0):
    """rodela encostada no vidro por dentro: acompanha a curva do copo"""
    x, y, t = m.v[:, 0] * math.cos(giro) - m.v[:, 1] * math.sin(giro), m.v[:, 0] * math.sin(giro) + m.v[:, 1] * math.cos(giro), m.v[:, 2]
    h = z + y; r = 3.28 + .45 * h / 8.8 + .09 - (t.max() - t); th = a + x / 3.5; m.v = np.stack([r * np.cos(th), r * np.sin(th), h], 1); return m
def caipirinha():
    rng = R3(26); h = 8.8; g = Mat('caipirinha', .2, (.8, 1, .5)); n = g.noise(.8, 6, .65); a = g.attr('a'); col = g.ramp(g.add(g.mul(n, .6), g.mul(a, .3)), [(.25, '#a9bd55'), (.5, '#cbd98a'), (.8, '#e9efc4')]); o = [drink(3.5, 3.95, h, 1.0, 7.0, g.done(col, .14, n, .03), .2)]; ic = [ice(rng.uniform(1.5, 2.1), i).rot('x', rng.uniform(0, 60)).rot('z', rng.uniform(0, 90)).move(1.9 * math.cos(i * 1.26) * (i > 0), 1.9 * math.sin(i * 1.26) * (i > 0), 6.0 + rng.uniform(-.2, .7)) for i in range(6)]; o.append(obj('gelo', join(ic), mat_icecube(('#d3dfc4', '#fafdf2'))))
    w = [no_vidro(citrus(2.2, .4), a_, z, rng.uniform(0, 6)) for a_, z in ((-1.75, 3.6), (-.35, 4.6), (-3.05, 4.7), (1.3, 4.0))]; f = [citrus(2.5, .5, 0, 64, 14).rot('x', 90).rot('z', 35).move(3.2, -1.6, h + .3), citrus(2.3, .5, 0, 64, 14).rot('x', 24).rot('z', 60).move(-.9, -.5, 7.7)]; o.append(obj('rodela', join([m.seed(.6 + i * .2) for i, m in enumerate(f)]), mat_citrus(*LIME))); o.append(obj('limao', join([m.seed(i * .17) for i, m in enumerate(w)]), mat_citrus(*LIME))); o.append(straw(-1.4, 1.0, 2, 12.8, (-.9, .7), ('#1c1c1c', '#333333'), .26)); return o + [tumbler(3.5, 3.95, h, .2, 1.0)]
def vinho():
    pr = [(3.4, 0), (3.45, .12), (3.2, .22), (1.6, .42), (.6, .9), (.38, 2.0), (.36, 6.0), (.42, 8.2), (.9, 8.9), (2.5, 9.8), (3.7, 11.4), (4.15, 13.4), (4.0, 15.8), (3.45, 18.6), (3.3, 19.6), (3.18, 19.6), (3.3, 18.5), (3.84, 15.8), (4.0, 13.4), (3.55, 11.5), (2.4, 10.05), (.9, 9.2), (.02, 9.1)]; gl = clear('copo', lathe(pr, 96, 3, False), mat_glass(.12)); w = lathe([(.02, 9.16), (.85, 9.26), (2.36, 10.12), (3.5, 11.55), (3.93, 13.2), (3.95, 13.42), (3.7, 13.44), (2, 13.42), (.02, 13.42)], 110, 5, False); w.b = smooth(3.4, 3.95, np.hypot(w.v[:, 0], w.v[:, 1])) * (w.v[:, 2] > 13.3); w.a = np.clip((w.v[:, 2] - 9) / 4.5, 0, 1); g = Mat('vinho', .05, (1, .1, .1)); n = g.noise(.5, 3); return [obj('vinho', w, g.done(g.mix(g.attr('b'), g.ramp(g.add(g.attr('a'), g.mul(n, .1)), [(.1, '#22030a'), (.7, '#3a0510'), (1, '#4f0a18')]), '#8f2436'), .06, n, .005)), gl]
def combo_burger():
    b = pl.x_salada(); bpy.data.objects.remove(b.pop(0)); o = [dens(obj('tabua', box(33, 18, 1.3, (60, 36, 3), .5), mat_wood()), .5)]
    for x in b: x.location = (-8.0, -1.2, 0)
    o += b; import pratos_mesa as pm; rng = R3(5); cup = lathe([(3.3, 0), (3.5, .1), (4.2, 7.4), (4.35, 8.0), (4.15, 8.0), (3.9, 7.2), (3.2, 1.0), (.02, 1.0)], 90, 2, False); g = Mat('copo_papel'); s = g.step(g.math('SINE', g.mul(g.math('ARCTAN2', g.sep()[1], g.sep()[0]), 14)), -.12, .12); o.append(obj('copinho', cup.move(3.2, 2.6, 1.3), g.done(g.mix(s, '#c8371f', '#f7efe0'), .6))); F = []
    for i in range(58): r, t = 3.3 * math.sqrt(rng.random()), rng.uniform(0, 6.28); F.append(fry(rng.uniform(5.5, 8.2), .82, rng).rot('z', rng.uniform(0, 90)).rot('y', 3 + 6.5 * r + rng.uniform(-10, 14)).rot('z', math.degrees(t) + rng.uniform(-30, 30)).move(3.2 + r * math.cos(t) * .95, 2.6 + r * math.sin(t) * .95, 9.0 + rng.uniform(-1, 1) + (3.3 - r) * .35).seed(rng.random()))
    o.append(obj('batata', join(F), mat_fry()))
    for x in refrigerante(): x.location = (11.0, -1.8, 1.3); o.append(x)
    return o
