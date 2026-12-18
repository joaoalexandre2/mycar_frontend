/** Baú, carroceria, semirreboque: equipamento que anda preso a um caminhão. */
export interface Implemento {
  id: number;
  nome: string;
  identificacao: string | null;
  ativo: boolean;
  caminhaoId: number | null;
  /** Nome e placa do caminhão, como a API monta. */
  caminhao: string | null;
}

export interface ImplementoPayload {
  nome: string;
  identificacao: string | null;
  caminhaoId: number | null;
  ativo: boolean;
}
