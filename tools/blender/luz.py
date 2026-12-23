"""Luz de estúdio do visualizador (panorama .hdr pequeno): janela grande quente à esquerda, preenchimento frio à direita, contraluz e mesa clara."""
import numpy as np, cv2, sys
W, H = 512, 256; y, x = np.mgrid[0:H, 0:W]; az = (x + .5) / W * 360 - 180; el = 90 - (y + .5) / H * 180
im = np.zeros((H, W, 3)); t = np.clip((el + 20) / 110, 0, 1)[..., None]; im += np.array([.28, .26, .23]) * (1 - t) + np.array([.46, .46, .48]) * t; im[el < -8] = [.44, .41, .37]; im += (np.exp(-((el - 14) / 24) ** 2) * .85)[..., None]  # preenchimento em volta: a frente do prato não fica escura
def soft(a, e, w, h, p, c, k=6):
    global im; d = (np.abs((az - a + 180) % 360 - 180) * np.cos(np.radians(e)) / w) ** k + (np.abs(el - e) / h) ** k; im += (np.exp(-d))[..., None] * np.array(c) * p
soft(-62, 46, 30, 21, 11, (1, .94, .85)); soft(95, 30, 26, 24, 1.2, (.88, .94, 1)); soft(150, 22, 18, 9, 1.8, (1, .97, .92)); soft(20, 80, 60, 9, 1.2, (1, 1, 1))
cv2.imwrite(sys.argv[1], im[:, :, ::-1].astype(np.float32))
