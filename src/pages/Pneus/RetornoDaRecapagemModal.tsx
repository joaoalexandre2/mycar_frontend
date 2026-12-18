import { useState } from "react";
import { RotateCcw } from "lucide-react";
import { AreaDeTexto, Campo, CampoDeTexto } from "../../components/ui/Campo";
import { useErrosDeCampo } from "../../hooks/useErrosDeCampo";
import { pneusService } from "../../services/pneus";
import type { PneuResumo } from "../../types/pneus";
import { textoOuNulo } from "../Refrigeracao/leitura";
import { FormularioEmModal } from "./FormularioEmModal";
import { lerSulco } from "./leitura";

interface Props {
  pneu: PneuResumo;
  onFeito: () => void;
  onClose: () => void;
}

/** O pneu volta da recapagem para o estoque, com mais uma vida. */
export function RetornoDaRecapagemModal({ pneu, onFeito, onClose }: Props) {
  const { erros, mostrar, limpar } = useErrosDeCampo();
  const [sulco, setSulco] = useState("");
  const [observacoes, setObservacoes] = useState("");

  async function registrar(): Promise<boolean | void> {
    const lido = lerSulco(sulco, "Sulco");

    if (!lido.ok) {
      mostrar({ "rc-sulco": lido.mensagem }, ["rc-sulco"]);
      return false;
    }

    await pneusService.retornarDaRecapagem(pneu.id, { sulcoMm: lido.valor, observacoes: textoOuNulo(observacoes) });
    onFeito();
  }

  return (
    <FormularioEmModal
      titulo="Volta da recapagem"
      subtitulo={pneu.identificacao}
      icone={<RotateCcw size={16} />}
      id="form-retorno-recapagem"
      rotuloDoEnvio="Registrar volta"
      rotuloEnviando="Registrando..."
      aoEnviar={registrar}
      onClose={onClose}
    >
      <Campo id="rc-sulco" rotulo="Sulco do pneu recapado (mm)" erro={erros["rc-sulco"]} ajuda="Passa a ser o sulco inicial dessa nova vida.">
        {(a) => <CampoDeTexto {...a} inputMode="decimal" value={sulco} onChange={(e) => { setSulco(e.target.value); limpar("rc-sulco"); }} />}
      </Campo>

      <Campo id="rc-observacoes" rotulo="Observações">
        {(a) => <AreaDeTexto {...a} rows={2} maxLength={2000} value={observacoes} onChange={(e) => setObservacoes(e.target.value)} />}
      </Campo>
    </FormularioEmModal>
  );
}
