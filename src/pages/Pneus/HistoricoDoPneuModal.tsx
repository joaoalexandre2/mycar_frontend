import { History } from "lucide-react";
import { Modal } from "../../components/ui/Modal";
import { StatusChip } from "../../components/ui/StatusChip";
import { TITULO_DE_SECAO } from "../../components/ui/escalaDeTitulos";
import { formatarData, formatarMoeda } from "../../utils/formatters";
import { DESTINOS_DO_PNEU, SITUACOES_DO_PNEU, STATUS_DO_SULCO, type PneuDetalhe } from "../../types/pneus";
import { ROTULO_DA_MOVIMENTACAO, TOM_DA_SITUACAO, TOM_DO_SULCO, dataHoraDaApi, textoDoSulco } from "./status";

function Dado({ rotulo, valor }: { rotulo: string; valor: string | number | null }) {
  return (
    <div>
      <dt className="text-xs font-semibold uppercase tracking-wide text-gray-500">{rotulo}</dt>
      <dd className="mt-0.5 text-gray-800">{valor === null || valor === "" ? "—" : valor}</dd>
    </div>
  );
}

/** Ficha do pneu: dados, o que já aconteceu com ele (montagens, rodízios...) e as medições. */
export function HistoricoDoPneuModal({ pneu, onClose }: { pneu: PneuDetalhe; onClose: () => void }) {
  return (
    <Modal
      titulo={`Pneu ${pneu.identificacao}`}
      subtitulo={[pneu.marca, pneu.modelo, pneu.medida].filter(Boolean).join(" · ") || undefined}
      icone={<History size={16} />}
      onClose={onClose}
      larguraMax="max-w-2xl"
    >
      <div className="space-y-6 px-6 py-5 text-sm">
        <div className="flex flex-wrap gap-2">
          <StatusChip tone={TOM_DA_SITUACAO[pneu.situacao]}>{SITUACOES_DO_PNEU[pneu.situacao]}</StatusChip>
          {pneu.statusDoSulco && <StatusChip tone={TOM_DO_SULCO[pneu.statusDoSulco]}>{STATUS_DO_SULCO[pneu.statusDoSulco]}</StatusChip>}
          {pneu.recapagens > 0 && <StatusChip>{pneu.recapagens === 1 ? "1 recapagem" : `${pneu.recapagens} recapagens`}</StatusChip>}
        </div>

        <dl className="grid gap-4 sm:grid-cols-2">
          <Dado rotulo="Veículo" valor={pneu.veiculo ? `${pneu.veiculo.nome}${pneu.posicao ? ` · posição ${pneu.posicao}` : ""}` : "Estoque"} />
          <Dado rotulo="Km rodados" valor={`${pneu.kmRodados.toLocaleString("pt-BR")} km`} />
          <Dado rotulo="Sulco atual" valor={textoDoSulco(pneu.sulcoMm)} />
          <Dado rotulo="Sulco inicial" valor={textoDoSulco(pneu.sulcoInicialMm)} />
          <Dado rotulo="Pressão" valor={pneu.pressaoPsi !== null ? `${pneu.pressaoPsi} psi` : null} />
          <Dado rotulo="Última medição" valor={pneu.medidoEm ? dataHoraDaApi(pneu.medidoEm) : null} />
          <Dado rotulo="DOT" valor={pneu.dot} />
          <Dado rotulo="Compra" valor={pneu.dataAquisicao ? `${formatarData(pneu.dataAquisicao)}${pneu.valorAquisicao !== null ? ` · ${formatarMoeda(pneu.valorAquisicao)}` : ""}` : pneu.valorAquisicao !== null ? formatarMoeda(pneu.valorAquisicao) : null} />
        </dl>

        {pneu.observacoes && <p className="whitespace-pre-line text-gray-700">{pneu.observacoes}</p>}

        <section aria-labelledby="pneu-movimentacoes">
          <h3 id="pneu-movimentacoes" className={TITULO_DE_SECAO}>Movimentações</h3>
          {pneu.movimentacoes.length === 0 ? (
            <p className="mt-2 text-xs text-gray-500">Este pneu ainda não foi montado nem movimentado.</p>
          ) : (
            <ul className="mt-2 divide-y divide-gray-100">
              {pneu.movimentacoes.map((m) => (
                <li key={m.id} className="py-2">
                  <p className="font-medium text-gray-900">
                    {ROTULO_DA_MOVIMENTACAO[m.tipo]}
                    {m.tipo === "montagem" && m.veiculo && ` em ${m.veiculo}, posição ${m.posicao ?? "—"}`}
                    {m.tipo === "rodizio" && ` de ${m.posicaoAnterior ?? "—"} para ${m.posicao ?? "—"}`}
                    {m.tipo === "desmontagem" && ` de ${m.posicao ?? "—"}${m.destino ? ` (${DESTINOS_DO_PNEU[m.destino].toLowerCase()})` : ""}`}
                  </p>
                  <p className="text-xs text-gray-500">
                    {dataHoraDaApi(m.realizadoEm)}
                    {m.kmVeiculo !== null && ` · ${m.kmVeiculo.toLocaleString("pt-BR")} km`}
                    {m.por && ` · ${m.por}`}
                  </p>
                  {m.observacoes && <p className="mt-0.5 text-xs text-gray-600">{m.observacoes}</p>}
                </li>
              ))}
            </ul>
          )}
        </section>

        <section aria-labelledby="pneu-medicoes">
          <h3 id="pneu-medicoes" className={TITULO_DE_SECAO}>Medições</h3>
          {pneu.medicoes.length === 0 ? (
            <p className="mt-2 text-xs text-gray-500">Nenhuma medição registrada.</p>
          ) : (
            <ul className="mt-2 divide-y divide-gray-100">
              {pneu.medicoes.map((m) => (
                <li key={m.id} className="py-2">
                  <p className="font-medium text-gray-900">
                    {[m.sulcoMm !== null ? `Sulco ${textoDoSulco(m.sulcoMm)}` : null, m.pressaoPsi !== null ? `${m.pressaoPsi} psi` : null]
                      .filter(Boolean)
                      .join(" · ")}
                  </p>
                  <p className="text-xs text-gray-500">
                    {dataHoraDaApi(m.medidoEm)}
                    {m.kmVeiculo !== null && ` · ${m.kmVeiculo.toLocaleString("pt-BR")} km`}
                    {m.por && ` · ${m.por}`}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </Modal>
  );
}
