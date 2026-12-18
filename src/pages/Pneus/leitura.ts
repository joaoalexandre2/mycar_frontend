import { lerNumeroBR } from "../../utils/numero";

export type DecimalLido = { ok: true; valor: number | null } | { ok: false; mensagem: string };

/**
 * Sulco em milímetros: vazio vira `null`; aceita "1,6" e "1.6". Nada de negativo
 * nem acima de 30 mm (um pneu novo de carga tem uns 20 mm).
 */
export function lerSulco(texto: string, rotulo = "Sulco"): DecimalLido {
  const lido = lerNumeroBR(texto, { pontoComoMilhar: false });

  if (lido.estado === "vazio") {
    return { ok: true, valor: null };
  }

  if (lido.estado === "invalido" || lido.valor < 0 || lido.valor > 30) {
    return { ok: false, mensagem: `${rotulo}: informe a medida em milímetros, entre 0 e 30 (ex.: 8,5).` };
  }

  return { ok: true, valor: lido.valor };
}

/** Posição do pneu no veículo: letras, números e hífen (DE, T1E, EIXO2-D); a API guarda em maiúsculas. */
export function posicaoValida(texto: string): boolean {
  return /^[A-Za-z0-9-]{1,10}$/.test(texto.trim());
}

/** O texto do sulco de volta ao campo, com vírgula. */
export function sulcoParaCampo(valor: number | null | undefined): string {
  return valor === null || valor === undefined ? "" : String(valor).replace(".", ",");
}
