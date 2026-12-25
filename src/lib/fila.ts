// Fila de espera na porta: ordem de chegada e uma previsão honesta (só quando há histórico do dia).
export const FILA_STATUS = ["esperando", "chamado", "sentou", "desistiu"] as const;
export type FilaStatus = (typeof FILA_STATUS)[number];
export const FILA_HORAS = 8; // depois disso, quem ficou na lista sai sozinho
