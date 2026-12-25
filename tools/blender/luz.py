"""Luz de estúdio do visualizador (panorama .hdr pequeno): janela forte e quente à esquerda, contraluz atrás e sala mais escura, para dar volume e brilho.
Mudou? Troque o número do arquivo em public/luz. Uso: python3 luz.py ../../public/luz/estudio-2.hdr"""
import numpy as np, cv2, sys
W, H = 512, 256; y, x = np.mgrid[0:H, 0:W]; az = (x + .5) / W * 360 - 180; el = 90 - (y + .5) / H * 180
P = (.5, .42, 19, 13, 11)  # ambiente, preenchimento, janela (força, largura, altura)
im = np.zeros((H, W, 3)); t = np.clip((el + 20) / 110, 0, 1)[..., None]; im += (np.array([.28, .255, .22]) * (1 - t) + np.array([.42, .42, .45]) * t)*P[0]/.8; im[el < -8] = np.array([.42, .385, .335])*P[0]/.7; im += (np.exp(-((el - 14) / 24) ** 2) * P[1])[..., None]
def soft(a, e, w, h, p, c, k=6):
    global im; d = (np.abs((az - a + 180) % 360 - 180) * np.cos(np.radians(e)) / w) ** k + (np.abs(el - e) / h) ** k; im += (np.exp(-d))[..., None] * np.array(c) * p
soft(-58, 44, P[3], P[4], P[2]*1.6, (1, .93, .83), 8); soft(95, 28, 22, 20, 1.3, (.86, .93, 1)); soft(155, 26, 24, 8, 4.5, (1, .96, .9), 8); soft(20, 82, 60, 8, 1.0, (1, 1, 1))
cv2.imwrite(sys.argv[1], im[:, :, ::-1].astype(np.float32))
