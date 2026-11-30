import { describe, expect, it, vi } from "vitest";
import { iniciarMonitoramento } from "./monitoramento";

describe("iniciarMonitoramento", () => {
  it("sem DSN, não carrega o SDK nem liga nada", async () => {
    const carregar = vi.fn();

    await expect(iniciarMonitoramento(undefined, carregar)).resolves.toBe(false);
    await expect(iniciarMonitoramento("", carregar)).resolves.toBe(false);
    expect(carregar).not.toHaveBeenCalled();
  });

  it("com DSN, liga o Sentry sem dados pessoais", async () => {
    const init = vi.fn();

    await expect(
      iniciarMonitoramento("https://chave@o0.ingest.sentry.io/1", async () => ({ init })),
    ).resolves.toBe(true);

    expect(init).toHaveBeenCalledWith(
      expect.objectContaining({
        dsn: "https://chave@o0.ingest.sentry.io/1",
        dataCollection: {
          userInfo: false,
          cookies: false,
          httpHeaders: false,
          httpBodies: [],
          urlQueryParams: false,
        },
      }),
    );
  });

  it("se o SDK não carregar, o app segue sem monitoramento", async () => {
    const carregar = vi.fn().mockRejectedValue(new Error("rede"));

    await expect(iniciarMonitoramento("https://chave@o0.ingest.sentry.io/1", carregar)).resolves.toBe(false);
  });
});
