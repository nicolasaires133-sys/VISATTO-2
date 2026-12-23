// Toda falha do servidor fica registrada para a administração ver, sem dados de clientes.
export async function onRequestError(err: unknown, request: { path: string; method: string }) {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  try {
    const { logError } = await import("./lib/erros");
    await logError(`${request.method} ${request.path}`, err);
  } catch {}
}
