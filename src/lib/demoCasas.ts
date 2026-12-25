// Outros cardápios de exemplo (hamburgueria e cafeteria). Mesmos pratos em 3D, com outra cara. As casas não existem.
import type { InterfaceId } from "./interfaces";
import type { DemoModel } from "./demoModels";
import type { Superficie } from "./superficie";

type Prato = { n: string; d: string; p: number; m?: DemoModel; s?: number; tags?: string[]; top?: boolean; cap?: string; al?: string[]; com?: string[]; opt?: unknown[]; promo?: number; hora?: string[]; mais?: boolean };
export type Casa = { slug: string; nome: string; endereco: string; cor: string; tema: "claro" | "escuro"; estilo: "moderno" | "elegante" | "divertido"; ui: InterfaceId; mesa: Superficie; capa: string; premio: string; menu: [string, string, Prato[]][] };

const extras = { id: "ext", name: "Turbine o lanche", min: 0, max: 3, choices: [{ id: "bac", name: "Bacon crocante", price_cents: 600 }, { id: "ovo", name: "Ovo", price_cents: 300 }, { id: "que", name: "Queijo em dobro", price_cents: 500 }, { id: "car", name: "Mais um hambúrguer de 150 g", price_cents: 1200 }] };
const ponto = { id: "pt", name: "Ponto da carne", min: 1, max: 1, choices: [{ id: "mal", name: "Ao ponto para mal", price_cents: 0 }, { id: "pon", name: "Ao ponto", price_cents: 0 }, { id: "bem", name: "Bem passada", price_cents: 0 }] };
const leite = { id: "lei", name: "Leite", min: 1, max: 1, choices: [{ id: "int", name: "Integral", price_cents: 0 }, { id: "sem", name: "Sem lactose", price_cents: 200 }, { id: "ave", name: "De aveia", price_cents: 400 }] };
const BURG = ["gluten", "leite", "gergelim"];

export const CASAS: Casa[] = [
  {
    slug: "faisca-burger", nome: "Faísca Burger", endereco: "Rua do Exemplo, 45 • Centro", cor: "#e2521b", tema: "escuro", estilo: "divertido", ui: "vitrine", mesa: "ardosia", capa: "/demo/capa-burger.jpg", premio: "um burger da casa",
    menu: [
      ["Combos", "combo", [
        { n: "Combo Faísca", d: "X-Salada, batata frita crocante e refrigerante no copo.", p: 42.9, m: "combo-burger", tags: ["combo", "mais pedido"], top: true, cap: "Lanche + batata + bebida", al: [...BURG, "ovo"], promo: 37.9 },
        { n: "Combo Dupla", d: "2 lanches da casa à escolha, 1 porção de batata e 2 refrigerantes.", p: 84.9, s: 2, tags: ["combo"], cap: "Para dividir a mesa", al: [...BURG, "ovo"] },
      ]],
      ["Burgers", "burger", [
        { n: "Faísca Clássico", d: "Pão com gergelim, hambúrguer de 150 g na brasa e cheddar derretido.", p: 27.9, m: "burger-x-burger", al: BURG, com: ["Batata Rústica da Casa", "Refrigerante no Copo"], opt: [ponto, extras] },
        { n: "Burger da Horta", d: "Hambúrguer de 150 g, queijo, alface, tomate e maionese da casa.", p: 31.9, m: "burger-x-salada", tags: ["mais pedido"], top: true, cap: "Leve e fresquinho", al: [...BURG, "ovo"], com: ["Batata Rústica da Casa"], opt: [ponto, extras] },
        { n: "Bacon na Brasa", d: "Hambúrguer de 150 g, queijo e tiras de bacon crocante.", p: 35.9, m: "burger-x-bacon", top: true, cap: "Bacon crocante de verdade", al: BURG, com: ["Refrigerante no Copo"], opt: [ponto, extras], mais: true },
        { n: "Ovo Mole", d: "Hambúrguer de 150 g, queijo e ovo frito com gema mole.", p: 32.9, m: "burger-x-egg", al: [...BURG, "ovo"], opt: [ponto, extras] },
        { n: "Tudo ao Mesmo Tempo", d: "Hambúrguer de 150 g, queijo, presunto, ovo, bacon, alface e tomate.", p: 42.9, m: "burger-x-tudo", tags: ["novidade"], top: true, cap: "O mais completo da casa", al: [...BURG, "ovo"], com: ["Refrigerante no Copo", "Brownie com Sorvete"], opt: [ponto, extras], mais: true },
      ]],
      ["Outros lanches", "burger", [
        { n: "Hot Dog da Brasa", d: "Salsicha artesanal, mostarda, ketchup e batata palha no pão macio.", p: 25.9, m: "hot-dog", al: ["gluten", "leite", "soja"] },
        { n: "Shawarma de Frango", d: "Pão sírio, frango grelhado, alface, tomate, pepino e cebola roxa.", p: 34.9, m: "shawarma", al: ["gluten"] },
      ]],
      ["Para dividir", "entrada", [
        { n: "Batata Rústica da Casa", d: "Porção generosa e sequinha, com ketchup da casa.", p: 29.9, m: "batata-frita", s: 2, tags: ["mais pedido", "vegetariano"], top: true, cap: "Para dividir (ou não)", mais: true },
        { n: "Pastel de Queijo (2 un.)", d: "Massa fininha e crocante, bem recheado.", p: 21.9, m: "pastel", tags: ["vegetariano"], al: ["gluten", "leite"] },
      ]],
      ["Sobremesas", "sobremesa", [
        { n: "Brownie com Sorvete", d: "Brownie de chocolate, sorvete de creme e calda quente.", p: 27.9, m: "brownie", al: ["gluten", "leite", "ovo"], mais: true },
        { n: "Açaí 500 ml", d: "Açaí batido com banana, morango, granola e leite condensado.", p: 23.9, m: "acai", tags: ["vegetariano"], al: ["leite", "gluten"] },
        { n: "Donuts Sortidos (3 un.)", d: "Chocolate, morango e baunilha, com confeitos.", p: 26.9, m: "donuts", s: 2, tags: ["vegetariano"], al: ["gluten", "leite", "ovo", "soja"] },
      ]],
      ["Bebidas", "bebida", [
        { n: "Refrigerante no Copo", d: "400 ml, com gelo e limão.", p: 9.9, m: "refrigerante" },
        { n: "Suco de Laranja Natural", d: "500 ml, feito na hora.", p: 12.9, m: "suco-laranja", tags: ["vegano"] },
        { n: "Caipirinha de Limão", d: "Cachaça artesanal, limão taiti e gelo.", p: 24.9, m: "caipirinha", hora: ["noite"] },
      ]],
    ],
  },
  {
    slug: "quintal-cafe", nome: "Quintal Café", endereco: "Rua do Exemplo, 210 • Jardim", cor: "#8a5a2b", tema: "claro", estilo: "elegante", ui: "revista", mesa: "clara", capa: "/demo/capa-cafe.jpg", premio: "um cappuccino",
    menu: [
      ["Cafés", "cafe", [
        { n: "Espresso da Casa", d: "Grãos especiais, torra média, com crema densa. Acompanha biscoitinho.", p: 8.5, m: "cafe-espresso", tags: ["vegetariano"], al: ["gluten"], com: ["Pão de Queijo (6 un.)", "Bolo de Cenoura da Vó"] },
        { n: "Cappuccino do Quintal", d: "Espresso, leite vaporizado e espuma cremosa. Xícara de 240 ml.", p: 15.9, m: "cappuccino", tags: ["mais pedido", "vegetariano"], top: true, cap: "O preferido da tarde", al: ["leite", "gluten"], com: ["Croissant de Manteiga", "Cheesecake de Frutas Vermelhas"], opt: [leite], mais: true },
      ]],
      ["Salgados", "entrada", [
        { n: "Pão de Queijo (6 un.)", d: "Assado na hora, com queijo da Canastra.", p: 17.9, m: "pao-de-queijo", s: 2, tags: ["mais pedido", "vegetariano", "sem glúten"], top: true, cap: "Sai quentinho do forno", al: ["leite", "ovo"], com: ["Espresso da Casa"] },
        { n: "Croissant de Manteiga", d: "Massa folhada fermentada por 24 horas, com manteiga de verdade.", p: 14.9, m: "croissant", tags: ["vegetariano"], top: true, al: ["gluten", "leite", "ovo"], com: ["Cappuccino do Quintal"], hora: ["manha"] },
        { n: "Misto Quente", d: "Pão de forma na chapa, presunto e queijo derretido.", p: 16.9, m: "misto-quente", al: ["gluten", "leite"], com: ["Suco de Laranja Natural"] },
        { n: "Pão na Chapa", d: "Pão francês dourado na manteiga.", p: 9.9, m: "pao-na-chapa", tags: ["vegetariano"], al: ["gluten", "leite"], com: ["Espresso da Casa"], hora: ["manha"] },
        { n: "Coxinha de Frango (2 un.)", d: "Frango desfiado bem temperado e casquinha crocante.", p: 16.9, m: "coxinha", al: ["gluten", "leite", "ovo"] },
      ]],
      ["Doces e bolos", "sobremesa", [
        { n: "Bolo de Cenoura da Vó", d: "Fatia alta e fofinha, com cobertura de brigadeiro.", p: 16.9, m: "bolo-cenoura", tags: ["vegetariano"], top: true, cap: "Receita de família", al: ["gluten", "leite", "ovo"], com: ["Espresso da Casa"], hora: ["tarde"] },
        { n: "Cheesecake de Frutas Vermelhas", d: "Base crocante, creme de queijo e calda de frutas vermelhas.", p: 23.9, m: "cheesecake", tags: ["novidade", "vegetariano"], top: true, al: ["gluten", "leite", "ovo"], com: ["Cappuccino do Quintal"], hora: ["tarde"], mais: true },
        { n: "Tiramisù", d: "Mascarpone, café espresso, biscoito champagne e cacau.", p: 26.9, m: "tiramisu", al: ["gluten", "leite", "ovo"] },
        { n: "Pudim de Leite", d: "Pudim cremoso de leite condensado com calda de caramelo.", p: 18.9, m: "pudim", tags: ["sem glúten"], cap: "Lisinho, sem furinhos", al: ["leite", "ovo"] },
        { n: "Cookies com Gotas de Chocolate (3 un.)", d: "Crocantes por fora, macios por dentro.", p: 17.9, m: "cookies", tags: ["vegetariano"], al: ["gluten", "leite", "ovo"], promo: 14.9 },
        { n: "Panna Cotta", d: "Creme de baunilha com calda de frutas vermelhas.", p: 21.9, m: "pannacotta", tags: ["sem glúten"], al: ["leite"] },
      ]],
      ["Para comer com calma", "prato", [
        { n: "Salada Caesar com Frango", d: "Alface, frango grelhado, croutons, parmesão e molho caesar.", p: 36.9, m: "salada-caesar", al: ["gluten", "leite", "ovo", "peixe"], hora: ["almoco"] },
        { n: "Bruschetta (4 un.)", d: "Pão italiano tostado, tomate, alho, manjericão e azeite.", p: 31.9, m: "bruschetta", s: 2, tags: ["vegano"], al: ["gluten"] },
      ]],
      ["Bebidas", "bebida", [
        { n: "Suco de Laranja Natural", d: "500 ml, feito na hora.", p: 13.9, m: "suco-laranja", tags: ["vegano"], hora: ["manha"] },
        { n: "Taça de Vinho Tinto", d: "Para o fim da tarde.", p: 27.9, m: "vinho" },
      ]],
    ],
  },
];
