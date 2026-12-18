import { describe, expect, it } from "vitest";
import { dataHoraDaApi, textoDoSulco } from "./status";
import { lerSulco, posicaoValida, sulcoParaCampo } from "./leitura";

describe("lerSulco", () => {
  it("vazio vira null, sem erro", () => {
    expect(lerSulco("  ")).toEqual({ ok: true, valor: null });
  });

  it("aceita vírgula e ponto como decimal, e inteiro", () => {
    expect(lerSulco("8,5")).toEqual({ ok: true, valor: 8.5 });
    expect(lerSulco("1.6")).toEqual({ ok: true, valor: 1.6 });
    expect(lerSulco("12")).toEqual({ ok: true, valor: 12 });
    expect(lerSulco("0")).toEqual({ ok: true, valor: 0 });
  });

  it("recusa texto, negativo e acima de 30 mm, dizendo qual campo errou", () => {
    for (const texto of ["abc", "-2", "31", "1,2,3"]) {
      const lido = lerSulco(texto, "Sulco inicial");

      expect(lido.ok).toBe(false);
      expect(lido).toMatchObject({ mensagem: expect.stringContaining("Sulco inicial") });
    }
  });
});

describe("posicaoValida", () => {
  it("aceita letras, números e hífen, até 10 caracteres", () => {
    expect(posicaoValida("DE")).toBe(true);
    expect(posicaoValida(" t1e ")).toBe(true);
    expect(posicaoValida("EIXO2-D")).toBe(true);
  });

  it("recusa vazio, símbolo, espaço no meio e texto longo", () => {
    for (const texto of ["", "  ", "D E", "D/E", "ABCDEFGHIJK"]) {
      expect(posicaoValida(texto)).toBe(false);
    }
  });
});

describe("textos do sulco", () => {
  it("volta o número ao campo com vírgula", () => {
    expect(sulcoParaCampo(8.5)).toBe("8,5");
    expect(sulcoParaCampo(0)).toBe("0");
    expect(sulcoParaCampo(null)).toBe("");
  });

  it("mostra mm com vírgula, ou traço sem leitura", () => {
    expect(textoDoSulco(1.6)).toBe("1,6 mm");
    expect(textoDoSulco(null)).toBe("—");
  });

  it("lê a data da API com espaço (o Safari não lê assim) e devolve traço sem data", () => {
    expect(dataHoraDaApi("2026-12-18 09:30")).toMatch(/18\/12\/2026.*09:30/);
    expect(dataHoraDaApi(null)).toBe("—");
  });
});
