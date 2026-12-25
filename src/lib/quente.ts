// Pratos que chegam quentes: ganham vapor no 3D. Pelo nome, para valer também nos pratos de cada restaurante.
const plain = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const COLD = /gelad|frio|fria|frape|frappe|iced|sorvete|milk|smoothie|salada|sushi|sashimi|temaki|tartar|carpaccio|ceviche|acai|donut|cookie|pudim|cheesecake|\btorta\b|\bbolo\b|\bsuco|refri|agua|cervej|chopp|vinho|drink|caipir/;
const HOT = /pizza|lasanha|espaguet|spaghet|nhoque|gnocchi|penne|fettuccin|talharim|macarr|massa|risoto|ravioli|capelet|feijoad|prato feito|\bpf\b|strogonoff|estrogonof|parmegian|moqueca|picanha|churrasc|bife|file|costela|galinh|frango assad|grelhad|sopa|caldo|ramen|lamen|yakisoba|cafe\b|cappuccin|capucin|espresso|expresso|latte|mocha|macchiat|cha\b|chocolate quente|petit gateau|misto quente|pao na chapa|pao de queijo|batata frita|fritas|pastel|coxinha|escondidinho|baiao|arroz de/;
export function isHot(name: string) {
  const n = plain(name);
  return HOT.test(n) && !COLD.test(n);
}
