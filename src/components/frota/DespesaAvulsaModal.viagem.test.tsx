import { afterEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { despesasAvulsasService } from "../../services/financeiro";
import { usosService } from "../../services/frota";
import type { DespesaAvulsa } from "../../types/financeiro";
import type { UsoVeiculo } from "../../types/frota";
import { DespesaAvulsaModal } from "./DespesaAvulsaModal";

afterEach(() => vi.restoreAllMocks());

function viagem(extra: Partial<UsoVeiculo>): UsoVeiculo {
  return {
    id: 1, veiculoId: 1, veiculo: { id: 1, nome: "Strada", placa: "AAA1A11", kmAtual: null }, motoristaId: null, motorista: null,
    centroCustoId: null, centroCusto: null, inicioPrevisto: "2026-12-10T08:00", fimPrevisto: "2026-12-10T18:00", finalidade: null,
    origemLocal: null, destinoLocal: null, status: "concluido", kmSaida: null, kmChegada: null, kmRodados: null,
    saidaEm: "2026-12-10T08:05", chegadaEm: "2026-12-10T17:00", urlFotoSaida: null, urlFotoChegada: null, origem: "agenda",
    observacoes: null, ...extra,
  };
}

function abrir(despesa: DespesaAvulsa | null = null) {
  render(
    <DespesaAvulsaModal
      despesa={despesa}
      categorias={[{ id: 2, nome: "Pedágio", ativo: true }]}
      veiculos={[]}
      motoristas={[]}
      centros={[]}
      onSalva={vi.fn()}
      onClose={vi.fn()}
    />,
  );
}

describe("Despesa de uma viagem", () => {
  it("lista só viagens em uso ou concluídas e envia a escolhida", async () => {
    const user = userEvent.setup();
    vi.spyOn(usosService, "listar").mockResolvedValue([
      viagem({ id: 10, origemLocal: "Matriz", destinoLocal: "Campinas" }),
      viagem({ id: 11, status: "agendado" }),
      viagem({ id: 12, status: "cancelado" }),
    ]);
    const criar = vi.spyOn(despesasAvulsasService, "criar").mockResolvedValue({} as never);
    abrir();

    const seletor = await screen.findByLabelText("Viagem (opcional)");
    expect(seletor.querySelectorAll("option")).toHaveLength(2); // "Sem viagem" + a concluída
    expect(screen.getByRole("option", { name: /Matriz → Campinas/ })).toBeInTheDocument();

    await user.selectOptions(seletor, "10");
    expect(screen.getByLabelText("Veículo (opcional)")).toBeDisabled();
    expect(screen.getByText(/entra no relatório Custo por viagem/)).toBeInTheDocument();

    await user.selectOptions(screen.getByLabelText("Categoria"), "2");
    await user.type(screen.getByLabelText("Valor (R$)"), "12,50");
    await user.click(screen.getByRole("button", { name: "Salvar" }));

    await waitFor(() => expect(criar).toHaveBeenCalledTimes(1));
    expect(criar.mock.calls[0][0]).toMatchObject({ usoId: 10, valor: 12.5 });
  });

  it("sem escolher viagem, o corpo não leva viagem", async () => {
    const user = userEvent.setup();
    vi.spyOn(usosService, "listar").mockResolvedValue([viagem({ id: 10 })]);
    const criar = vi.spyOn(despesasAvulsasService, "criar").mockResolvedValue({} as never);
    abrir();
    await screen.findByLabelText("Viagem (opcional)");

    await user.selectOptions(screen.getByLabelText("Categoria"), "2");
    await user.type(screen.getByLabelText("Valor (R$)"), "5");
    await user.click(screen.getByRole("button", { name: "Salvar" }));

    await waitFor(() => expect(criar).toHaveBeenCalledTimes(1));
    expect(criar.mock.calls[0][0]).not.toHaveProperty("usoId");
  });

  it("se as viagens não carregam, avisa no campo e deixa lançar a despesa", async () => {
    vi.spyOn(usosService, "listar").mockRejectedValue(new Error("x"));
    abrir();

    expect(await screen.findByRole("option", { name: "Não foi possível carregar as viagens" })).toBeInTheDocument();
    expect(screen.getByLabelText("Viagem (opcional)")).toBeDisabled();
    expect(screen.getByRole("button", { name: "Salvar" })).toBeEnabled();
  });

  it("na edição não oferece viagem (a API não devolve a ligação gravada)", () => {
    const listar = vi.spyOn(usosService, "listar").mockResolvedValue([]);
    abrir({ id: 3, data: "2026-12-10", valor: 10, descricao: null, comprovante: null, categoria: { id: 2, nome: "Pedágio" }, veiculo: null, motorista: null, centroCusto: null } as DespesaAvulsa);

    expect(screen.queryByLabelText("Viagem (opcional)")).not.toBeInTheDocument();
    expect(listar).not.toHaveBeenCalled();
  });
});
