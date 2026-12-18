import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { SeletorDeTipo } from "./SeletorDeTipo";

describe("SeletorDeTipo", () => {
  it("mostra os quatro tipos e avisa a escolha do utilitário", async () => {
    const onChange = vi.fn();
    render(<SeletorDeTipo valor="carro" onChange={onChange} />);

    expect(screen.getAllByRole("radio").map((r) => (r as HTMLInputElement).value)).toEqual(["carro", "moto", "caminhao", "utilitario"]);

    await userEvent.click(screen.getByRole("radio", { name: "Utilitário" }));

    expect(onChange).toHaveBeenCalledWith("utilitario");
  });
});
