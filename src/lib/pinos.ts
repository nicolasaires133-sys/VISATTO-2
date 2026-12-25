// Ingredientes que o cliente toca no 3D dos pratos de exemplo: nome, posição e direção (metros, no tamanho do arquivo).
// Feito com qa/pinos.js: escolhe-se o ponto na imagem e ele acha o lugar no modelo.
export type Pino = { t: string; p: [number, number, number]; n: [number, number, number] };
export const PINOS: Record<string, Pino[]> = {
  "feijoada": [{t: "Feijão preto com carnes", p: [-0.0528, 0.0722, 0.0077], n: [-0.22, 0.79, 0.57]}, {t: "Arroz branco", p: [0.0648, 0.053, -0.0475], n: [-0.06, 0.78, 0.62]}, {t: "Farofa", p: [0.0919, 0.0485, 0.0233], n: [-0.91, -0.02, 0.41]}, {t: "Couve refogada", p: [0.0523, 0.0481, 0.0882], n: [0.22, 0.92, -0.32]}, {t: "Laranja", p: [0.0097, 0.0237, 0.1185], n: [-0.19, 0.97, 0.16]}],
  "prato-feito": [{t: "Arroz", p: [-0.0514, 0.0342, -0.0285], n: [0.3, 0.8, 0.51]}, {t: "Feijão", p: [0.0444, 0.0151, -0.0487], n: [-0.9, 0.36, 0.25]}, {t: "Bife grelhado com ovo", p: [-0.0379, 0.0341, 0.0478], n: [0.06, 0.97, 0.23]}, {t: "Batata frita", p: [0.0362, 0.035, 0.028], n: [0.01, 1, 0.03]}, {t: "Salada", p: [0.0398, 0.0265, 0.067], n: [0, 0.96, 0.28]}],
  "strogonoff": [{t: "Arroz branco", p: [-0.0695, 0.0305, 0.0267], n: [-0.16, 0.87, 0.47]}, {t: "Frango ao molho cremoso", p: [0.014, 0.0223, 0.0559], n: [-0.93, 0.22, 0.3]}, {t: "Cogumelos", p: [0.0632, 0.0289, 0.0337], n: [0, 0.97, -0.24]}, {t: "Batata palha", p: [-0.0278, 0.008, -0.0945], n: [0.1, 0.94, 0.32]}],
  "burger-x-tudo": [{t: "Pão com gergelim", p: [-0.0155, 0.113, 0.0281], n: [-0.16, 0.92, 0.36]}, {t: "Ovo", p: [0, 0.071, 0.0484], n: [-0.02, 0.99, 0.11]}, {t: "Bacon crocante", p: [0.0638, 0.0645, 0.023], n: [0.5, 0.86, 0.07]}, {t: "Queijo derretido", p: [0.0203, 0.0545, 0.0546], n: [0.18, 0.72, 0.67]}, {t: "Alface", p: [-0.0084, 0.0282, 0.061], n: [0.45, 0.86, 0.23]}],
  "burger-x-salada": [{t: "Pão com gergelim", p: [-0.015, 0.0973, 0.0263], n: [-0.11, 0.95, 0.31]}, {t: "Queijo derretido", p: [-0.0192, 0.0541, 0.0517], n: [0.03, 1, -0.01]}, {t: "Hambúrguer de 150 g", p: [0.0038, 0.0476, 0.056], n: [0.01, 0.22, 0.97]}, {t: "Tomate", p: [0.0198, 0.0363, 0.0511], n: [0.22, 0.39, 0.9]}, {t: "Alface", p: [-0.0039, 0.0269, 0.0606], n: [-0.19, 0.97, 0.15]}],
  "pizza-margherita": [{t: "Muçarela de búfala", p: [-0.0162, 0.028, 0.0451], n: [0.01, 1, 0]}, {t: "Manjericão fresco", p: [0.1157, 0.0319, -0.0147], n: [-0.01, 0.99, 0.15]}, {t: "Molho de tomate", p: [0.0225, 0.0276, -0.0631], n: [-0.15, 0.99, 0]}, {t: "Borda dourada", p: [-0.1471, 0.033, 0.0855], n: [-0.52, 0.72, 0.47]}],
  "pizza-portuguesa": [{t: "Ovo", p: [0.0699, 0.0298, 0.0301], n: [-0.01, 1, -0.01]}, {t: "Azeitona", p: [-0.0275, 0.0284, 0.0764], n: [0.64, 0.7, 0.32]}, {t: "Presunto e cebola", p: [0, 0.0252, -0.0502], n: [-0.04, 1, -0.02]}, {t: "Borda dourada", p: [0.1475, 0.0373, 0.0802], n: [0.09, 0.99, 0.08]}],
  "sushi": [{t: "Niguiri de salmão", p: [-0.0632, 0.0328, -0.0281], n: [0.24, 0.96, 0.14]}, {t: "Uramaki com gergelim", p: [-0.0571, 0.0323, 0.0594], n: [0.21, 0.98, -0.01]}, {t: "Hossomaki", p: [0.0654, 0.0338, -0.0088], n: [0.56, 0.68, 0.47]}, {t: "Gengibre e wasabi", p: [0.0875, 0.0312, 0.0583], n: [-0.09, 0.99, 0.05]}],
  "salada-caesar": [{t: "Frango grelhado", p: [0.0071, 0.0863, 0.0077], n: [0.94, -0.19, 0.29]}, {t: "Croutons", p: [-0.0323, 0.0842, 0.0618], n: [-0.01, 0.26, 0.96]}, {t: "Alface romana", p: [0.0659, 0.0703, 0.0627], n: [-0.39, 0.88, 0.26]}, {t: "Parmesão", p: [-0.0351, 0.0787, 0.0716], n: [-0.2, 0.35, 0.91]}],
  "acai": [{t: "Banana", p: [-0.0188, 0.1152, 0.0185], n: [-0.39, 0.7, 0.6]}, {t: "Granola", p: [-0.0037, 0.1091, 0.0294], n: [0.35, -0.06, 0.93]}, {t: "Morango", p: [0.0227, 0.1148, 0.0179], n: [0.24, 0.97, 0.1]}, {t: "Açaí batido na hora", p: [0, 0.0706, 0.041], n: [0.04, -0.11, 0.99]}],
  "petit-gateau": [{t: "Bolinho quente de chocolate", p: [-0.0258, 0.0502, 0.0016], n: [0.45, 0.51, 0.73]}, {t: "Recheio que escorre", p: [-0.0479, 0.0104, 0.0487], n: [-0.05, 0.99, 0.11]}, {t: "Sorvete de creme", p: [0.0431, 0.0474, 0.0143], n: [-0.08, 0.54, 0.84]}, {t: "Frutas vermelhas", p: [0, 0.0082, 0.0448], n: [0.02, 0.97, -0.22]}],
  "lasanha": [{t: "Parmesão gratinado", p: [-0.0222, 0.0548, 0.0257], n: [0.11, 0.99, -0.1]}, {t: "Ragu cozido por 6 horas", p: [0, 0.008, 0.0552], n: [0.1, 0.99, 0.03]}, {t: "Massa fresca em camadas", p: [0, 0.0238, 0.0413], n: [-0.08, 0.62, 0.78]}, {t: "Manjericão", p: [0, 0.0636, 0.0009], n: [-0.26, 0.91, -0.34]}],
  "hot-dog": [{t: "Salsicha artesanal", p: [-0.0839, 0.0662, 0.0112], n: [-0.22, 0.63, 0.74]}, {t: "Mostarda e ketchup", p: [-0.0144, 0.0747, 0.0057], n: [0.25, 0.86, 0.44]}, {t: "Batata palha", p: [-0.0143, 0.0596, 0.0259], n: [-0.02, 0.95, 0.31]}, {t: "Pão macio", p: [-0.0285, 0.0424, 0.0408], n: [-0.02, 0.27, 0.96]}],
  "cheesecake": [{t: "Frutas vermelhas", p: [0.0068, 0.0712, 0.016], n: [-0.57, 0.81, -0.11]}, {t: "Calda da casa", p: [-0.0143, 0.0574, -0.0015], n: [0.07, 1, 0.01]}, {t: "Creme de queijo", p: [-0.0094, 0.03, 0.032], n: [-0.96, 0, 0.28]}, {t: "Framboesa fresca", p: [-0.0508, 0.0215, 0.035], n: [0.07, 0.86, 0.51]}],
  "brownie": [{t: "Sorvete de creme", p: [-0.0118, 0.07, 0.0223], n: [-0.51, 0.07, 0.86]}, {t: "Calda quente", p: [0, 0.0878, 0.0109], n: [0.05, 0.88, 0.47]}, {t: "Brownie meio amargo", p: [-0.0191, 0.0284, 0.0472], n: [-0.9, 0.14, 0.42]}],
  "espaguete": [{t: "Molho de tomate fresco", p: [-0.0385, 0.0535, 0.0226], n: [-0.19, 0.85, 0.5]}, {t: "Parmesão", p: [0.025, 0.059, 0.033], n: [-0.52, 0.85, -0.03]}, {t: "Espaguete al dente", p: [-0.0124, 0.0325, 0.0593], n: [-0.05, 1, -0.01]}, {t: "Manjericão", p: [0.0026, 0.0693, 0.0053], n: [0.25, 0.7, 0.67]}],
};

/** Lista vinda do banco ou do painel, conferida e com limite. */
export function lerPinos(v: unknown): Pino[] {
  let a = v;
  if (typeof a === "string") { try { a = JSON.parse(a); } catch { a = []; } }
  if (!Array.isArray(a)) return [];
  const v3 = (x: any, max: number) => Array.isArray(x) && x.length === 3 && x.every((n) => Number.isFinite(n) && Math.abs(n) <= max) ? (x.map((n) => Math.round(n * 1e4) / 1e4) as [number, number, number]) : null;
  const out: Pino[] = [];
  for (const x of a.slice(0, 8)) {
    const t = String(x?.t ?? "").replace(/\s+/g, " ").trim().slice(0, 40), p = v3(x?.p, 3), n = v3(x?.n, 1.01);
    if (t && p && n) out.push({ t, p, n });
  }
  return out;
}
/** Mesmos ingredientes quando o prato da biblioteca entra em outra largura. */
export const escalarPinos = (l: Pino[], k: number): Pino[] => l.map((x) => ({ ...x, p: x.p.map((n) => Math.round(n * k * 1e4) / 1e4) as [number, number, number] }));
