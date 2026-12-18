import { useState } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { Alert } from "../../components/ui/Alert";
import { Carregando } from "../../components/ui/Carregando";
import { ErroDeLista } from "../../components/ui/ErroDeLista";
import { EstadoVazio } from "../../components/ui/EstadoVazio";
import { StatusChip } from "../../components/ui/StatusChip";
import { useCarregarLista } from "../../hooks/useCarregarLista";
import { useConfirmar } from "../../hooks/useNotificacoes";
import { useUsuarioDaFrota } from "../../hooks/usePodeNaFrota";
import { mensagemErro } from "../../services/api";
import { contaService } from "../../services/conta/veiculos";
import { implementosService } from "../../services/implementos";
import { ehAdministradorOuGestor } from "../../utils/permissoes";
import type { Implemento } from "../../types/implementos";
import type { VeiculoConta } from "../../types/conta";
import { ImplementoModal } from "./ImplementoModal";

/** Implementos (baú, carroceria, semirreboque) presos a caminhões. A lista é da frota toda; cadastrar é da gestão. */
export function Implementos() {
  const pedirConfirmacao = useConfirmar();
  const gerencia = ehAdministradorOuGestor(useUsuarioDaFrota());
  const [implementos, setImplementos] = useState<Implemento[]>([]);
  const [caminhoes, setCaminhoes] = useState<VeiculoConta[]>([]);
  const [avisoDeCaminhoes, setAvisoDeCaminhoes] = useState(false);
  const [erroAoRemover, setErroAoRemover] = useState<string | null>(null);
  const [editando, setEditando] = useState<Implemento | null>(null);
  const [novo, setNovo] = useState(false);

  const { carregando, erro, recarregar } = useCarregarLista("implementos", async (ativo) => {
    const dados = await implementosService.listar();

    if (ativo()) setImplementos(dados);

    // Só a gestão cadastra: quem só lê não precisa da lista de caminhões.
    if (!gerencia) return;

    try {
      const pagina = await contaService.listarVeiculos({});

      if (ativo()) {
        setCaminhoes(pagina.dados.filter((v) => v.tipoVeiculo === "caminhao"));
        setAvisoDeCaminhoes(false);
      }
    } catch {
      if (ativo()) setAvisoDeCaminhoes(true);
    }
  });

  async function remover(implemento: Implemento) {
    setErroAoRemover(null);

    if (!(await pedirConfirmacao({ mensagem: `Remover o implemento “${implemento.nome}”?`, confirmarTexto: "Remover", perigo: true }))) return;

    try {
      await implementosService.remover(implemento.id);
      recarregar();
    } catch (error) {
      setErroAoRemover(mensagemErro(error));
    }
  }

  if (erro) return <div className="p-4 sm:p-8"><ErroDeLista mensagem={erro} aoTentarDeNovo={recarregar} /></div>;

  return (
    <div className="space-y-6 p-4 sm:p-8">
      {gerencia && (
        <div className="flex justify-end">
          <button
            type="button"
            onClick={() => setNovo(true)}
            className="flex h-10 items-center gap-2 rounded-lg bg-blue-600 px-4 text-xs font-semibold text-white hover:bg-blue-700"
          >
            <Plus size={15} aria-hidden="true" /> Novo implemento
          </button>
        </div>
      )}

      {erroAoRemover && <Alert tone="danger">{erroAoRemover}</Alert>}
      {avisoDeCaminhoes && (
        <Alert tone="warning" action={{ label: "Tentar de novo", onClick: recarregar }}>
          Não foi possível carregar os caminhões. Os implementos continuam aqui, mas o cadastro fica sem a lista de
          caminhões até carregar.
        </Alert>
      )}

      {carregando && implementos.length === 0 ? (
        <Carregando texto="Carregando os implementos..." />
      ) : (
        <section aria-label="Implementos" className="overflow-x-auto rounded-xl border border-gray-200 bg-white">
          <table className="tabela-cartoes w-full text-left text-sm">
            <thead className="bg-gray-50 text-xs text-gray-500">
              <tr>
                <th className="px-5 py-2 font-medium">Implemento</th>
                <th className="px-3 py-2 font-medium">Identificação</th>
                <th className="px-3 py-2 font-medium">Caminhão</th>
                <th className="px-3 py-2 font-medium">Situação</th>
                <th className="px-5 py-2 text-right font-medium"><span className="sr-only">Ações</span></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {implementos.map((i) => (
                <tr key={i.id}>
                  <td data-label="Implemento" className="px-5 py-2 font-medium text-gray-900">{i.nome}</td>
                  <td data-label="Identificação" className="px-3 py-2">{i.identificacao ?? "—"}</td>
                  <td data-label="Caminhão" className="px-3 py-2">{i.caminhao ?? "Sem caminhão"}</td>
                  <td data-label="Situação" className="px-3 py-2">
                    <StatusChip tone={i.ativo ? "success" : "neutral"}>{i.ativo ? "Ativo" : "Inativo"}</StatusChip>
                  </td>
                  <td className="px-5 py-2 text-right">
                    {gerencia && (
                      <>
                        <button
                          type="button"
                          onClick={() => setEditando(i)}
                          aria-label={`Editar implemento ${i.nome}`}
                          className="mr-1 inline-flex h-8 w-8 items-center justify-center rounded-lg text-gray-500 hover:bg-gray-100 max-md:h-11 max-md:w-11"
                        >
                          <Pencil size={14} aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => void remover(i)}
                          aria-label={`Remover implemento ${i.nome}`}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-red-500 hover:bg-red-50 max-md:h-11 max-md:w-11"
                        >
                          <Trash2 size={14} aria-hidden="true" />
                        </button>
                      </>
                    )}
                  </td>
                </tr>
              ))}
              {implementos.length === 0 && (
                <tr>
                  <td colSpan={5} className="p-0">
                    <EstadoVazio
                      variante="linha"
                      titulo="Nenhum implemento cadastrado."
                      descricao={gerencia ? "Cadastre o baú, a carroceria ou o semirreboque e ligue ao caminhão." : undefined}
                    />
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </section>
      )}

      {(novo || editando) && (
        <ImplementoModal
          implemento={editando}
          caminhoes={caminhoes}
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
