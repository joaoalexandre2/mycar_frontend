import { useState } from "react";
import { TriangleAlert, Wrench } from "lucide-react";
import { Carregando } from "../../components/ui/Carregando";
import { classeDoCampoEmLinha } from "../../components/ui/Campo";
import { ErroDeLista } from "../../components/ui/ErroDeLista";
import { EstadoVazio } from "../../components/ui/EstadoVazio";
import { StatusChip, type StatusChipTone } from "../../components/ui/StatusChip";
import { useCarregarLista } from "../../hooks/useCarregarLista";
import { refrigeracaoService } from "../../services/refrigeracao";
import { formatarData } from "../../utils/formatters";
import {
  STATUS_DA_PREVENTIVA,
  type LinhaDePreventiva,
  type StatusDaPreventiva,
} from "../../types/refrigeracao";
import { ExecucaoModal } from "./ExecucaoModal";
import { textoDeDias, textoDeHoras } from "./leitura";

const TOM_DO_STATUS: Record<StatusDaPreventiva, StatusChipTone> = {
  vencida: "danger",
  vence_em_breve: "warning",
  em_dia: "success",
  sem_base: "neutral",
};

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

/** O que vence primeiro: uma linha por equipamento e plano, com o status calculado pela API. */
export function PainelPreventiva({ gerencia }: { gerencia: boolean }) {
  const [linhas, setLinhas] = useState<LinhaDePreventiva[]>([]);
  const [filtro, setFiltro] = useState<StatusDaPreventiva | "">("");
  const [registrando, setRegistrando] = useState<LinhaDePreventiva | null>(null);

  const { carregando, erro, recarregar } = useCarregarLista("preventivas", async (ativo) => {
    const dados = await refrigeracaoService.listarPreventivas();

    if (ativo()) setLinhas(dados);
  });

  const contagem = (status: StatusDaPreventiva) => linhas.filter((l) => l.status === status).length;
  const visiveis = filtro ? linhas.filter((l) => l.status === filtro) : linhas;
  const algumHorimetroAntigo = linhas.some((l) => l.horimetroDesatualizado);

  if (erro) return <ErroDeLista mensagem={erro} aoTentarDeNovo={recarregar} />;
  if (carregando && linhas.length === 0) return <Carregando texto="Carregando as preventivas..." className="p-5" />;

  return (
    <div className="space-y-5">
      <section aria-label="Resumo das preventivas" className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Indicador titulo="Vencidas" valor={contagem("vencida")} tom="danger" />
        <Indicador titulo="Vencem em breve" valor={contagem("vence_em_breve")} tom="warning" />
        <Indicador titulo="Em dia" valor={contagem("em_dia")} tom="success" />
        <Indicador titulo="Sem base" valor={contagem("sem_base")} tom="neutral" />
      </section>

      {contagem("sem_base") > 0 && (
        <p className="text-xs text-gray-500">
          “Sem base” é o equipamento sem data de instalação ou aquisição e sem nenhuma revisão registrada. Informe a data
          de instalação no cadastro (ou registre a última revisão) para o vencimento começar a contar.
        </p>
      )}

      {algumHorimetroAntigo && (
        <p role="note" className="flex items-start gap-2 text-xs text-(--tom-warning-texto)">
          <TriangleAlert size={14} aria-hidden="true" className="mt-0.5 shrink-0" />
          Alguns equipamentos estão sem horímetro atualizado há mais de 30 dias: o vencimento por horas pode estar
          atrasado de verdade.
        </p>
      )}

      <div className="flex flex-wrap items-end gap-3">
        <label className="text-xs text-gray-700">
          Situação
          <select
            aria-label="Filtrar por situação da preventiva"
            value={filtro}
            onChange={(e) => setFiltro(e.target.value as StatusDaPreventiva | "")}
            className={`${classeDoCampoEmLinha} mt-1 block w-52`}
          >
            <option value="">Todas</option>
            {Object.entries(STATUS_DA_PREVENTIVA).map(([valor, texto]) => (
              <option key={valor} value={valor}>{texto}</option>
            ))}
          </select>
        </label>
      </div>

      <section aria-label="Preventivas" className="overflow-x-auto rounded-xl border border-gray-200 bg-white">
        <table className="tabela-cartoes w-full text-left text-sm">
          <thead className="bg-gray-50 text-xs text-gray-500">
            <tr>
              <th className="px-5 py-2 font-medium">Equipamento</th>
              <th className="px-3 py-2 font-medium">Plano</th>
              <th className="px-3 py-2 font-medium">Situação</th>
              <th className="px-3 py-2 font-medium">Próximo vencimento</th>
              <th className="px-3 py-2 font-medium">Próximas horas</th>
              <th className="px-5 py-2 text-right font-medium"><span className="sr-only">Ações</span></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {visiveis.map((l) => (
              <tr key={`${l.equipamentoId}-${l.planoId}`}>
                <td data-label="Equipamento" className="px-5 py-2 font-medium text-gray-900">
                  {l.identificacao ?? `Equipamento #${l.equipamentoId}`}
                </td>
                <td data-label="Plano" className="px-3 py-2">{l.plano}</td>
                <td data-label="Situação" className="px-3 py-2">
                  <StatusChip tone={TOM_DO_STATUS[l.status]}>{STATUS_DA_PREVENTIVA[l.status]}</StatusChip>
                </td>
                <td data-label="Próximo vencimento" className="px-3 py-2">
                  {l.proximoData ? (
                    <>
                      {formatarData(l.proximoData)}
                      {l.diasRestantes !== null && <span className="block text-xs text-gray-500">{textoDeDias(l.diasRestantes)}</span>}
                    </>
                  ) : (
                    "—"
                  )}
                </td>
                <td data-label="Próximas horas" className="px-3 py-2">
                  {l.proximasHoras !== null ? (
                    <>
                      {l.proximasHoras} h
                      {l.horasRestantes !== null && <span className="block text-xs text-gray-500">{textoDeHoras(l.horasRestantes)}</span>}
                    </>
                  ) : (
                    "—"
                  )}
                  {l.horimetroDesatualizado && <span className="block text-xs text-(--tom-warning-texto)">Horímetro desatualizado</span>}
                </td>
                <td className="px-5 py-2 text-right">
                  {gerencia && (
                    <button
                      type="button"
                      onClick={() => setRegistrando(l)}
                      aria-label={`Registrar revisão: ${l.identificacao ?? `equipamento ${l.equipamentoId}`}, ${l.plano}`}
                      className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-gray-200 px-3 text-xs font-semibold text-gray-700 hover:bg-gray-50 max-md:h-11"
                    >
                      <Wrench size={13} aria-hidden="true" /> Registrar revisão
                    </button>
                  )}
                </td>
              </tr>
            ))}
            {visiveis.length === 0 && (
              <tr>
                <td colSpan={6} className="p-0">
                  <EstadoVazio
                    variante="linha"
                    titulo={linhas.length === 0 ? "Nenhuma preventiva para acompanhar ainda." : "Nenhuma preventiva com essa situação."}
                    descricao={linhas.length === 0 ? "Cadastre um plano e um equipamento: os vencimentos aparecem aqui." : undefined}
                  />
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </section>

      {registrando && (
        <ExecucaoModal
          linha={registrando}
          onRegistrada={() => {
            setRegistrando(null);
            recarregar();
          }}
          onClose={() => setRegistrando(null)}
        />
      )}
    </div>
  );
}
