import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { lazy, Suspense } from "react";
import { ErroDeTela } from "./ErroDeTela";
import { CarregandoTela } from "./CarregandoTela";

describe("ErroDeTela", () => {
  it("mostra o conteúdo quando nada falha", () => {
    render(
      <ErroDeTela>
        <p>Tela normal</p>
      </ErroDeTela>,
    );

    expect(screen.getByText("Tela normal")).toBeInTheDocument();
  });

  it("oferece recarregar quando o pacote da tela não carrega", async () => {
    // O React registra o erro no console; aqui ele é esperado.
    vi.spyOn(console, "error").mockImplementation(() => {});

    const Quebrada = lazy(() =>
      Promise.reject(new Error("Failed to fetch dynamically imported module")),
    );

    render(
      <ErroDeTela>
        <Suspense fallback={<CarregandoTela />}>
          <Quebrada />
        </Suspense>
      </ErroDeTela>,
    );

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Não foi possível abrir esta tela.",
    );
    expect(
      screen.getByRole("button", { name: "Recarregar a página" }),
    ).toBeInTheDocument();
  });

  it("mostra o aviso de carregamento enquanto o pacote chega", () => {
    const Lenta = lazy(() => new Promise<never>(() => {}));

    render(
      <ErroDeTela>
        <Suspense fallback={<CarregandoTela />}>
          <Lenta />
        </Suspense>
      </ErroDeTela>,
    );

    expect(screen.getByRole("status")).toHaveTextContent("Carregando...");
  });
});

vi.mock("../../utils/monitoramento", () => ({
  reportarErro: vi.fn().mockResolvedValue(true),
}));

describe("ErroDeTela com erro de desenho da tela", () => {
  function Explode(): never {
    throw new Error("quebrou ao desenhar");
  }

  it("pega o erro, mostra o aviso e manda para o monitoramento", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const { reportarErro } = await import("../../utils/monitoramento");

    render(
      <ErroDeTela>
        <Explode />
      </ErroDeTela>,
    );

    expect(screen.getByRole("alert")).toHaveTextContent("Não foi possível abrir esta tela.");
    expect(reportarErro).toHaveBeenCalledWith(expect.objectContaining({ message: "quebrou ao desenhar" }));
  });

  it("ao trocar de tela, sai do aviso e mostra a tela nova", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});

    const { rerender } = render(
      <ErroDeTela chave="/frota/veiculos">
        <Explode />
      </ErroDeTela>,
    );
    expect(screen.getByRole("alert")).toBeInTheDocument();

    rerender(
      <ErroDeTela chave="/frota/reservas">
        <p>Reservas</p>
      </ErroDeTela>,
    );

    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(screen.getByText("Reservas")).toBeInTheDocument();
  });

  it("na mesma tela, o aviso continua", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});

    const { rerender } = render(
      <ErroDeTela chave="/frota/veiculos">
        <Explode />
      </ErroDeTela>,
    );

    rerender(
      <ErroDeTela chave="/frota/veiculos">
        <p>Veículos</p>
      </ErroDeTela>,
    );

    expect(screen.getByRole("alert")).toBeInTheDocument();
  });
});
