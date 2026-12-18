import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { refrigeracaoService } from "../../services/refrigeracao";
import type { LinhaDePreventiva } from "../../types/refrigeracao";
import { PainelPreventiva } from "./PainelPreventiva";

vi.mock("../../services/refrigeracao", () => ({
  refrigeracaoService: { listarPreventivas: vi.fn(), registrarExecucao: vi.fn() },
}));

function linha(extra: Partial<LinhaDePreventiva>): LinhaDePreventiva {
  return {
    equipamentoId: 1,
    identificacao: "Frio 01",
    planoId: 10,
    plano: "Revisão completa",
    status: "em_dia",
    proximoData: "2027-03-01",
    proximasHoras: null,
    diasRestantes: 70,
    horasRestantes: null,
    horimetroDesatualizado: false,
    ...extra,
  };
}

const linhas: LinhaDePreventiva[] = [
  linha({ equipamentoId: 1, identificacao: "Frio 01", status: "vencida", diasRestantes: -3, proximoData: "2026-12-14" }),
  linha({ equipamentoId: 2, identificacao: "Frio 02", status: "vence_em_breve", diasRestantes: 10, proximoData: "2026-12-27" }),
  linha({ equipamentoId: 3, identificacao: "Frio 03", status: "em_dia" }),
  linha({ equipamentoId: 4, identificacao: "Frio 04", status: "sem_base", proximoData: null, diasRestantes: null }),
  linha({
    equipamentoId: 5,
    identificacao: "Frio 05",
    status: "vence_em_breve",
    proximoData: null,
    diasRestantes: null,
    proximasHoras: 2000,
    horasRestantes: 50,
    horimetroDesatualizado: true,
  }),
];

describe("PainelPreventiva", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(refrigeracaoService.listarPreventivas).mockResolvedValue(linhas);
  });

  it("mostra o resumo por situação e o quanto falta ou atrasou em cada linha", async () => {
    render(<PainelPreventiva gerencia={false} />);

    const resumo = await screen.findByRole("region", { name: "Resumo das preventivas" });
    expect(within(resumo).getByText("Vencidas").nextElementSibling).toHaveTextContent("1");
    expect(within(resumo).getByText("Vencem em breve").nextElementSibling).toHaveTextContent("2");

    expect(screen.getByText("venceu há 3 dias")).toBeInTheDocument();
    expect(screen.getByText("em 10 dias")).toBeInTheDocument();
    expect(screen.getByText("faltam 50 h")).toBeInTheDocument();
    expect(screen.getByText("Horímetro desatualizado")).toBeInTheDocument();
    // Sem base e sem data: o vencimento não é inventado.
    expect(within(screen.getByText("Frio 04").closest("tr")!).getAllByText("—")).toHaveLength(2);
  });

  it("filtra pela situação escolhida", async () => {
    const user = userEvent.setup();
    render(<PainelPreventiva gerencia={false} />);
    await screen.findByText("Frio 01");

    await user.selectOptions(screen.getByLabelText("Filtrar por situação da preventiva"), "vencida");

    expect(screen.getByText("Frio 01")).toBeInTheDocument();
    expect(screen.queryByText("Frio 02")).not.toBeInTheDocument();
  });

  it("quem só consulta não vê o botão de registrar revisão", async () => {
    render(<PainelPreventiva gerencia={false} />);
    await screen.findByText("Frio 01");

    expect(screen.queryByRole("button", { name: /Registrar revisão/ })).not.toBeInTheDocument();
  });

  it("a gestão registra a revisão e a lista é carregada de novo", async () => {
    const user = userEvent.setup();
    vi.mocked(refrigeracaoService.registrarExecucao).mockResolvedValue(linha({ status: "em_dia" }));
    render(<PainelPreventiva gerencia />);
    await screen.findByText("Frio 01");

    await user.click(screen.getByRole("button", { name: "Registrar revisão: Frio 01, Revisão completa" }));
    const dialogo = await screen.findByRole("dialog", { name: "Registrar revisão" });
    await user.type(within(dialogo).getByLabelText("Oficina"), "Frio Sul");
    await user.click(within(dialogo).getByRole("button", { name: "Registrar" }));

    expect(refrigeracaoService.registrarExecucao).toHaveBeenCalledWith(
      1,
      expect.objectContaining({ planoId: 10, oficina: "Frio Sul", horimetro: null, custo: null }),
    );
    await vi.waitFor(() => expect(refrigeracaoService.listarPreventivas).toHaveBeenCalledTimes(2));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("mostra o erro da API no formulário e mantém o modal aberto", async () => {
    const user = userEvent.setup();
    vi.mocked(refrigeracaoService.registrarExecucao).mockRejectedValue(new Error("falhou"));
    render(<PainelPreventiva gerencia />);
    await screen.findByText("Frio 01");

    await user.click(screen.getByRole("button", { name: /Registrar revisão: Frio 01/ }));
    const dialogo = await screen.findByRole("dialog", { name: "Registrar revisão" });
    await user.click(within(dialogo).getByRole("button", { name: "Registrar" }));

    expect(await within(dialogo).findByRole("alert")).toHaveTextContent("Não foi possível concluir a operação.");
  });

  it("sem nenhuma preventiva, explica o que cadastrar", async () => {
    vi.mocked(refrigeracaoService.listarPreventivas).mockResolvedValue([]);
    render(<PainelPreventiva gerencia />);

    expect(await screen.findByText("Nenhuma preventiva para acompanhar ainda.")).toBeInTheDocument();
  });

  it("falha ao carregar não parece lista vazia: mostra o erro e deixa tentar de novo", async () => {
    vi.mocked(refrigeracaoService.listarPreventivas).mockRejectedValueOnce(new Error("x")).mockResolvedValue(linhas);
    const user = userEvent.setup();
    render(<PainelPreventiva gerencia={false} />);

    await user.click(await screen.findByRole("button", { name: "Tentar de novo" }));

    expect(await screen.findByText("Frio 01")).toBeInTheDocument();
  });
});
