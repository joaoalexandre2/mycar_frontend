import { useState } from "react";
import { ClipboardList, Pencil, Plus } from "lucide-react";
import { Alert } from "../../components/ui/Alert";
import { Carregando } from "../../components/ui/Carregando";
import { ErroDeLista } from "../../components/ui/ErroDeLista";
import { Modal } from "../../components/ui/Modal";
import { StatusChip } from "../../components/ui/StatusChip";
import { useCarregarLista } from "../../hooks/useCarregarLista";
import { refrigeracaoService } from "../../services/refrigeracao";
import { formatarData, formatarMoeda } from "../../utils/formatters";
import type { Corretiva, EquipamentoDetalhe, EquipamentoResumo, ItemDeEstoque, Revisao } from "../../types/refrigeracao";
import { CorretivaModal } from "./CorretivaModal";
import { ItemDeEstoqueModal } from "./ItemDeEstoqueModal";
import { RevisaoModal } from "./RevisaoModal";

interface Props {
  equipamento: EquipamentoResumo;
  /** Administrador e gestor registram e corrigem; os demais só consultam. */
  gerencia: boolean;
  onClose: () => void;
}

const BOTAO_DE_EDICAO =
  "inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-gray-500 hover:bg-gray-100 max-md:h-11 max-md:w-11";

function BotaoDeAdicionar({ onClick, children }: { onClick: () => void; children: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex h-9 items-center gap-1.5 rounded-lg border border-gray-200 px-3 text-xs font-semibold text-gray-700 hover:bg-gray-50"
    >
      <Plus size={14} aria-hidden="true" /> {children}
    </button>
  );
}

/**
 * A ficha do equipamento, como a planilha de controle: motorista atual, revisões feitas,
 * manutenções corretivas (feitas e pendentes) e o inventário de reposição.
 */
export function FichaDoEquipamentoModal({ equipamento, gerencia, onClose }: Props) {
  const [ficha, setFicha] = useState<EquipamentoDetalhe | null>(null);
  const [corretiva, setCorretiva] = useState<Corretiva | "nova" | null>(null);
  const [item, setItem] = useState<ItemDeEstoque | "novo" | null>(null);
  const [revisao, setRevisao] = useState<Revisao | null>(null);

  const { carregando, erro, recarregar } = useCarregarLista(`ficha:${equipamento.id}`, async (ativo) => {
    const dados = await refrigeracaoService.buscarEquipamento(equipamento.id);

    if (ativo()) setFicha(dados);
  });

  const nome = equipamento.identificacao ?? equipamento.numeroSerie ?? `Equipamento #${equipamento.id}`;

  function aoSalvar() {
    setCorretiva(null);
    setItem(null);
    setRevisao(null);
    recarregar();
  }

  return (
    <Modal
      titulo={nome}
      subtitulo="Ficha do equipamento"
      icone={<ClipboardList size={16} />}
      larguraMax="max-w-3xl"
      onClose={onClose}
    >
      <div className="space-y-6 px-6 py-5">
        {erro ? (
          <ErroDeLista mensagem={erro} aoTentarDeNovo={recarregar} />
        ) : carregando || !ficha ? (
          <Carregando texto="Carregando a ficha..." />
        ) : (
          <>
            <dl className="grid gap-3 text-sm sm:grid-cols-3">
              <div>
                <dt className="text-xs text-gray-500">Motorista atual</dt>
                <dd className="font-medium text-gray-900">{ficha.motorista ?? "—"}</dd>
              </div>
              <div>
                <dt className="text-xs text-gray-500">Horímetro</dt>
                <dd className="font-medium text-gray-900">{ficha.horimetro !== null ? `${ficha.horimetro} h` : "—"}</dd>
              </div>
              <div>
                <dt className="text-xs text-gray-500">Veículo</dt>
                <dd className="font-medium text-gray-900">{ficha.veiculo?.nome ?? "Estoque"}</dd>
              </div>
            </dl>

            <section aria-label="Revisões feitas" className="space-y-2">
              <h3 className="text-sm font-semibold text-gray-900">Revisões feitas</h3>
              {ficha.revisoes.length === 0 ? (
                <p className="text-xs text-gray-500">Nenhuma revisão registrada ainda.</p>
              ) : (
                <ul className="divide-y divide-gray-100 rounded-xl border border-gray-200">
                  {ficha.revisoes.map((r) => (
                    <li key={r.id} className="flex items-start gap-3 px-4 py-2.5 text-sm">
                      <div className="min-w-0 flex-1">
                        <p className="font-medium text-gray-900">
                          {r.plano ?? "Revisão"} · {formatarData(r.realizadoEm)}
                        </p>
                        <p className="text-xs text-gray-500">
                          {[r.horimetro !== null ? `${r.horimetro} h` : null, r.oficina, r.custo !== null ? formatarMoeda(r.custo) : null]
                            .filter(Boolean)
                            .join(" · ") || "Sem horímetro nem oficina"}
                        </p>
                        {r.observacoes && <p className="mt-0.5 text-xs text-gray-500">{r.observacoes}</p>}
                      </div>
                      {gerencia && (
                        <button type="button" onClick={() => setRevisao(r)} aria-label={`Corrigir revisão de ${formatarData(r.realizadoEm)}`} className={BOTAO_DE_EDICAO}>
                          <Pencil size={14} aria-hidden="true" />
                        </button>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section aria-label="Manutenções corretivas" className="space-y-2">
              <div className="flex items-center gap-3">
                <h3 className="text-sm font-semibold text-gray-900">Manutenções corretivas</h3>
                {gerencia && <div className="ml-auto"><BotaoDeAdicionar onClick={() => setCorretiva("nova")}>Nova corretiva</BotaoDeAdicionar></div>}
              </div>
              {ficha.corretivas.length === 0 ? (
                <p className="text-xs text-gray-500">Nenhuma manutenção corretiva registrada.</p>
              ) : (
                <ul className="divide-y divide-gray-100 rounded-xl border border-gray-200">
                  {ficha.corretivas.map((c) => (
                    <li key={c.id} className="flex items-start gap-3 px-4 py-2.5 text-sm">
                      <div className="min-w-0 flex-1">
                        <p className="font-medium text-gray-900">{c.descricao}</p>
                        <p className="text-xs text-gray-500">
                          {[
                            c.realizadoEm ? formatarData(c.realizadoEm) : null,
                            c.horimetro !== null ? `${c.horimetro} h` : null,
                            c.oficina,
                            c.custo !== null ? formatarMoeda(c.custo) : null,
                          ]
                            .filter(Boolean)
                            .join(" · ") || "Sem data nem oficina"}
                        </p>
                      </div>
                      <StatusChip tone={c.situacao === "pendente" ? "warning" : "success"}>
                        {c.situacao === "pendente" ? "Pendente" : "Feito"}
                      </StatusChip>
                      {gerencia && (
                        <button type="button" onClick={() => setCorretiva(c)} aria-label={`Editar corretiva: ${c.descricao}`} className={BOTAO_DE_EDICAO}>
                          <Pencil size={14} aria-hidden="true" />
                        </button>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section aria-label="Inventário" className="space-y-2">
              <div className="flex items-center gap-3">
                <h3 className="text-sm font-semibold text-gray-900">Inventário</h3>
                {gerencia && <div className="ml-auto"><BotaoDeAdicionar onClick={() => setItem("novo")}>Novo item</BotaoDeAdicionar></div>}
              </div>
              {ficha.estoque.length === 0 ? (
                <p className="text-xs text-gray-500">Nenhum item no inventário.</p>
              ) : (
                <ul className="divide-y divide-gray-100 rounded-xl border border-gray-200">
                  {ficha.estoque.map((i) => (
                    <li key={i.id} className="flex items-center gap-3 px-4 py-2.5 text-sm">
                      <span className="min-w-0 flex-1 font-medium text-gray-900">{i.nome}</span>
                      <span className="text-gray-700">
                        {i.quantidade.toLocaleString("pt-BR")}
                        {i.unidade ? ` ${i.unidade}` : ""}
                      </span>
                      {gerencia && (
                        <button type="button" onClick={() => setItem(i)} aria-label={`Editar item ${i.nome}`} className={BOTAO_DE_EDICAO}>
                          <Pencil size={14} aria-hidden="true" />
                        </button>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </section>

            {!gerencia && <Alert tone="info">Só administrador e gestor registram e corrigem a ficha.</Alert>}
          </>
        )}
      </div>

      {corretiva && (
        <CorretivaModal
          equipamentoId={equipamento.id}
          corretiva={corretiva === "nova" ? null : corretiva}
          onSalvo={aoSalvar}
          onClose={() => setCorretiva(null)}
        />
      )}
      {item && (
        <ItemDeEstoqueModal equipamentoId={equipamento.id} item={item === "novo" ? null : item} onSalvo={aoSalvar} onClose={() => setItem(null)} />
      )}
      {revisao && <RevisaoModal equipamentoId={equipamento.id} revisao={revisao} onSalvo={aoSalvar} onClose={() => setRevisao(null)} />}
    </Modal>
  );
}
