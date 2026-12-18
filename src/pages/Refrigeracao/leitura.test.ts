import { describe, expect, it } from "vitest";
import { lerInteiroOpcional, numeroParaCampo, textoDeDias, textoDeHoras, textoOuNulo } from "./leitura";

describe("lerInteiroOpcional", () => {
  it("vazio vira null, sem erro", () => {
    expect(lerInteiroOpcional("  ", "Horímetro")).toEqual({ ok: true, valor: null });
  });

  it("lê inteiro, com ponto de milhar", () => {
    expect(lerInteiroOpcional("1500", "Horímetro")).toEqual({ ok: true, valor: 1500 });
    expect(lerInteiroOpcional("1.500", "Horímetro")).toEqual({ ok: true, valor: 1500 });
  });

  it("recusa decimal, texto e negativo, dizendo qual campo errou", () => {
    for (const texto of ["12,5", "abc", "-3"]) {
      const lido = lerInteiroOpcional(texto, "Horímetro");

      expect(lido.ok).toBe(false);
      expect(lido).toMatchObject({ mensagem: expect.stringContaining("Horímetro") });
    }
  });
});

describe("textoOuNulo e numeroParaCampo", () => {
  it("tira espaços e transforma vazio em null", () => {
    expect(textoOuNulo("  Frio 03 ")).toBe("Frio 03");
    expect(textoOuNulo("   ")).toBeNull();
  });

  it("devolve o número ao campo, e null vira vazio (zero continua zero)", () => {
    expect(numeroParaCampo(0)).toBe("0");
    expect(numeroParaCampo(null)).toBe("");
    expect(numeroParaCampo(undefined)).toBe("");
  });
});

describe("textoDeDias e textoDeHoras", () => {
  it("diz o que falta ou o atraso, no singular e no plural", () => {
    expect(textoDeDias(0)).toBe("vence hoje");
    expect(textoDeDias(1)).toBe("em 1 dia");
    expect(textoDeDias(12)).toBe("em 12 dias");
    expect(textoDeDias(-1)).toBe("venceu há 1 dia");
    expect(textoDeDias(-3)).toBe("venceu há 3 dias");
    expect(textoDeHoras(0)).toBe("no limite");
    expect(textoDeHoras(50)).toBe("faltam 50 h");
    expect(textoDeHoras(-20)).toBe("passou 20 h");
  });
});
