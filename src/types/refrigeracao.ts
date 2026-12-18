/** Situação do equipamento de refrigeração, com o texto que aparece na tela. */
export const SITUACOES_DO_EQUIPAMENTO = {
  disponivel: "Disponível",
  em_operacao: "Em operação",
  em_manutencao: "Em manutenção",
  indisponivel: "Indisponível",
  em_estoque: "Em estoque",
  desativado: "Desativado",
} as const;

export type SituacaoDoEquipamento = keyof typeof SITUACOES_DO_EQUIPAMENTO;

export interface Fabricante {
  id: number;
  nome: string;
}

export interface ModeloDeRefrigeracao {
  id: number;
  nome: string;
  fabricanteId: number;
  fabricante: string | null;
}

export interface VeiculoDoEquipamento {
  id: number;
  placa: string;
  nome: string;
}

export interface EquipamentoResumo {
  id: number;
  identificacao: string | null;
  /** Quem opera o equipamento hoje. */
  motorista: string | null;
  numeroSerie: string | null;
  fabricante: string | null;
  modelo: string | null;
  situacao: SituacaoDoEquipamento;
  horimetro: number | null;
  veiculo: VeiculoDoEquipamento | null;
}

export interface Transferencia {
  id: number;
  realizadoEm: string | null;
  de: string;
  para: string;
  horimetro: number | null;
  motivo: string | null;
  observacoes: string | null;
  por: string | null;
}

/** Uma revisão (preventiva) já feita. */
export interface Revisao {
  id: number;
  planoId: number;
  plano: string | null;
  realizadoEm: string | null;
  horimetro: number | null;
  oficina: string | null;
  custo: number | null;
  observacoes: string | null;
}

export type SituacaoDaCorretiva = "feito" | "pendente";

export const SITUACOES_DA_CORRETIVA: Record<SituacaoDaCorretiva, string> = {
  feito: "Feito",
  pendente: "Pendente",
};

/** Conserto fora do plano de preventiva. */
export interface Corretiva {
  id: number;
  descricao: string;
  situacao: SituacaoDaCorretiva;
  realizadoEm: string | null;
  horimetro: number | null;
  oficina: string | null;
  custo: number | null;
}

export interface CorretivaPayload {
  descricao: string;
  situacao: SituacaoDaCorretiva;
  realizadoEm: string | null;
  horimetro: number | null;
  oficina: string | null;
  custo: number | null;
}

/** Item de reposição que acompanha o equipamento (jogo de correias, óleo, fluido). */
export interface ItemDeEstoque {
  id: number;
  nome: string;
  unidade: string | null;
  quantidade: number;
}

export interface ItemDeEstoquePayload {
  nome: string;
  unidade: string | null;
  quantidade: number;
}

export interface RevisaoPayload {
  realizadoEm: string | null;
  horimetro: number | null;
  oficina: string | null;
  custo: number | null;
  observacoes: string | null;
}

export interface EquipamentoDetalhe extends EquipamentoResumo {
  modeloId: number | null;
  veiculoContaId: number | null;
  anoFabricacao: number | null;
  dataAquisicao: string | null;
  dataInstalacao: string | null;
  fornecedor: string | null;
  garantiaAte: string | null;
  refrigerante: string | null;
  capacidadeBtu: number | null;
  tensaoV: number | null;
  observacoes: string | null;
  transferencias: Transferencia[];
  revisoes: Revisao[];
  corretivas: Corretiva[];
  estoque: ItemDeEstoque[];
}

/** O que o formulário envia. Campo vazio vai como `null`. */
export interface EquipamentoPayload {
  modeloId: number | null;
  /** Só no cadastro: depois, o veículo muda pela transferência, que fica no histórico. */
  veiculoContaId?: number | null;
  identificacao: string | null;
  motorista: string | null;
  numeroSerie: string | null;
  anoFabricacao: number | null;
  dataAquisicao: string | null;
  dataInstalacao: string | null;
  fornecedor: string | null;
  garantiaAte: string | null;
  /** Só na edição: o cadastro novo nasce como "disponível". */
  situacao?: SituacaoDoEquipamento;
  horimetro: number | null;
  /** Troca de motor ou do horímetro: aceita um valor menor que o atual. */
  horimetroZerado?: boolean;
  refrigerante: string | null;
  capacidadeBtu: number | null;
  tensaoV: number | null;
  observacoes: string | null;
}

export interface TransferenciaPayload {
  /** `null` devolve o equipamento ao estoque. */
  veiculoDestinoId: number | null;
  horimetro: number | null;
  motivo: string | null;
  observacoes: string | null;
}

export interface PlanoPreventivo {
  id: number;
  nome: string;
  /** O que a revisão inclui. */
  descricao: string | null;
  modeloId: number | null;
  modelo: string | null;
  intervaloDias: number | null;
  intervaloHoras: number | null;
  antecedenciaDias: number;
  antecedenciaHoras: number;
  ativo: boolean;
}

export interface PlanoPayload {
  nome: string;
  descricao: string | null;
  modeloId: number | null;
  intervaloDias: number | null;
  intervaloHoras: number | null;
  antecedenciaDias: number;
  antecedenciaHoras: number;
  ativo: boolean;
}

export type StatusDaPreventiva = "vencida" | "vence_em_breve" | "em_dia" | "sem_base";

export const STATUS_DA_PREVENTIVA: Record<StatusDaPreventiva, string> = {
  vencida: "Vencida",
  vence_em_breve: "Vence em breve",
  em_dia: "Em dia",
  sem_base: "Sem base",
};

/** Uma linha por equipamento e plano aplicável. */
export interface LinhaDePreventiva {
  equipamentoId: number;
  identificacao: string | null;
  planoId: number;
  plano: string;
  status: StatusDaPreventiva;
  proximoData: string | null;
  proximasHoras: number | null;
  diasRestantes: number | null;
  horasRestantes: number | null;
  /** O horímetro não é atualizado há mais de 30 dias: o vencimento por horas pode estar errado. */
  horimetroDesatualizado: boolean;
}

export interface ExecucaoPayload {
  planoId: number;
  /** Data da revisão (AAAA-MM-DD); vazio vale hoje. */
  realizadoEm: string | null;
  horimetro: number | null;
  oficina: string | null;
  custo: number | null;
  observacoes: string | null;
}
