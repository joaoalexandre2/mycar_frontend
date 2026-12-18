import api from "./api";
import type {
  DesmontagemPayload,
  DestinoDoPneu,
  MedicaoDoPneu,
  MedicaoPayload,
  MontagemPayload,
  MovimentacaoDoPneu,
  PneuDetalhe,
  PneuPayload,
  PneuResumo,
  RetornoDaRecapagemPayload,
  RodizioPayload,
  SituacaoDoPneu,
  StatusDoSulco,
  TipoDeMovimentacao,
} from "../types/pneus";

interface PneuResumoApi {
  id: number;
  identificacao: string;
  marca: string | null;
  modelo: string | null;
  medida: string | null;
  situacao: SituacaoDoPneu;
  posicao: string | null;
  recapagens: number;
  sulco_mm: number | null;
  status_sulco: StatusDoSulco | null;
  pressao_psi: number | null;
  km_rodados: number;
  veiculo: { id: number; placa: string; nome: string } | null;
}

interface MovimentacaoApi {
  id: number;
  tipo: TipoDeMovimentacao;
  realizado_em: string | null;
  veiculo: string | null;
  posicao: string | null;
  posicao_anterior: string | null;
  destino: DestinoDoPneu | null;
  km_veiculo: number | null;
  observacoes: string | null;
  por: string | null;
}

interface MedicaoApi {
  id: number;
  medido_em: string | null;
  sulco_mm: number | null;
  pressao_psi: number | null;
  km_veiculo: number | null;
  por: string | null;
}

interface PneuDetalheApi extends PneuResumoApi {
  dot: string | null;
  data_aquisicao: string | null;
  valor_aquisicao: number | null;
  sulco_inicial_mm: number | null;
  medido_em: string | null;
  km_instalacao: number | null;
  observacoes: string | null;
  movimentacoes: MovimentacaoApi[];
  medicoes: MedicaoApi[];
}

export function mapearPneuResumo(p: PneuResumoApi): PneuResumo {
  return {
    id: p.id,
    identificacao: p.identificacao,
    marca: p.marca ?? null,
    modelo: p.modelo ?? null,
    medida: p.medida ?? null,
    situacao: p.situacao,
    posicao: p.posicao ?? null,
    recapagens: p.recapagens ?? 0,
    sulcoMm: p.sulco_mm ?? null,
    statusDoSulco: p.status_sulco ?? null,
    pressaoPsi: p.pressao_psi ?? null,
    kmRodados: p.km_rodados ?? 0,
    veiculo: p.veiculo ?? null,
  };
}

function mapearMovimentacao(m: MovimentacaoApi): MovimentacaoDoPneu {
  return {
    id: m.id,
    tipo: m.tipo,
    realizadoEm: m.realizado_em ?? null,
    veiculo: m.veiculo ?? null,
    posicao: m.posicao ?? null,
    posicaoAnterior: m.posicao_anterior ?? null,
    destino: m.destino ?? null,
    kmVeiculo: m.km_veiculo ?? null,
    observacoes: m.observacoes ?? null,
    por: m.por ?? null,
  };
}

function mapearMedicao(m: MedicaoApi): MedicaoDoPneu {
  return {
    id: m.id,
    medidoEm: m.medido_em ?? null,
    sulcoMm: m.sulco_mm ?? null,
    pressaoPsi: m.pressao_psi ?? null,
    kmVeiculo: m.km_veiculo ?? null,
    por: m.por ?? null,
  };
}

export function mapearPneuDetalhe(p: PneuDetalheApi): PneuDetalhe {
  return {
    ...mapearPneuResumo(p),
    dot: p.dot ?? null,
    dataAquisicao: p.data_aquisicao ?? null,
    valorAquisicao: p.valor_aquisicao ?? null,
    sulcoInicialMm: p.sulco_inicial_mm ?? null,
    medidoEm: p.medido_em ?? null,
    kmInstalacao: p.km_instalacao ?? null,
    observacoes: p.observacoes ?? null,
    movimentacoes: (p.movimentacoes ?? []).map(mapearMovimentacao),
    medicoes: (p.medicoes ?? []).map(mapearMedicao),
  };
}

function corpoDoPneu(p: PneuPayload) {
  return {
    identificacao: p.identificacao,
    marca: p.marca,
    modelo: p.modelo,
    medida: p.medida,
    dot: p.dot,
    data_aquisicao: p.dataAquisicao,
    valor_aquisicao: p.valorAquisicao,
    sulco_inicial_mm: p.sulcoInicialMm,
    observacoes: p.observacoes,
  };
}

const BASE = "/conta/pneus";

export const pneusService = {
  async listar(filtro: { situacao?: SituacaoDoPneu; veiculoId?: number } = {}): Promise<PneuResumo[]> {
    const { data } = await api.get<PneuResumoApi[]>(BASE, {
      params: { situacao: filtro.situacao, veiculo_id: filtro.veiculoId },
    });

    return data.map(mapearPneuResumo);
  },

  async buscar(id: number): Promise<PneuDetalhe> {
    const { data } = await api.get<PneuDetalheApi>(`${BASE}/${id}`);

    return mapearPneuDetalhe(data);
  },

  async criar(payload: PneuPayload): Promise<PneuDetalhe> {
    const { data } = await api.post<PneuDetalheApi>(BASE, corpoDoPneu(payload));

    return mapearPneuDetalhe(data);
  },

  async atualizar(id: number, payload: PneuPayload): Promise<PneuDetalhe> {
    const { data } = await api.put<PneuDetalheApi>(`${BASE}/${id}`, corpoDoPneu(payload));

    return mapearPneuDetalhe(data);
  },

  async montar(id: number, p: MontagemPayload): Promise<PneuDetalhe> {
    const { data } = await api.post<PneuDetalheApi>(`${BASE}/${id}/montar`, {
      veiculo_conta_id: p.veiculoId,
      posicao: p.posicao,
      km_veiculo: p.kmVeiculo,
      observacoes: p.observacoes,
    });

    return mapearPneuDetalhe(data);
  },

  async rodizio(id: number, p: RodizioPayload): Promise<PneuDetalhe> {
    const { data } = await api.post<PneuDetalheApi>(`${BASE}/${id}/rodizio`, {
      posicao: p.posicao,
      km_veiculo: p.kmVeiculo,
      observacoes: p.observacoes,
    });

    return mapearPneuDetalhe(data);
  },

  async desmontar(id: number, p: DesmontagemPayload): Promise<PneuDetalhe> {
    const { data } = await api.post<PneuDetalheApi>(`${BASE}/${id}/desmontar`, {
      destino: p.destino,
      km_veiculo: p.kmVeiculo,
      sulco_mm: p.sulcoMm,
      observacoes: p.observacoes,
    });

    return mapearPneuDetalhe(data);
  },

  async retornarDaRecapagem(id: number, p: RetornoDaRecapagemPayload): Promise<PneuDetalhe> {
    const { data } = await api.post<PneuDetalheApi>(`${BASE}/${id}/retorno-recapagem`, {
      sulco_mm: p.sulcoMm,
      observacoes: p.observacoes,
    });

    return mapearPneuDetalhe(data);
  },

  async medir(id: number, p: MedicaoPayload): Promise<PneuDetalhe> {
    const { data } = await api.post<PneuDetalheApi>(`${BASE}/${id}/medicoes`, {
      sulco_mm: p.sulcoMm,
      pressao_psi: p.pressaoPsi,
      km_veiculo: p.kmVeiculo,
    });

    return mapearPneuDetalhe(data);
  },
};
