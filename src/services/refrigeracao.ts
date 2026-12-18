import api from "./api";
import type {
  EquipamentoDetalhe,
  EquipamentoPayload,
  Corretiva,
  CorretivaPayload,
  EquipamentoResumo,
  ExecucaoPayload,
  ItemDeEstoque,
  ItemDeEstoquePayload,
  Revisao,
  RevisaoPayload,
  Fabricante,
  LinhaDePreventiva,
  ModeloDeRefrigeracao,
  PlanoPayload,
  PlanoPreventivo,
  SituacaoDoEquipamento,
  StatusDaPreventiva,
  Transferencia,
  TransferenciaPayload,
} from "../types/refrigeracao";

interface ModeloApi {
  id: number;
  nome: string;
  fabricante_id: number;
  fabricante: string | null;
}

interface EquipamentoResumoApi {
  id: number;
  identificacao: string | null;
  motorista: string | null;
  numero_serie: string | null;
  fabricante: string | null;
  modelo: string | null;
  situacao: SituacaoDoEquipamento;
  horimetro: number | null;
  veiculo: { id: number; placa: string; nome: string } | null;
}

interface TransferenciaApi {
  id: number;
  realizado_em: string | null;
  de: string;
  para: string;
  horimetro: number | null;
  motivo: string | null;
  observacoes: string | null;
  por: string | null;
}

interface RevisaoApi {
  id: number;
  plano_id: number;
  plano: string | null;
  realizado_em: string | null;
  horimetro: number | null;
  oficina: string | null;
  custo: number | null;
  observacoes: string | null;
}

interface CorretivaApi {
  id: number;
  descricao: string;
  situacao: Corretiva["situacao"];
  realizado_em: string | null;
  horimetro: number | null;
  oficina: string | null;
  custo: number | null;
}

interface ItemDeEstoqueApi {
  id: number;
  nome: string;
  unidade: string | null;
  quantidade: number;
}

interface EquipamentoDetalheApi extends EquipamentoResumoApi {
  modelo_id: number | null;
  veiculo_conta_id: number | null;
  ano_fabricacao: number | null;
  data_aquisicao: string | null;
  data_instalacao: string | null;
  fornecedor: string | null;
  garantia_ate: string | null;
  refrigerante: string | null;
  capacidade_btu: number | null;
  tensao_v: number | null;
  observacoes: string | null;
  transferencias: TransferenciaApi[];
  revisoes?: RevisaoApi[];
  corretivas?: CorretivaApi[];
  estoque?: ItemDeEstoqueApi[];
}

interface PlanoApi {
  id: number;
  nome: string;
  descricao?: string | null;
  modelo_id: number | null;
  modelo: string | null;
  intervalo_dias: number | null;
  intervalo_horas: number | null;
  antecedencia_dias: number;
  antecedencia_horas: number;
  ativo: boolean;
}

interface LinhaDePreventivaApi {
  equipamento_id: number;
  identificacao: string | null;
  plano_id: number;
  plano: string;
  status: StatusDaPreventiva;
  proximo_data: string | null;
  proximas_horas: number | null;
  dias_restantes: number | null;
  horas_restantes: number | null;
  horimetro_desatualizado: boolean;
}

export function mapearModelo(m: ModeloApi): ModeloDeRefrigeracao {
  return { id: m.id, nome: m.nome, fabricanteId: m.fabricante_id, fabricante: m.fabricante };
}

export function mapearEquipamentoResumo(e: EquipamentoResumoApi): EquipamentoResumo {
  return {
    id: e.id,
    identificacao: e.identificacao,
    motorista: e.motorista ?? null,
    numeroSerie: e.numero_serie,
    fabricante: e.fabricante,
    modelo: e.modelo,
    situacao: e.situacao,
    horimetro: e.horimetro,
    veiculo: e.veiculo,
  };
}

function mapearTransferencia(t: TransferenciaApi): Transferencia {
  return {
    id: t.id,
    realizadoEm: t.realizado_em,
    de: t.de,
    para: t.para,
    horimetro: t.horimetro,
    motivo: t.motivo,
    observacoes: t.observacoes,
    por: t.por,
  };
}

export function mapearRevisao(r: RevisaoApi): Revisao {
  return {
    id: r.id,
    planoId: r.plano_id,
    plano: r.plano,
    realizadoEm: r.realizado_em,
    horimetro: r.horimetro,
    oficina: r.oficina,
    custo: r.custo,
    observacoes: r.observacoes,
  };
}

export function mapearCorretiva(c: CorretivaApi): Corretiva {
  return {
    id: c.id,
    descricao: c.descricao,
    situacao: c.situacao,
    realizadoEm: c.realizado_em,
    horimetro: c.horimetro,
    oficina: c.oficina,
    custo: c.custo,
  };
}

export function mapearItemDeEstoque(i: ItemDeEstoqueApi): ItemDeEstoque {
  return { id: i.id, nome: i.nome, unidade: i.unidade, quantidade: Number(i.quantidade) };
}

export function mapearEquipamentoDetalhe(e: EquipamentoDetalheApi): EquipamentoDetalhe {
  return {
    ...mapearEquipamentoResumo(e),
    modeloId: e.modelo_id,
    veiculoContaId: e.veiculo_conta_id,
    anoFabricacao: e.ano_fabricacao,
    dataAquisicao: e.data_aquisicao,
    dataInstalacao: e.data_instalacao,
    fornecedor: e.fornecedor,
    garantiaAte: e.garantia_ate,
    refrigerante: e.refrigerante,
    capacidadeBtu: e.capacidade_btu,
    tensaoV: e.tensao_v,
    observacoes: e.observacoes,
    transferencias: e.transferencias.map(mapearTransferencia),
    revisoes: (e.revisoes ?? []).map(mapearRevisao),
    corretivas: (e.corretivas ?? []).map(mapearCorretiva),
    estoque: (e.estoque ?? []).map(mapearItemDeEstoque),
  };
}

export function mapearPlano(p: PlanoApi): PlanoPreventivo {
  return {
    id: p.id,
    nome: p.nome,
    descricao: p.descricao ?? null,
    modeloId: p.modelo_id,
    modelo: p.modelo,
    intervaloDias: p.intervalo_dias,
    intervaloHoras: p.intervalo_horas,
    antecedenciaDias: p.antecedencia_dias,
    antecedenciaHoras: p.antecedencia_horas,
    ativo: p.ativo,
  };
}

export function mapearLinhaDePreventiva(l: LinhaDePreventivaApi): LinhaDePreventiva {
  return {
    equipamentoId: l.equipamento_id,
    identificacao: l.identificacao,
    planoId: l.plano_id,
    plano: l.plano,
    status: l.status,
    proximoData: l.proximo_data,
    proximasHoras: l.proximas_horas,
    diasRestantes: l.dias_restantes,
    horasRestantes: l.horas_restantes,
    horimetroDesatualizado: l.horimetro_desatualizado,
  };
}

function corpoDoEquipamento(p: EquipamentoPayload) {
  return {
    modelo_id: p.modeloId,
    ...(p.veiculoContaId !== undefined ? { veiculo_conta_id: p.veiculoContaId } : {}),
    identificacao: p.identificacao,
    motorista: p.motorista,
    numero_serie: p.numeroSerie,
    ano_fabricacao: p.anoFabricacao,
    data_aquisicao: p.dataAquisicao,
    data_instalacao: p.dataInstalacao,
    fornecedor: p.fornecedor,
    garantia_ate: p.garantiaAte,
    ...(p.situacao ? { situacao: p.situacao } : {}),
    horimetro: p.horimetro,
    ...(p.horimetroZerado ? { horimetro_zerado: true } : {}),
    refrigerante: p.refrigerante,
    capacidade_btu: p.capacidadeBtu,
    tensao_v: p.tensaoV,
    observacoes: p.observacoes,
  };
}

function corpoDoPlano(p: PlanoPayload) {
  return {
    nome: p.nome,
    descricao: p.descricao,
    modelo_id: p.modeloId,
    intervalo_dias: p.intervaloDias,
    intervalo_horas: p.intervaloHoras,
    antecedencia_dias: p.antecedenciaDias,
    antecedencia_horas: p.antecedenciaHoras,
    ativo: p.ativo,
  };
}

export const refrigeracaoService = {
  async listarFabricantes(): Promise<Fabricante[]> {
    const { data } = await api.get<Fabricante[]>("/conta/refrigeracao/fabricantes");

    return data;
  },

  async criarFabricante(nome: string): Promise<Fabricante> {
    const { data } = await api.post<Fabricante>("/conta/refrigeracao/fabricantes", { nome });

    return data;
  },

  async atualizarFabricante(id: number, nome: string): Promise<Fabricante> {
    const { data } = await api.put<Fabricante>(`/conta/refrigeracao/fabricantes/${id}`, { nome });

    return data;
  },

  async listarModelos(): Promise<ModeloDeRefrigeracao[]> {
    const { data } = await api.get<ModeloApi[]>("/conta/refrigeracao/modelos");

    return data.map(mapearModelo);
  },

  async criarModelo(fabricanteId: number, nome: string): Promise<ModeloDeRefrigeracao> {
    const { data } = await api.post<ModeloApi>("/conta/refrigeracao/modelos", { fabricante_id: fabricanteId, nome });

    return mapearModelo(data);
  },

  async atualizarModelo(id: number, fabricanteId: number, nome: string): Promise<ModeloDeRefrigeracao> {
    const { data } = await api.put<ModeloApi>(`/conta/refrigeracao/modelos/${id}`, { fabricante_id: fabricanteId, nome });

    return mapearModelo(data);
  },

  async listarEquipamentos(filtro: { situacao?: SituacaoDoEquipamento; veiculoId?: number } = {}): Promise<EquipamentoResumo[]> {
    const { data } = await api.get<EquipamentoResumoApi[]>("/conta/refrigeracao/equipamentos", {
      params: { situacao: filtro.situacao || undefined, veiculo_id: filtro.veiculoId || undefined },
    });

    return data.map(mapearEquipamentoResumo);
  },

  async buscarEquipamento(id: number): Promise<EquipamentoDetalhe> {
    const { data } = await api.get<EquipamentoDetalheApi>(`/conta/refrigeracao/equipamentos/${id}`);

    return mapearEquipamentoDetalhe(data);
  },

  async criarEquipamento(payload: EquipamentoPayload): Promise<EquipamentoDetalhe> {
    const { data } = await api.post<EquipamentoDetalheApi>("/conta/refrigeracao/equipamentos", corpoDoEquipamento(payload));

    return mapearEquipamentoDetalhe(data);
  },

  async atualizarEquipamento(id: number, payload: EquipamentoPayload): Promise<EquipamentoDetalhe> {
    const { data } = await api.put<EquipamentoDetalheApi>(`/conta/refrigeracao/equipamentos/${id}`, corpoDoEquipamento(payload));

    return mapearEquipamentoDetalhe(data);
  },

  async transferir(id: number, payload: TransferenciaPayload): Promise<EquipamentoDetalhe> {
    const { data } = await api.post<EquipamentoDetalheApi>(`/conta/refrigeracao/equipamentos/${id}/transferir`, {
      veiculo_destino_id: payload.veiculoDestinoId,
      horimetro: payload.horimetro,
      motivo: payload.motivo,
      observacoes: payload.observacoes,
    });

    return mapearEquipamentoDetalhe(data);
  },

  async listarPlanos(): Promise<PlanoPreventivo[]> {
    const { data } = await api.get<PlanoApi[]>("/conta/refrigeracao/planos");

    return data.map(mapearPlano);
  },

  async criarPlano(payload: PlanoPayload): Promise<PlanoPreventivo> {
    const { data } = await api.post<PlanoApi>("/conta/refrigeracao/planos", corpoDoPlano(payload));

    return mapearPlano(data);
  },

  async atualizarPlano(id: number, payload: PlanoPayload): Promise<PlanoPreventivo> {
    const { data } = await api.put<PlanoApi>(`/conta/refrigeracao/planos/${id}`, corpoDoPlano(payload));

    return mapearPlano(data);
  },

  async listarPreventivas(situacao?: StatusDaPreventiva): Promise<LinhaDePreventiva[]> {
    const { data } = await api.get<LinhaDePreventivaApi[]>("/conta/refrigeracao/preventivas", {
      params: { situacao: situacao || undefined },
    });

    return data.map(mapearLinhaDePreventiva);
  },

  /** Registra a revisão feita e devolve a linha já recalculada. */
  async registrarExecucao(equipamentoId: number, payload: ExecucaoPayload): Promise<LinhaDePreventiva> {
    const { data } = await api.post<LinhaDePreventivaApi>(`/conta/refrigeracao/equipamentos/${equipamentoId}/execucoes`, {
      plano_id: payload.planoId,
      realizado_em: payload.realizadoEm,
      horimetro: payload.horimetro,
      oficina: payload.oficina,
      custo: payload.custo,
      observacoes: payload.observacoes,
    });

    return mapearLinhaDePreventiva(data);
  },

  /** Corrige uma revisão já registrada (data, horímetro, oficina, custo, observações). */
  async atualizarRevisao(equipamentoId: number, revisaoId: number, payload: RevisaoPayload): Promise<void> {
    await api.put(`/conta/refrigeracao/equipamentos/${equipamentoId}/execucoes/${revisaoId}`, {
      realizado_em: payload.realizadoEm,
      horimetro: payload.horimetro,
      oficina: payload.oficina,
      custo: payload.custo,
      observacoes: payload.observacoes,
    });
  },

  async criarCorretiva(equipamentoId: number, payload: CorretivaPayload): Promise<Corretiva> {
    const { data } = await api.post<CorretivaApi>(`/conta/refrigeracao/equipamentos/${equipamentoId}/corretivas`, corpoDaCorretiva(payload));

    return mapearCorretiva(data);
  },

  async atualizarCorretiva(equipamentoId: number, id: number, payload: CorretivaPayload): Promise<Corretiva> {
    const { data } = await api.put<CorretivaApi>(`/conta/refrigeracao/equipamentos/${equipamentoId}/corretivas/${id}`, corpoDaCorretiva(payload));

    return mapearCorretiva(data);
  },

  async criarItemDeEstoque(equipamentoId: number, payload: ItemDeEstoquePayload): Promise<ItemDeEstoque> {
    const { data } = await api.post<ItemDeEstoqueApi>(`/conta/refrigeracao/equipamentos/${equipamentoId}/estoque`, payload);

    return mapearItemDeEstoque(data);
  },

  async atualizarItemDeEstoque(equipamentoId: number, id: number, payload: ItemDeEstoquePayload): Promise<ItemDeEstoque> {
    const { data } = await api.put<ItemDeEstoqueApi>(`/conta/refrigeracao/equipamentos/${equipamentoId}/estoque/${id}`, payload);

    return mapearItemDeEstoque(data);
  },
};

function corpoDaCorretiva(p: CorretivaPayload) {
  return {
    descricao: p.descricao,
    situacao: p.situacao,
    realizado_em: p.realizadoEm,
    horimetro: p.horimetro,
    oficina: p.oficina,
    custo: p.custo,
  };
}
