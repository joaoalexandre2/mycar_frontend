import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { refrigeracaoService } from "../../services/refrigeracao";
import type { PlanoPreventivo } from "../../types/refrigeracao";
import { PlanoModal } from "./PlanoModal";

vi.mock("../../services/refrigeracao", () => ({
  refrigeracaoService: { criarPlano: vi.fn(), atualizarPlano: vi.fn() },
}));

const modelos = [{ id: 3, nome: "SB 210", fabricanteId: 1, fabricante: "Thermo King" }];

describe("PlanoModal", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("sem nenhum intervalo, avisa no campo e não chama a API", async () => {
    const user = userEvent.setup();
    render(<PlanoModal plano={null} modelos={modelos} onSalvo={vi.fn()} onClose={vi.fn()} />);

    await user.type(screen.getByLabelText(/Nome do plano/), "Revisão");
    await user.click(screen.getByRole("button", { name: "Salvar" }));

    expect(await screen.findByText("Informe o intervalo em dias, em horas, ou nos dois.")).toBeInTheDocument();
    expect(refrigeracaoService.criarPlano).not.toHaveBeenCalled();
  });

  it("sem nome, avisa e leva o foco ao campo", async () => {
    const user = userEvent.setup();
    render(<PlanoModal plano={null} modelos={modelos} onSalvo={vi.fn()} onClose={vi.fn()} />);

    await user.click(screen.getByRole("button", { name: "Salvar" }));

    expect(await screen.findByText("Dê um nome ao plano.")).toBeInTheDocument();
    expect(screen.getByLabelText(/Nome do plano/)).toHaveFocus();
  });

  it("cria o plano por horas com a antecedência padrão e para todos os modelos", async () => {
    const user = userEvent.setup();
    const onSalvo = vi.fn();
    vi.mocked(refrigeracaoService.criarPlano).mockResolvedValue({} as PlanoPreventivo);
    render(<PlanoModal plano={null} modelos={modelos} onSalvo={onSalvo} onClose={vi.fn()} />);

    await user.type(screen.getByLabelText(/Nome do plano/), "  Revisão 1000 h ");
    await user.type(screen.getByLabelText("A cada (horas de uso)"), "1000");
    await user.click(screen.getByRole("button", { name: "Salvar" }));

    expect(refrigeracaoService.criarPlano).toHaveBeenCalledWith({
      nome: "Revisão 1000 h",
      descricao: null,
      modeloId: null,
      intervaloDias: null,
      intervaloHoras: 1000,
      antecedenciaDias: 15,
      antecedenciaHoras: 100,
      ativo: true,
    });
    await vi.waitFor(() => expect(onSalvo).toHaveBeenCalled());
  });

  it("na edição mostra o que está gravado e deixa desativar o plano", async () => {
    const user = userEvent.setup();
    vi.mocked(refrigeracaoService.atualizarPlano).mockResolvedValue({} as PlanoPreventivo);
    const plano: PlanoPreventivo = {
      id: 5, nome: "Revisão", modeloId: 3, modelo: "SB 210", intervaloDias: 180, intervaloHoras: 1000,
      antecedenciaDias: 20, antecedenciaHoras: 150, ativo: true,
    };
    render(<PlanoModal plano={plano} modelos={modelos} onSalvo={vi.fn()} onClose={vi.fn()} />);

    expect(screen.getByLabelText("A cada (dias)")).toHaveValue("180");
    expect(screen.getByLabelText("Avisar com (horas)")).toHaveValue("150");

    await user.click(screen.getByRole("checkbox", { name: /Plano ativo/ }));
    await user.click(screen.getByRole("button", { name: "Salvar" }));

    expect(refrigeracaoService.atualizarPlano).toHaveBeenCalledWith(
      5,
      expect.objectContaining({ modeloId: 3, intervaloDias: 180, intervaloHoras: 1000, ativo: false }),
    );
  });

  it("mostra a mensagem da API quando o salvamento falha", async () => {
    const user = userEvent.setup();
    vi.mocked(refrigeracaoService.criarPlano).mockRejectedValue(new Error("x"));
    render(<PlanoModal plano={null} modelos={modelos} onSalvo={vi.fn()} onClose={vi.fn()} />);

    await user.type(screen.getByLabelText(/Nome do plano/), "Revisão");
    await user.type(screen.getByLabelText("A cada (dias)"), "90");
    await user.click(screen.getByRole("button", { name: "Salvar" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Não foi possível concluir a operação.");
  });
});
