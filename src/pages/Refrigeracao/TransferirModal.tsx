import { useState, type FormEvent } from "react";
import { ArrowRightLeft } from "lucide-react";
import { Modal } from "../../components/ui/Modal";
import { AreaDeTexto, Campo, CampoDeTexto, CampoSelect } from "../../components/ui/Campo";
import { RodapeDeFormulario } from "../../components/ui/RodapeDeFormulario";
import { useEnvio } from "../../hooks/useEnvio";
import { useErrosDeCampo } from "../../hooks/useErrosDeCampo";
import { mensagemErro } from "../../services/api";
import { refrigeracaoService } from "../../services/refrigeracao";
import type { EquipamentoResumo } from "../../types/refrigeracao";
import type { VeiculoConta } from "../../types/conta";
import { lerInteiroOpcional, numeroParaCampo, textoOuNulo } from "./leitura";

interface Props {
  equipamento: EquipamentoResumo;
  veiculos: VeiculoConta[];
  onTransferido: () => void;
  onClose: () => void;
}

/** Muda o equipamento de veículo (ou o devolve ao estoque), deixando o registro no histórico. */
export function TransferirModal({ equipamento, veiculos, onTransferido, onClose }: Props) {
  const { enviando, enviar } = useEnvio();
  const { erros, mostrar, limpar } = useErrosDeCampo();
  const [erro, setErro] = useState<string | null>(null);
  const [destino, setDestino] = useState("");
  const [horimetro, setHorimetro] = useState(numeroParaCampo(equipamento.horimetro));
  const [motivo, setMotivo] = useState("");
  const [observacoes, setObservacoes] = useState("");

  // O destino "igual ao atual" não faz sentido: o backend também recusa.
  const veiculosDeDestino = veiculos.filter((v) => v.id !== equipamento.veiculo?.id);
  const nome = equipamento.identificacao ?? equipamento.numeroSerie ?? `#${equipamento.id}`;

  async function transferir(evento: FormEvent) {
    evento.preventDefault();
    setErro(null);

    const lido = lerInteiroOpcional(horimetro, "Horímetro");

    if (!lido.ok) {
      mostrar({ "tr-horimetro": lido.mensagem }, ["tr-horimetro"]);
      return;
    }

    await enviar(async () => {
      try {
        await refrigeracaoService.transferir(equipamento.id, {
          veiculoDestinoId: destino ? Number(destino) : null,
          horimetro: lido.valor,
          motivo: textoOuNulo(motivo),
          observacoes: textoOuNulo(observacoes),
        });
        onTransferido();
      } catch (error) {
        setErro(mensagemErro(error));
      }
    });
  }

  return (
    <Modal
      titulo="Transferir equipamento"
      subtitulo={`${nome} · hoje em ${equipamento.veiculo?.nome ?? "estoque"}`}
      icone={<ArrowRightLeft size={16} />}
      onClose={onClose}
      rodape={
        <RodapeDeFormulario
          formulario="form-transferir"
          erro={erro}
          enviando={enviando}
          rotuloDoEnvio="Transferir"
          rotuloEnviando="Transferindo..."
          onCancelar={onClose}
        />
      }
    >
      <form id="form-transferir" onSubmit={(e) => void transferir(e)} noValidate className="space-y-4 px-6 py-5">
        <Campo id="tr-destino" rotulo="Para onde vai">
          {(a) => (
            <CampoSelect {...a} value={destino} onChange={(e) => setDestino(e.target.value)}>
              {equipamento.veiculo && <option value="">Estoque (sem veículo)</option>}
              {!equipamento.veiculo && <option value="">Escolha o veículo...</option>}
              {veiculosDeDestino.map((v) => (
                <option key={v.id} value={v.id}>{v.placa} · {v.marca} {v.modelo}</option>
              ))}
            </CampoSelect>
          )}
        </Campo>

        <Campo
          id="tr-horimetro"
          rotulo="Horímetro na troca (h)"
          ajuda="Não pode ser menor que o último registrado."
          erro={erros["tr-horimetro"]}
        >
          {(a) => (
            <CampoDeTexto {...a} inputMode="numeric" value={horimetro} onChange={(e) => { setHorimetro(e.target.value); limpar("tr-horimetro"); }} />
          )}
        </Campo>

        <Campo id="tr-motivo" rotulo="Motivo">
          {(a) => <CampoDeTexto {...a} maxLength={120} value={motivo} onChange={(e) => setMotivo(e.target.value)} />}
        </Campo>

        <Campo id="tr-observacoes" rotulo="Observações">
          {(a) => <AreaDeTexto {...a} rows={3} maxLength={2000} value={observacoes} onChange={(e) => setObservacoes(e.target.value)} />}
        </Campo>
      </form>
    </Modal>
  );
}
