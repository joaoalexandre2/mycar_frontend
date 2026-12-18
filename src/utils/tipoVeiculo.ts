import type { TipoVeiculo } from "../types/veiculo";

/** Os tipos de veículo aceitos, na ordem em que aparecem para escolher. */
export const TIPOS_DE_VEICULO: { valor: TipoVeiculo; rotulo: string }[] = [
  { valor: "carro", rotulo: "Carro" },
  { valor: "moto", rotulo: "Moto" },
  { valor: "caminhao", rotulo: "Caminhão" },
  { valor: "utilitario", rotulo: "Utilitário" },
];

export const ROTULO_TIPO: Record<TipoVeiculo, string> = {
  carro: "Carro",
  moto: "Moto",
  caminhao: "Caminhão",
  utilitario: "Utilitário",
};

export function ehTipoVeiculo(valor: unknown): valor is TipoVeiculo {
  return valor === "carro" || valor === "moto" || valor === "caminhao" || valor === "utilitario";
}

/** Dados antigos ou ausentes são carro. */
export function tipoDe(valor: unknown): TipoVeiculo {
  return ehTipoVeiculo(valor) ? valor : "carro";
}

/** Nome do tipo na tabela FIPE. O utilitário (furgão, van leve) está na tabela de carros. */
export function tipoDaFipe(tipo: TipoVeiculo): "carros" | "motos" | "caminhoes" {
  return tipo === "moto" ? "motos" : tipo === "caminhao" ? "caminhoes" : "carros";
}

/**
 * A taxa de licenciamento, a isenção de IPVA por idade, a ficha técnica do catálogo e o
 * tanque são só de carros. O IPVA estimado vale para todos os tipos (com a alíquota do tipo;
 * o utilitário usa a de carro) e a faixa de seguro vale para carro e moto: caminhão e utilitário
 * não têm fonte confiável.
 */
export function temEstimativas(tipo: TipoVeiculo): boolean {
  return tipo === "carro";
}
