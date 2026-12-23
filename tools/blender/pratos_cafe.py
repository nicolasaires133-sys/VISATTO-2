from base import *
from pratos_doces import coffee_bean, berries, mat_berry_sauce, mat_choc

def cup(R, H, z, th=.28, foot=.62):
    """xícara: corpo + asa"""
    f = R * foot; pr = [(f * .8, .12), (f * .92, 0), (f, .06), (f * .99, .3), (R * .86, H * .32), (R * .98, H * .68), (R, H - .12), (R - th * .4, H), (R - th, H - .12), (R * .98 - th, H * .68), (R * .86 - th, H * .36), (f * .7, .55), (.02, .5)]; b = lathe(pr, 112, 3, False)
    t = np.linspace(-1.35, 1.4, 34); hx = R * (.9 + np.cos(t) * .5 * (1 + .12 * np.sin(t)) - .22 * smooth(-.6, -1.35, t)); hz = H * .56 + np.sin(t) * H * .3; w = .3 * (1 + .35 * np.abs(t / 1.4) ** 3) * (R / 4) ** .4; h = tube(np.stack([hx, 0 * t, hz], 1), w, 14, 1, (0, 1, 0)); h.v[:, 1] *= 1.35; return join([b, h]).move(0, 0, z)
def saucer(R): return lathe([(R * .42, 0), (R * .5, 0), (R * .53, .2), (R * .75, .55), (R * .98, 1.15), (R, 1.28), (R * .97, 1.33), (R * .74, .85), (R * .56, .62), (R * .46, .56), (R * .42, .48), (.02, .48)], 112, 2, False)
def biscotti(): 
    m = box(5.4, 1.7, 1.2, (40, 14, 9), .4); m.v[:, 1] += .035 * m.v[:, 0] ** 2; m.bump(.1, 1.2, 3, 3); g, col, p, n = crumb('biscoito', [(.3, '#b9793a'), (.6, '#d9a662'), (.8, '#ecca90')], '#7a4517', .9, sss=.05); return m, g.done(col, .75, g.add(g.mul(p, -.7), g.mul(n, .5)), .12)
def liquid(R, z, th=.0, nt=220, nr=80):
    m = grid(lambda U, V: (V * R * np.cos(U * 2 * np.pi), V * R * np.sin(U * 2 * np.pi), z + .09 * smooth(.93, 1, V)), nt, nr, True).flip(); m.a = np.tile(np.arange(nr) / (nr - 1), nt); return m
def espresso():
    o = [dens(obj('louca', join([saucer(6.1), cup(3.35, 5.4, .48)]), mat_china()), .5)]; g = Mat('crema', .1, (1, .5, .2)); w = g.vec(warp=1.6, wscale=.5); n = g.noise(1.1, 7, .62, w, .8); a = g.attr('a'); f = g.step(g.vor(5.5, vec=g.vec(warp=.3)), .22, .06); col = g.ramp(g.add(g.mul(n, .85), g.mul(a, .12)), [(.3, '#5f2f10'), (.46, '#9a5a22'), (.6, '#c58a45'), (.78, '#e0b173')]); col = g.mix(g.step(a, .93, 1), col, '#7a441a'); col = g.mix(g.mul(f, .3), col, '#f0cd97')
    o.append(obj('crema', liquid(2.98, 4.95), g.done(col, .3, g.add(g.mul(n, .3), g.mul(f, .4)), .03))); m, mt = biscotti(); return o + [obj('biscoito', m.scale(.62).rot('y', 0).rot('z', 40).move(-2.9, -3.2, 1.0), mt)]
def cappuccino():
    o = [dens(obj('louca', join([saucer(7.6), cup(4.9, 6.3, .48, foot=.55)]), mat_china()), .5)]; m = liquid(4.5, 6.0, nt=360, nr=150); m.v[:, 2] += .22 * (1 - m.a ** 2); x, y = m.v[:, 0] / 4.5, m.v[:, 1] / 4.5
    # desenho no leite: coração em camadas, com a ponta virada para quem toma
    hx, hy = x / .6, (y + .3) / .72; d = np.hypot(hx, hy - .62 * np.sqrt(np.abs(hx) + 1e-6)) + .05 * n2(x, y, 3, 4, 2); m.b = smooth(1.0, .95, d) * (1 - .9 * np.exp(-((d - .74) / .045) ** 2)) * (1 - .8 * np.exp(-((d - .46) / .04) ** 2))
    g = Mat('espuma', .2, (1, .7, .4)); a = g.attr('a'); n = g.noise(1.3, 6, .6); f = g.step(g.vor(6, vec=g.vec(warp=.3)), .2, .05); cof = g.ramp(g.add(g.mul(n, .8), g.mul(a, .12)), [(.3, '#7a3f16'), (.55, '#a5622a'), (.75, '#c08242')]); mk = g.ramp(n, [(.3, '#f3e2c4'), (.7, '#fdf4e2')]); k = g.step(g.add(g.attr('b'), g.mul(g.add(n, -.5), .3)), .35, .6); col = g.mix(k, cof, mk); col = g.mix(g.step(a, .95, 1), col, '#d9b182'); col = g.mix(g.mul(f, .14), col, '#6d3a18')
    o.append(obj('espuma', m, g.done(col, .42, g.add(g.mul(k, .5), g.mul(f, -.3)), .035))); b, mt = biscotti(); return o + [obj('biscoito', b.scale(.72).rot('z', 38).move(-3.9, -4.3, 1.1), mt)]
def paes_de_queijo():
    rng = np.random.default_rng(5); o = [plate(9.5, 1.7)]; ms = []; P = [(2.75 * math.cos(a), 2.75 * math.sin(a), 0) for a in np.arange(5) * 2 * math.pi / 5 + .3] + [(.1, .1, 3.0)]
    for i, (x, y, z) in enumerate(P):
        r = rng.uniform(2.25, 2.5); m = ball(r, 90, 64); m.v[:, 2] *= .86; h = m.v[:, 2]; m.v[:, 2] = np.where(h < -r * .55, -r * .55 + (h + r * .55) * .25, h); m.bump(.22, .55, i * 7, 3); m.bump(.1, 1.7, i * 3 + 1, 3); m.a = np.clip((m.v[:, 2] + r * .6) / (r * 1.5), 0, 1); ms.append(m.rot('z', rng.uniform(0, 360)).move(x, y, .55 + r * .6 + z).seed(rng.random()))
    g = Mat('pao_queijo', .12, (1, .7, .3)); w = g.vec(warp=.55, wscale=.9); e = g.vor(.62, 'DISTANCE_TO_EDGE', w); n = g.noise(.7, 6, .62); f = g.noise(3, 6, .7); x = g.add(g.add(g.mul(g.attr('a'), .42), g.mul(n, .5)), g.mul(f, .16)); col = g.ramp(x, [(.25, '#f3dc9c'), (.42, '#ecc673'), (.58, '#d99c41'), (.76, '#ab6420')]); cr = g.mul(g.step(e, .07, .01), g.step(n, .5, .62)); col = g.mix(g.mul(cr, .4), col, '#f7e3a8'); sp = g.step(g.vor(1.4, vec=w), .16, .06); col = g.mix(g.mul(sp, .55), col, '#8f4c14')
    return o + [obj('paes', join(ms), g.done(col, .55, g.math('SUBTRACT', g.add(g.mul(f, .5), g.mul(n, .4)), g.mul(cr, .8)), .16))]
def croissant():
    N, S = 260, 72
    def fn(U, V):
        s = V * 2 - 1; t = U * 2 * np.pi; ang = s * 1.18; Rc = 6.3; cx, cy = Rc * np.sin(ang), Rc * (np.cos(ang) - .62); env = np.clip(1 - np.abs(s) ** 2.3, 0, 1) ** .62; ph = np.abs(s) * 5.2 - .32 * np.cos(t) * np.sign(s) * 0 + .16 * np.sin(t); fr = ph - np.floor(ph); step = (1 - fr) ** .7; r = 2.95 * env * (.86 + .2 * step) + .22; r = r * (1 + .035 * n2(s * 6, t * 1.5, 1, 3, 2))
        nx, ny = np.sin(ang), np.cos(ang); lx = r * np.cos(t); return cx + nx * lx, cy + ny * lx, r * .84 * np.sin(t) * np.where(np.sin(t) < 0, .72, 1) + 1.9 * env ** .5 * .92
    m = grid(fn, S, N, True, True); V = np.r_[np.tile(np.arange(N) / (N - 1), S), 0, 1]; U = np.r_[np.repeat(np.arange(S) / S, N), 0, 0]; s = V * 2 - 1; ph = np.abs(s) * 5.2 + .16 * np.sin(U * 2 * np.pi); m.a = 1 - (ph - np.floor(ph)); m.b = np.clip(.5 + .5 * np.sin(U * 2 * np.pi), 0, 1); m.c = ph; m.bump(.07, 1.2, 4, 3); m.v[:, 2] -= m.v[:, 2].min()
    g = Mat('croissant', .1, (1, .6, .3)); a = g.attr('a'); n = g.noise(.6, 5, .6); ly = g.noise(1, 5, .6, g.vec((.5, .5, .5))); st = g.math('SINE', g.add(g.mul(g.attr('c'), 62), g.mul(ly, 9))); f = g.noise(3.5, 6, .7); x = g.add(g.add(g.add(g.mul(a, .34), g.mul(g.attr('b'), .22)), g.mul(n, .36)), g.mul(f, .12)); col = g.ramp(x, [(.24, '#f2d79c'), (.42, '#dfa44e'), (.6, '#bb6c22'), (.8, '#7d3a0e')]); col = g.mix(g.mul(g.mul(g.step(st, .3, 1), g.step(n, .35, .6)), .2), col, '#f0cd8a')
    fl = join([sheet(lambda U, V, q=q: ((U - .5) * q[2], (V - .5) * q[3], .06 + .08 * np.sin(U * 5 + q[0])), 8, 6, .04).rot('z', q[4]).move(q[0], q[1], .55).seed(q[4] / 360) for q in np.random.default_rng(1).uniform([-6.5, -6, .3, .2, 0], [6.5, -2.4, .9, .6, 360], (16, 5))]); fl.a[:] = .6; fl.b[:] = .6
    return [plate(11, 1.6), obj('croissant', join([m.move(0, -.6, .55), fl]), g.done(col, g.mixf(a, .52, .27), g.add(g.mul(st, .07), g.mul(f, .5)), .1))]
def coxinha():
    ms = []; rng = np.random.default_rng(9)
    for i, (x, y, rz) in enumerate(((-3.2, .4, 20), (3.2, -.5, -40))):
        m = lathe([(.05, 0), (1.9, .05), (2.75, .8), (3.05, 2.1), (2.7, 3.6), (1.85, 5.1), (1.0, 6.5), (.45, 7.6), (.03, 8.1)], 130, 16, False); h = m.v[:, 2] / 8.1; m.v[:, 0] += .5 * h ** 2.4; m.v[:, :2] *= (1 + .03 * np.sin(2 * np.arctan2(m.v[:, 1], m.v[:, 0]) + i))[:, None]; m.bump(.1, 1, i, 2); m.bump(.1, 4.2, i + 5, 2, ); m.a = h; ms.append(m.rot('z', rz).move(x, y, .55).seed(i * .4))
    g = Mat('empanado', .08, (1, .6, .3)); v = g.vor(4.2, vec=g.vec(warp=.25, wscale=3)); r = g.vor(4.2, vec=g.vec(warp=.25, wscale=3), out='Color'); rr = g.sep(r)[0]; n = g.noise(.5, 5, .6); f = g.noise(6, 5, .7); x = g.add(g.add(g.mul(n, .5), g.mul(rr, .22)), g.mul(f, .22)); col = g.ramp(x, [(.28, '#e7ae58'), (.45, '#cf8630'), (.6, '#ab5d1a'), (.8, '#74360c')])
    return [plate(9, 1.5), obj('coxinhas', join(ms), g.done(col, .55, g.add(g.mul(v, -.9), g.mul(f, .5)), .17))]
def bread_mat():
    # a = casca (0..1), b = face tostada, c = marca da chapa
    g, white, p, n = crumb('pao_forma', [(.3, '#f0ddb4'), (.7, '#fbf1d8')], '#d3b27c', 1.3, dens_=.6); f = g.noise(2.6, 6, .7); big = g.noise(.45, 4); tst = g.ramp(g.add(g.mul(f, .4), g.mul(big, .6)), [(.3, '#ebc27a'), (.5, '#d49a47'), (.7, '#ab6826')]); crust = g.ramp(f, [(.3, '#8a4a18'), (.7, '#c07f38')]); col = g.mix(g.attr('b'), white, tst); mk = g.mul(g.step(g.add(g.math('SINE', g.mul(g.attr('c'), 3.0)), g.mul(g.add(f, -.5), .7)), .55, .95), g.step(g.attr('b'), .85, .95)); col = g.mix(g.mul(mk, .8), col, '#5a2b0d'); col = g.mix(g.attr('a'), col, crust); return g.done(col, .8, g.math('SUBTRACT', g.add(g.mul(p, -.5), g.mul(f, .5)), g.mul(mk, .4)), .13)
def tri_prism(L, h, n=46, nz=7, off=0., drop=None):
    """metade de sanduíche: triângulo com o corte no lado comprido (y=0) e a ponta atrás"""
    m = box(1, 1, h, (n, n, nz), .001); u, v = m.v[:, 0] + .5, m.v[:, 1] + .5; k = (L / 2 + off) * (1 - v * .985); m.v[:, 0] = (u * 2 - 1) * k; m.v[:, 1] = v * (L / 2 + off); m.b = v.copy(); m.c = np.abs(u * 2 - 1); return m
def misto_quente():
    L = 15.2; o = [plate(12, 1.7)]; bs, hs, cs = [], [], []
    for i, (x, y, rz, zz) in enumerate(((0.2, .5, 8, 0), (-.4, -4.6, -6, 0))):
        def T(m): 
            m.rest = m.v.copy(); return m.rot('z', rz).move(x, y, .55 + zz)
        z = 0
        for k in range(2):
            h = 1.35; m = tri_prism(L, h); v, u = m.b.copy(), m.c.copy(); zc = m.v[:, 2] / h; out = np.maximum(u, 0) > .985; m.a = np.where(out, 1., 0) * (v > .0); face = (zc > .97) if k else (zc < .03); m.b = face * 1.; gx = (m.v[:, 0] + m.v[:, 1]) / math.sqrt(2); m.c = gx; m.b = m.b * (1. if k else .8); r = np.clip(u, 0, 1) ** 14 * .28 * np.sign(zc - .5) * -1 * (np.abs(zc - .5) * 2) ** 2; m.v[:, 2] += r + .07 * n2(m.v[:, 0], m.v[:, 1], .6, i * 3 + k, 3); m.bump(.03, 1.6, k); bs.append(T(m.move(0, 0, z)).seed(.3 * i + .13 * k)); z += h
            if k == 0:
                for q in range(3): hm = tri_prism(L + .3, .2, 44, 2, .12); hm.v[:, 2] += .1 * n2(hm.v[:, 0], hm.v[:, 1] , .7, q + i * 5, 2) - .14 * smooth(.6, -.1, hm.v[:, 1]) * (.5 + np.sin(hm.v[:, 0] * .9 + q)); hs.append(T(hm.move(0, -.1 * q + .05, z)).seed(.2 * q + .5 * i)); z += .2
                c = tri_prism(L + .2, .42, 70, 6, .1); fr = smooth(.7, 0, c.v[:, 1]); d = np.clip(n2(c.v[:, 0], c.v[:, 0] * 0 + i, .55, 3, 2) * 1.5 + .3, 0, 1); lo = c.v[:, 2] < .22; c.v[:, 1] -= fr * (.22 + .22 * d); c.v[:, 2] -= fr * d * .85 * (1 - c.v[:, 2] / .42 * .75); c.bump(.05, 1.0, i, 2); cs.append(T(c.move(0, 0, z - .02)).seed(.4 * i)); z += .38
    g = Mat('presunto', .2, (1, .5, .4)); n = g.noise(1.2, 5); ham = g.done(g.ramp(n, [(.3, '#d17c74'), (.7, '#ecab9e')]), .32, n, .05); g = Mat('queijo_prato', .2, (1, .7, .3)); n = g.noise(.8, 4); ch = g.done(g.ramp(n, [(.3, '#efb947'), (.7, '#fbd983')]), .24, n, .05)
    return o + [obj('pao', join(bs), bread_mat()), obj('presunto', join(hs), ham), obj('queijo', join(cs), ch)]
def cake_slice(name, L=11, W=5.6, H=5.6, ang=30, r0=1.0, stops=None, pore='#a34f0c', scale=1., bump=.18):
    m = box(W, L, H, (40, 70, 38), .16); m.a = m.v[:, 2] / H; a = m.a.copy(); m = wedge(m, W, L, ang, r0); m.a = a; m.bump(.09, 1.1, 2, 3); return m
def outline_of(m, pad=0.):
    P = m.v[:, :2]; s = np.linspace(0, 2 * np.pi, 240, endpoint=False); H = np.max(P @ np.stack([np.cos(s), np.sin(s)]), 0) + pad
    def f(q):
        k = q.ravel()[::q.shape[1]] if q.ndim == 2 else q; r = np.array([np.min(np.where(np.cos(a - s) > .05, H / np.maximum(np.cos(a - s), .05), 1e9)) for a in k]); r = np.repeat(r[:, None], q.shape[1], 1) if q.ndim == 2 else r; return r * np.cos(q), r * np.sin(q)
    return f
def bolo_cenoura():
    X, Y, H = 6.2, 9, 5.2; m = box(X, Y, H, (44, 60, 38), .2); m.bump(.1, 1.0, 2, 3); m.v[:, 2] += (m.v[:, 2] > H * .9) * .2 * n2(m.v[:, 0], m.v[:, 1], .4, 1); g, col, p, n = crumb('cenoura', [(.3, '#e07f10'), (.55, '#f5a12a'), (.8, '#fdc45c')], '#a9560a', 1.1, dens_=.75, sss=.12); fl = g.step(g.vor(2.2, vec=g.vec((1, .5, 1.6), warp=.4)), .12, .05); col = g.mix(g.mul(fl, .6), col, '#e2560c'); bottom = g.step(g.sep()[2], .35, .1); col = g.mix(g.mul(bottom, .7), col, '#94500f')
    c = coat(rect(X + .15, Y + .15), H + .02, drips(.45, 2.6, 4, 6, 1.3), .34, seed=8, nt=300, nv=70, rough=.09, dome=.08); return [plate(10.5, 1.6), obj('bolo', m.rot('z', 24).move(0, 0, .55), g.done(col, .85, g.add(g.mul(p, -.7), g.mul(n, .5)), .2)), obj('cobertura', c.rot('z', 24).move(0, 0, .55), mat_choc(.16, ('#2c1209', '#532813')))]
def cheesecake():
    rng = np.random.default_rng(7); o = [plate(11, 1.6)]; b = wedge(box(6.6, 11, 1.1, (40, 66, 7), .15), 6.6, 11, 34, .8).bump(.16, 1.6, 1, 3); g = Mat('base', .03); n = g.noise(2, 7, .75); v = g.vor(3, vec=g.vec(warp=.4)); o.append(obj('base', b.move(0, 0, .55), g.done(g.ramp(g.add(g.mul(n, .7), g.mul(v, .3)), [(.3, '#7a4517'), (.55, '#ab6e2f'), (.8, '#d09a55')]), .9, g.add(n, g.mul(v, -.5)), .16)))
    c = wedge(box(6.5, 10.9, 3.9, (40, 66, 26), .18), 6.5, 10.9, 34, .8); h = c.v[:, 2] / 3.9; c.bump(.05, .7, 3, 3); o.append(obj('creme', c.move(0, 0, 1.6), mat_simple('cream', [(.3, '#f2dfb4'), (.7, '#fdf2d6')], .5, 1.4, .07, .2, 7))); top = coat(outline_of(c, .04), 5.5, drips(.35, 2.0, 3.5, 4, 1.4), .24, seed=3, nt=300, nv=60, rough=.05); o.append(obj('calda', top, mat_berry_sauce()))
    sp = [('f', -1.6, 3.7), ('s', .6, 3.6), ('m', 2.2, 4.0), ('m', -.5, 2.3), ('f', 1.4, 1.9), ('m', -.2, .7), ('f', .1, -.8), ('m', -3.0, 4.6), ('m', .1, -2.4), ('f', -5.2, -3.0, -5.25), ('m', -4.0, -4.1, -5.25)]; return o + berries(sp, rng, 5.72) + [obj('hortela', mint(2.4, 3, 2).move(1.0, 3.2, 6.6), mat_mint())]
def pao_na_chapa():
    o = [plate(12.5, 1.7)]; ms = []
    for i, (y, rz, z) in enumerate(((2.9, 4, 0), (-3.0, -5, 0))):
        L, W, H = 15.5, 6.4, 2.7; ol = lambda t: (np.sign(np.cos(t)) * np.abs(np.cos(t)) ** .88 * L / 2 * (1 + .015 * np.sin(5 * t + i)), np.sign(np.sin(t)) * np.abs(np.sin(t)) ** .85 * W / 2 * (1 + .03 * np.sin(3 * t + i)))
        def top(U, V): t = U * 2 * np.pi; x, y = ol(t); return x * V, y * V, H - .32 * (1 - V ** 3) * 1.0 + .14 * n2(x * V, y * V, .8, i, 3) * (1 - V ** 6)
        def shell(U, V): t = U * 2 * np.pi; x, y = ol(t); p = V * np.pi / 2; k = np.sin(p) ** .7; return x * k * (1 + .02 * np.sin(p * 2)), y * k * (1 + .05 * np.sin(p * 2)), H * (1 - np.cos(p) ** .8) * 1.0
        a = grid(top, 170, 46, True).flip(); a.b[:] = 1; a.c = np.tile(np.arange(46) / 45, 170); s = grid(shell, 170, 40, True); s.bump(.1, .6, i, 3); s.b[:] = 0; j = join([a, s]); ms.append(j.rot('z', rz).move(0, y, z + .55).seed(i * .4))
    g, white, p, n = crumb('miolo', [(.3, '#f3dfae'), (.7, '#fcf0cd')], '#d8b073', .9, dens_=.7); big = g.noise(.4, 4, .55); f = g.noise(3, 6, .7); t = g.add(g.add(g.mul(big, .7), g.mul(f, .3)), g.mul(g.attr('c'), .1)); tst = g.mix(g.step(t, .42, .56), white, g.ramp(t, [(.44, '#e8b358'), (.58, '#c9812c'), (.72, '#8a4a14')])); crust = g.ramp(g.add(g.mul(n, .3), g.mul(g.noise(.5, 5), .7)), [(.3, '#e3ab5c'), (.5, '#c98035'), (.7, '#9a5418')]); b = g.attr('b'); bt = g.mul(b, g.step(g.noise(.55, 3), .46, .6))
    o.append(obj('pao', join(ms), g.done(g.mix(g.mul(bt, .25), g.mix(b, crust, tst), '#f6c23c'), g.mixf(bt, .62, .2), g.add(g.mul(p, -.6), g.mul(f, .4)), .15))); bu = []
    for x, y, r in ((-2.4, 3.0, 11), (2.6, -2.8, -20)): bu.append(box(2.3, 1.7, .55, (14, 12, 6), .25).bump(.08, .9, int(abs(x) * 9)).rot('z', r).move(x, y, .55 + 2.45))
    return o + [obj('manteiga', join(bu), mat_simple('manteiga', [(.3, '#f7cf58'), (.7, '#fde594')], .2, .8, .03, .3))]
def cookies():
    rng = np.random.default_rng(12); o = [plate(9.5, 1.6)]; ms, ch = [], []
    for i, (x, y, z, tx, rz) in enumerate(((-.3, .4, .55, 0, 0), (.5, -.2, 2.0, 4, 80), (3.6, -2.4, 2.5, 42, -52))):
        R = 4.5; m = blob(wob(R, .05, i, 2.4), 1.25, 0, 60, 150, i, .16, .22, 4); un = disc(R * .93, .2, 80, 10, .05); un.a[:] = 1; m.bump(.09, 1.6, i, 3); grp = [m, un]; cs = []
        for px, py in scatter(20, R * .86, 1.0, rng): s = rng.uniform(.55, .95); hh = 1.35 + .1 * n2(np.array([px]), py, .8, i)[0] - .25 * (math.hypot(px, py) / R) ** 4; cs.append(box(s, s * .85, .55, (6, 6, 4), .15).bump(.05, 1.4, int(px * 9)).rot('x', rng.uniform(-15, 15)).rot('z', rng.uniform(0, 360)).move(px, py, hh - .3).seed(rng.random()))
        f = lambda q: q.rot('x', tx).rot('z', rz).move(x, y, z); ms.append(f(join(grp)).seed(i * .3)); ch.append(f(join(cs)))
    g = Mat('cookie', .06, (1, .6, .3)); w = g.vec(warp=.8, wscale=.8); e = g.vor(.55, 'DISTANCE_TO_EDGE', w); cr = g.step(e, .1, .02); n = g.noise(1, 7, .7); f = g.noise(4, 6, .75); x = g.add(g.add(g.mul(n, .55), g.mul(f, .25)), g.mul(g.attr('a'), .18)); col = g.ramp(x, [(.3, '#e2b26b'), (.5, '#cc8f45'), (.68, '#a5642a'), (.85, '#73400f' )]); col = g.mix(g.mul(cr, .15), col, '#efc988')
    return o + [obj('cookies', join(ms), g.done(col, .8, g.math('SUBTRACT', g.add(g.mul(f, .6), g.mul(n, .4)), g.mul(cr, .6)), .17)), obj('gotas', join(ch), mat_choc(.3, ('#2a120a', '#4d2714')))]
