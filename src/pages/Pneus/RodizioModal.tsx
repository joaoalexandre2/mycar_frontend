import { useState } from "react";
import { RefreshCw } from "lucide-react";
import { AreaDeTexto, Campo, CampoDeTexto } from "../../components/ui/Campo";
import { useErrosDeCampo } from "../../hooks/useErrosDeCampo";
import { pneusService } from "../../services/pneus";
import type { PneuResumo } from "../../types/pneus";
import { lerInteiroOpcional, textoOuNulo } from "../Refrigeracao/leitura";
import { FormularioEmModal } from "./FormularioEmModal";
import { posicaoValida } from "./leitura";

interface Props {
  pneu: PneuResumo;
  onFeito: () => void;
  onClose: () => void;
}

const ORDEM = ["rd-posicao", "rd-km"];

/** Muda o pneu de posição no mesmo veículo; se a posição está ocupada, os dois trocam de lugar. */
export function RodizioModal({ pneu, onFeito, onClose }: Props) {
  const { erros, mostrar, limpar } = useErrosDeCampo();
  const [posicao, setPosicao] = useState("");
  const [km, setKm] = useState("");
  const [observacoes, setObservacoes] = useState("");

  async function fazer(): Promise<boolean | void> {
    const lidoKm = lerInteiroOpcional(km, "Km do veículo");
    const problemas: Record<string, string> = {};

    if (!posicaoValida(posicao)) problemas["rd-posicao"] = "Informe a nova posição com letras, números ou hífen (ex.: TE).";
    else if (posicao.trim().toUpperCase() === pneu.posicao) problemas["rd-posicao"] = "O pneu já está nessa posição.";
    if (!lidoKm.ok) problemas["rd-km"] = lidoKm.mensagem;

    if (Object.keys(problemas).length > 0 || !lidoKm.ok) {
      mostrar(problemas, ORDEM);
      return false;
    }

    await pneusService.rodizio(pneu.id, {
      posicao: posicao.trim().toUpperCase(),
      kmVeiculo: lidoKm.valor,
      observacoes: textoOuNulo(observacoes),
    });

    onFeito();
  }

  return (
    <FormularioEmModal
      titulo="Rodízio"
      subtitulo={`${pneu.identificacao} · hoje em ${pneu.posicao ?? "—"} no ${pneu.veiculo?.placa ?? "veículo"}`}
      icone={<RefreshCw size={16} />}
      id="form-rodizio-pneu"
      rotuloDoEnvio="Trocar de posição"
      rotuloEnviando="Trocando..."
      aoEnviar={fazer}
      onClose={onClose}
    >
      <Campo id="rd-posicao" rotulo="Nova posição" obrigatorio erro={erros["rd-posicao"]} ajuda="Se já tem pneu lá, os dois trocam de lugar.">
        {(a) => (
          <CampoDeTexto {...a} maxLength={10} value={posicao} onChange={(e) => { setPosicao(e.target.value); limpar("rd-posicao"); }} />
        )}
      </Campo>

      <Campo id="rd-km" rotulo="Km do veículo" erro={erros["rd-km"]}>
        {(a) => <CampoDeTexto {...a} inputMode="numeric" value={km} onChange={(e) => { setKm(e.target.value); limpar("rd-km"); }} />}
      </Campo>

      <Campo id="rd-observacoes" rotulo="Observações">
        {(a) => <AreaDeTexto {...a} rows={2} maxLength={2000} value={observacoes} onChange={(e) => setObservacoes(e.target.value)} />}
      </Campo>
    </FormularioEmModal>
  );
}
