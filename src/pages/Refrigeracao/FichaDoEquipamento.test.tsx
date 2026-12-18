import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { refrigeracaoService } from "../../services/refrigeracao";
import type { EquipamentoDetalhe, EquipamentoResumo } from "../../types/refrigeracao";
import { FichaDoEquipamentoModal } from "./FichaDoEquipamentoModal";

vi.mock("../../services/refrigeracao", () => ({
  refrigeracaoService: {
    buscarEquipamento: vi.fn(),
    criarCorretiva: vi.fn(),
    atualizarCorretiva: vi.fn(),
    criarItemDeEstoque: vi.fn(),
    atualizarItemDeEstoque: vi.fn(),
    atualizarRevisao: vi.fn(),
  },
}));

const resumo: EquipamentoResumo = {
  id: 7,
  identificacao: "TK SB190",
  motorista: "Alexandre",
  numeroSerie: null,
  fabricante: "Thermoking",
  modelo: "SB190",
  situacao: "disponivel",
  horimetro: 2074,
  veiculo: null,
};

const ficha: EquipamentoDetalhe = {
  ...resumo,
  modeloId: 1,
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
  revisoes: [
    { id: 1, planoId: 1, plano: "Revisão completa", realizadoEm: "2026-03-16", horimetro: 2074, oficina: "CLP REFRIGERAÇÕES", custo: null, observacoes: null },
  ],
  corretivas: [
    { id: 5, descricao: "Trocar radiador", situacao: "pendente", realizadoEm: null, horimetro: null, oficina: null, custo: null },
    { id: 4, descricao: "Cano furado, carga de gás", situacao: "feito", realizadoEm: "2025-06-05", horimetro: null, oficina: "REFRIGOR ANÁPOLIS/GO", custo: 3438 },
  ],
  estoque: [{ id: 9, nome: "Fluido", unidade: "L", quantidade: 1 }],
};

describe("FichaDoEquipamentoModal", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(refrigeracaoService.buscarEquipamento).mockResolvedValue(ficha);
  });

  it("mostra motorista, revisões, corretivas (pendente com selo) e inventário", async () => {
    render(<FichaDoEquipamentoModal equipamento={resumo} gerencia onClose={vi.fn()} />);

    expect(await screen.findByText("Alexandre")).toBeInTheDocument();
    expect(screen.getByText("2074 h")).toBeInTheDocument();
    expect(screen.getByText(/Revisão completa · 16\/03\/2026/)).toBeInTheDocument();
    expect(screen.getByText("Trocar radiador")).toBeInTheDocument();
    expect(screen.getByText("Pendente")).toBeInTheDocument();
    expect(screen.getByText(/R\$\s*3\.438,00/)).toBeInTheDocument();
    expect(screen.getByText("Fluido")).toBeInTheDocument();
    expect(screen.getByText("1 L")).toBeInTheDocument();
  });

  it("quem só consulta não vê os botões de registrar e corrigir", async () => {
    render(<FichaDoEquipamentoModal equipamento={resumo} gerencia={false} onClose={vi.fn()} />);

    await screen.findByText("Trocar radiador");

    expect(screen.queryByRole("button", { name: "Nova corretiva" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Novo item" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Corrigir revisão/ })).not.toBeInTheDocument();
    expect(screen.getByText(/Só administrador e gestor/)).toBeInTheDocument();
  });

  it("registra uma corretiva pendente e recarrega a ficha", async () => {
    const user = userEvent.setup();
    vi.mocked(refrigeracaoService.criarCorretiva).mockResolvedValue(ficha.corretivas[0]);
    render(<FichaDoEquipamentoModal equipamento={resumo} gerencia onClose={vi.fn()} />);
    await screen.findByText("Trocar radiador");

    await user.click(screen.getByRole("button", { name: "Nova corretiva" }));
    const dialogo = await screen.findByRole("dialog", { name: /Nova manutenção corretiva/ });
    await user.type(within(dialogo).getByLabelText(/Serviço/), "Trocar bateria");
    await user.selectOptions(within(dialogo).getByLabelText("Situação"), "pendente");
    await user.click(within(dialogo).getByRole("button", { name: "Salvar" }));

    expect(refrigeracaoService.criarCorretiva).toHaveBeenCalledWith(7, {
      descricao: "Trocar bateria",
      situacao: "pendente",
      realizadoEm: null,
      horimetro: null,
      oficina: null,
      custo: null,
    });
    await vi.waitFor(() => expect(refrigeracaoService.buscarEquipamento).toHaveBeenCalledTimes(2));
  });

  it("corretiva sem descrição avisa no campo e não chama a API", async () => {
    const user = userEvent.setup();
    render(<FichaDoEquipamentoModal equipamento={resumo} gerencia onClose={vi.fn()} />);
    await screen.findByText("Trocar radiador");

    await user.click(screen.getByRole("button", { name: "Nova corretiva" }));
    const dialogo = await screen.findByRole("dialog", { name: /Nova manutenção corretiva/ });
    await user.click(within(dialogo).getByRole("button", { name: "Salvar" }));

    expect(await within(dialogo).findByText("Descreva o serviço.")).toBeInTheDocument();
    expect(refrigeracaoService.criarCorretiva).not.toHaveBeenCalled();
  });

  it("inclui um item no inventário com quantidade decimal", async () => {
    const user = userEvent.setup();
    vi.mocked(refrigeracaoService.criarItemDeEstoque).mockResolvedValue(ficha.estoque[0]);
    render(<FichaDoEquipamentoModal equipamento={resumo} gerencia onClose={vi.fn()} />);
    await screen.findByText("Fluido");

    await user.click(screen.getByRole("button", { name: "Novo item" }));
    const dialogo = await screen.findByRole("dialog", { name: /Novo item do inventário/ });
    await user.type(within(dialogo).getByLabelText(/Item/), "Óleo");
    await user.clear(within(dialogo).getByLabelText("Quantidade"));
    await user.type(within(dialogo).getByLabelText("Quantidade"), "2,5");
    await user.type(within(dialogo).getByLabelText("Unidade"), "L");
    await user.click(within(dialogo).getByRole("button", { name: "Salvar" }));

    expect(refrigeracaoService.criarItemDeEstoque).toHaveBeenCalledWith(7, { nome: "Óleo", unidade: "L", quantidade: 2.5 });
  });

  it("corrige o horímetro de uma revisão antiga", async () => {
    const user = userEvent.setup();
    vi.mocked(refrigeracaoService.atualizarRevisao).mockResolvedValue();
    render(<FichaDoEquipamentoModal equipamento={resumo} gerencia onClose={vi.fn()} />);
    await screen.findByText(/Revisão completa · 16\/03\/2026/);

    await user.click(screen.getByRole("button", { name: /Corrigir revisão de 16\/03\/2026/ }));
    const dialogo = await screen.findByRole("dialog", { name: /Corrigir revisão/ });
    await user.clear(within(dialogo).getByLabelText(/Horímetro na revisão/));
    await user.type(within(dialogo).getByLabelText(/Horímetro na revisão/), "2000");
    await user.click(within(dialogo).getByRole("button", { name: "Salvar" }));

    expect(refrigeracaoService.atualizarRevisao).toHaveBeenCalledWith(7, 1, {
      realizadoEm: "2026-03-16",
      horimetro: 2000,
      oficina: "CLP REFRIGERAÇÕES",
      custo: null,
      observacoes: null,
    });
  });
});
