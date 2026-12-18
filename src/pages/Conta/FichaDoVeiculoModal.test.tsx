import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { NotificacoesProvider } from "../../contexts/NotificacoesProvider";
import { fichaVeiculoService } from "../../services/conta/fichaVeiculo";
import { motoristasService } from "../../services/frota";
import type { FichaDoVeiculo, VeiculoConta } from "../../types/conta";
import type { Motorista } from "../../types/frota";
import { FichaDoVeiculoModal } from "./FichaDoVeiculoModal";

vi.mock("../../services/conta/fichaVeiculo", () => ({
  fichaVeiculoService: {
    buscar: vi.fn(),
    atualizar: vi.fn(),
    criarItem: vi.fn(),
    atualizarItem: vi.fn(),
    removerItem: vi.fn(),
  },
}));

vi.mock("../../services/frota", () => ({
  motoristasService: { listar: vi.fn() },
}));

const veiculo = { id: 40, placa: "TAL9D98", marca: "Scania", modelo: "R 450", ano: 2025 } as VeiculoConta;

const ficha: FichaDoVeiculo = {
  veiculoId: 40,
  motoristaId: null,
  motorista: null,
  manualRevisoes: "X: FILTROS DE COMB. E LUBRIFICAÇÕES",
  inventario: [{ id: 1, nome: "CARTÃO DE ABASTECIMENTO", quantidade: 1, unidade: null }],
};

const motoristas = [
  { id: 5, nome: "REVERSON", ativo: true },
  { id: 6, nome: "Antigo", ativo: false },
] as Motorista[];

function abrir(onMotoristaAlterado = vi.fn()) {
  render(
    <NotificacoesProvider>
      <FichaDoVeiculoModal veiculo={veiculo} nome="Scania R 450" onClose={vi.fn()} onMotoristaAlterado={onMotoristaAlterado} />
    </NotificacoesProvider>,
  );

  return onMotoristaAlterado;
}

describe("FichaDoVeiculoModal", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(fichaVeiculoService.buscar).mockResolvedValue(ficha);
    vi.mocked(motoristasService.listar).mockResolvedValue(motoristas);
  });

  it("mostra o manual e o inventário; a lista de motoristas não traz os inativos", async () => {
    abrir();

    expect(await screen.findByText("CARTÃO DE ABASTECIMENTO")).toBeInTheDocument();
    expect(screen.getByLabelText(/Manual de revisões/)).toHaveValue("X: FILTROS DE COMB. E LUBRIFICAÇÕES");
    expect(screen.getByRole("option", { name: "REVERSON" })).toBeInTheDocument();
    expect(screen.queryByRole("option", { name: "Antigo" })).not.toBeInTheDocument();
  });

  it("salva só o motorista quando só ele mudou e avisa a lista", async () => {
    const user = userEvent.setup();
    vi.mocked(fichaVeiculoService.atualizar).mockResolvedValue({ ...ficha, motoristaId: 5, motorista: "REVERSON" });
    const aviso = abrir();
    await screen.findByText("CARTÃO DE ABASTECIMENTO");

    const salvar = screen.getByRole("button", { name: "Salvar motorista e manual" });
    expect(salvar).toBeDisabled();

    await user.selectOptions(screen.getByLabelText("Motorista atual"), "5");
    await user.click(salvar);

    expect(fichaVeiculoService.atualizar).toHaveBeenCalledWith(40, { motoristaId: 5 });
    await vi.waitFor(() => expect(aviso).toHaveBeenCalled());
  });

  it("inclui um item com quantidade e unidade", async () => {
    const user = userEvent.setup();
    vi.mocked(fichaVeiculoService.criarItem).mockResolvedValue({ id: 2, nome: "GÁS", quantidade: 1, unidade: null });
    abrir();
    await screen.findByText("CARTÃO DE ABASTECIMENTO");

    await user.click(screen.getByRole("button", { name: "Novo item" }));
    const dialogo = await screen.findByRole("dialog", { name: /Novo item do inventário/ });
    await user.type(within(dialogo).getByLabelText(/Item/), "ÓLEO");
    await user.clear(within(dialogo).getByLabelText("Quantidade"));
    await user.type(within(dialogo).getByLabelText("Quantidade"), "2,5");
    await user.type(within(dialogo).getByLabelText(/Unidade/), "L");
    await user.click(within(dialogo).getByRole("button", { name: "Salvar" }));

    expect(fichaVeiculoService.criarItem).toHaveBeenCalledWith(40, { nome: "ÓLEO", quantidade: 2.5, unidade: "L" });
    await vi.waitFor(() => expect(fichaVeiculoService.buscar).toHaveBeenCalledTimes(2));
  });

  it("item sem nome avisa no campo e não chama a API", async () => {
    const user = userEvent.setup();
    abrir();
    await screen.findByText("CARTÃO DE ABASTECIMENTO");

    await user.click(screen.getByRole("button", { name: "Novo item" }));
    const dialogo = await screen.findByRole("dialog", { name: /Novo item do inventário/ });
    await user.click(within(dialogo).getByRole("button", { name: "Salvar" }));

    expect(await within(dialogo).findByText("Dê um nome ao item.")).toBeInTheDocument();
    expect(fichaVeiculoService.criarItem).not.toHaveBeenCalled();
  });
});
