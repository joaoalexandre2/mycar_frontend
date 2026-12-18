import { afterEach, describe, expect, it, vi } from "vitest";
import api from "./api";
import { mapearEquipamentoDetalhe, mapearLinhaDePreventiva, refrigeracaoService } from "./refrigeracao";

afterEach(() => {
  vi.restoreAllMocks();
});

describe("mapeamentos da refrigeração", () => {
  it("converte a linha de preventiva da API", () => {
    expect(
      mapearLinhaDePreventiva({
        equipamento_id: 4,
        identificacao: "Frio 03",
        plano_id: 2,
        plano: "Revisão completa",
        status: "vence_em_breve",
        proximo_data: "2027-01-10",
        proximas_horas: 2000,
        dias_restantes: 9,
        horas_restantes: 80,
        horimetro_desatualizado: true,
      }),
    ).toEqual({
      equipamentoId: 4,
      identificacao: "Frio 03",
      planoId: 2,
      plano: "Revisão completa",
      status: "vence_em_breve",
      proximoData: "2027-01-10",
      proximasHoras: 2000,
      diasRestantes: 9,
      horasRestantes: 80,
      horimetroDesatualizado: true,
    });
  });

  it("converte o equipamento com o histórico de transferências", () => {
    const equipamento = mapearEquipamentoDetalhe({
      id: 1,
      identificacao: null,
      numero_serie: "SN-1",
      fabricante: "Thermo King",
      modelo: "SB 210",
      situacao: "em_estoque",
      horimetro: null,
      veiculo: null,
      modelo_id: 3,
      veiculo_conta_id: null,
      ano_fabricacao: 2019,
      data_aquisicao: "2020-01-01",
      data_instalacao: null,
      fornecedor: null,
      garantia_ate: null,
      refrigerante: "R404A",
      capacidade_btu: null,
      tensao_v: null,
      observacoes: null,
      transferencias: [
        { id: 9, realizado_em: "2026-12-01 10:00", de: "Estoque", para: "Fiat (ABC1D23)", horimetro: 10, motivo: "Instalação", observacoes: null, por: "Ana" },
      ],
    });

    expect(equipamento).toMatchObject({ id: 1, numeroSerie: "SN-1", modeloId: 3, anoFabricacao: 2019, situacao: "em_estoque" });
    expect(equipamento.transferencias).toEqual([
      { id: 9, realizadoEm: "2026-12-01 10:00", de: "Estoque", para: "Fiat (ABC1D23)", horimetro: 10, motivo: "Instalação", observacoes: null, por: "Ana" },
    ]);
  });
});

describe("refrigeracaoService", () => {
  it("lista as preventivas, filtrando por situação só quando há filtro", async () => {
    const get = vi.spyOn(api, "get").mockResolvedValue({ data: [] } as never);

    await refrigeracaoService.listarPreventivas();
    await refrigeracaoService.listarPreventivas("vencida");

    expect(get).toHaveBeenNthCalledWith(1, "/conta/refrigeracao/preventivas", { params: { situacao: undefined } });
    expect(get).toHaveBeenNthCalledWith(2, "/conta/refrigeracao/preventivas", { params: { situacao: "vencida" } });
  });

  it("registra a revisão com os nomes de campo da API e devolve a linha recalculada", async () => {
    const post = vi.spyOn(api, "post").mockResolvedValue({
      data: {
        equipamento_id: 4,
        identificacao: "Frio 03",
        plano_id: 2,
        plano: "Revisão",
        status: "em_dia",
        proximo_data: "2027-06-17",
        proximas_horas: null,
        dias_restantes: 180,
        horas_restantes: null,
        horimetro_desatualizado: false,
      },
    } as never);

    const linha = await refrigeracaoService.registrarExecucao(4, {
      planoId: 2,
      realizadoEm: "2026-12-17",
      horimetro: 1200,
      oficina: "Frio Sul",
      custo: 350.5,
      observacoes: null,
    });

    expect(post).toHaveBeenCalledWith("/conta/refrigeracao/equipamentos/4/execucoes", {
      plano_id: 2,
      realizado_em: "2026-12-17",
      horimetro: 1200,
      oficina: "Frio Sul",
      custo: 350.5,
      observacoes: null,
    });
    expect(linha.status).toBe("em_dia");
    expect(linha.diasRestantes).toBe(180);
  });

  it("no cadastro envia o veículo; na edição não envia, porque a troca é pela transferência", async () => {
    const resposta = {
      data: {
        id: 1, identificacao: null, numero_serie: null, fabricante: null, modelo: null, situacao: "disponivel", horimetro: null, veiculo: null,
        modelo_id: null, veiculo_conta_id: null, ano_fabricacao: null, data_aquisicao: null, data_instalacao: null, fornecedor: null,
        garantia_ate: null, refrigerante: null, capacidade_btu: null, tensao_v: null, observacoes: null, transferencias: [],
      },
    };
    const post = vi.spyOn(api, "post").mockResolvedValue(resposta as never);
    const put = vi.spyOn(api, "put").mockResolvedValue(resposta as never);
    const base = {
      modeloId: null, identificacao: "Frio 01", numeroSerie: null, anoFabricacao: null, dataAquisicao: null, dataInstalacao: null,
      fornecedor: null, garantiaAte: null, horimetro: null, refrigerante: null, capacidadeBtu: null, tensaoV: null, observacoes: null,
    };

    await refrigeracaoService.criarEquipamento({ ...base, veiculoContaId: 7 });
    await refrigeracaoService.atualizarEquipamento(1, { ...base, situacao: "em_manutencao" });

    expect(post.mock.calls[0][1]).toMatchObject({ veiculo_conta_id: 7, identificacao: "Frio 01" });
    expect(post.mock.calls[0][1]).not.toHaveProperty("situacao");
    expect(put.mock.calls[0][1]).toMatchObject({ situacao: "em_manutencao" });
    expect(put.mock.calls[0][1]).not.toHaveProperty("veiculo_conta_id");
  });

  it("transfere para o estoque mandando veículo nulo", async () => {
    const post = vi.spyOn(api, "post").mockResolvedValue({
      data: {
        id: 1, identificacao: null, numero_serie: null, fabricante: null, modelo: null, situacao: "em_estoque", horimetro: 50, veiculo: null,
        modelo_id: null, veiculo_conta_id: null, ano_fabricacao: null, data_aquisicao: null, data_instalacao: null, fornecedor: null,
        garantia_ate: null, refrigerante: null, capacidade_btu: null, tensao_v: null, observacoes: null, transferencias: [],
      },
    } as never);

    await refrigeracaoService.transferir(1, { veiculoDestinoId: null, horimetro: 50, motivo: "Revisão", observacoes: null });

    expect(post).toHaveBeenCalledWith("/conta/refrigeracao/equipamentos/1/transferir", {
      veiculo_destino_id: null,
      horimetro: 50,
      motivo: "Revisão",
      observacoes: null,
    });
  });
});
