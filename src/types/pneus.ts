/** Situação do pneu, com o texto que aparece na tela. */
export const SITUACOES_DO_PNEU = {
  estoque: "Em estoque",
  em_uso: "Montado",
  recapagem: "Na recapagem",
  sucateado: "Sucateado",
} as const;

export type SituacaoDoPneu = keyof typeof SITUACOES_DO_PNEU;

/** Leitura do sulco contra os limites: crítico até 1,6 mm (mínimo legal), atenção até 3 mm. */
export const STATUS_DO_SULCO = {
  ok: "Sulco ok",
  atencao: "Sulco baixo",
  critico: "Trocar já",
  sem_medicao: "Sem medição",
} as const;

export type StatusDoSulco = keyof typeof STATUS_DO_SULCO;

export const DESTINOS_DO_PNEU = {
  estoque: "Voltar ao estoque",
  recapagem: "Mandar para recapagem",
  sucata: "Sucatear",
} as const;

export type DestinoDoPneu = keyof typeof DESTINOS_DO_PNEU;

export type TipoDeMovimentacao = "montagem" | "rodizio" | "desmontagem" | "recapagem_retorno";

export interface VeiculoDoPneu {
  id: number;
  placa: string;
  nome: string;
}

export interface PneuResumo {
  id: number;
  identificacao: string;
  marca: string | null;
  modelo: string | null;
  medida: string | null;
  situacao: SituacaoDoPneu;
  posicao: string | null;
  recapagens: number;
  sulcoMm: number | null;
  /** Nulo para pneu sucateado. */
  statusDoSulco: StatusDoSulco | null;
  pressaoPsi: number | null;
  kmRodados: number;
  veiculo: VeiculoDoPneu | null;
}

export interface MovimentacaoDoPneu {
  id: number;
  tipo: TipoDeMovimentacao;
  realizadoEm: string | null;
  veiculo: string | null;
  posicao: string | null;
  posicaoAnterior: string | null;
  destino: DestinoDoPneu | null;
  kmVeiculo: number | null;
  observacoes: string | null;
  por: string | null;
}

export interface MedicaoDoPneu {
  id: number;
  medidoEm: string | null;
  sulcoMm: number | null;
  pressaoPsi: number | null;
  kmVeiculo: number | null;
  por: string | null;
}

export interface PneuDetalhe extends PneuResumo {
  dot: string | null;
  dataAquisicao: string | null;
  valorAquisicao: number | null;
  sulcoInicialMm: number | null;
  medidoEm: string | null;
  kmInstalacao: number | null;
  observacoes: string | null;
  movimentacoes: MovimentacaoDoPneu[];
  medicoes: MedicaoDoPneu[];
}

export interface PneuPayload {
  identificacao: string;
  marca: string | null;
  modelo: string | null;
  medida: string | null;
  dot: string | null;
  dataAquisicao: string | null;
  valorAquisicao: number | null;
  sulcoInicialMm: number | null;
  observacoes: string | null;
}

export interface MontagemPayload {
  veiculoId: number;
  posicao: string;
  kmVeiculo: number | null;
  observacoes: string | null;
}

export interface RodizioPayload {
  posicao: string;
  kmVeiculo: number | null;
  observacoes: string | null;
}

export interface DesmontagemPayload {
  destino: DestinoDoPneu;
  kmVeiculo: number | null;
  sulcoMm: number | null;
  observacoes: string | null;
}

export interface RetornoDaRecapagemPayload {
  sulcoMm: number | null;
  observacoes: string | null;
}

export interface MedicaoPayload {
  sulcoMm: number | null;
  pressaoPsi: number | null;
  kmVeiculo: number | null;
}
