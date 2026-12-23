// Equipe da Visatto: contas que podem publicar o 3D em qualquer restaurante.
// Só vale o código da conta (sorteado, ninguém escolhe) escrito na variável ADMIN_ACCOUNTS da Vercel.
// Sem essa variável, a área fica desligada para todo mundo.
export function adminAccounts() {
  return (process.env.ADMIN_ACCOUNTS || "").split(/[\s,;]+/).filter((x) => x.length >= 10);
}
export const isAdminAccount = (restaurantId?: string | null) => !!restaurantId && adminAccounts().includes(restaurantId);
