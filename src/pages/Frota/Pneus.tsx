import { useState } from "react";
import { Disc3, History, Pencil, Plus, RefreshCw, Ruler, RotateCcw, Unplug } from "lucide-react";
import { Alert } from "../../components/ui/Alert";
import { Carregando } from "../../components/ui/Carregando";
import { classeDoCampoEmLinha } from "../../components/ui/Campo";
import { ErroDeLista } from "../../components/ui/ErroDeLista";
import { EstadoVazio } from "../../components/ui/EstadoVazio";
import { StatusChip, type StatusChipTone } from "../../components/ui/StatusChip";
import { useCarregarLista } from "../../hooks/useCarregarLista";
import { useUsuarioDaFrota } from "../../hooks/usePodeNaFrota";
import { mensagemErro } from "../../services/api";
import { contaService } from "../../services/conta/veiculos";
import { pneusService } from "../../services/pneus";
import { ehAdministradorOuGestor } from "../../utils/permissoes";
import { SITUACOES_DO_PNEU, STATUS_DO_SULCO, type PneuDetalhe, type PneuResumo, type SituacaoDoPneu } from "../../types/pneus";
import type { VeiculoConta } from "../../types/conta";
import { DesmontarModal } from "../Pneus/DesmontarModal";
import { HistoricoDoPneuModal } from "../Pneus/HistoricoDoPneuModal";
import { MedicaoModal } from "../Pneus/MedicaoModal";
import { MontarModal } from "../Pneus/MontarModal";
import { PneuModal } from "../Pneus/PneuModal";
import { RetornoDaRecapagemModal } from "../Pneus/RetornoDaRecapagemModal";
import { RodizioModal } from "../Pneus/RodizioModal";
import { TOM_DA_SITUACAO, TOM_DO_SULCO, textoDoSulco } from "../Pneus/status";

type Acao = "montar" | "rodizio" | "desmontar" | "retorno" | "medir";

const botaoDeIcone =
  "inline-flex h-8 w-8 items-center justify-center rounded-lg text-gray-500 hover:bg-gray-100 max-md:h-11 max-md:w-11";

function Indicador({ titulo, valor, tom }: { titulo: string; valor: number; tom: StatusChipTone }) {
  return (
    <div className="rounded-xl border border-gray-200 bg-white p-4">
      <p className="text-xs text-gray-500">{titulo}</p>
      <p className="mt-1 flex items-center gap-2 text-lg font-bold text-gray-900">
        {valor}
        {valor > 0 && tom !== "neutral" && <StatusChip tone={tom}>{tom === "danger" ? "Atenção" : "Acompanhar"}</StatusChip>}
      </p>
    </div>
  );
}

/**
 * Pneus da frota: onde cada um está, como está o sulco e o que já passou por ele.
 * Toda a frota consulta; cadastrar, montar, rodar, desmontar e medir é da gestão (a API também barra).
 */
export function Pneus() {
  const gerencia = ehAdministradorOuGestor(useUsuarioDaFrota());
  const [pneus, setPneus] = useState<PneuResumo[]>([]);
  const [veiculos, setVeiculos] = useState<VeiculoConta[]>([]);
  const [avisoDeVeiculos, setAvisoDeVeiculos] = useState(false);
  const [situacao, setSituacao] = useState<SituacaoDoPneu | "">("");
  const [veiculoId, setVeiculoId] = useState("");
  const [erroAoAbrir, setErroAoAbrir] = useState<string | null>(null);
  const [novo, setNovo] = useState(false);
  const [editando, setEditando] = useState<PneuDetalhe | null>(null);
  const [historico, setHistorico] = useState<PneuDetalhe | null>(null);
  const [acao, setAcao] = useState<{ tipo: Acao; pneu: PneuResumo } | null>(null);

  const { carregando, erro, recarregar } = useCarregarLista(`pneus:${situacao}:${veiculoId}`, async (ativo) => {
    const dados = await pneusService.listar({
      situacao: situacao || undefined,
      veiculoId: veiculoId ? Number(veiculoId) : undefined,
    });

    if (ativo()) setPneus(dados);

    // Os veículos servem ao filtro e à montagem: se falharem, a lista continua útil e o aviso diz o que ficou de fora.
    try {
      const pagina = await contaService.listarVeiculos({});

      if (ativo()) {
        setVeiculos(pagina.dados);
        setAvisoDeVeiculos(false);
      }
    } catch {
      if (ativo()) setAvisoDeVeiculos(true);
    }
  });

  const emCirculacao = pneus.filter((p) => p.situacao !== "sucateado");
  const contar = (f: (p: PneuResumo) => boolean) => emCirculacao.filter(f).length;

  async function abrir(pneu: PneuResumo, destino: "editar" | "historico") {
    setErroAoAbrir(null);

    try {
      const detalhe = await pneusService.buscar(pneu.id);

      if (destino === "editar") setEditando(detalhe);
      else setHistorico(detalhe);
    } catch (error) {
      setErroAoAbrir(mensagemErro(error));
    }
  }

  function aoConcluir() {
    setNovo(false);
    setEditando(null);
    setAcao(null);
    recarregar();
  }

  if (erro) return <div className="p-4 sm:p-8"><ErroDeLista mensagem={erro} aoTentarDeNovo={recarregar} /></div>;

  return (
    <div className="space-y-6 p-4 sm:p-8">
      <section aria-label="Resumo dos pneus" className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Indicador titulo="Para trocar já (sulco crítico)" valor={contar((p) => p.statusDoSulco === "critico")} tom="danger" />
        <Indicador titulo="Sulco baixo" valor={contar((p) => p.statusDoSulco === "atencao")} tom="warning" />
        <Indicador titulo="Sem medição" valor={contar((p) => p.statusDoSulco === "sem_medicao")} tom="neutral" />
        <Indicador titulo="Na recapagem" valor={contar((p) => p.situacao === "recapagem")} tom="neutral" />
      </section>

      <div className="flex flex-wrap items-end gap-3">
        <label className="text-xs text-gray-700">
          Situação
          <select
            aria-label="Filtrar pneus por situação"
            value={situacao}
            onChange={(e) => setSituacao(e.target.value as SituacaoDoPneu | "")}
            className={`${classeDoCampoEmLinha} mt-1 block w-44`}
          >
            <option value="">Todas</option>
            {Object.entries(SITUACOES_DO_PNEU).map(([valor, texto]) => (
              <option key={valor} value={valor}>{texto}</option>
            ))}
          </select>
        </label>
        <label className="text-xs text-gray-700">
          Veículo
          <select
            aria-label="Filtrar pneus por veículo"
            value={veiculoId}
            onChange={(e) => setVeiculoId(e.target.value)}
            className={`${classeDoCampoEmLinha} mt-1 block w-48`}
          >
            <option value="">Todos</option>
            {veiculos.map((v) => (
              <option key={v.id} value={v.id}>{v.placa}</option>
            ))}
          </select>
        </label>
        {gerencia && (
          <button
            type="button"
            onClick={() => setNovo(true)}
            className="ml-auto flex h-10 items-center gap-2 rounded-lg bg-blue-600 px-4 text-xs font-semibold text-white hover:bg-blue-700"
          >
            <Plus size={15} aria-hidden="true" /> Novo pneu
          </button>
        )}
      </div>

      {erroAoAbrir && <Alert tone="danger">{erroAoAbrir}</Alert>}
      {avisoDeVeiculos && (
        <Alert tone="warning" action={{ label: "Tentar de novo", onClick: recarregar }}>
          Não foi possível carregar os veículos. Os pneus continuam aqui, mas o filtro por veículo e a montagem ficam sem a
          lista até carregar.
        </Alert>
      )}

      {carregando && pneus.length === 0 ? (
        <Carregando texto="Carregando os pneus..." />
      ) : (
        <section aria-label="Pneus" className="overflow-x-auto rounded-xl border border-gray-200 bg-white">
          <table className="tabela-cartoes w-full text-left text-sm">
            <thead className="bg-gray-50 text-xs text-gray-500">
              <tr>
                <th className="px-5 py-2 font-medium">Pneu</th>
                <th className="px-3 py-2 font-medium">Situação</th>
                <th className="px-3 py-2 font-medium">Veículo e posição</th>
                <th className="px-3 py-2 font-medium">Sulco</th>
                <th className="px-3 py-2 text-right font-medium">Km rodados</th>
                <th className="px-5 py-2 text-right font-medium"><span className="sr-only">Ações</span></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {pneus.map((p) => (
                <tr key={p.id}>
                  <td data-label="Pneu" className="px-5 py-2 font-medium text-gray-900">
                    {p.identificacao}
                    <span className="block text-xs font-normal text-gray-500">
                      {[p.marca, p.medida].filter(Boolean).join(" · ") || "Sem marca ou medida"}
                      {p.recapagens > 0 && ` · ${p.recapagens}ª recapagem`}
                    </span>
                  </td>
                  <td data-label="Situação" className="px-3 py-2">
                    <StatusChip tone={TOM_DA_SITUACAO[p.situacao]}>{SITUACOES_DO_PNEU[p.situacao]}</StatusChip>
                  </td>
                  <td data-label="Veículo e posição" className="px-3 py-2">
                    {p.veiculo ? `${p.veiculo.placa} · ${p.posicao ?? "—"}` : "—"}
                  </td>
                  <td data-label="Sulco" className="px-3 py-2">
                    {textoDoSulco(p.sulcoMm)}
                    {p.statusDoSulco && p.statusDoSulco !== "ok" && (
                      <span className="ml-2 align-middle">
                        <StatusChip tone={TOM_DO_SULCO[p.statusDoSulco]}>{STATUS_DO_SULCO[p.statusDoSulco]}</StatusChip>
                      </span>
                    )}
                  </td>
                  <td data-label="Km rodados" className="px-3 py-2 text-right">{p.kmRodados.toLocaleString("pt-BR")}</td>
                  <td className="px-5 py-2 text-right">
                    <div className="flex flex-wrap justify-end gap-1">
                      <button type="button" onClick={() => void abrir(p, "historico")} aria-label={`Ver histórico do pneu ${p.identificacao}`} className={botaoDeIcone}>
                        <History size={14} aria-hidden="true" />
                      </button>
                      {gerencia && p.situacao !== "sucateado" && (
                        <>
                          <button type="button" onClick={() => setAcao({ tipo: "medir", pneu: p })} aria-label={`Registrar medição do pneu ${p.identificacao}`} className={botaoDeIcone}>
                            <Ruler size={14} aria-hidden="true" />
                          </button>
                          {p.situacao === "estoque" && (
                            <button type="button" onClick={() => setAcao({ tipo: "montar", pneu: p })} aria-label={`Montar o pneu ${p.identificacao}`} className={botaoDeIcone}>
                              <Disc3 size={14} aria-hidden="true" />
                            </button>
                          )}
                          {p.situacao === "em_uso" && (
                            <>
                              <button type="button" onClick={() => setAcao({ tipo: "rodizio", pneu: p })} aria-label={`Fazer rodízio do pneu ${p.identificacao}`} className={botaoDeIcone}>
                                <RefreshCw size={14} aria-hidden="true" />
                              </button>
                              <button type="button" onClick={() => setAcao({ tipo: "desmontar", pneu: p })} aria-label={`Desmontar o pneu ${p.identificacao}`} className={botaoDeIcone}>
                                <Unplug size={14} aria-hidden="true" />
                              </button>
                            </>
                          )}
                          {p.situacao === "recapagem" && (
                            <button type="button" onClick={() => setAcao({ tipo: "retorno", pneu: p })} aria-label={`Registrar a volta da recapagem do pneu ${p.identificacao}`} className={botaoDeIcone}>
                              <RotateCcw size={14} aria-hidden="true" />
                            </button>
                          )}
                        </>
                      )}
                      {gerencia && (
                        <button type="button" onClick={() => void abrir(p, "editar")} aria-label={`Editar o pneu ${p.identificacao}`} className={botaoDeIcone}>
                          <Pencil size={14} aria-hidden="true" />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
              {pneus.length === 0 && (
                <tr>
                  <td colSpan={6} className="p-0">
                    <EstadoVazio
                      variante="linha"
                      titulo={situacao || veiculoId ? "Nenhum pneu com esse filtro." : "Nenhum pneu cadastrado."}
                      descricao={!situacao && !veiculoId && gerencia ? "Cadastre os pneus (com o número de fogo) e monte nos veículos para acompanhar sulco e recapagens." : undefined}
                    />
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </section>
      )}

      {(novo || editando) && (
        <PneuModal
          pneu={editando}
          onSalvo={aoConcluir}
          onClose={() => {
            setNovo(false);
            setEditando(null);
          }}
        />
      )}
      {historico && <HistoricoDoPneuModal pneu={historico} onClose={() => setHistorico(null)} />}
      {acao?.tipo === "montar" && <MontarModal pneu={acao.pneu} veiculos={veiculos} onMontado={aoConcluir} onClose={() => setAcao(null)} />}
      {acao?.tipo === "rodizio" && <RodizioModal pneu={acao.pneu} onFeito={aoConcluir} onClose={() => setAcao(null)} />}
      {acao?.tipo === "desmontar" && <DesmontarModal pneu={acao.pneu} onFeito={aoConcluir} onClose={() => setAcao(null)} />}
      {acao?.tipo === "retorno" && <RetornoDaRecapagemModal pneu={acao.pneu} onFeito={aoConcluir} onClose={() => setAcao(null)} />}
      {acao?.tipo === "medir" && <MedicaoModal pneu={acao.pneu} onMedido={aoConcluir} onClose={() => setAcao(null)} />}
    </div>
  );
}
