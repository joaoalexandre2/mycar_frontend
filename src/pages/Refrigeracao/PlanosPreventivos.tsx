import { useState } from "react";
import { Pencil, Plus } from "lucide-react";
import { Carregando } from "../../components/ui/Carregando";
import { ErroDeLista } from "../../components/ui/ErroDeLista";
import { EstadoVazio } from "../../components/ui/EstadoVazio";
import { StatusChip } from "../../components/ui/StatusChip";
import { useCarregarLista } from "../../hooks/useCarregarLista";
import { refrigeracaoService } from "../../services/refrigeracao";
import type { ModeloDeRefrigeracao, PlanoPreventivo } from "../../types/refrigeracao";
import { PlanoModal } from "./PlanoModal";

/** "180 dias ou 1000 h": o que vencer primeiro. */
function descreverIntervalo(p: PlanoPreventivo): string {
  const partes = [
    p.intervaloDias !== null ? `${p.intervaloDias} dias` : null,
    p.intervaloHoras !== null ? `${p.intervaloHoras} h` : null,
  ].filter(Boolean);

  return partes.join(" ou ");
}

/** Planos de preventiva: o intervalo de cada revisão e a antecedência do aviso. */
export function PlanosPreventivos({ gerencia, modelos }: { gerencia: boolean; modelos: ModeloDeRefrigeracao[] }) {
  const [planos, setPlanos] = useState<PlanoPreventivo[]>([]);
  const [editando, setEditando] = useState<PlanoPreventivo | null>(null);
  const [novo, setNovo] = useState(false);

  const { carregando, erro, recarregar } = useCarregarLista("planos", async (ativo) => {
    const dados = await refrigeracaoService.listarPlanos();

    if (ativo()) setPlanos(dados);
  });

  if (erro) return <ErroDeLista mensagem={erro} aoTentarDeNovo={recarregar} />;
  if (carregando && planos.length === 0) return <Carregando texto="Carregando os planos..." />;

  return (
    <div className="space-y-5">
      {gerencia && (
        <div className="flex justify-end">
          <button
            type="button"
            onClick={() => setNovo(true)}
            className="flex h-10 items-center gap-2 rounded-lg bg-blue-600 px-4 text-xs font-semibold text-white hover:bg-blue-700"
          >
            <Plus size={15} aria-hidden="true" /> Novo plano
          </button>
        </div>
      )}

      <section aria-label="Planos de preventiva" className="overflow-x-auto rounded-xl border border-gray-200 bg-white">
        <table className="tabela-cartoes w-full text-left text-sm">
          <thead className="bg-gray-50 text-xs text-gray-500">
            <tr>
              <th className="px-5 py-2 font-medium">Plano</th>
              <th className="px-3 py-2 font-medium">Vale para</th>
              <th className="px-3 py-2 font-medium">A cada</th>
              <th className="px-3 py-2 font-medium">Avisa com</th>
              <th className="px-3 py-2 font-medium">Situação</th>
              <th className="px-5 py-2 text-right font-medium"><span className="sr-only">Ações</span></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {planos.map((p) => (
              <tr key={p.id}>
                <td data-label="Plano" className="px-5 py-2 font-medium text-gray-900">
                  {p.nome}
                  {p.descricao && <span className="block text-xs font-normal text-gray-500">{p.descricao}</span>}
                </td>
                <td data-label="Vale para" className="px-3 py-2">{p.modelo ?? "Todos os modelos"}</td>
                <td data-label="A cada" className="px-3 py-2">{descreverIntervalo(p)}</td>
                <td data-label="Avisa com" className="px-3 py-2">
                  {p.intervaloDias !== null && `${p.antecedenciaDias} dias`}
                  {p.intervaloDias !== null && p.intervaloHoras !== null && " · "}
                  {p.intervaloHoras !== null && `${p.antecedenciaHoras} h`}
                </td>
                <td data-label="Situação" className="px-3 py-2">
                  <StatusChip tone={p.ativo ? "success" : "neutral"}>{p.ativo ? "Ativo" : "Desativado"}</StatusChip>
                </td>
                <td className="px-5 py-2 text-right">
                  {gerencia && (
                    <button
                      type="button"
                      onClick={() => setEditando(p)}
                      aria-label={`Editar plano ${p.nome}`}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-gray-500 hover:bg-gray-100 max-md:h-11 max-md:w-11"
                    >
                      <Pencil size={14} aria-hidden="true" />
                    </button>
                  )}
                </td>
              </tr>
            ))}
            {planos.length === 0 && (
              <tr>
                <td colSpan={6} className="p-0">
                  <EstadoVazio
                    variante="linha"
                    titulo="Nenhum plano de preventiva ainda."
                    descricao={gerencia ? "Crie um plano (por exemplo, revisão completa a cada 6 meses ou 1.000 h) para acompanhar os vencimentos." : undefined}
                  />
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </section>

      {(novo || editando) && (
        <PlanoModal
          plano={editando}
          modelos={modelos}
          onSalvo={() => {
            setNovo(false);
            setEditando(null);
            recarregar();
          }}
          onClose={() => {
            setNovo(false);
            setEditando(null);
          }}
        />
      )}
    </div>
  );
}
