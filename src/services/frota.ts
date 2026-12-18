import { isAxiosError } from "axios";
import api from "./api";
import { urlDaFoto } from "../utils/imagem";
import { ESTADOS_ACESSO_MOTORISTA } from "../types/frota";
import type {
  CentroCusto,
  CentroCustoPayload,
  ErrosDeImportacao,
  MotivoTrocaCentro,
  PapelDaFrota,
  EventoDeAcesso,
  LigacaoDeMotorista,
  ListaDePessoasDaFrota,
  ModeloSalvo,
  PessoaDaFrota,
  FiltroAgenda,
  AlertaDeConflito,
  FiltroTrocasDeCentro,
  GrupoUsuario,
  GrupoUsuarioPayload,
  GruposDaFrota,
  EstadoAcessoMotorista,
  Motorista,
  MotoristaPayload,
  ResumoImportacao,
  StatusUso,
  TrocaDeCentro,
  UsoPayload,
  UsuarioDaFrota,
  UsoVeiculo,
} from "../types/frota";

// --------------------------------------------------------------------- motoristas

interface MotoristaApi {
  id: number;
  nome: string;
  telefone?: string | null;
  cnh_numero?: string | null;
  cnh_validade?: string | null;
  ativo: boolean;
  centro_custo_id?: number | null;
  user_id?: number | null;
  /** Só vem do servidor depois do deploy do estado de acesso; antes, fica ausente. */
  acesso?: string | null;
  acesso_email?: string | null;
}

/** Valor desconhecido (ou campo ausente) vira null: a tela trata como "não sei" e não oferece o botão. */
function estadoDeAcesso(valor: string | null | undefined): EstadoAcessoMotorista | null {
  return ESTADOS_ACESSO_MOTORISTA.find((estado) => estado === valor) ?? null;
}

export function mapearMotorista(item: MotoristaApi): Motorista {
  return {
    id: item.id,
    nome: item.nome,
    telefone: item.telefone ?? null,
    cnhNumero: item.cnh_numero ?? null,
    cnhValidade: item.cnh_validade ? item.cnh_validade.slice(0, 10) : null,
    ativo: Boolean(item.ativo),
    centroCustoId: item.centro_custo_id ?? null,
    acesso: estadoDeAcesso(item.acesso),
    acessoEmail: item.acesso_email ?? null,
    userId: item.user_id ?? null,
  };
}

export const motoristasService = {
  async listar(todos = false): Promise<Motorista[]> {
    const { data } = await api.get<MotoristaApi[]>("/conta/motoristas", {
      params: todos ? { todos: 1 } : undefined,
    });

    return data.map(mapearMotorista);
  },

  async criar(payload: MotoristaPayload): Promise<Motorista> {
    const { data } = await api.post<MotoristaApi>("/conta/motoristas", payload);

    return mapearMotorista(data);
  },

  async atualizar(id: number, payload: MotoristaPayload): Promise<Motorista> {
    const { data } = await api.put<MotoristaApi>(`/conta/motoristas/${id}`, payload);

    return mapearMotorista(data);
  },

  async remover(id: number): Promise<void> {
    await api.delete(`/conta/motoristas/${id}`);
  },

  /** Cria o login do motorista (ou reenvia o convite) e manda o link para ele criar a senha. */
  async enviarAcesso(id: number, email: string): Promise<{ mensagem: string }> {
    const { data } = await api.post<{ message?: string }>(`/conta/motoristas/${id}/acesso`, { email });

    return { mensagem: data?.message ?? `Convite enviado para ${email}.` };
  },
};

// ------------------------------------------------------------------ centros de custo

export const centrosCustoService = {
  async listar(todos = false): Promise<CentroCusto[]> {
    const { data } = await api.get<CentroCusto[]>("/conta/centros-custo", {
      params: todos ? { todos: 1 } : undefined,
    });

    return data.map((c) => ({ id: c.id, nome: c.nome, codigo: c.codigo ?? null, ativo: Boolean(c.ativo) }));
  },

  async criar(payload: CentroCustoPayload): Promise<CentroCusto> {
    const { data } = await api.post<CentroCusto>("/conta/centros-custo", payload);

    return { id: data.id, nome: data.nome, codigo: data.codigo ?? null, ativo: Boolean(data.ativo) };
  },

  async atualizar(id: number, payload: CentroCustoPayload): Promise<CentroCusto> {
    const { data } = await api.put<CentroCusto>(`/conta/centros-custo/${id}`, payload);

    return { id: data.id, nome: data.nome, codigo: data.codigo ?? null, ativo: Boolean(data.ativo) };
  },

  async remover(id: number): Promise<void> {
    await api.delete(`/conta/centros-custo/${id}`);
  },

  /** Relatório das trocas de centro de custo, da mais recente para a mais antiga. */
  async trocas(filtro: FiltroTrocasDeCentro = {}): Promise<TrocaDeCentro[]> {
    const { data } = await api.get<TrocaApi[]>("/conta/centros-custo/historico", {
      params: { de: filtro.de || undefined, ate: filtro.ate || undefined, centro_custo_id: filtro.centroCustoId },
    });

    return data.map(mapearTroca);
  },
};

// ------------------------------------------------------- grupos de usuários

interface GrupoApi {
  id: number;
  nome: string;
  descricao: string | null;
  permissoes: string[];
  menus_liberados?: string[];
  membros: UsuarioDaFrota[];
}

function mapearGrupo(g: GrupoApi): GrupoUsuario {
  return {
    id: g.id,
    nome: g.nome,
    descricao: g.descricao ?? null,
    permissoes: g.permissoes ?? [],
    menus_liberados: g.menus_liberados ?? [],
    membros: g.membros ?? [],
  };
}

/** Modelos de grupo salvos pela frota (os prontos ficam no código, em utils/modelosDeGrupo.ts). */
export const modelosGrupoService = {
  async listar(): Promise<ModeloSalvo[]> {
    const { data } = await api.get<ModeloSalvo[]>("/conta/modelos-grupo");

    return data;
  },

  async criar(payload: { nome: string; descricao?: string | null; permissoes: string[]; menus_liberados: string[] }): Promise<ModeloSalvo> {
    const { data } = await api.post<ModeloSalvo>("/conta/modelos-grupo", payload);

    return data;
  },

  async remover(id: number): Promise<void> {
    await api.delete(`/conta/modelos-grupo/${id}`);
  },
};

export const gruposUsuariosService = {
  async listar(): Promise<GruposDaFrota> {
    const { data } = await api.get<{
      grupos: GrupoApi[];
      permissoes: Record<string, string>;
      menus: Record<string, string>;
      usuarios: UsuarioDaFrota[];
    }>("/conta/grupos-usuarios");

    return { grupos: data.grupos.map(mapearGrupo), catalogo: data.permissoes, menus: data.menus, usuarios: data.usuarios };
  },

  async criar(payload: GrupoUsuarioPayload): Promise<GrupoUsuario> {
    const { data } = await api.post<GrupoApi>("/conta/grupos-usuarios", payload);

    return mapearGrupo(data);
  },

  async atualizar(id: number, payload: GrupoUsuarioPayload): Promise<GrupoUsuario> {
    const { data } = await api.put<GrupoApi>(`/conta/grupos-usuarios/${id}`, payload);

    return mapearGrupo(data);
  },

  async remover(id: number): Promise<void> {
    await api.delete(`/conta/grupos-usuarios/${id}`);
  },
};

interface TrocaApi {
  id: number;
  uso_veiculo_id: number | null;
  veiculo_conta_id: number | null;
  de: { id: number | null; nome: string | null };
  para: { id: number | null; nome: string | null };
  usuario: string | null;
  motivo: string | null;
  em: string;
}

function mapearTroca(t: TrocaApi): TrocaDeCentro {
  return {
    id: t.id,
    usoId: t.uso_veiculo_id ?? null,
    veiculoId: t.veiculo_conta_id ?? null,
    de: t.de,
    para: t.para,
    usuario: t.usuario ?? null,
    motivo: t.motivo ?? null,
    em: t.em,
  };
}

// ------------------------------------------------------------------------- usos

export interface UsoApi {
  id: number;
  veiculo_conta_id: number;
  veiculo: { id: number; nome: string; placa: string; km_atual: number | null } | null;
  motorista_id: number | null;
  motorista: string | null;
  centro_custo_id: number | null;
  centro_custo: string | null;
  inicio_previsto: string;
  fim_previsto: string;
  finalidade: string | null;
  origem_local?: string | null;
  destino_local?: string | null;
  status: StatusUso;
  km_saida: number | null;
  km_chegada: number | null;
  km_rodados: number | null;
  saida_em: string | null;
  chegada_em: string | null;
  url_foto_saida: string | null;
  url_foto_chegada: string | null;
  origem: "agenda" | "planilha";
  observacoes: string | null;
  alerta_conflito?: AlertaDeConflitoApi[];
}

export interface AlertaDeConflitoApi {
  uso_id: number;
  motivo: "veiculo" | "motorista";
  inicio_previsto: string;
  motorista: string | null;
  veiculo: string | null;
}

/**
 * O servidor manda data e hora com fuso ("2026-11-10T08:00:00-03:00"). A agenda é
 * toda em horário local da empresa: guardamos "2026-11-10T08:00", que serve para
 * mostrar e para o campo datetime-local sem converter fuso do navegador.
 */
export function horarioLocal(valor: string | null): string | null {
  if (!valor) return null;

  const m = /^(\d{4}-\d{2}-\d{2})[T ](\d{2}:\d{2})/.exec(valor);

  return m ? `${m[1]}T${m[2]}` : null;
}

export function mapearUso(item: UsoApi): UsoVeiculo {
  return {
    id: item.id,
    veiculoId: item.veiculo_conta_id,
    veiculo: item.veiculo
      ? { id: item.veiculo.id, nome: item.veiculo.nome, placa: item.veiculo.placa, kmAtual: item.veiculo.km_atual ?? null }
      : null,
    motoristaId: item.motorista_id ?? null,
    motorista: item.motorista ?? null,
    centroCustoId: item.centro_custo_id ?? null,
    centroCusto: item.centro_custo ?? null,
    inicioPrevisto: horarioLocal(item.inicio_previsto) ?? item.inicio_previsto,
    fimPrevisto: horarioLocal(item.fim_previsto) ?? item.fim_previsto,
    finalidade: item.finalidade ?? null,
    origemLocal: item.origem_local ?? null,
    destinoLocal: item.destino_local ?? null,
    status: item.status,
    kmSaida: item.km_saida ?? null,
    kmChegada: item.km_chegada ?? null,
    kmRodados: item.km_rodados ?? null,
    saidaEm: horarioLocal(item.saida_em),
    chegadaEm: horarioLocal(item.chegada_em),
    urlFotoSaida: item.url_foto_saida ? urlDaFoto(item.url_foto_saida) : null,
    urlFotoChegada: item.url_foto_chegada ? urlDaFoto(item.url_foto_chegada) : null,
    origem: item.origem,
    observacoes: item.observacoes ?? null,
    ...(item.alerta_conflito ? { alertasDeConflito: item.alerta_conflito.map(mapearAlertaDeConflito) } : {}),
  };
}

function mapearAlertaDeConflito(alerta: AlertaDeConflitoApi): AlertaDeConflito {
  return {
    usoId: alerta.uso_id,
    motivo: alerta.motivo,
    inicioPrevisto: horarioLocal(alerta.inicio_previsto) ?? alerta.inicio_previsto,
    motorista: alerta.motorista,
    veiculo: alerta.veiculo,
  };
}

/**
 * Km e, se houver, a foto do hodômetro (já reduzida no navegador) e o motivo.
 * Motivo vazio vai como "" e o servidor guarda null.
 */
function corpoDeKm(
  campo: "km_saida" | "km_chegada",
  km: number,
  foto?: Blob | null,
  motivo?: string,
): FormData | Record<string, string | number> {
  const extras: Record<string, string> = motivo === undefined ? {} : { finalidade: motivo };

  if (!foto) {
    return { [campo]: km, ...extras };
  }

  const corpo = new FormData();
  corpo.append(campo, String(km));
  if (motivo !== undefined) corpo.append("finalidade", motivo);
  corpo.append("foto", foto, "hodometro.jpg");

  return corpo;
}

/** Um registro da trilha de auditoria de um uso. `dados` muda conforme a ação. */
export interface EventoDoUso {
  id: number;
  acao: string;
  usuario: string | null;
  dados: Record<string, unknown> | null;
  motivo: string | null;
  em: string;
}

export const usosService = {
  async listar(filtro: FiltroAgenda): Promise<UsoVeiculo[]> {
    const { data } = await api.get<{ usos: UsoApi[] }>("/conta/usos", {
      params: {
        de: filtro.de,
        ate: filtro.ate,
        veiculo_id: filtro.veiculoId,
        motorista_id: filtro.motoristaId,
      },
    });

    return data.usos.map(mapearUso);
  },

  async criar(payload: UsoPayload): Promise<UsoVeiculo> {
    const { data } = await api.post<UsoApi>("/conta/usos", payload);

    return mapearUso(data);
  },

  async atualizar(id: number, payload: UsoPayload): Promise<UsoVeiculo> {
    const { data } = await api.put<UsoApi>(`/conta/usos/${id}`, payload);

    return mapearUso(data);
  },

  async cancelar(id: number): Promise<UsoVeiculo> {
    const { data } = await api.post<UsoApi>(`/conta/usos/${id}/cancelar`);

    return mapearUso(data);
  },

  async remover(id: number): Promise<void> {
    await api.delete(`/conta/usos/${id}`);
  },

  /** Troca o centro de custo de um uso (mesmo concluído). O anterior fica no histórico, com o motivo escolhido. */
  async trocarCentro(id: number, centroCustoId: number, motivoId: number): Promise<UsoVeiculo> {
    const { data } = await api.put<UsoApi>(`/conta/usos/${id}/centro-custo`, { centro_custo_id: centroCustoId, motivo_id: motivoId });

    return mapearUso(data);
  },

  async historicoDeCentros(id: number): Promise<TrocaDeCentro[]> {
    const { data } = await api.get<TrocaApi[]>(`/conta/usos/${id}/centros-historico`);

    return data.map(mapearTroca);
  },

  async registrarSaida(id: number, km: number, foto?: Blob | null, motivo?: string): Promise<UsoVeiculo> {
    const { data } = await api.post<UsoApi>(`/conta/usos/${id}/saida`, corpoDeKm("km_saida", km, foto, motivo));

    return mapearUso(data);
  },

  async registrarChegada(id: number, km: number, foto?: Blob | null): Promise<UsoVeiculo> {
    const { data } = await api.post<UsoApi>(`/conta/usos/${id}/chegada`, corpoDeKm("km_chegada", km, foto));

    return mapearUso(data);
  },

  /** Anexa ou troca a foto de um momento já registrado. */
  /** Trilha de auditoria do uso (quem fez o quê, e quando). Só o administrador e o gestor veem. */
  async eventos(id: number): Promise<EventoDoUso[]> {
    const { data } = await api.get<EventoDoUso[]>(`/conta/usos/${id}/eventos`);

    return data;
  },

  /** Lê o km da foto do hodômetro com a IA do servidor. Devolve null quando a foto não deixa ler. */
  async lerHodometro(foto: Blob): Promise<number | null> {
    const corpo = new FormData();
    corpo.append("foto", foto, "hodometro.jpg");

    const { data } = await api.post<{ km: number | null }>("/conta/hodometro/leitura", corpo);

    return data.km;
  },

  async anexarFoto(id: number, momento: "saida" | "chegada", foto: Blob): Promise<UsoVeiculo> {
    const corpo = new FormData();
    corpo.append("foto", foto, "hodometro.jpg");

    const { data } = await api.post<UsoApi>(`/conta/usos/${id}/foto/${momento}`, corpo);

    return mapearUso(data);
  },

  /** Corrige o km atual do veículo (o único jeito de ele diminuir). O motivo fica na trilha de auditoria. */
  async corrigirKm(veiculoId: number, km: number, motivo: string): Promise<{ kmAtual: number }> {
    const { data } = await api.put<{ km_atual: number }>(`/conta/veiculos/${veiculoId}/km`, { km, motivo });

    return { kmAtual: data.km_atual };
  },

  /** Planilha-modelo (CSV) para preencher e importar. */
  async baixarModelo(): Promise<Blob> {
    const { data } = await api.get<Blob>("/conta/usos/planilha-modelo", { responseType: "blob" });

    return data;
  },

  /**
   * Importa a planilha. Com `simular`, só confere. Se houver problemas, lança
   * ErrosDeImportacao com a lista de linhas para o usuário corrigir.
   */
  async importar(
    arquivo: File,
    opcoes: { simular?: boolean; criarFaltantes?: boolean } = {},
  ): Promise<ResumoImportacao> {
    const corpo = new FormData();
    corpo.append("arquivo", arquivo);
    if (opcoes.simular) corpo.append("simular", "1");
    if (opcoes.criarFaltantes) corpo.append("criar_faltantes", "1");

    try {
      const { data } = await api.post<{
        usos: number;
        veiculos: number;
        km_rodados: number;
        motoristas_novos: string[];
        centros_novos: string[];
        gravado: boolean;
      }>("/conta/usos/importar", corpo);

      return {
        usos: data.usos,
        veiculos: data.veiculos,
        kmRodados: data.km_rodados,
        motoristasNovos: data.motoristas_novos,
        centrosNovos: data.centros_novos,
        gravado: data.gravado,
      };
    } catch (error) {
      if (isAxiosError(error) && error.response?.status === 422 && Array.isArray(error.response.data?.erros)) {
        throw new ErroDePlanilha({
          mensagem: String(error.response.data.message ?? "A planilha tem problemas."),
          erros: error.response.data.erros as string[],
          totalDeErros: Number(error.response.data.total_de_erros ?? error.response.data.erros.length),
        });
      }

      throw error;
    }
  },
};

/** Erro de validação da planilha, com as linhas que precisam de correção. */
export class ErroDePlanilha extends Error {
  detalhes: ErrosDeImportacao;

  constructor(detalhes: ErrosDeImportacao) {
    super(detalhes.mensagem);
    this.name = "ErroDePlanilha";
    this.detalhes = detalhes;
  }
}

// ------------------------------------------------------- pessoas e papéis

export const pessoasFrotaService = {
  async listar(): Promise<ListaDePessoasDaFrota> {
    const { data } = await api.get<ListaDePessoasDaFrota>("/conta/pessoas");

    return data;
  },

  /** Histórico de quem mudou grupos, membros e papéis. Só o administrador lê. */
  async acessos(): Promise<EventoDeAcesso[]> {
    const { data } = await api.get<EventoDeAcesso[]>("/conta/acessos-frota");

    return data;
  },

  async convidar(payload: { nome: string; email: string; papel: "administrador" | "gestor" }): Promise<PessoaDaFrota> {
    const { data } = await api.post<PessoaDaFrota>("/conta/pessoas", payload);

    return data;
  },

  async mudarPapel(id: number, papel: PapelDaFrota): Promise<PessoaDaFrota> {
    const { data } = await api.put<PessoaDaFrota>(`/conta/pessoas/${id}/papel`, { papel });

    return data;
  },

  /** Reenvia o convite (link novo para definir a senha) a quem ainda não entrou no sistema. */
  async reenviarConvite(id: number): Promise<{ mensagem: string | null }> {
    const { data } = await api.post<{ message?: string }>(`/conta/pessoas/${id}/convite`);

    return { mensagem: typeof data?.message === "string" ? data.message : null };
  },

  /** Liga o login da pessoa (papel motorista) a um cadastro de motorista, existente ou criado agora. */
  async ligarMotorista(id: number, ligacao: LigacaoDeMotorista): Promise<PessoaDaFrota> {
    const { data } = await api.post<PessoaDaFrota>(`/conta/pessoas/${id}/motorista`, ligacao);

    return data;
  },
};

// ------------------------------------------------------- motivos de troca de centro

export const motivosTrocaCentroService = {
  async listar(todos = false): Promise<MotivoTrocaCentro[]> {
    const { data } = await api.get<MotivoTrocaCentro[]>("/conta/motivos-troca-centro", {
      params: todos ? { todos: 1 } : undefined,
    });

    return data;
  },

  async criar(nome: string): Promise<MotivoTrocaCentro> {
    const { data } = await api.post<MotivoTrocaCentro>("/conta/motivos-troca-centro", { nome });

    return data;
  },

  async atualizar(id: number, dados: { nome?: string; ativo?: boolean }): Promise<MotivoTrocaCentro> {
    const { data } = await api.put<MotivoTrocaCentro>(`/conta/motivos-troca-centro/${id}`, dados);

    return data;
  },
};
