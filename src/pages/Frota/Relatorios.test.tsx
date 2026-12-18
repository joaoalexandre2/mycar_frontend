import { afterEach, describe, expect, it, vi } from "vitest";
import { conferirHierarquiaDaPagina } from "../../test/hierarquiaDeTitulos";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { NotificacoesProvider } from "../../contexts/NotificacoesProvider";
import { conferirTabelaCartoes } from "../../test/tabelaCartoes";
import { contaService } from "../../services/conta/veiculos";
import { motoristasService, centrosCustoService } from "../../services/frota";
import { categoriasDeDespesaService } from "../../services/financeiro";
import { relatoriosService, type RelatorioGerado } from "../../services/relatorios";
import { Relatorios } from "./Relatorios";

afterEach(() => vi.restoreAllMocks());

const relatorio: RelatorioGerado = {
  tipo: "abastecimentos",
  titulo: "Abastecimentos",
  colunas: [
    { chave: "placa", rotulo: "Placa", formato: "texto" },
    { chave: "valor_total", rotulo: "Valor total", formato: "moeda" },
  ],
  linhas: [{ placa: "AAA1A11", valor_total: 200 }],
  totalLinhas: 1,
};

function prepararServicos() {
  vi.spyOn(relatoriosService, "catalogo").mockResolvedValue([
    { tipo: "utilizacao", nome: "Utilização dos veículos", descricao: "Usos por veículo." },
  ]);
  vi.spyOn(relatoriosService, "mostrar").mockResolvedValue(relatorio);
  vi.spyOn(contaService, "listarVeiculos").mockResolvedValue({ dados: [], paginaAtual: 1, totalPaginas: 1, totalRegistros: 0 } as never);
  vi.spyOn(motoristasService, "listar").mockResolvedValue([]);
  vi.spyOn(centrosCustoService, "listar").mockResolvedValue([]);
  vi.spyOn(categoriasDeDespesaService, "listar").mockResolvedValue([]);
}

function renderizar() {
  return render(
    <NotificacoesProvider>
      <Relatorios />
    </NotificacoesProvider>,
  );
}

describe("Relatórios da frota", () => {
  it("mostra as linhas do relatório com os valores formatados", async () => {
    prepararServicos();

    renderizar();

    expect(await screen.findByText("AAA1A11")).toBeInTheDocument();
    expect(screen.getByText("R$ 200,00")).toBeInTheDocument();
    expect(screen.getByText("1 registro(s)")).toBeInTheDocument();
  });

  it("a tabela vira cartões no celular com o rótulo que o servidor manda para cada coluna", async () => {
    prepararServicos();

    renderizar();

    await screen.findByText("AAA1A11");
    const tabela = screen.getByRole("table") as HTMLTableElement;
    conferirTabelaCartoes(tabela);
    expect(screen.getByText("R$ 200,00").closest("td")).toHaveAttribute("data-label", "Valor total");
  });

  it("a linha de relatório vazio ocupa todas as colunas", async () => {
    prepararServicos();
    vi.spyOn(relatoriosService, "mostrar").mockResolvedValue({ ...relatorio, linhas: [], totalLinhas: 0 });

    renderizar();

    const vazio = await screen.findByText("Nenhum registro com esse filtro.");
    expect(vazio.closest("td")?.colSpan).toBe(2);
    conferirTabelaCartoes(screen.getByRole("table") as HTMLTableElement);
  });

  it("baixa o CSV com o mesmo filtro da tela", async () => {
    prepararServicos();
    const baixar = vi.spyOn(relatoriosService, "baixarCsv").mockResolvedValue(undefined);
    const user = userEvent.setup();

    renderizar();

    await screen.findByText("AAA1A11");
    await user.click(screen.getByRole("button", { name: /Baixar CSV/ }));

    await waitFor(() =>
      expect(baixar).toHaveBeenCalledWith("utilizacao", expect.objectContaining({ de: expect.any(String), ate: expect.any(String) })),
    );
  });

  it("títulos: o relatório escolhido é uma seção h2, sem repetir o título da página", async () => {
    prepararServicos();

    const { container } = renderizar();

    await screen.findByText("AAA1A11");
    expect(screen.getAllByRole("heading", { level: 2 })).toHaveLength(1);
    conferirHierarquiaDaPagina(container, "Relatórios");
  });
});

describe("Relatório de custo por viagem", () => {
  const viagens: RelatorioGerado = {
    tipo: "viagens",
    titulo: "Custo por viagem",
    colunas: [
      { chave: "origem", rotulo: "Origem", formato: "texto" },
      { chave: "destino", rotulo: "Destino", formato: "texto" },
      { chave: "km_rodados", rotulo: "Km rodados", formato: "inteiro" },
      { chave: "despesas", rotulo: "Despesas da viagem", formato: "moeda" },
    ],
    linhas: [
      { origem: "Matriz", destino: "Campinas", km_rodados: 1200, despesas: 85.5 },
      { origem: null, destino: null, km_rodados: 300, despesas: 0 },
    ],
    totalLinhas: 2,
  };

  it("mostra origem e destino, com traço quando faltam, e o total de km e despesas", async () => {
    prepararServicos();
    vi.spyOn(relatoriosService, "catalogo").mockResolvedValue([
      { tipo: "viagens", nome: "Custo por viagem", descricao: "Viagens concluídas." },
    ]);
    vi.spyOn(relatoriosService, "mostrar").mockResolvedValue(viagens);

    renderizar();
    await userEvent.selectOptions(await screen.findByLabelText("Escolher relatório"), "viagens");

    expect(await screen.findByText("Campinas")).toBeInTheDocument();
    expect(screen.getAllByText("—").length).toBeGreaterThanOrEqual(2);
    expect(screen.getByText(/1\.500 km/)).toBeInTheDocument();
    // Na célula da viagem e no total do período.
    expect(screen.getAllByText("R$ 85,50")).toHaveLength(2);
    expect(screen.getByText(/Só entram despesas lançadas com a viagem/)).toBeInTheDocument();
  });

  it("sem viagens no período não mostra total", async () => {
    prepararServicos();
    vi.spyOn(relatoriosService, "catalogo").mockResolvedValue([
      { tipo: "viagens", nome: "Custo por viagem", descricao: "Viagens concluídas." },
    ]);
    vi.spyOn(relatoriosService, "mostrar").mockResolvedValue({ ...viagens, linhas: [], totalLinhas: 0 });

    renderizar();
    await userEvent.selectOptions(await screen.findByLabelText("Escolher relatório"), "viagens");

    expect(await screen.findByText("Nenhum registro com esse filtro.")).toBeInTheDocument();
    expect(screen.queryByText(/Total do período/)).not.toBeInTheDocument();
  });
});
