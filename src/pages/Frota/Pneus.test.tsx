import { afterEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { AuthContext, type AuthContextValor } from "../../contexts/authContextDefinition";
import { NotificacoesProvider } from "../../contexts/NotificacoesProvider";
import { conferirHierarquiaDaPagina } from "../../test/hierarquiaDeTitulos";
import { conferirTabelaCartoes } from "../../test/tabelaCartoes";
import { contaService } from "../../services/conta/veiculos";
import { pneusService } from "../../services/pneus";
import type { PneuDetalhe, PneuResumo } from "../../types/pneus";
import { Pneus } from "./Pneus";

afterEach(() => vi.restoreAllMocks());

function pneu(extra: Partial<PneuResumo>): PneuResumo {
  return {
    id: 1, identificacao: "F-001", marca: "Pirelli", modelo: null, medida: "295/80R22.5", situacao: "estoque", posicao: null,
    recapagens: 0, sulcoMm: 10, statusDoSulco: "ok", pressaoPsi: null, kmRodados: 0, veiculo: null, ...extra,
  };
}

const lista: PneuResumo[] = [
  pneu({ id: 1, identificacao: "F-001" }),
  pneu({ id: 2, identificacao: "F-002", situacao: "em_uso", posicao: "DE", veiculo: { id: 1, placa: "CAM1A23", nome: "Volvo" }, sulcoMm: 1.4, statusDoSulco: "critico", kmRodados: 12000 }),
  pneu({ id: 3, identificacao: "F-003", situacao: "recapagem", sulcoMm: 2.5, statusDoSulco: "atencao", recapagens: 1 }),
  pneu({ id: 4, identificacao: "F-004", sulcoMm: null, statusDoSulco: "sem_medicao" }),
  pneu({ id: 5, identificacao: "F-005", situacao: "sucateado", statusDoSulco: null }),
];

function renderizar(papel: string) {
  const valor = {
    usuario: { id: 1, name: "Ana", email: "ana@x.com", perfil: "frota", papel },
    autenticado: true,
  } as unknown as AuthContextValor;

  return render(
    <AuthContext.Provider value={valor}>
      <NotificacoesProvider>
        <Pneus />
      </NotificacoesProvider>
    </AuthContext.Provider>,
  );
}

function preparar() {
  vi.spyOn(pneusService, "listar").mockResolvedValue(lista);
  vi.spyOn(contaService, "listarVeiculos").mockResolvedValue({
    dados: [{ id: 1, placa: "CAM1A23", marca: "Volvo", modelo: "VM" }], paginaAtual: 1, totalPaginas: 1, totalRegistros: 1,
  } as never);
}

describe("Pneus da frota", () => {
  it("resume o que pede atenção e não conta pneu sucateado", async () => {
    preparar();
    const { container } = renderizar("gestor");

    const resumo = await screen.findByRole("region", { name: "Resumo dos pneus" });
    expect(within(resumo).getByText("Para trocar já (sulco crítico)").nextElementSibling).toHaveTextContent("1");
    expect(within(resumo).getByText("Sulco baixo").nextElementSibling).toHaveTextContent("1");
    expect(within(resumo).getByText("Sem medição").nextElementSibling).toHaveTextContent("1");
    expect(within(resumo).getByText("Na recapagem").nextElementSibling).toHaveTextContent("1");
    conferirHierarquiaDaPagina(container, "Pneus");
    conferirTabelaCartoes(screen.getByRole("table") as HTMLTableElement);
  });

  it("mostra veículo e posição, sulco com a faixa e km rodados", async () => {
    preparar();
    renderizar("gestor");

    const linha = (await screen.findByText("F-002")).closest("tr") as HTMLElement;
    expect(within(linha).getByText("CAM1A23 · DE")).toBeInTheDocument();
    expect(within(linha).getByText("1,4 mm")).toBeInTheDocument();
    expect(within(linha).getByText("Trocar já")).toBeInTheDocument();
    expect(within(linha).getByText("12.000")).toBeInTheDocument();
  });

  it("cada situação oferece só as ações que cabem a ela", async () => {
    preparar();
    renderizar("gestor");
    await screen.findByText("F-001");

    // Estoque: montar. Montado: rodízio e desmontar. Recapagem: registrar a volta. Sucateado: só histórico e edição.
    expect(screen.getByRole("button", { name: "Montar o pneu F-001" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Fazer rodízio do pneu F-001" })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Fazer rodízio do pneu F-002" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Desmontar o pneu F-002" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Montar o pneu F-002" })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Registrar a volta da recapagem do pneu F-003" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Registrar medição do pneu F-005" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Montar o pneu F-005" })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Ver histórico do pneu F-005" })).toBeInTheDocument();
  });

  it("quem só consulta vê o histórico, sem nenhum botão de alterar", async () => {
    preparar();
    renderizar("motorista");
    await screen.findByText("F-001");

    expect(screen.getByRole("button", { name: "Ver histórico do pneu F-001" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Novo pneu" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Montar o pneu|Editar o pneu|Registrar medição|rodízio|Desmontar/ })).not.toBeInTheDocument();
  });

  it("monta um pneu do estoque: exige veículo e posição e envia a posição em maiúsculas", async () => {
    preparar();
    const montar = vi.spyOn(pneusService, "montar").mockResolvedValue({} as PneuDetalhe);
    const user = userEvent.setup();
    renderizar("gestor");
    await screen.findByText("F-001");

    await user.click(screen.getByRole("button", { name: "Montar o pneu F-001" }));
    const dialogo = await screen.findByRole("dialog", { name: "Montar pneu" });

    await user.click(within(dialogo).getByRole("button", { name: "Montar" }));
    expect(await within(dialogo).findByText("Escolha o veículo.")).toBeInTheDocument();
    expect(montar).not.toHaveBeenCalled();

    await user.selectOptions(within(dialogo).getByLabelText(/Veículo/), "1");
    await user.type(within(dialogo).getByLabelText(/Posição/), "t1e");
    await user.type(within(dialogo).getByLabelText("Km do veículo"), "1.000");
    await user.click(within(dialogo).getByRole("button", { name: "Montar" }));

    await waitFor(() => expect(montar).toHaveBeenCalledWith(1, { veiculoId: 1, posicao: "T1E", kmVeiculo: 1000, observacoes: null }));
    await waitFor(() => expect(pneusService.listar).toHaveBeenCalledTimes(2));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("desmonta para a recapagem com o sulco informado", async () => {
    preparar();
    const desmontar = vi.spyOn(pneusService, "desmontar").mockResolvedValue({} as PneuDetalhe);
    const user = userEvent.setup();
    renderizar("administrador");
    await screen.findByText("F-002");

    await user.click(screen.getByRole("button", { name: "Desmontar o pneu F-002" }));
    const dialogo = await screen.findByRole("dialog", { name: "Desmontar pneu" });
    await user.selectOptions(within(dialogo).getByLabelText("O que fazer com o pneu"), "recapagem");
    await user.type(within(dialogo).getByLabelText("Sulco ao sair (mm)"), "1,2");
    await user.click(within(dialogo).getByRole("button", { name: "Desmontar" }));

    await waitFor(() => expect(desmontar).toHaveBeenCalledWith(2, { destino: "recapagem", kmVeiculo: null, sulcoMm: 1.2, observacoes: null }));
  });

  it("avisa que sucatear tira o pneu de circulação", async () => {
    preparar();
    const user = userEvent.setup();
    renderizar("gestor");
    await screen.findByText("F-002");

    await user.click(screen.getByRole("button", { name: "Desmontar o pneu F-002" }));
    const dialogo = await screen.findByRole("dialog", { name: "Desmontar pneu" });
    await user.selectOptions(within(dialogo).getByLabelText("O que fazer com o pneu"), "sucata");

    expect(within(dialogo).getByText(/não pode mais ser montado nem medido/)).toBeInTheDocument();
  });

  it("medição exige sulco ou pressão e recusa sulco fora da faixa", async () => {
    preparar();
    const medir = vi.spyOn(pneusService, "medir").mockResolvedValue({} as PneuDetalhe);
    const user = userEvent.setup();
    renderizar("gestor");
    await screen.findByText("F-001");

    await user.click(screen.getByRole("button", { name: "Registrar medição do pneu F-001" }));
    const dialogo = await screen.findByRole("dialog", { name: "Registrar medição" });

    await user.click(within(dialogo).getByRole("button", { name: "Registrar" }));
    expect(await within(dialogo).findByText("Informe o sulco, a pressão ou os dois.")).toBeInTheDocument();

    await user.type(within(dialogo).getByLabelText("Sulco (mm)"), "45");
    await user.click(within(dialogo).getByRole("button", { name: "Registrar" }));
    expect(await within(dialogo).findByText(/entre 0 e 30/)).toBeInTheDocument();
    expect(medir).not.toHaveBeenCalled();

    await user.clear(within(dialogo).getByLabelText("Sulco (mm)"));
    await user.type(within(dialogo).getByLabelText("Sulco (mm)"), "2,5");
    await user.type(within(dialogo).getByLabelText("Pressão (psi)"), "110");
    await user.click(within(dialogo).getByRole("button", { name: "Registrar" }));

    await waitFor(() => expect(medir).toHaveBeenCalledWith(1, { sulcoMm: 2.5, pressaoPsi: 110, kmVeiculo: null }));
  });

  it("mostra a mensagem da API quando a montagem é recusada, e mantém o modal", async () => {
    preparar();
    vi.spyOn(pneusService, "montar").mockRejectedValue(new Error("x"));
    const user = userEvent.setup();
    renderizar("gestor");
    await screen.findByText("F-001");

    await user.click(screen.getByRole("button", { name: "Montar o pneu F-001" }));
    const dialogo = await screen.findByRole("dialog", { name: "Montar pneu" });
    await user.selectOptions(within(dialogo).getByLabelText(/Veículo/), "1");
    await user.type(within(dialogo).getByLabelText(/Posição/), "DE");
    await user.click(within(dialogo).getByRole("button", { name: "Montar" }));

    expect(await within(dialogo).findByRole("alert")).toBeInTheDocument();
    expect(screen.getByRole("dialog", { name: "Montar pneu" })).toBeInTheDocument();
  });

  it("abre o histórico com as movimentações e as medições", async () => {
    preparar();
    vi.spyOn(pneusService, "buscar").mockResolvedValue({
      ...lista[1], dot: null, dataAquisicao: null, valorAquisicao: null, sulcoInicialMm: 16, medidoEm: "2026-12-18 09:30", kmInstalacao: 1000, observacoes: null,
      movimentacoes: [{ id: 1, tipo: "montagem", realizadoEm: "2026-12-01 10:00", veiculo: "Volvo", posicao: "DE", posicaoAnterior: null, destino: null, kmVeiculo: 1000, observacoes: null, por: "Ana" }],
      medicoes: [{ id: 1, medidoEm: "2026-12-18 09:30", sulcoMm: 1.4, pressaoPsi: null, kmVeiculo: null, por: "Ana" }],
    });
    const user = userEvent.setup();
    renderizar("motorista");
    await screen.findByText("F-002");

    await user.click(screen.getByRole("button", { name: "Ver histórico do pneu F-002" }));
    const dialogo = await screen.findByRole("dialog", { name: "Pneu F-002" });

    expect(within(dialogo).getByText(/Montagem em Volvo, posição DE/)).toBeInTheDocument();
    expect(within(dialogo).getByText("Sulco 1,4 mm")).toBeInTheDocument();
  });

  it("falha ao carregar não parece lista vazia: mostra o erro e deixa tentar de novo", async () => {
    vi.spyOn(pneusService, "listar").mockRejectedValueOnce(new Error("x")).mockResolvedValue(lista);
    vi.spyOn(contaService, "listarVeiculos").mockResolvedValue({ dados: [], paginaAtual: 1, totalPaginas: 1, totalRegistros: 0 } as never);
    const user = userEvent.setup();
    renderizar("gestor");

    await user.click(await screen.findByRole("button", { name: "Tentar de novo" }));

    expect(await screen.findByText("F-001")).toBeInTheDocument();
  });

  it("sem pneus, explica o que cadastrar", async () => {
    vi.spyOn(pneusService, "listar").mockResolvedValue([]);
    vi.spyOn(contaService, "listarVeiculos").mockResolvedValue({ dados: [], paginaAtual: 1, totalPaginas: 1, totalRegistros: 0 } as never);
    renderizar("gestor");

    expect(await screen.findByText("Nenhum pneu cadastrado.")).toBeInTheDocument();
  });
});
