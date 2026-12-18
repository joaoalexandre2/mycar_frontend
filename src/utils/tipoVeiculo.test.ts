import { describe, expect, it } from "vitest";
import { ROTULO_TIPO, TIPOS_DE_VEICULO, ehTipoVeiculo, temEstimativas, tipoDaFipe, tipoDe } from "./tipoVeiculo";

describe("tipos de veículo", () => {
  it("oferece os quatro tipos, e o utilitário é o último", () => {
    expect(TIPOS_DE_VEICULO.map((t) => t.valor)).toEqual(["carro", "moto", "caminhao", "utilitario"]);
    expect(ROTULO_TIPO.utilitario).toBe("Utilitário");
  });

  it("reconhece o utilitário e trata dado antigo ou estranho como carro", () => {
    expect(ehTipoVeiculo("utilitario")).toBe(true);
    expect(tipoDe("utilitario")).toBe("utilitario");
    expect(tipoDe(undefined)).toBe("carro");
    expect(tipoDe("onibus")).toBe("carro");
  });

  it("o utilitário é consultado na tabela de carros da FIPE", () => {
    expect(tipoDaFipe("utilitario")).toBe("carros");
    expect(tipoDaFipe("carro")).toBe("carros");
    expect(tipoDaFipe("moto")).toBe("motos");
    expect(tipoDaFipe("caminhao")).toBe("caminhoes");
  });

  it("licenciamento, isenção por idade e ficha técnica são só de carro", () => {
    expect(temEstimativas("carro")).toBe(true);
    expect(temEstimativas("utilitario")).toBe(false);
  });
});
