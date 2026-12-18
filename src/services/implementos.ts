import api from "./api";
import type { Implemento, ImplementoPayload } from "../types/implementos";

interface ImplementoApi {
  id: number;
  nome: string;
  identificacao: string | null;
  ativo: boolean;
  veiculo_conta_id: number | null;
  caminhao: string | null;
}

export function mapearImplemento(i: ImplementoApi): Implemento {
  return {
    id: i.id,
    nome: i.nome,
    identificacao: i.identificacao,
    ativo: i.ativo,
    caminhaoId: i.veiculo_conta_id,
    caminhao: i.caminhao,
  };
}

function corpo(p: ImplementoPayload) {
  return {
    nome: p.nome,
    identificacao: p.identificacao,
    veiculo_conta_id: p.caminhaoId,
    ativo: p.ativo,
  };
}

export const implementosService = {
  async listar(): Promise<Implemento[]> {
    const { data } = await api.get<ImplementoApi[]>("/conta/implementos");

    return data.map(mapearImplemento);
  },

  async criar(payload: ImplementoPayload): Promise<Implemento> {
    const { data } = await api.post<ImplementoApi>("/conta/implementos", corpo(payload));

    return mapearImplemento(data);
  },

  async atualizar(id: number, payload: ImplementoPayload): Promise<Implemento> {
    const { data } = await api.put<ImplementoApi>(`/conta/implementos/${id}`, corpo(payload));

    return mapearImplemento(data);
  },

  async remover(id: number): Promise<void> {
    await api.delete(`/conta/implementos/${id}`);
  },
};
