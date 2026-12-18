import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { refrigeracaoService } from "../../services/refrigeracao";
import type { EquipamentoDetalhe } from "../../types/refrigeracao";
import { EquipamentoModal } from "./EquipamentoModal";

vi.mock("../../services/refrigeracao", () => ({
  refrigeracaoService: { criarEquipamento: vi.fn(), atualizarEquipamento: vi.fn() },
}));

const equipamento: EquipamentoDetalhe = {
  id: 7,
  identificacao: "TK SB190",
  motorista: "ALEXANDRE",
  numeroSerie: null,
  fabricante: null,
  modelo: null,
  situacao: "disponivel",
  horimetro: 2074,
  veiculo: null,
  modeloId: null,
  veiculoContaId: null,
  anoFabricacao: null,
  dataAquisicao: null,
  dataInstalacao: null,
  fornecedor: null,
  garantiaAte: null,
  refrigerante: null,
  capacidadeBtu: null,
  tensaoV: null,
  observacoes: null,
  transferencias: [],
  revisoes: [],
  corretivas: [],
  estoque: [],
};

describe("EquipamentoModal", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(refrigeracaoService.atualizarEquipamento).mockResolvedValue(equipamento);
  });

  it("na edição, zera o horímetro quando a troca de motor é marcada", async () => {
    const user = userEvent.setup();
    render(<EquipamentoModal equipamento={equipamento} modelos={[]} veiculos={[]} onSalvo={vi.fn()} onClose={vi.fn()} />);

    await user.clear(screen.getByLabelText("Horímetro (h)"));
    await user.type(screen.getByLabelText("Horímetro (h)"), "0");
    await user.click(screen.getByRole("checkbox", { name: /Horímetro zerado/ }));
    await user.click(screen.getByRole("button", { name: "Salvar" }));

    expect(refrigeracaoService.atualizarEquipamento).toHaveBeenCalledWith(
      7,
      expect.objectContaining({ horimetro: 0, horimetroZerado: true, motorista: "ALEXANDRE" }),
    );
  });

  it("sem marcar, não manda o pedido de zerar", async () => {
    const user = userEvent.setup();
    render(<EquipamentoModal equipamento={equipamento} modelos={[]} veiculos={[]} onSalvo={vi.fn()} onClose={vi.fn()} />);

    await user.click(screen.getByRole("button", { name: "Salvar" }));

    const payload = vi.mocked(refrigeracaoService.atualizarEquipamento).mock.calls[0][1];
    expect(payload).not.toHaveProperty("horimetroZerado");
  });

  it("no cadastro novo a opção não aparece", () => {
    render(<EquipamentoModal equipamento={null} modelos={[]} veiculos={[]} onSalvo={vi.fn()} onClose={vi.fn()} />);

    expect(screen.queryByRole("checkbox", { name: /Horímetro zerado/ })).not.toBeInTheDocument();
  });
});
