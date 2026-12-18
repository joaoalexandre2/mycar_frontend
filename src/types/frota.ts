/** Centro de custos da frota (ex.: Vendas, Entregas). */
export interface CentroCusto {
  id: number;
  nome: string;
  codigo: string | null;
  ativo: boolean;
}

/** Motivo cadastrado pela frota para trocar o centro de custo de um uso. */
export interface MotivoTrocaCentro {
  id: number;
  nome: string;
  ativo: boolean;
}

export interface CentroCustoPayload {
  nome: string;
  codigo?: string | null;
  ativo?: boolean;
}

/** Uma troca de centro de custo de um uso, com os nomes de quando ela aconteceu. */
export interface TrocaDeCentro {
  id: number;
  usoId: number | null;
  veiculoId: number | null;
  de: { id: number | null; nome: string | null };
  para: { id: number | null; nome: string | null };
  usuario: string | null;
  motivo: string | null;
  em: string;
}

export interface FiltroTrocasDeCentro {
  de?: string;
  ate?: string;
  centroCustoId?: number;
}

export interface UsuarioDaFrota {
  id: number;
  name: string;
  email: string;
}

/** Grupo de usuários da frota: reúne pessoas e concede permissões além do papel. */
export interface GrupoUsuario {
  id: number;
  nome: string;
  descricao: string | null;
  permissoes: string[];
  /** Menus que o grupo libera a quem pertence a ele. */
  menus_liberados: string[];
  membros: UsuarioDaFrota[];
}

export interface GrupoUsuarioPayload {
  nome: string;
  descricao?: string | null;
  permissoes: string[];
  menus_liberados: string[];
  membros: number[];
}

export interface GruposDaFrota {
  grupos: GrupoUsuario[];
  /** chave => descrição, vinda do servidor. */
  catalogo: Record<string, string>;
  /** menu => descrição, vinda do servidor. */
  menus: Record<string, string>;
  usuarios: UsuarioDaFrota[];
}

/** Motorista da frota: só cadastro, ou com login quando o convite existir. */
export interface Motorista {
  id: number;
  nome: string;
  telefone: string | null;
  cnhNumero: string | null;
  cnhValidade: string | null;
  ativo: boolean;
  /** Centro de custo a que o motorista está amarrado; as reservas dele saem nele. */
  centroCustoId: number | null;
  /**
   * Estado do login do motorista. null/ausente = desconhecido (servidor antigo,
   * que ainda não manda o campo): a tela não mostra estado nem botão.
   */
  acesso?: EstadoAcessoMotorista | null;
  /** E-mail do login já criado (para reenviar o convite ao mesmo endereço). */
  acessoEmail?: string | null;
  /** Login ligado a este cadastro (null = só cadastro, sem login). */
  userId?: number | null;
}

/** sem_acesso: sem login; convite_enviado: login criado, ainda não entrou; ativo: já entrou no sistema. */
export type EstadoAcessoMotorista = "sem_acesso" | "convite_enviado" | "ativo";

export const ESTADOS_ACESSO_MOTORISTA: readonly EstadoAcessoMotorista[] = ["sem_acesso", "convite_enviado", "ativo"];

export interface MotoristaPayload {
  nome: string;
  telefone?: string | null;
  cnh_numero?: string | null;
  cnh_validade?: string | null;
  ativo?: boolean;
  centro_custo_id?: number | null;
}

/** agendado → em_uso (saída) → concluido (chegada); cancelado sai da agenda. */
export type StatusUso = "agendado" | "em_uso" | "concluido" | "cancelado";

export const ROTULO_STATUS_USO: Record<StatusUso, string> = {
  agendado: "Agendado",
  em_uso: "Em uso",
  concluido: "Concluído",
  cancelado: "Cancelado",
};

/** Uso de um veículo da frota: a reserva, a saída e a chegada com o km do hodômetro. */
export interface UsoVeiculo {
  id: number;
  veiculoId: number;
  veiculo: { id: number; nome: string; placa: string; kmAtual: number | null } | null;
  motoristaId: number | null;
  motorista: string | null;
  centroCustoId: number | null;
  centroCusto: string | null;
  /** Data e hora locais ("2026-11-10T08:00"), prontas para exibir e para o campo datetime-local. */
  inicioPrevisto: string;
  fimPrevisto: string;
  finalidade: string | null;
  /** De onde sai e para onde vai (texto livre). */
  origemLocal: string | null;
  destinoLocal: string | null;
  status: StatusUso;
  kmSaida: number | null;
  kmChegada: number | null;
  kmRodados: number | null;
  saidaEm: string | null;
  chegadaEm: string | null;
  /** Links temporários das fotos do hodômetro (nulos sem foto). */
  urlFotoSaida: string | null;
  urlFotoChegada: string | null;
  origem: "agenda" | "planilha";
  observacoes: string | null;
  /** Reservas atingidas pela devolução atrasada. Só vem na resposta da chegada. */
  alertasDeConflito?: AlertaDeConflito[];
}

/** Reserva que começa antes da volta do carro: do mesmo veículo, ou do mesmo motorista em outro carro. */
export interface AlertaDeConflito {
  usoId: number;
  motivo: "veiculo" | "motorista";
  inicioPrevisto: string;
  motorista: string | null;
  veiculo: string | null;
}

export interface UsoPayload {
  veiculo_conta_id: number;
  motorista_id?: number | null;
  centro_custo_id?: number | null;
  inicio_previsto: string;
  fim_previsto: string;
  finalidade?: string | null;
  origem_local?: string | null;
  destino_local?: string | null;
  observacoes?: string | null;
}

export interface FiltroAgenda {
  de: string;
  ate: string;
  veiculoId?: number;
  motoristaId?: number;
}

/** Resumo devolvido pela importação da planilha de utilização. */
export interface ResumoImportacao {
  usos: number;
  veiculos: number;
  kmRodados: number;
  motoristasNovos: string[];
  centrosNovos: string[];
  /** false na simulação: nada foi gravado. */
  gravado: boolean;
}

/** Problemas da planilha: nada é importado enquanto houver algum. */
export interface ErrosDeImportacao {
  mensagem: string;
  erros: string[];
  totalDeErros: number;
}

/** Pessoa da frota e seu papel (administrador, gestor ou motorista). */
export type PapelDaFrota = "administrador" | "gestor" | "motorista";

export interface PessoaDaFrota {
  id: number;
  name: string;
  email: string;
  papel: PapelDaFrota;
  /** O que a pessoa pode fazer hoje (papel + grupos), como chaves do catálogo. */
  permissoes: string[];
  /** Menus que ela vê hoje, como chaves. */
  menus: string[];
  /**
   * Cadastro de motorista ligado a este login. null = nenhum ligado; ausente
   * (undefined) = servidor antigo, que ainda não informa: a tela não oferece a ligação.
   */
  motorista?: { id: number; nome: string } | null;
  /**
   * convite_enviado: ainda não entrou no sistema (dá para reenviar o convite); ativo: já entrou.
   * Ausente (undefined) = servidor antigo, que ainda não informa: a tela não oferece o reenvio.
   */
  acesso?: EstadoAcessoPessoa;
}

/** Mesmo critério do estado de acesso do motorista, sem o "sem_acesso": toda pessoa da lista já tem login. */
export type EstadoAcessoPessoa = "convite_enviado" | "ativo";

/** Ligar uma pessoa a um cadastro de motorista: a um existente sem login, ou criando o cadastro com o nome dela. */
export type LigacaoDeMotorista =
  | { motorista_id: number }
  | { centro_custo_id: number; cnh_numero?: string | null; cnh_validade?: string | null; telefone?: string | null };

/** Modelo de grupo que a própria frota salvou para reusar. */
export interface ModeloSalvo {
  id: number;
  nome: string;
  descricao: string | null;
  permissoes: string[];
  menus_liberados: string[];
}

/** Lista de pessoas com os textos das permissões e dos menus, numa resposta só. */
export interface ListaDePessoasDaFrota {
  pessoas: PessoaDaFrota[];
  /** chave => descrição */
  catalogo: Record<string, string>;
  /** menu => descrição */
  menus: Record<string, string>;
}

/** Uma mudança de acesso na frota (grupo criado, editado ou removido; pessoa convidada ou com papel mudado). */
export interface EventoDeAcesso {
  id: number;
  quando: string;
  ator: string | null;
  alvo_tipo: "grupo" | "pessoa" | "modelo";
  alvo_id: number | null;
  acao: "criou" | "editou" | "removeu" | "convidou" | "mudou_papel" | "salvou" | "ligou_motorista" | "reenviou_convite";
  detalhes: Record<string, unknown> | null;
}

/** Um item do checklist: a chave é o que vai para a API, o texto é o que o motorista vê. */
export type ChaveDoItemDoChecklist = "combustivel" | "pneus" | "luzes" | "lataria" | "limpeza" | "documentos" | "macaco";

export type MomentoDoChecklist = "saida" | "devolucao";

export interface ItemDoChecklist {
  item: ChaveDoItemDoChecklist;
  ok: boolean;
}

export interface ChecklistRegistrado {
  id: number;
  momento: MomentoDoChecklist;
  itens: ItemDoChecklist[];
  problemas: number;
  observacoes: string | null;
  quando: string;
  modelo?: { id: number; nome: string } | null;
}

/** Como o motorista respondeu um item: OK, com problema, ou não se aplica (não conta como problema). */
export type SituacaoDoItem = "ok" | "problema" | "na";

/** Modelo de checklist da empresa: os itens que o motorista confere. */
export interface ModeloDeChecklist {
  id: number;
  nome: string;
  momento: MomentoDoChecklist | "ambos";
  itens: { chave: string; rotulo: string; obrigatorio: boolean }[];
}

export interface RespostaDeChecklists {
  itens: Record<ChaveDoItemDoChecklist, string>;
  /** Modelos ativos da empresa. Ausente nas respostas antigas: aí vale o checklist de itens fixos. */
  modelos?: ModeloDeChecklist[];
  checklists: ChecklistRegistrado[];
}

/** Uma reserva que aparece na página do QR do veículo. */
export interface ReservaDoQr {
  id: number;
  status: "agendado" | "em_uso";
  momento: MomentoDoChecklist;
  inicio: string | null;
  fim: string | null;
  motorista: string | null;
  finalidade: string | null;
  checklist_feito: boolean;
}

export interface VeiculoDoQr {
  id: number;
  placa: string;
  nome: string;
  km_atual: number | null;
}

export interface ResolucaoDoQr {
  veiculo: VeiculoDoQr;
  reservas: ReservaDoQr[];
}

export interface Multa {
  id: number;
  data_hora: string;
  descricao: string;
  valor: string | null;
  pontos: number | null;
  situacao: "aberta" | "paga" | "recorrida";
  observacoes: string | null;
  veiculo: { id: number; placa: string; nome: string } | null;
  uso_veiculo_id: number | null;
  motorista: { id: number; nome: string } | null;
}

export interface SugestaoDeResponsavel {
  uso: { id: number; inicio: string | null; fim: string | null; finalidade: string | null } | null;
  motorista: { id: number; nome: string } | null;
}

export interface AlertasDaFrota {
  cnh: { id: number; nome: string; validade: string; situacao: "vencida" | "vence_em_breve" }[];
  revisoes: { id: number; placa: string; nome: string; data: string }[];
  multas_abertas: { quantidade: number; valor: number };
  checklists_com_problema: { uso_id: number; momento: MomentoDoChecklist; problemas: number; itens: string[]; quando: string }[];
  /** Total de checklists com problema no período, mesmo quando a lista mostra só os mais recentes. */
  checklists_com_problema_total: number;
}

export interface DisponibilidadeDoVeiculo {
  veiculo_id: number;
  placa: string;
  nome: string;
  /** Horas com saída e chegada registradas: uso real. */
  horas_em_uso: number;
  utilizacao_real_pct: number;
  /** Horas previstas nas reservas (inclui as que ainda não saíram). */
  horas_reservadas: number;
  reserva_pct: number;
  disponibilidade_pct: number;
  reservas: number;
  km_rodados: number;
  multas: number;
}

export interface PainelDeDisponibilidade {
  de: string;
  ate: string;
  horas_periodo: number;
  utilizacao_real_media_pct: number;
  reserva_media_pct: number;
  veiculos: DisponibilidadeDoVeiculo[];
}
