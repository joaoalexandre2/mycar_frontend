import { useState, type FormEvent } from "react";
import { Container } from "lucide-react";
import { Modal } from "../../components/ui/Modal";
import { Campo, CampoDeTexto, CampoSelect } from "../../components/ui/Campo";
import { RodapeDeFormulario } from "../../components/ui/RodapeDeFormulario";
import { useEnvio } from "../../hooks/useEnvio";
import { useErrosDeCampo } from "../../hooks/useErrosDeCampo";
import { mensagemErro } from "../../services/api";
import { implementosService } from "../../services/implementos";
import type { Implemento } from "../../types/implementos";
import type { VeiculoConta } from "../../types/conta";

interface Props {
  /** `null` cadastra um implemento novo. */
  implemento: Implemento | null;
  /** Só caminhões: o backend recusa implemento preso a carro ou moto. */
  caminhoes: VeiculoConta[];
  onSalvo: () => void;
  onClose: () => void;
}

/** Cadastro e edição de um implemento (baú, carroceria, semirreboque) preso a um caminhão. */
export function ImplementoModal({ implemento, caminhoes, onSalvo, onClose }: Props) {
  const { enviando, enviar } = useEnvio();
  const { erros, mostrar, limpar } = useErrosDeCampo();
  const [erro, setErro] = useState<string | null>(null);
  const [nome, setNome] = useState(implemento?.nome ?? "");
  const [identificacao, setIdentificacao] = useState(implemento?.identificacao ?? "");
  const [caminhaoId, setCaminhaoId] = useState(implemento?.caminhaoId ? String(implemento.caminhaoId) : "");
  const [ativo, setAtivo] = useState(implemento?.ativo ?? true);

  async function salvar(evento: FormEvent) {
    evento.preventDefault();
    setErro(null);

    if (!nome.trim()) {
      mostrar({ "imp-nome": "Informe o nome do implemento." }, ["imp-nome"]);
      return;
    }

    await enviar(async () => {
      try {
        const payload = {
          nome: nome.trim(),
          identificacao: identificacao.trim() || null,
          caminhaoId: caminhaoId ? Number(caminhaoId) : null,
          ativo,
        };

        if (implemento) {
          await implementosService.atualizar(implemento.id, payload);
        } else {
          await implementosService.criar(payload);
        }

        onSalvo();
      } catch (error) {
        setErro(mensagemErro(error));
      }
    });
  }

  return (
    <Modal
      titulo={implemento ? "Editar implemento" : "Novo implemento"}
      icone={<Container size={16} />}
      onClose={onClose}
      rodape={<RodapeDeFormulario formulario="form-implemento" erro={erro} enviando={enviando} onCancelar={onClose} />}
    >
      <form id="form-implemento" onSubmit={(e) => void salvar(e)} noValidate className="space-y-4 px-6 py-5">
        <Campo id="imp-nome" rotulo="Nome" obrigatorio erro={erros["imp-nome"]} ajuda="Ex.: baú frigorífico, carroceria graneleira.">
          {(a) => (
            <CampoDeTexto {...a} maxLength={80} value={nome} onChange={(e) => { setNome(e.target.value); limpar("imp-nome"); }} />
          )}
        </Campo>

        <Campo id="imp-identificacao" rotulo="Identificação" ajuda="Placa do semirreboque, número de frota ou outro código.">
          {(a) => <CampoDeTexto {...a} maxLength={40} value={identificacao} onChange={(e) => setIdentificacao(e.target.value)} />}
        </Campo>

        <Campo id="imp-caminhao" rotulo="Caminhão" ajuda="Deixe em branco se o implemento está solto, sem caminhão.">
          {(a) => (
            <CampoSelect {...a} value={caminhaoId} onChange={(e) => setCaminhaoId(e.target.value)}>
              <option value="">Sem caminhão</option>
              {caminhoes.map((v) => (
                <option key={v.id} value={v.id}>{v.placa} · {v.marca} {v.modelo}</option>
              ))}
            </CampoSelect>
          )}
        </Campo>

        {implemento && (
          <label className="flex items-center gap-2 text-xs text-gray-700">
            <input type="checkbox" checked={ativo} onChange={(e) => setAtivo(e.target.checked)} className="h-4 w-4 rounded border-gray-300" />
            Implemento ativo
          </label>
        )}
      </form>
    </Modal>
  );
}
