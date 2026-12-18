import type { TipoVeiculo } from "./veiculo";

/** Foto livre de um modelo: o autor e a licença precisam aparecer junto dela. */
export interface FotoModelo {
  modelo: string;
  url: string;
  autor: string | null;
  licenca: string | null;
  licencaUrl: string | null;
  pagina: string | null;
  fonte: string;
}

/** Veículo de uma conta (perfis pessoa e frota). */
export interface VeiculoConta {
  id: number;
  /** Carro, moto, caminhão ou utilitário: define a tabela da FIPE e o que o app estima. */
  tipoVeiculo: TipoVeiculo;
  apelido: string | null;
  placa: string;
  marca: string;
  modelo: string;
  /** Ano do MODELO (o da tabela FIPE). */
  ano: number;
  /** Ano de fabricação, opcional (igual ao do modelo ou um antes). */
  anoFabricacao: number | null;
  /** Como no CRLV: "2018/2019", ou só "2018". */
  anoCompleto: string;
  /** Isento de IPVA em todo o país: mais de 20 anos de fabricação (EC 137/2025). */
  isentoIpva: boolean;
  /** Aviso: de 15 a 20 anos de fabricação, alguns estados isentam o IPVA (confira na Sefaz). */
  possivelIsencaoIpva: boolean;
  /** Miniatura da foto mais recente do álbum (link temporário); nulo sem foto. */
  fotoCapaUrl: string | null;
  /** Foto livre do modelo (Wikimedia), usada na capa quando não há foto do dono. */
  fotoModelo?: FotoModelo | null;
  uf: string | null;
  ipvaEstimado: number | null;
  /** True quando o IPVA usou a alíquota média por falta da alíquota do estado. */
  ipvaAliquotaMedia?: boolean;
  licenciamentoValor: number | null;
  proximoVencimentoIpva: string | null;
  proximoVencimentoLicenciamento: string | null;
  /** Próxima revisão, informada pelo dono. */
  revisaoPrevistaEm: string | null;
  fipeMarcaId: number | null;
  fipeModeloId: number | null;
  fipeAno: string | null;
  fipeValor: number | null;
  fipeConsultadoEm: string | null;
  /** Quilometragem atual: sobe a cada saída ou chegada de uso (frota). */
  kmAtual: number | null;
  kmAtualizadoEm: string | null;
  /**
   * Km conhecida do veículo, a mesma que os avisos por km usam: a maior entre
   * o hodômetro (kmAtual), os abastecimentos e os serviços. Vem do backend
   * (km_conhecida); opcional porque um backend antigo não manda o campo.
   */
  kmConhecida?: number | null;
  kmConhecidaEm?: string | null;
  kmConhecidaOrigem?: OrigemKmConhecida | null;
  /** Centro de custo padrão do veículo (frota). */
  centroCustoId: number | null;
  /** Motorista atual (frota), definido na ficha do veículo. */
  motoristaId?: number | null;
  motorista?: string | null;
}

/** Item que acompanha o veículo da frota (cartão de abastecimento, manual, CRLV, gás, filtros). */
export interface ItemDoInventario {
  id: number;
  nome: string;
  quantidade: number;
  unidade: string | null;
}

export interface ItemDoInventarioPayload {
  nome: string;
  quantidade: number;
  unidade: string | null;
}

/** Ficha do veículo da frota, como a planilha de controle de cada caminhão. */
export interface FichaDoVeiculo {
  veiculoId: number;
  motoristaId: number | null;
  motorista: string | null;
  manualRevisoes: string | null;
  inventario: ItemDoInventario[];
}

/** De onde veio a km conhecida: hodômetro do veículo, abastecimento ou serviço. */
export type OrigemKmConhecida = "hodometro" | "abastecimento" | "servico";

export interface VeiculoContaPayload {
  tipo_veiculo?: TipoVeiculo;
  apelido?: string | null;
  placa: string;
  marca: string;
  modelo: string;
  ano: number;
  ano_fabricacao?: number | null;
  uf?: string | null;
  revisao_prevista_em?: string | null;
  fipe_marca_id?: number | null;
  fipe_modelo_id?: number | null;
  fipe_ano?: string | null;
  centro_custo_id?: number | null;
}

export type TipoVencimento =
  | "ipva"
  | "licenciamento"
  | "revisao"
  | "seguro"
  | "documento"
  | "servico";

export type SituacaoServico =
  | "em_dia"
  | "vence_em_breve"
  | "vencido"
  | "sem_aviso"
  | "anterior";

export interface TipoServico {
  tipo: string;
  rotulo: string;
}

export type NaturezaServico = "preventiva" | "corretiva";

export interface PecaDoServico {
  descricao: string;
  quantidade: number;
  valorUnitario: number;
}

/** Nota fiscal, recibo ou orçamento do serviço. A url é um link temporário. */
export interface AnexoDoServico {
  id: number;
  nome: string;
  url: string;
}

export interface Servico {
  id: number;
  veiculoContaId: number;
  veiculo: string | null;
  placa: string | null;
  tipo: string;
  rotulo: string;
  titulo: string | null;
  realizadoEm: string;
  km: number | null;
  valor: number | null;
  observacoes: string | null;
  intervaloMeses: number | null;
  intervaloKm: number | null;
  proximoEm: string | null;
  proximaKm: number | null;
  /** Só o serviço mais recente de cada tipo vale para os avisos. */
  vigente: boolean;
  kmAtual: number | null;
  diasRestantes: number | null;
  kmRestante: number | null;
  situacao: SituacaoServico;
  natureza: NaturezaServico | null;
  oficina: string | null;
  valorPecas: number | null;
  valorMaoDeObra: number | null;
  pecas: PecaDoServico[];
  anexos: AnexoDoServico[];
}

export interface ServicosDaConta {
  tipos: TipoServico[];
  servicos: Servico[];
}

export interface NovoServico {
  veiculo_conta_id: number;
  tipo: string;
  titulo?: string | null;
  realizado_em: string;
  km?: number | null;
  valor?: number | null;
  observacoes?: string | null;
  intervalo_meses?: number | null;
  intervalo_km?: number | null;
  natureza?: NaturezaServico | null;
  oficina?: string | null;
  valor_mao_obra?: number | null;
  pecas?: NovaPecaDoServico[];
}

export interface NovaPecaDoServico {
  descricao: string;
  quantidade: number;
  valor_unitario: number;
}

export type TipoDocumento = "crlv" | "vistoria" | "outro";

export type SituacaoDocumento =
  | "em_dia"
  | "vence_em_breve"
  | "vencido"
  | "sem_data";

export interface Documento {
  id: number;
  tipo: TipoDocumento;
  rotulo: string;
  titulo: string | null;
  vencimento: string | null;
  observacoes: string | null;
  diasParaVencer: number | null;
  situacao: SituacaoDocumento;
}

export interface DocumentosDoVeiculo {
  documentos: Documento[];
  /** Data real do CRLV (quando cadastrada) e a estimativa pela placa. */
  crlvVencimento: string | null;
  estimativaLicenciamento: string | null;
}

export interface NovoDocumento {
  tipo: TipoDocumento;
  titulo?: string | null;
  vencimento?: string | null;
  observacoes?: string | null;
}

export interface PreferenciasConta {
  nome: string | null;
  tipo: "pessoa" | "frota" | null;
  lembretesEmail: boolean;
}

export interface Vencimento {
  tipo: TipoVencimento;
  /** Nome do documento ou serviço, quando tipo = "documento" | "servico". */
  rotulo?: string;
  /** Serviços: km que faltam para a próxima troca e o km alvo. */
  kmRestante?: number | null;
  proximaKm?: number | null;
  /** Serviço que só vence por quilometragem (sem data própria). */
  porKm?: boolean;
  veiculoId: number;
  veiculo: string;
  placa: string;
  data: string;
  dias: number;
  valorEstimado: number | null;
}

export interface ResumoConta {
  nomeConta: string | null;
  tipoConta: "pessoa" | "frota" | null;
  totalVeiculos: number;
  valorTotalFipe: number;
  vencimentos: Vencimento[];
  diasAFrente: number;
  /** Consumo da conta; kmPorLitro é nulo até haver um intervalo de tanque cheio. */
  consumo: {
    kmPorLitro: number | null;
    precoMedioLitro: number | null;
    veiculosComDados: number;
  };
  gastoMes: { total: number; combustivel: number; servicos: number };
}

export const COMBUSTIVEIS = [
  { valor: "gasolina", rotulo: "Gasolina" },
  { valor: "etanol", rotulo: "Etanol" },
  { valor: "diesel", rotulo: "Diesel" },
  { valor: "gnv", rotulo: "GNV" },
  { valor: "outro", rotulo: "Outro" },
] as const;

export interface Abastecimento {
  id: number;
  data: string;
  km: number;
  litros: number;
  valorTotal: number;
  tanqueCheio: boolean;
  combustivel: string | null;
  posto: string | null;
  precoLitro: number | null;
  /** Só nos tanques cheios que fecham um intervalo. */
  consumoKmL: number | null;
  custoPorKm: number | null;
  hora: string | null;
  motoristaId: number | null;
  justificativa: string | null;
  /** Avisos de inconsistência: não bloqueiam o registro, só ficam visíveis para conferir. */
  alertas: { codigo: string; mensagem: string }[];
  comprovanteUrl: string | null;
  hodometroUrl: string | null;
}

export interface ResumoAbastecimentos {
  consumoMedioKmL: number | null;
  custoPorKm: number | null;
  totalGasto: number;
  totalLitros: number;
  precoMedioLitro: number | null;
  kmAtual: number | null;
  quantidade: number;
}

export interface AbastecimentosDoVeiculo {
  /**
   * Capacidade do tanque (litros) na ficha técnica do modelo; nulo quando a ficha
   * não traz. É o que a tela usa quando a pessoa marca "encheu o tanque".
   */
  tanqueLitros: number | null;
  abastecimentos: Abastecimento[];
  resumo: ResumoAbastecimentos;
}

export interface NovoAbastecimento {
  data: string;
  km: number;
  litros: number;
  valor_total: number;
  tanque_cheio: boolean;
  combustivel?: string | null;
  posto?: string | null;
  hora?: string | null;
  motorista_id?: number | null;
  /** Obrigatória quando o km ou um possível duplicado pedem explicação. */
  justificativa?: string | null;
  comprovante?: Blob | null;
  hodometro?: Blob | null;
}

export type TipoSeguro = "apolice" | "proposta";

export interface Seguro {
  id: number;
  tipo: TipoSeguro;
  seguradora: string;
  valorAnual: number;
  franquia: number | null;
  vigenciaFim: string | null;
  observacoes: string | null;
  valorMensal: number;
  /** % em relação à referência pelo valor FIPE (positivo = acima). */
  vsReferenciaPct: number | null;
  /** Só nas propostas: quanto sobra (ou falta) em relação ao que se paga hoje. */
  economiaVsApolice: number | null;
}

export interface SegurosDoVeiculo {
  /**
   * Resposta de "este veículo já tem seguro?": true = tem (resposta ou apólice
   * cadastrada), false = não tem, null = ainda não respondeu.
   */
  possuiSeguro: boolean | null;
  seguros: Seguro[];
  referencia: { baixo: number; medio: number; alto: number } | null;
  apoliceAtualId: number | null;
  melhorPropostaId: number | null;
  aviso: string;
}

export interface NovoSeguro {
  tipo: TipoSeguro;
  seguradora: string;
  valor_anual: number;
  franquia?: number | null;
  vigencia_fim?: string | null;
  observacoes?: string | null;
}

export interface DespesaCombustivel {
  tipo: string;
  rotulo: string;
  total: number;
  litros: number;
  quantidade: number;
}

export interface DespesaServico {
  tipo: string;
  rotulo: string;
  total: number;
  quantidade: number;
}

export interface DespesaVeiculo {
  veiculoId: number;
  veiculo: string;
  placa: string;
  combustivel: number;
  servicos: number;
  total: number;
}

export interface DespesaSeguro {
  veiculo: string | null;
  seguradora: string;
  valorAnual: number;
  vigenciaFim: string | null;
}

export interface Despesas {
  total: number;
  combustivel: { total: number; litros: number; itens: DespesaCombustivel[] };
  servicos: { total: number; itens: DespesaServico[] };
  /** Valor anual da apólice atual: fica à parte, fora do total do período. */
  seguro: { valorAnualTotal: number; itens: DespesaSeguro[] };
  porVeiculo: DespesaVeiculo[];
}

export interface FiltroDespesas {
  de?: string;
  ate?: string;
  veiculoId?: number;
}

export interface PecaCatalogo {
  id: string;
  sistema: string;
  sistemaRotulo: string;
  nome: string;
  posicao: "dianteiro" | "traseiro" | null;
  intervaloKm: number | null;
  observacao: string | null;
  /** Marcas de reposição comuns (não garantem compatibilidade). */
  marcas: string[];
  /** Códigos que a própria pessoa confirmou para este veículo. */
  meusCodigos: CodigoPeca[];
  /** Códigos de catálogos de aplicação que servem ao ano e ao motor do veículo. */
  codigosCatalogo: CodigoDoCatalogo[];
}

/** Código de fabricante vindo de um catálogo de aplicação (com a fonte). */
export interface CodigoDoCatalogo {
  fabricante: string;
  codigo: string;
  anoDe: number | null;
  anoAte: number | null;
  motor: string | null;
  observacao: string | null;
  fonte: string | null;
}

export interface SistemaCatalogo {
  chave: string;
  rotulo: string;
  total: number;
}

export interface CatalogoDePecas {
  veiculo: { id: number; nome: string; placa: string } | null;
  /** Modelo do catálogo achado para o veículo, se houver. */
  modelo: { nome: string; categoriaRotulo: string; original: string | null } | null;
  /** modelo: peças do modelo; geral: só as comuns a qualquer carro; catalogo: tudo. */
  escopo: "modelo" | "geral" | "catalogo";
  total: number;
  sistemas: SistemaCatalogo[];
  pecas: PecaCatalogo[];
  modelosNoCatalogo: number;
  aviso: string;
}

export interface FiltroPecas {
  q?: string;
  veiculoId?: number;
  sistema?: string;
}

export interface CodigoPeca {
  id: number;
  pecaId: string;
  marca: string | null;
  codigo: string;
  observacoes: string | null;
}

export interface NovoCodigoPeca {
  peca_id: string;
  marca?: string | null;
  codigo: string;
  observacoes?: string | null;
}

export interface CampoFicha {
  chave: string;
  rotulo: string;
  valor: string;
}

export interface DadosFipeFicha {
  codigoFipe: string | null;
  combustivel: string | null;
  anoModelo: number | null;
  valor: number | null;
  mesReferencia: string | null;
}

/** Ficha de referência do modelo (versão mais recente), coletada do Ficha Completa. */
export interface DadosDoCatalogo {
  marca: string;
  modelo: string;
  fonte: string;
  url: string;
  /** Versão a que a ficha se refere, ex.: "Chevrolet Onix 1.0 2026". */
  versao: string;
  ano: number;
  coletadoEm: string;
  grupos: GrupoDaFicha[];
}

export interface GrupoDaFicha {
  grupo: string;
  campos: { rotulo: string; valor: string }[];
}

export type ManutencaoFicha = Partial<
  Record<
    | "oleo_viscosidade"
    | "oleo_especificacao"
    | "oleo_capacidade_litros"
    | "filtro_oleo"
    | "filtro_ar"
    | "filtro_combustivel"
    | "pneu_medida"
    | "pneu_pressao_dianteira"
    | "pneu_pressao_traseira"
    | "observacoes",
    string | number | null
  >
>;

export interface FichaTecnicaConta {
  veiculo: {
    id: number;
    nome: string;
    placa: string;
    marca: string;
    modelo: string;
    ano: number;
    /** Como no CRLV: "2018/2019" (vem pronto do servidor). */
    ano_completo?: string;
    uf: string | null;
  };
  fipe: DadosFipeFicha | null;
  /** ok: consultada agora; sem_codigo: veículo sem código FIPE; indisponivel: FIPE fora do ar. */
  fipeStatus: "ok" | "sem_codigo" | "indisponivel";
  /** Lido do nome da versão (ex.: "1.4 8V Flex 5p Mec."). */
  especificacoes: CampoFicha[];
  dadosCatalogo: DadosDoCatalogo | null;
  manutencao: ManutencaoFicha | null;
}
