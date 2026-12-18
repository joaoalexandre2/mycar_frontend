import { useState } from "react";
import { ClipboardList, Package, Pencil, Plus, Trash2 } from "lucide-react";
import { Alert } from "../../components/ui/Alert";
import { Carregando } from "../../components/ui/Carregando";
import { AreaDeTexto, Campo, CampoDeTexto, CampoSelect } from "../../components/ui/Campo";
import { ErroDeLista } from "../../components/ui/ErroDeLista";
import { Modal } from "../../components/ui/Modal";
import { useCarregarLista } from "../../hooks/useCarregarLista";
import { useEnvio } from "../../hooks/useEnvio";
import { useErrosDeCampo } from "../../hooks/useErrosDeCampo";
import { useConfirmar, useToast } from "../../hooks/useNotificacoes";
import { mensagemErro } from "../../services/api";
import { fichaVeiculoService } from "../../services/conta/fichaVeiculo";
import { motoristasService } from "../../services/frota";
import { lerNumeroBR } from "../../utils/numero";
import type { FichaDoVeiculo, ItemDoInventario, VeiculoConta } from "../../types/conta";
import type { Motorista } from "../../types/frota";
import { FormularioEmModal } from "../Pneus/FormularioEmModal";

interface Props {
  veiculo: VeiculoConta;
  nome: string;
  onClose: () => void;
  /** Chamado quando o motorista atual muda, para a lista mostrar o novo nome. */
  onMotoristaAlterado?: () => void;
}

const BOTAO_PEQUENO =
  "inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-gray-500 hover:bg-gray-100 max-md:h-11 max-md:w-11";

/**
 * Ficha do veículo da frota, como a planilha de controle de cada caminhão:
 * motorista atual, inventário (o que acompanha o veículo) e o manual de revisões.
 */
export function FichaDoVeiculoModal({ veiculo, nome, onClose, onMotoristaAlterado }: Props) {
  const toast = useToast();
  const pedirConfirmacao = useConfirmar();
  const { enviando, enviar } = useEnvio();
  const [ficha, setFicha] = useState<FichaDoVeiculo | null>(null);
  const [motoristas, setMotoristas] = useState<Motorista[]>([]);
  const [motoristaId, setMotoristaId] = useState("");
  const [manual, setManual] = useState("");
  const [item, setItem] = useState<ItemDoInventario | "novo" | null>(null);

  const { carregando, erro, recarregar } = useCarregarLista(`ficha-veiculo:${veiculo.id}`, async (ativo) => {
    const [dados, lista] = await Promise.all([
      fichaVeiculoService.buscar(veiculo.id),
      motoristasService.listar().catch(() => [] as Motorista[]),
    ]);

    if (!ativo()) return;

    setFicha(dados);
    setMotoristas(lista);
    setMotoristaId(dados.motoristaId ? String(dados.motoristaId) : "");
    setManual(dados.manualRevisoes ?? "");
  });

  const mudouMotorista = (ficha?.motoristaId ? String(ficha.motoristaId) : "") !== motoristaId;
  const mudouManual = (ficha?.manualRevisoes ?? "") !== manual;

  async function salvarFicha() {
    await enviar(async () => {
      try {
        const nova = await fichaVeiculoService.atualizar(veiculo.id, {
          ...(mudouMotorista ? { motoristaId: motoristaId ? Number(motoristaId) : null } : {}),
          ...(mudouManual ? { manualRevisoes: manual.trim() || null } : {}),
        });
        setFicha(nova);
        setManual(nova.manualRevisoes ?? "");
        toast.sucesso("Ficha salva.");
        if (mudouMotorista) onMotoristaAlterado?.();
      } catch (error) {
        toast.erro(mensagemErro(error));
      }
    });
  }

  async function removerItem(i: ItemDoInventario) {
    if (!(await pedirConfirmacao({ mensagem: `Tirar "${i.nome}" do inventário?`, confirmarTexto: "Tirar", perigo: true }))) {
      return;
    }

    try {
      await fichaVeiculoService.removerItem(veiculo.id, i.id);
      recarregar();
    } catch (error) {
      toast.erro(mensagemErro(error));
    }
  }

  // O motorista atual pode estar inativo: continua na lista para não sumir da ficha.
  const opcoes = motoristas.filter((m) => m.ativo || String(m.id) === motoristaId);

  return (
    <Modal
      titulo={nome}
      subtitulo={`Ficha do veículo · ${veiculo.placa}`}
      icone={<ClipboardList size={16} />}
      larguraMax="max-w-2xl"
      onClose={onClose}
    >
      <div className="space-y-6 px-6 py-5">
        {erro ? (
          <ErroDeLista mensagem={erro} aoTentarDeNovo={recarregar} />
        ) : carregando || !ficha ? (
          <Carregando texto="Carregando a ficha..." />
        ) : (
          <>
            <section aria-label="Motorista e manual" className="space-y-4">
              <Campo id="fv-motorista" rotulo="Motorista atual">
                {(a) => (
                  <CampoSelect {...a} value={motoristaId} onChange={(e) => setMotoristaId(e.target.value)}>
                    <option value="">Sem motorista</option>
                    {opcoes.map((m) => (
                      <option key={m.id} value={m.id}>{m.nome}</option>
                    ))}
                  </CampoSelect>
                )}
              </Campo>
              {motoristas.length === 0 && (
                <Alert tone="info">Cadastre os motoristas em Cadastros para escolher o motorista atual.</Alert>
              )}

              <Campo id="fv-manual" rotulo="Manual de revisões" ajuda="O que cada revisão inclui. Ex.: X: filtros de combustível e lubrificação.">
                {(a) => <AreaDeTexto {...a} rows={6} maxLength={5000} value={manual} onChange={(e) => setManual(e.target.value)} />}
              </Campo>

              <div className="flex justify-end">
                <button
                  type="button"
                  disabled={enviando || (!mudouMotorista && !mudouManual)}
                  onClick={() => void salvarFicha()}
                  className="h-10 rounded-lg bg-blue-600 px-4 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
                >
                  {enviando ? "Salvando..." : "Salvar motorista e manual"}
                </button>
              </div>
            </section>

            <section aria-label="Inventário" className="space-y-2">
              <div className="flex items-center gap-3">
                <h3 className="text-sm font-semibold text-gray-900">Inventário</h3>
                <button
                  type="button"
                  onClick={() => setItem("novo")}
                  className="ml-auto flex h-9 items-center gap-1.5 rounded-lg border border-gray-200 px-3 text-xs font-semibold text-gray-700 hover:bg-gray-50"
                >
                  <Plus size={14} aria-hidden="true" /> Novo item
                </button>
              </div>
              {ficha.inventario.length === 0 ? (
                <p className="text-xs text-gray-500">Nenhum item no inventário.</p>
              ) : (
                <ul className="divide-y divide-gray-100 rounded-xl border border-gray-200">
                  {ficha.inventario.map((i) => (
                    <li key={i.id} className="flex items-center gap-3 px-4 py-2.5 text-sm">
                      <span className="min-w-0 flex-1 font-medium text-gray-900">{i.nome}</span>
                      <span className="text-gray-700">
                        {i.quantidade.toLocaleString("pt-BR")}
                        {i.unidade ? ` ${i.unidade}` : ""}
                      </span>
                      <button type="button" onClick={() => setItem(i)} aria-label={`Editar item ${i.nome}`} className={BOTAO_PEQUENO}>
                        <Pencil size={14} aria-hidden="true" />
                      </button>
                      <button type="button" onClick={() => void removerItem(i)} aria-label={`Tirar item ${i.nome}`} className={BOTAO_PEQUENO}>
                        <Trash2 size={14} aria-hidden="true" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </>
        )}
      </div>

      {item && (
        <ItemDoInventarioModal
          veiculoId={veiculo.id}
          item={item === "novo" ? null : item}
          onSalvo={() => {
            setItem(null);
            recarregar();
          }}
          onClose={() => setItem(null)}
        />
      )}
    </Modal>
  );
}

function ItemDoInventarioModal({
  veiculoId,
  item,
  onSalvo,
  onClose,
}: {
  veiculoId: number;
  item: ItemDoInventario | null;
  onSalvo: () => void;
  onClose: () => void;
}) {
  const { erros, mostrar, limpar } = useErrosDeCampo();
  const [nome, setNome] = useState(item?.nome ?? "");
  const [quantidade, setQuantidade] = useState(item ? String(item.quantidade).replace(".", ",") : "1");
  const [unidade, setUnidade] = useState(item?.unidade ?? "");

  async function enviar(): Promise<boolean> {
    const lida = lerNumeroBR(quantidade, { pontoComoMilhar: false });
    const problemas: Record<string, string> = {};

    if (!nome.trim()) problemas["iv-nome"] = "Dê um nome ao item.";
    if (lida.estado === "invalido" || (lida.estado === "ok" && lida.valor < 0)) {
      problemas["iv-quantidade"] = "Informe a quantidade com números, como 1 ou 2,5.";
    }

    if (Object.keys(problemas).length > 0) {
      mostrar(problemas, ["iv-nome", "iv-quantidade"]);
      return false;
    }

    const payload = { nome: nome.trim(), quantidade: lida.estado === "ok" ? lida.valor : 0, unidade: unidade.trim() || null };

    if (item) {
      await fichaVeiculoService.atualizarItem(veiculoId, item.id, payload);
    } else {
      await fichaVeiculoService.criarItem(veiculoId, payload);
    }

    onSalvo();

    return true;
  }

  return (
    <FormularioEmModal
      id="form-item-inventario"
      titulo={item ? "Editar item do inventário" : "Novo item do inventário"}
      subtitulo="O que acompanha o veículo: cartão de abastecimento, manual, CRLV, gás..."
      icone={<Package size={16} />}
      aoEnviar={enviar}
      onClose={onClose}
    >
      <Campo id="iv-nome" rotulo="Item" obrigatorio erro={erros["iv-nome"]}>
        {(a) => <CampoDeTexto {...a} maxLength={80} value={nome} onChange={(e) => { setNome(e.target.value); limpar("iv-nome"); }} />}
      </Campo>
      <div className="grid gap-4 sm:grid-cols-2">
        <Campo id="iv-quantidade" rotulo="Quantidade" erro={erros["iv-quantidade"]}>
          {(a) => (
            <CampoDeTexto {...a} inputMode="decimal" value={quantidade} onChange={(e) => { setQuantidade(e.target.value); limpar("iv-quantidade"); }} />
          )}
        </Campo>
        <Campo id="iv-unidade" rotulo="Unidade" ajuda="Ex.: L. Vazio para peças.">
          {(a) => <CampoDeTexto {...a} maxLength={10} value={unidade} onChange={(e) => setUnidade(e.target.value)} />}
        </Campo>
      </div>
    </FormularioEmModal>
  );
}
