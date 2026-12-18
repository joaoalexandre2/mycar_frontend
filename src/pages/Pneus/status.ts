import type { StatusChipTone } from "../../components/ui/StatusChip";
import type { SituacaoDoPneu, StatusDoSulco, TipoDeMovimentacao } from "../../types/pneus";
import { formatarDataHora } from "../../utils/formatters";

export const TOM_DO_SULCO: Record<StatusDoSulco, StatusChipTone> = {
  ok: "success",
  atencao: "warning",
  critico: "danger",
  sem_medicao: "neutral",
};

export const TOM_DA_SITUACAO: Record<SituacaoDoPneu, StatusChipTone> = {
  estoque: "neutral",
  em_uso: "info",
  recapagem: "warning",
  sucateado: "neutral",
};

export const ROTULO_DA_MOVIMENTACAO: Record<TipoDeMovimentacao, string> = {
  montagem: "Montagem",
  rodizio: "Rodízio",
  desmontagem: "Desmontagem",
  recapagem_retorno: "Volta da recapagem",
};

/** A API manda "2026-12-18 09:30"; o espaço vira "T" porque o Safari não lê a data com espaço. */
export function dataHoraDaApi(valor: string | null): string {
  return valor ? formatarDataHora(valor.replace(" ", "T")) : "—";
}

/** "8,5 mm"; sem leitura, traço. */
export function textoDoSulco(valor: number | null): string {
  return valor === null ? "—" : `${String(valor).replace(".", ",")} mm`;
}
