import { Component, type ReactNode } from "react";
import { reportarErro } from "../../utils/monitoramento";

interface Props {
  children: ReactNode;
  /**
   * Quando muda (por exemplo, o endereço da tela), a falha anterior é
   * esquecida e o conteúdo volta a ser mostrado: navegar pelo menu sai da
   * mensagem de erro sem recarregar a página.
   */
  chave?: string;
}

interface Estado {
  falhou: boolean;
}

/**
 * Pega qualquer erro ao abrir ou desenhar uma tela, para o app não virar uma
 * página em branco. O caso mais comum é a falha ao baixar o pacote de uma tela
 * (uma versão nova foi publicada e a aba aberta aponta para arquivos que não
 * existem mais): recarregar resolve. O erro vai para o Sentry, quando ligado.
 */
export class ErroDeTela extends Component<Props, Estado> {
  state: Estado = { falhou: false };

  static getDerivedStateFromError(): Estado {
    return { falhou: true };
  }

  componentDidCatch(erro: unknown) {
    // O React considera este erro tratado: sem isto ele não chegaria ao Sentry.
    void reportarErro(erro);
  }

  componentDidUpdate(anteriores: Props) {
    if (this.state.falhou && anteriores.chave !== this.props.chave) {
      this.setState({ falhou: false });
    }
  }

  render() {
    if (!this.state.falhou) {
      return this.props.children;
    }

    return (
      <div
        role="alert"
        className="mx-auto mt-16 max-w-md rounded-xl border border-gray-200 bg-white p-6 text-center shadow-sm"
      >
        <p className="font-semibold text-gray-900">
          Não foi possível abrir esta tela.
        </p>
        <p className="mt-1 text-sm text-gray-600">
          Pode ser uma versão nova do MyCar ou uma falha de conexão.
        </p>
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="mt-4 rounded-lg bg-gray-900 px-4 py-2 text-sm font-medium text-gray-50 hover:bg-gray-800"
        >
          Recarregar a página
        </button>
      </div>
    );
  }
}
