import { useState, type FormEvent } from "react";
import { Pencil } from "lucide-react";
import { Alert } from "../../components/ui/Alert";
import { CampoDeTexto, CampoSelect, classeDoRotulo } from "../../components/ui/Campo";
import { EstadoVazio } from "../../components/ui/EstadoVazio";
import { TITULO_DE_SECAO } from "../../components/ui/escalaDeTitulos";
import { useEnvio } from "../../hooks/useEnvio";
import { mensagemErro } from "../../services/api";
import { refrigeracaoService } from "../../services/refrigeracao";
import type { Fabricante, ModeloDeRefrigeracao } from "../../types/refrigeracao";

interface Props {
  gerencia: boolean;
  fabricantes: Fabricante[];
  modelos: ModeloDeRefrigeracao[];
  /** Depois de gravar, quem carregou as listas recarrega. */
  onMudou: () => void;
}

const botaoPrimario = "h-10 rounded-lg bg-blue-600 px-4 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-50";
const botaoSecundario = "h-10 rounded-lg border border-gray-200 px-4 text-xs font-semibold text-gray-600 hover:bg-gray-50";
const botaoDeLapis = "inline-flex h-8 w-8 items-center justify-center rounded-lg text-gray-500 hover:bg-gray-100 max-md:h-11 max-md:w-11";

/** Fabricantes e modelos: o catálogo que os equipamentos e os planos usam. */
export function CadastrosDeRefrigeracao({ gerencia, fabricantes, modelos, onMudou }: Props) {
  const { enviando, enviar } = useEnvio();
  const [erro, setErro] = useState<string | null>(null);

  const [fabricanteEmEdicao, setFabricanteEmEdicao] = useState<Fabricante | null>(null);
  const [nomeDoFabricante, setNomeDoFabricante] = useState("");

  const [modeloEmEdicao, setModeloEmEdicao] = useState<ModeloDeRefrigeracao | null>(null);
  const [fabricanteDoModelo, setFabricanteDoModelo] = useState("");
  const [nomeDoModelo, setNomeDoModelo] = useState("");

  async function salvarFabricante(evento: FormEvent) {
    evento.preventDefault();
    setErro(null);

    const nome = nomeDoFabricante.trim();

    if (!nome) {
      setErro("Informe o nome do fabricante.");
      return;
    }

    await enviar(async () => {
      try {
        if (fabricanteEmEdicao) {
          await refrigeracaoService.atualizarFabricante(fabricanteEmEdicao.id, nome);
        } else {
          await refrigeracaoService.criarFabricante(nome);
        }

        setFabricanteEmEdicao(null);
        setNomeDoFabricante("");
        onMudou();
      } catch (error) {
        setErro(mensagemErro(error));
      }
    });
  }

  async function salvarModelo(evento: FormEvent) {
    evento.preventDefault();
    setErro(null);

    const nome = nomeDoModelo.trim();

    if (!fabricanteDoModelo || !nome) {
      setErro("Escolha o fabricante e informe o nome do modelo.");
      return;
    }

    await enviar(async () => {
      try {
        if (modeloEmEdicao) {
          await refrigeracaoService.atualizarModelo(modeloEmEdicao.id, Number(fabricanteDoModelo), nome);
        } else {
          await refrigeracaoService.criarModelo(Number(fabricanteDoModelo), nome);
        }

        setModeloEmEdicao(null);
        setNomeDoModelo("");
        onMudou();
      } catch (error) {
        setErro(mensagemErro(error));
      }
    });
  }

  return (
    <div className="space-y-6">
      {erro && <Alert tone="danger">{erro}</Alert>}

      <section aria-labelledby="refrig-fabricantes" className="rounded-xl border border-gray-200 bg-white p-5">
        <h2 id="refrig-fabricantes" className={TITULO_DE_SECAO}>Fabricantes</h2>

        {gerencia && (
          <form onSubmit={(e) => void salvarFabricante(e)} noValidate className="mt-3 flex flex-wrap items-end gap-3">
            <div className="min-w-56 flex-1">
              <label htmlFor="fabricante-nome" className={classeDoRotulo}>
                {fabricanteEmEdicao ? "Renomear fabricante" : "Novo fabricante"}
              </label>
              <CampoDeTexto id="fabricante-nome" maxLength={80} value={nomeDoFabricante} onChange={(e) => setNomeDoFabricante(e.target.value)} />
            </div>
            <button type="submit" disabled={enviando} className={botaoPrimario}>
              {fabricanteEmEdicao ? "Salvar" : "Adicionar"}
            </button>
            {fabricanteEmEdicao && (
              <button
                type="button"
                className={botaoSecundario}
                onClick={() => {
                  setFabricanteEmEdicao(null);
                  setNomeDoFabricante("");
                }}
              >
                Cancelar
              </button>
            )}
          </form>
        )}

        <ul className="mt-4 divide-y divide-gray-100 text-sm">
          {fabricantes.map((f) => (
            <li key={f.id} className="flex items-center justify-between py-2">
              <span>{f.nome}</span>
              {gerencia && (
                <button
                  type="button"
                  aria-label={`Renomear fabricante ${f.nome}`}
                  className={botaoDeLapis}
                  onClick={() => {
                    setFabricanteEmEdicao(f);
                    setNomeDoFabricante(f.nome);
                  }}
                >
                  <Pencil size={14} aria-hidden="true" />
                </button>
              )}
            </li>
          ))}
        </ul>
        {fabricantes.length === 0 && <EstadoVazio variante="linha" titulo="Nenhum fabricante cadastrado." />}
      </section>

      <section aria-labelledby="refrig-modelos" className="rounded-xl border border-gray-200 bg-white p-5">
        <h2 id="refrig-modelos" className={TITULO_DE_SECAO}>Modelos</h2>

        {gerencia && (
          <form onSubmit={(e) => void salvarModelo(e)} noValidate className="mt-3 flex flex-wrap items-end gap-3">
            <div className="min-w-48">
              <label htmlFor="modelo-fabricante" className={classeDoRotulo}>Fabricante</label>
              <CampoSelect id="modelo-fabricante" value={fabricanteDoModelo} onChange={(e) => setFabricanteDoModelo(e.target.value)}>
                <option value="">Escolha...</option>
                {fabricantes.map((f) => (
                  <option key={f.id} value={f.id}>{f.nome}</option>
                ))}
              </CampoSelect>
            </div>
            <div className="min-w-56 flex-1">
              <label htmlFor="modelo-nome" className={classeDoRotulo}>
                {modeloEmEdicao ? "Renomear modelo" : "Novo modelo"}
              </label>
              <CampoDeTexto id="modelo-nome" maxLength={80} value={nomeDoModelo} onChange={(e) => setNomeDoModelo(e.target.value)} />
            </div>
            <button type="submit" disabled={enviando} className={botaoPrimario}>
              {modeloEmEdicao ? "Salvar" : "Adicionar"}
            </button>
            {modeloEmEdicao && (
              <button
                type="button"
                className={botaoSecundario}
                onClick={() => {
                  setModeloEmEdicao(null);
                  setNomeDoModelo("");
                  setFabricanteDoModelo("");
                }}
              >
                Cancelar
              </button>
            )}
          </form>
        )}

        <ul className="mt-4 divide-y divide-gray-100 text-sm">
          {modelos.map((m) => (
            <li key={m.id} className="flex items-center justify-between py-2">
              <span>
                {m.nome} <span className="text-xs text-gray-500">· {m.fabricante ?? "sem fabricante"}</span>
              </span>
              {gerencia && (
                <button
                  type="button"
                  aria-label={`Editar modelo ${m.nome}`}
                  className={botaoDeLapis}
                  onClick={() => {
                    setModeloEmEdicao(m);
                    setNomeDoModelo(m.nome);
                    setFabricanteDoModelo(String(m.fabricanteId));
                  }}
                >
                  <Pencil size={14} aria-hidden="true" />
                </button>
              )}
            </li>
          ))}
        </ul>
        {modelos.length === 0 && <EstadoVazio variante="linha" titulo="Nenhum modelo cadastrado." />}
      </section>
    </div>
  );
}
