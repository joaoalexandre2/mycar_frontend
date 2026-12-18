import { useState } from "react";
import { ArrowRightLeft, ClipboardList, Pencil, Plus } from "lucide-react";
import { Alert } from "../../components/ui/Alert";
import { Carregando } from "../../components/ui/Carregando";
import { classeDoCampoEmLinha } from "../../components/ui/Campo";
import { ErroDeLista } from "../../components/ui/ErroDeLista";
import { EstadoVazio } from "../../components/ui/EstadoVazio";
import { StatusChip, type StatusChipTone } from "../../components/ui/StatusChip";
import { useCarregarLista } from "../../hooks/useCarregarLista";
import { mensagemErro } from "../../services/api";
import { contaService } from "../../services/conta/veiculos";
import { refrigeracaoService } from "../../services/refrigeracao";
import {
  SITUACOES_DO_EQUIPAMENTO,
  type EquipamentoDetalhe,
  type EquipamentoResumo,
  type ModeloDeRefrigeracao,
  type SituacaoDoEquipamento,
} from "../../types/refrigeracao";
import type { VeiculoConta } from "../../types/conta";
import { EquipamentoModal } from "./EquipamentoModal";
import { FichaDoEquipamentoModal } from "./FichaDoEquipamentoModal";
import { TransferirModal } from "./TransferirModal";

const TOM_DA_SITUACAO: Record<SituacaoDoEquipamento, StatusChipTone> = {
  disponivel: "success",
  em_operacao: "info",
  em_manutencao: "warning",
  indisponivel: "danger",
  em_estoque: "neutral",
  desativado: "neutral",
};

/** Equipamentos de refrigeração da conta, com o veículo em que cada um está. */
export function ListaDeEquipamentos({ gerencia, modelos }: { gerencia: boolean; modelos: ModeloDeRefrigeracao[] }) {
  const [equipamentos, setEquipamentos] = useState<EquipamentoResumo[]>([]);
  const [veiculos, setVeiculos] = useState<VeiculoConta[]>([]);
  const [situacao, setSituacao] = useState<SituacaoDoEquipamento | "">("");
  const [avisoDeVeiculos, setAvisoDeVeiculos] = useState(false);
  const [erroAoAbrir, setErroAoAbrir] = useState<string | null>(null);
  const [editando, setEditando] = useState<EquipamentoDetalhe | null>(null);
  const [novo, setNovo] = useState(false);
  const [transferindo, setTransferindo] = useState<EquipamentoResumo | null>(null);
  const [vendoFicha, setVendoFicha] = useState<EquipamentoResumo | null>(null);

  const { carregando, erro, recarregar } = useCarregarLista(`equipamentos:${situacao}`, async (ativo) => {
    const dados = await refrigeracaoService.listarEquipamentos({ situacao: situacao || undefined });

    if (ativo()) setEquipamentos(dados);

    // Os veículos só servem aos formulários: se falharem, a lista continua útil e o aviso diz o que ficou sem lista.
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

  async function abrirEdicao(equipamento: EquipamentoResumo) {
    setErroAoAbrir(null);

    try {
      setEditando(await refrigeracaoService.buscarEquipamento(equipamento.id));
    } catch (error) {
      setErroAoAbrir(mensagemErro(error));
    }
  }

  function aoSalvar() {
    setNovo(false);
    setEditando(null);
    setTransferindo(null);
    recarregar();
  }

  if (erro) return <ErroDeLista mensagem={erro} aoTentarDeNovo={recarregar} />;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end gap-3">
        <label className="text-xs text-gray-700">
          Situação
          <select
            aria-label="Filtrar equipamentos por situação"
            value={situacao}
            onChange={(e) => setSituacao(e.target.value as SituacaoDoEquipamento | "")}
            className={`${classeDoCampoEmLinha} mt-1 block w-52`}
          >
            <option value="">Todas</option>
            {Object.entries(SITUACOES_DO_EQUIPAMENTO).map(([valor, texto]) => (
              <option key={valor} value={valor}>{texto}</option>
            ))}
          </select>
        </label>
        {gerencia && (
          <button
            type="button"
            onClick={() => setNovo(true)}
            className="ml-auto flex h-10 items-center gap-2 rounded-lg bg-blue-600 px-4 text-xs font-semibold text-white hover:bg-blue-700"
          >
            <Plus size={15} aria-hidden="true" /> Novo equipamento
          </button>
        )}
      </div>

      {erroAoAbrir && <Alert tone="danger">{erroAoAbrir}</Alert>}
      {avisoDeVeiculos && (
        <Alert tone="warning" action={{ label: "Tentar de novo", onClick: recarregar }}>
          Não foi possível carregar os veículos. A lista de equipamentos continua aqui, mas o cadastro e a transferência
          ficam sem a lista de veículos até carregar.
        </Alert>
      )}

      {carregando && equipamentos.length === 0 ? (
        <Carregando texto="Carregando os equipamentos..." />
      ) : (
        <section aria-label="Equipamentos" className="overflow-x-auto rounded-xl border border-gray-200 bg-white">
          <table className="tabela-cartoes w-full text-left text-sm">
            <thead className="bg-gray-50 text-xs text-gray-500">
              <tr>
                <th className="px-5 py-2 font-medium">Equipamento</th>
                <th className="px-3 py-2 font-medium">Modelo</th>
                <th className="px-3 py-2 font-medium">Situação</th>
                <th className="px-3 py-2 font-medium">Veículo</th>
                <th className="px-3 py-2 text-right font-medium">Horímetro</th>
                <th className="px-5 py-2 text-right font-medium"><span className="sr-only">Ações</span></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {equipamentos.map((e) => {
                const nome = e.identificacao ?? e.numeroSerie ?? `#${e.id}`;

                return (
                  <tr key={e.id}>
                    <td data-label="Equipamento" className="px-5 py-2 font-medium text-gray-900">
                      {nome}
                      {e.numeroSerie && e.identificacao && <span className="block text-xs font-normal text-gray-500">Série {e.numeroSerie}</span>}
                      {e.motorista && <span className="block text-xs font-normal text-gray-500">Motorista {e.motorista}</span>}
                    </td>
                    <td data-label="Modelo" className="px-3 py-2">
                      {e.modelo ? `${e.fabricante ? `${e.fabricante} · ` : ""}${e.modelo}` : "—"}
                    </td>
                    <td data-label="Situação" className="px-3 py-2">
                      <StatusChip tone={TOM_DA_SITUACAO[e.situacao]}>{SITUACOES_DO_EQUIPAMENTO[e.situacao]}</StatusChip>
                    </td>
                    <td data-label="Veículo" className="px-3 py-2">{e.veiculo?.nome ?? "Estoque"}</td>
                    <td data-label="Horímetro" className="px-3 py-2 text-right">{e.horimetro !== null ? `${e.horimetro} h` : "—"}</td>
                    <td className="px-5 py-2 text-right">
                      <button
                        type="button"
                        onClick={() => setVendoFicha(e)}
                        aria-label={`Ver a ficha do equipamento ${nome}`}
                        className="mr-1 inline-flex h-8 w-8 items-center justify-center rounded-lg text-gray-500 hover:bg-gray-100 max-md:h-11 max-md:w-11"
                      >
                        <ClipboardList size={14} aria-hidden="true" />
                      </button>
                      {gerencia && (
                        <>
                          <button
                            type="button"
                            onClick={() => void abrirEdicao(e)}
                            aria-label={`Editar equipamento ${nome}`}
                            className="mr-1 inline-flex h-8 w-8 items-center justify-center rounded-lg text-gray-500 hover:bg-gray-100 max-md:h-11 max-md:w-11"
                          >
                            <Pencil size={14} aria-hidden="true" />
                          </button>
                          {e.situacao !== "desativado" && (
                            <button
                              type="button"
                              onClick={() => setTransferindo(e)}
                              aria-label={`Transferir equipamento ${nome}`}
                              className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-gray-500 hover:bg-gray-100 max-md:h-11 max-md:w-11"
                            >
                              <ArrowRightLeft size={14} aria-hidden="true" />
                            </button>
                          )}
                        </>
                      )}
                    </td>
                  </tr>
                );
              })}
              {equipamentos.length === 0 && (
                <tr>
                  <td colSpan={6} className="p-0">
                    <EstadoVazio
                      variante="linha"
                      titulo={situacao ? "Nenhum equipamento com essa situação." : "Nenhum equipamento cadastrado."}
                    />
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </section>
      )}

      {(novo || editando) && (
        <EquipamentoModal
          equipamento={editando}
          modelos={modelos}
          veiculos={veiculos}
          onSalvo={aoSalvar}
          onClose={() => {
            setNovo(false);
            setEditando(null);
          }}
        />
      )}

      {vendoFicha && <FichaDoEquipamentoModal equipamento={vendoFicha} gerencia={gerencia} onClose={() => setVendoFicha(null)} />}

      {transferindo && (
        <TransferirModal equipamento={transferindo} veiculos={veiculos} onTransferido={aoSalvar} onClose={() => setTransferindo(null)} />
      )}
    </div>
  );
}
