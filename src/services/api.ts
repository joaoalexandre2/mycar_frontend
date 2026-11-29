import axios, { isAxiosError } from "axios";
import { estaLogado, limparSessao } from "../utils/authStorage";
import { gravarAvisoDeSessaoExpirada } from "../utils/avisoDeSessao";
import { ErroDeUsuario } from "../utils/erros";

// Origem da API. VITE_API_URL tem prioridade. Sem ela, o build de produção usa a API
// publicada e o desenvolvimento usa a API local. Assim o build de produção não depende
// de um .env.production na máquina de quem gera o build.
const API_PADRAO = import.meta.env.PROD
  ? "https://api.mycar.joaokirst.com.br/api"
  : "http://localhost:8000/api";

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL ?? API_PADRAO,
  // A sessão vai no cookie HttpOnly: o navegador envia em cada chamada à API.
  withCredentials: true,
  headers: {
    "Content-Type": "application/json",
    Accept: "application/json",
  },
});

api.interceptors.request.use((config) => {
  // Envio de arquivos (FormData): sem o Content-Type fixo em JSON, o axios manda o
  // formulário de verdade e o navegador acrescenta o "boundary". Com ele, o FormData
  // seria convertido em JSON e os arquivos se perderiam.
  if (typeof FormData !== "undefined" && config.data instanceof FormData) {
    config.headers.delete("Content-Type");
  }

  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (isAxiosError(error) && error.response?.status === 401) {
      // Só é "sessão expirou" quando havia alguém logado e o 401 não veio do
      // próprio login (senha errada) nem do sair. Sem o aviso, quem estava no
      // meio de um registro caía no login sem entender o porquê.
      const rota = error.config?.url ?? "";
      const ehLoginOuSair = /^\/?(login|logout)(\/|$|\?)/.test(rota);

      if (estaLogado() && !ehLoginOuSair) {
        gravarAvisoDeSessaoExpirada();
      }

      limparSessao();

      if (window.location.pathname !== "/login") {
        window.location.href = "/login";
      }
    }

    return Promise.reject(error);
  },
);

export function mensagemErro(error: unknown) {
  // Erros do próprio app que já trazem a mensagem pronta (ex.: imagem ilegível).
  if (error instanceof ErroDeUsuario) {
    return error.message;
  }

  if (isAxiosError(error)) {
    const data = error.response?.data as
      | {
          message?: string;
          errors?: Record<string, string[] | string>;
        }
      | undefined;

    if (data?.errors) {
      return Object.values(data.errors)
        .flat()
        .join("\n");
    }

    if (data?.message) {
      return data.message;
    }

    if (error.code === "ERR_NETWORK") {
      return "Sem conexão. Os dados digitados continuam aqui. Tente de novo.";
    }
  }

  return "Não foi possível concluir a operação.";
}

export default api;
