import api from "../api";
import type { FichaDoVeiculo, ItemDoInventario, ItemDoInventarioPayload } from "../../types/conta";

interface ItemDoInventarioApi {
  id: number;
  nome: string;
  quantidade: number | string;
  unidade: string | null;
}

interface FichaDoVeiculoApi {
  veiculo_id: number;
  motorista_id: number | null;
  motorista: string | null;
  manual_revisoes: string | null;
  inventario: ItemDoInventarioApi[];
}

export function mapearItemDoInventario(i: ItemDoInventarioApi): ItemDoInventario {
  return { id: i.id, nome: i.nome, quantidade: Number(i.quantidade), unidade: i.unidade ?? null };
}

export function mapearFichaDoVeiculo(f: FichaDoVeiculoApi): FichaDoVeiculo {
  return {
    veiculoId: f.veiculo_id,
    motoristaId: f.motorista_id ?? null,
    motorista: f.motorista ?? null,
    manualRevisoes: f.manual_revisoes ?? null,
    inventario: (f.inventario ?? []).map(mapearItemDoInventario),
  };
}

/** Ficha do veículo da frota: motorista atual, manual de revisões e inventário. */
export const fichaVeiculoService = {
  async buscar(veiculoId: number): Promise<FichaDoVeiculo> {
    const { data } = await api.get<FichaDoVeiculoApi>(`/conta/veiculos/${veiculoId}/ficha`);

    return mapearFichaDoVeiculo(data);
  },

  async atualizar(
    veiculoId: number,
    dados: { motoristaId?: number | null; manualRevisoes?: string | null },
  ): Promise<FichaDoVeiculo> {
    const { data } = await api.put<FichaDoVeiculoApi>(`/conta/veiculos/${veiculoId}/ficha`, {
      ...(dados.motoristaId !== undefined ? { motorista_id: dados.motoristaId } : {}),
      ...(dados.manualRevisoes !== undefined ? { manual_revisoes: dados.manualRevisoes } : {}),
    });

    return mapearFichaDoVeiculo(data);
  },

  async criarItem(veiculoId: number, payload: ItemDoInventarioPayload): Promise<ItemDoInventario> {
    const { data } = await api.post<ItemDoInventarioApi>(`/conta/veiculos/${veiculoId}/inventario`, payload);

    return mapearItemDoInventario(data);
  },

  async atualizarItem(veiculoId: number, id: number, payload: ItemDoInventarioPayload): Promise<ItemDoInventario> {
    const { data } = await api.put<ItemDoInventarioApi>(`/conta/veiculos/${veiculoId}/inventario/${id}`, payload);

    return mapearItemDoInventario(data);
  },

  async removerItem(veiculoId: number, id: number): Promise<void> {
    await api.delete(`/conta/veiculos/${veiculoId}/inventario/${id}`);
  },
};
