import { useState } from "react";
import { Ruler } from "lucide-react";
import { Campo, CampoDeTexto } from "../../components/ui/Campo";
import { useErrosDeCampo } from "../../hooks/useErrosDeCampo";
import { pneusService } from "../../services/pneus";
import type { PneuResumo } from "../../types/pneus";
import { lerInteiroOpcional } from "../Refrigeracao/leitura";
import { FormularioEmModal } from "./FormularioEmModal";
import { lerSulco } from "./leitura";

interface Props {
  pneu: PneuResumo;
  onMedido: () => void;
  onClose: () => void;
}

const ORDEM = ["md-sulco", "md-pressao", "md-km"];

/** Registra a leitura do sulco e/ou da pressão. */
export function MedicaoModal({ pneu, onMedido, onClose }: Props) {
  const { erros, mostrar, limpar } = useErrosDeCampo();
  const [sulco, setSulco] = useState("");
  const [pressao, setPressao] = useState("");
  const [km, setKm] = useState("");

  async function medir(): Promise<boolean | void> {
    const lidoSulco = lerSulco(sulco);
    const lidaPressao = lerInteiroOpcional(pressao, "Pressão");
    const lidoKm = lerInteiroOpcional(km, "Km do veículo");
    const problemas: Record<string, string> = {};

    if (!lidoSulco.ok) problemas["md-sulco"] = lidoSulco.mensagem;
    if (!lidaPressao.ok) problemas["md-pressao"] = lidaPressao.mensagem;
    else if (lidaPressao.valor !== null && lidaPressao.valor > 300) problemas["md-pressao"] = "Pressão: informe em psi, até 300.";
    if (!lidoKm.ok) problemas["md-km"] = lidoKm.mensagem;

    if (lidoSulco.ok && lidaPressao.ok && lidoSulco.valor === null && lidaPressao.valor === null) {
      problemas["md-sulco"] = "Informe o sulco, a pressão ou os dois.";
    }

    if (Object.keys(problemas).length > 0 || !lidoSulco.ok || !lidaPressao.ok || !lidoKm.ok) {
      mostrar(problemas, ORDEM);
      return false;
    }

    await pneusService.medir(pneu.id, { sulcoMm: lidoSulco.valor, pressaoPsi: lidaPressao.valor, kmVeiculo: lidoKm.valor });
    onMedido();
  }

  return (
    <FormularioEmModal
      titulo="Registrar medição"
      subtitulo={pneu.identificacao}
      icone={<Ruler size={16} />}
      id="form-medir-pneu"
      rotuloDoEnvio="Registrar"
      rotuloEnviando="Registrando..."
      aoEnviar={medir}
      onClose={onClose}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <Campo id="md-sulco" rotulo="Sulco (mm)" erro={erros["md-sulco"]} ajuda="Abaixo de 3 mm planeje a troca; 1,6 mm é o mínimo legal.">
          {(a) => <CampoDeTexto {...a} inputMode="decimal" value={sulco} onChange={(e) => { setSulco(e.target.value); limpar("md-sulco"); }} />}
        </Campo>
        <Campo id="md-pressao" rotulo="Pressão (psi)" erro={erros["md-pressao"]}>
          {(a) => <CampoDeTexto {...a} inputMode="numeric" value={pressao} onChange={(e) => { setPressao(e.target.value); limpar("md-pressao"); }} />}
        </Campo>
      </div>

      <Campo id="md-km" rotulo="Km do veículo" erro={erros["md-km"]}>
        {(a) => <CampoDeTexto {...a} inputMode="numeric" value={km} onChange={(e) => { setKm(e.target.value); limpar("md-km"); }} />}
      </Campo>
    </FormularioEmModal>
  );
}
