import { afterEach, describe, expect, it, vi } from "vitest";
import api from "./api";
import { mapearPneuDetalhe, mapearPneuResumo, pneusService } from "./pneus";

afterEach(() => vi.restoreAllMocks());

const resumoApi = {
  id: 3,
  identificacao: "F-001",
  marca: "Pirelli",
  modelo: null,
  medida: "295/80R22.5",
  situacao: "em_uso" as const,
  posicao: "DE",
  recapagens: 1,
  sulco_mm: 2.5,
  status_sulco: "atencao" as const,
  pressao_psi: 110,
  km_rodados: 800,
  veiculo: { id: 1, placa: "CAM1A23", nome: "Volvo VM (CAM1A23)" },
};

const detalheApi = {
  ...resumoApi,
  dot: "2523",
  data_aquisicao: "2026-01-10",
  valor_aquisicao: 2500.5,
  sulco_inicial_mm: 16,
  medido_em: "2026-12-18 09:30",
  km_instalacao: 1000,
  observacoes: null,
  movimentacoes: [
    { id: 9, tipo: "montagem" as const, realizado_em: "2026-12-01 10:00", veiculo: "Volvo VM (CAM1A23)", posicao: "DE", posicao_anterior: null, destino: null, km_veiculo: 1000, observacoes: null, por: "Ana" },
  ],
  medicoes: [{ id: 4, medido_em: "2026-12-18 09:30", sulco_mm: 2.5, pressao_psi: 110, km_veiculo: 1800, por: "Ana" }],
};

describe("mapeamento dos pneus", () => {
  it("converte o resumo para camelCase", () => {
    expect(mapearPneuResumo(resumoApi)).toEqual({
      id: 3,
      identificacao: "F-001",
      marca: "Pirelli",
      modelo: null,
      medida: "295/80R22.5",
      situacao: "em_uso",
      posicao: "DE",
      recapagens: 1,
      sulcoMm: 2.5,
      statusDoSulco: "atencao",
      pressaoPsi: 110,
      kmRodados: 800,
      veiculo: { id: 1, placa: "CAM1A23", nome: "Volvo VM (CAM1A23)" },
    });
  });

  it("converte o detalhe com movimentações e medições", () => {
    const pneu = mapearPneuDetalhe(detalheApi);

    expect(pneu).toMatchObject({ dot: "2523", valorAquisicao: 2500.5, sulcoInicialMm: 16, kmInstalacao: 1000 });
    expect(pneu.movimentacoes).toEqual([
      { id: 9, tipo: "montagem", realizadoEm: "2026-12-01 10:00", veiculo: "Volvo VM (CAM1A23)", posicao: "DE", posicaoAnterior: null, destino: null, kmVeiculo: 1000, observacoes: null, por: "Ana" },
    ]);
    expect(pneu.medicoes[0]).toEqual({ id: 4, medidoEm: "2026-12-18 09:30", sulcoMm: 2.5, pressaoPsi: 110, kmVeiculo: 1800, por: "Ana" });
  });

  it("pneu sucateado vem sem status de sulco", () => {
    expect(mapearPneuResumo({ ...resumoApi, situacao: "sucateado", status_sulco: null }).statusDoSulco).toBeNull();
  });
});

describe("pneusService", () => {
  it("lista com os filtros que existem", async () => {
    const get = vi.spyOn(api, "get").mockResolvedValue({ data: [resumoApi] } as never);

    const lista = await pneusService.listar({ situacao: "em_uso", veiculoId: 1 });

    expect(get).toHaveBeenCalledWith("/conta/pneus", { params: { situacao: "em_uso", veiculo_id: 1 } });
    expect(lista).toHaveLength(1);
  });

  it("monta mandando os nomes de campo da API", async () => {
    const post = vi.spyOn(api, "post").mockResolvedValue({ data: detalheApi } as never);

    await pneusService.montar(3, { veiculoId: 1, posicao: "DE", kmVeiculo: 1000, observacoes: null });

    expect(post).toHaveBeenCalledWith("/conta/pneus/3/montar", { veiculo_conta_id: 1, posicao: "DE", km_veiculo: 1000, observacoes: null });
  });

  it("cada ação chama a própria rota", async () => {
    const post = vi.spyOn(api, "post").mockResolvedValue({ data: detalheApi } as never);

    await pneusService.rodizio(3, { posicao: "TE", kmVeiculo: null, observacoes: null });
    await pneusService.desmontar(3, { destino: "recapagem", kmVeiculo: 1800, sulcoMm: 1.2, observacoes: null });
    await pneusService.retornarDaRecapagem(3, { sulcoMm: 14, observacoes: null });
    await pneusService.medir(3, { sulcoMm: 2.5, pressaoPsi: null, kmVeiculo: null });

    expect(post.mock.calls.map((c) => c[0])).toEqual([
      "/conta/pneus/3/rodizio",
      "/conta/pneus/3/desmontar",
      "/conta/pneus/3/retorno-recapagem",
      "/conta/pneus/3/medicoes",
    ]);
    expect(post.mock.calls[1][1]).toEqual({ destino: "recapagem", km_veiculo: 1800, sulco_mm: 1.2, observacoes: null });
    expect(post.mock.calls[3][1]).toEqual({ sulco_mm: 2.5, pressao_psi: null, km_veiculo: null });
  });

  it("cadastra e edita com o corpo em snake_case", async () => {
    const post = vi.spyOn(api, "post").mockResolvedValue({ data: detalheApi } as never);
    const put = vi.spyOn(api, "put").mockResolvedValue({ data: detalheApi } as never);
    const payload = {
      identificacao: "F-002", marca: null, modelo: null, medida: "295/80R22.5", dot: null,
      dataAquisicao: "2026-01-10", valorAquisicao: 2500, sulcoInicialMm: 16, observacoes: null,
    };

    await pneusService.criar(payload);
    await pneusService.atualizar(3, payload);

    expect(post).toHaveBeenCalledWith("/conta/pneus", expect.objectContaining({ identificacao: "F-002", data_aquisicao: "2026-01-10", valor_aquisicao: 2500, sulco_inicial_mm: 16 }));
    expect(put).toHaveBeenCalledWith("/conta/pneus/3", expect.objectContaining({ identificacao: "F-002" }));
  });
});
