import { afterEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { NotificacoesProvider } from "../../contexts/NotificacoesProvider";
import { usosService } from "../../services/frota";
import type { VeiculoConta } from "../../types/conta";
import type { UsoVeiculo } from "../../types/frota";
import { UsoFormModal } from "./UsoFormModal";

afterEach(() => vi.restoreAllMocks());

const veiculos = [{ id: 1, placa: "AAA1A11", marca: "Fiat", modelo: "Strada", centroCustoId: null }] as unknown as VeiculoConta[];

function abrir(uso?: UsoVeiculo) {
  render(
    <NotificacoesProvider>
      <UsoFormModal uso={uso} veiculos={veiculos} motoristas={[]} centros={[]} onSalvo={vi.fn()} onClose={vi.fn()} />
    </NotificacoesProvider>,
  );
}

describe("Origem e destino da reserva", () => {
  it("envia origem e destino sem os espaços das pontas", async () => {
    const user = userEvent.setup();
    const criar = vi.spyOn(usosService, "criar").mockResolvedValue({} as UsoVeiculo);
    abrir();

    await user.selectOptions(screen.getByLabelText("Veículo"), "1");
    await user.type(screen.getByLabelText("Origem"), "  Matriz ");
    await user.type(screen.getByLabelText("Destino"), "Cliente em Campinas");
    await user.click(screen.getByRole("button", { name: "Reservar" }));

    await waitFor(() => expect(criar).toHaveBeenCalledTimes(1));
    expect(criar.mock.calls[0][0]).toMatchObject({ origem_local: "Matriz", destino_local: "Cliente em Campinas" });
  });

  it("campos vazios vão como nulo, para o servidor limpar o trajeto", async () => {
    const user = userEvent.setup();
    const criar = vi.spyOn(usosService, "criar").mockResolvedValue({} as UsoVeiculo);
    abrir();

    await user.selectOptions(screen.getByLabelText("Veículo"), "1");
    await user.click(screen.getByRole("button", { name: "Reservar" }));

    await waitFor(() => expect(criar).toHaveBeenCalledTimes(1));
    expect(criar.mock.calls[0][0]).toMatchObject({ origem_local: null, destino_local: null });
  });

  it("na edição mostra o trajeto já gravado", () => {
    abrir({
      id: 4, veiculoId: 1, veiculo: null, motoristaId: null, motorista: null, centroCustoId: null, centroCusto: null,
      inicioPrevisto: "2026-12-18T08:00", fimPrevisto: "2026-12-18T18:00", finalidade: null,
      origemLocal: "Matriz", destinoLocal: "Porto", status: "agendado", kmSaida: null, kmChegada: null, kmRodados: null,
      saidaEm: null, chegadaEm: null, urlFotoSaida: null, urlFotoChegada: null, origem: "agenda", observacoes: null,
    });

    expect(screen.getByLabelText("Origem")).toHaveValue("Matriz");
    expect(screen.getByLabelText("Destino")).toHaveValue("Porto");
  });
});
