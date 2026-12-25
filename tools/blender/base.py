"""Peças que aparecem em vários pratos: louça, folhas, frutas, caldas, camadas."""
from kit import *
from pratos_pizza import leaf, mat_leaf, mat_onion, mat_wood, board

def mat_china(c='#f3f0ea'):
    g = Mat('louca'); return g.done(g.mix(g.step(g.noise(.25, 3), .4, .7), c, '#ebe7df'), .16, g.noise(.4, 2), .01)
def mat_simple(name, stops, rough=.4, scale=2., bump=.04, sss=0, detail=5):
    g = Mat(name, sss); n = g.noise(scale, detail, .6); return g.done(g.ramp(n, stops), rough, n, bump)
def plate(R=13, rim=1.9, z0=.55):
    """prato: devolve o objeto; o fundo fica em z0; borda redonda com vários pontos, para a curva não dobrar sobre si mesma"""
    w = R * .64; f = lambda a, b, r: (r, a[1] + (b[1] - a[1]) * (r - a[0]) / (b[0] - a[0])); A, B, C, D = (R * .7, .45), (R - .62, rim - .17), (R - .62, rim + .02), (R * .74, z0 + .42)
    p = [(R * .42, 0), (R * .5, 0), (R * .52, .22), A, f(A, B, R - 2.1), f(A, B, R - 1.2), B, (R - .3, rim - .1), (R - .13, rim - .05), (R - .035, rim), (R, rim + .05), (R - .035, rim + .1), (R - .13, rim + .12), (R - .3, rim + .1), C, f(C, D, R - 1.2), f(C, D, R - 2.1), D, (w, z0 + .03), (w * .7, z0), (w * .3, z0), (.02, z0)]
    return dens(obj('prato', lathe(p, 112, 2, False), mat_china()), .42)
def blob(rfn, h, z=0, nr=30, nt=140, seed=0, rough=.1, dome=.0, e=5):
    """poça/montinho: rfn(t) é o raio da borda"""
    def fn(U, V):
        t = U * 2 * np.pi; r = rfn(t) * V; x, y = r * np.cos(t), r * np.sin(t); q = np.sqrt(np.clip(1 - V ** e, 0, 1)); return x, y, z + h * q + dome * (1 - V ** 2) + rough * q * n2(x, y, .8, seed, 3)
    m = grid(fn, nt, nr, True).flip(); m.a = np.tile(np.arange(nr) / (nr - 1), nt); return m
def wob(R, amp=.12, seed=0, k=2.):
    return lambda t: R * (1 + amp * n2(np.cos(t) * k, np.sin(t) * k, 1, seed, 3))
def coat(outline, ztop, drop, th=.3, inner=.0, seed=0, nt=220, nv=46, rough=.06, sag=.0, dome=0.):
    """cobertura que escorre: outline(t)->(x,y) da borda; drop(t) quanto desce"""
    def fn(U, V):
        t = U * 2 * np.pi; ox, oy = outline(t); d = drop(t); L = np.hypot(ox, oy); nx, ny = ox / L, oy / L; k = V / .5; w = np.clip((V - .5) / .5, 0, 1); a = np.clip(w / .22, 0, 1) * np.pi / 2; g = np.clip((w - .22) / .78, 0, 1)
        f = np.clip(k, inner, 1); thk = th * (1 - .0 * g) * np.sqrt(np.clip(1 - np.clip((g - .55) / .45, 0, 1) ** 2.2, 0, 1)) * (1 + .55 * smooth(.25, .75, g) * (d > np.median(d))); off = np.where(w > 0, thk * np.sin(a), 0) - .06 * (w >= 1)
        x = ox * f + nx * off; y = oy * f + ny * off; z = np.where(w > 0, ztop + np.where(w < .22, th * np.cos(a) , 0) - g * d, ztop + th + dome * (1 - k ** 2)); z = z + rough * n2(x, y, .9, seed, 3) * (1 - w); return x, y, z
    m = grid(fn, nt, nv, True).flip(); m.a = np.tile(np.arange(nv) / (nv - 1), nt); return m
def rect(x, y, p=8):
    """contorno de retângulo com cantos suaves"""
    def f(t): c, s = np.cos(t), np.sin(t); k = (np.abs(c * 2 / x) ** p + np.abs(s * 2 / y) ** p) ** (-1 / p); return k * c, k * s
    return f
def circ(R): return lambda t: (R * np.cos(t), R * np.sin(t))
def drips(base, amp, k=3., seed=0, sharp=1.6):
    return lambda t: base + amp * np.clip(n2(np.cos(t) * k, np.sin(t) * k, 1, seed, 2) * 1.6 + .25, 0, 1) ** sharp
def wedge(m, x, L, ang, r0=0.):
    """leva um bloco (largura x, comprimento L) para uma fatia de torta com a ponta na frente"""
    v = m.v; u = v[:, 0] / x * 2; r = r0 + (v[:, 1] / L + .5) * L; t = u * math.radians(ang) / 2; m.v = np.stack([np.maximum(r, .12) * np.sin(t), np.maximum(r, .12) * np.cos(t) - r0 - L / 2, v[:, 2]], 1); m.rest = m.v.copy(); return m

# frutas e folhas
def mat_raspberry(): g = Mat('framboesa', .25, (1, .2, .2)); n = g.noise(2, 3); return g.done(g.ramp(g.add(g.mul(n, .6), g.mul(g.attr('a'), .4)), [(.25, '#6d0719'), (.5, '#a60f2b'), (.8, '#cf3049')]), .3, n, .03)
def raspberry(r=.95, seed=0):
    ms = []; rng = np.random.default_rng(seed); n = 60
    for i in range(n):
        z = 1 - 2 * (i + .5) / n; t = i * 2.39996; s = math.sqrt(1 - z * z); w = 1 - .25 * max(z, 0)
        b = ball(.24 * r * rng.uniform(.9, 1.1), 10, 7); b.a[:] = np.clip(.5 + b.v[:, 2] / r, 0, 1); ms.append(b.move(r * .8 * s * math.cos(t) * w, r * .8 * s * math.sin(t) * w, r * 1.0 * z).seed(rng.random()))
    m = join(ms); return m.move(0, 0, r * 1.1)
def mat_blueberry(): g = Mat('mirtilo', .05); n = g.noise(1.6, 5, .65); return g.done(g.mix(g.mul(g.attr('a'), .8), g.ramp(n, [(.3, '#1b2140'), (.55, '#364575'), (.8, '#6f7fa6')]), '#0e1024'), .55, n, .03)
def blueberry(r=.7, seed=0):
    m = ball(r, 28, 20); q = np.hypot(m.v[:, 0], m.v[:, 1]) / r; up = m.v[:, 2] > 0; t = np.arctan2(m.v[:, 1], m.v[:, 0]); star = .32 + .06 * np.cos(5 * t); d = np.where(up, smooth(star + .05, star - .12, q), 0); m.v[:, 2] -= d * r * .28; m.v[:, 2] += np.where(up, np.exp(-((q - star - .05) / .07) ** 2) * r * .1, 0); m.a = d
    m.v[:, 2] *= .92; return m.move(0, 0, r * .92).seed(seed * .17)
def mat_strawberry():
    # corte: a = distância do centro do corte (0..1), b = 1 na face cortada
    g = Mat('morango', .2, (1, .2, .15)); n = g.noise(2, 4); skin = g.ramp(n, [(.3, '#9c0d12'), (.7, '#cf1f20')]); seeds = g.step(g.vor(2.6, rand=.35), .2, .12); skin = g.mix(seeds, skin, '#e0b257')
    fl = g.ramp(g.add(g.attr('a'), g.mul(g.add(n, -.5), .35)), [(.05, '#f7e1d2'), (.35, '#f0a394'), (.7, '#dc4038'), (.95, '#b3151a')]); return g.done(g.mix(g.attr('b'), skin, fl), .28, g.add(g.mul(n, .5), g.mul(seeds, -.4)), .05)
def strawberry_half(r=1.5, seed=0):
    def fn(U, V):
        t = (U - .5) * np.pi; k = np.clip(V, .002, .998); w = r * (np.sin(np.pi * k ** .75) ** .75) * (1 - .22 * k); return w * np.sin(t), (k - .5) * r * 2.5, w * np.cos(t) * .85
    s = grid(fn, 26, 26); s.b[:] = 0
    def cut(U, V): k = np.clip(V, .002, .998); w = r * (np.sin(np.pi * k ** .75) ** .75) * (1 - .22 * k); return (U * 2 - 1) * w, (k - .5) * r * 2.5, 0 * U - .03 * np.cos((U - .5) * 3)
    c = grid(cut, 17, 26).flip(); u = np.repeat(np.arange(17) / 16, 26); v = np.tile(np.arange(26) / 25, 17); c.a = np.maximum(np.abs(u * 2 - 1), np.abs(v * 2 - 1) ** 2); c.b[:] = 1; return join([s, c]).seed(seed * .31)
def mint(L=2.6, n=3, seed=0):
    ms = []
    for i in range(n): k = L * (1 - .12 * i); ms.append(leaf(4, 2.5, .3, seed + i).scale(k / 4).move(0, k * .5, .1).rot('x', 18 + 8 * i).rot('z', i * 360 / n + 20 * seed))
    return join(ms)
def mat_mint(): return mat_leaf('#1f5a1e', '#5fa53a')
def mat_choc(gloss=.22, c=('#2a110a', '#4a2113')): g = Mat('chocolate', .05); n = g.noise(1.2, 4); return g.done(g.ramp(n, [(.3, c[0]), (.75, c[1])]), gloss, n, .03)
def crumb(name, stops, pore='#7a4a20', scale=1., bump=.2, rough=.85, sss=.08, dens_=.5):
    """miolo de bolo/pão: poros de tamanhos variados + migalhas"""
    g = Mat(name, sss); w = g.vec(warp=.5, wscale=2.2 * scale); p1 = g.step(g.vor(2.4 * scale, vec=w), .36, .1); p2 = g.step(g.vor(6 * scale, vec=w), .34, .1); mask = g.step(g.noise(1.6 * scale, 4), .62 - dens_ * .25, .7 - dens_ * .2); p = g.math('MAXIMUM', g.mul(p1, mask), g.mul(p2, .6)); n = g.noise(4 * scale, 6, .7)
    col = g.mix(g.mul(p, .6), g.ramp(n, stops), pore); return g, col, p, n
def mat_crumb(name, stops, **k):
    r = k.pop('rough', .85); b = k.pop('bump', .2); g, col, p, n = crumb(name, stops, **k); return g.done(col, r, g.add(g.mul(p, -.7), g.mul(n, .5)), b)
