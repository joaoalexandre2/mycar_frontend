import { afterEach, describe, expect, it, vi } from "vitest";
import api from "./api";
import { fipeService } from "./fipe";

afterEach(() => vi.restoreAllMocks());

describe("fipeService e o tipo do veículo", () => {
  it("utilitário e carro usam o padrão do servidor (tabela de carros), sem parâmetro", async () => {
    const get = vi.spyOn(api, "get").mockResolvedValue({ data: [] } as never);

    await fipeService.marcas("utilitario");
    await fipeService.marcas("carro");

    expect(get).toHaveBeenNthCalledWith(1, "/fipe/marcas", undefined);
    expect(get).toHaveBeenNthCalledWith(2, "/fipe/marcas", undefined);
  });

  it("moto e caminhão levam o tipo na consulta", async () => {
    const get = vi.spyOn(api, "get").mockResolvedValue({ data: [] } as never);

    await fipeService.marcas("moto");
    await fipeService.marcas("caminhao");

    expect(get).toHaveBeenNthCalledWith(1, "/fipe/marcas", { params: { tipo: "motos" } });
    expect(get).toHaveBeenNthCalledWith(2, "/fipe/marcas", { params: { tipo: "caminhoes" } });
  });
});
