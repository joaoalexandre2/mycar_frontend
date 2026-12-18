import { lerInteiroBR } from "../../utils/numero";

/** Campo numérico opcional: vazio vira `null`; texto que não é inteiro não negativo vira erro. */
export type InteiroLido = { ok: true; valor: number | null } | { ok: false; mensagem: string };

export function lerInteiroOpcional(texto: string, rotulo: string): InteiroLido {
  const lido = lerInteiroBR(texto, { pontoComoMilhar: true });

  if (lido.estado === "vazio") {
    return { ok: true, valor: null };
  }

  if (lido.estado === "invalido" || lido.valor < 0) {
    return { ok: false, mensagem: `${rotulo}: informe um número inteiro, sem casas decimais.` };
  }

  return { ok: true, valor: lido.valor };
}

/** Texto do formulário para a API: espaços nas pontas saem e vazio vira `null`. */
export function textoOuNulo(texto: string): string | null {
  const limpo = texto.trim();

  return limpo === "" ? null : limpo;
}

/** Número vindo da API de volta para o campo de texto. */
export function numeroParaCampo(valor: number | null | undefined): string {
  return valor === null || valor === undefined ? "" : String(valor);
}

/** "vence hoje", "em 12 dias", "venceu há 3 dias". */
export function textoDeDias(dias: number): string {
  if (dias === 0) return "vence hoje";
  if (dias > 0) return `em ${dias} ${dias === 1 ? "dia" : "dias"}`;

  const atraso = Math.abs(dias);

  return `venceu há ${atraso} ${atraso === 1 ? "dia" : "dias"}`;
}

/** "faltam 50 h", "passou 20 h". */
export function textoDeHoras(horas: number): string {
  if (horas === 0) return "no limite";
  if (horas > 0) return `faltam ${horas} h`;

  return `passou ${Math.abs(horas)} h`;
}
