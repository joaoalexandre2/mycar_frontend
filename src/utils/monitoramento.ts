type Sentry = Pick<typeof import("@sentry/react"), "init">;
type SentryCaptura = Pick<typeof import("@sentry/react"), "captureException">;

/**
 * Envia ao Sentry um erro que o app tratou (e que por isso não chega aos
 * capturadores globais), como o de uma tela que caiu no ErroDeTela.
 * Sem VITE_SENTRY_DSN, não faz nada. Nunca lança.
 */
export async function reportarErro(
  erro: unknown,
  dsn: string | undefined = import.meta.env.VITE_SENTRY_DSN,
  carregar: () => Promise<SentryCaptura> = () => import("@sentry/react"),
): Promise<boolean> {
  if (!dsn) {
    return false;
  }

  try {
    const sentry = await carregar();
    sentry.captureException(erro);

    return true;
  } catch {
    return false;
  }
}

/**
 * Rastreio de erros (Sentry). Só liga quando o build tem VITE_SENTRY_DSN; sem
 * ela, nada é baixado nem enviado. O SDK vem por import dinâmico para não pesar
 * no pacote inicial. Dados pessoais (usuário, cookies, cabeçalhos, corpos) não são enviados.
 * Uma falha ao carregar o SDK nunca impede o app de abrir.
 */
export async function iniciarMonitoramento(
  dsn: string | undefined = import.meta.env.VITE_SENTRY_DSN,
  carregar: () => Promise<Sentry> = () => import("@sentry/react"),
): Promise<boolean> {
  if (!dsn) {
    return false;
  }

  try {
    const sentry = await carregar();

    sentry.init({
      dsn,
      environment: import.meta.env.MODE,
      // O padrão do SDK coleta usuário, cookies, cabeçalhos e corpos das
      // requisições (o do login leva a senha). Aqui tudo isso fica de fora:
      // o erro chega com a mensagem, a pilha e a tela, sem dado pessoal.
      dataCollection: {
        userInfo: false,
        cookies: false,
        httpHeaders: false,
        httpBodies: [],
        urlQueryParams: false,
      },
    });

    return true;
  } catch {
    return false;
  }
}
