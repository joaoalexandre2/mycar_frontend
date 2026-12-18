import { useState } from "react";
import { Disc3 } from "lucide-react";
import { AreaDeTexto, Campo, CampoDeTexto, CampoSelect } from "../../components/ui/Campo";
import { useErrosDeCampo } from "../../hooks/useErrosDeCampo";
import { pneusService } from "../../services/pneus";
import { DESTINOS_DO_PNEU, type DestinoDoPneu, type PneuResumo } from "../../types/pneus";
import { lerInteiroOpcional, textoOuNulo } from "../Refrigeracao/leitura";
import { FormularioEmModal } from "./FormularioEmModal";
import { lerSulco } from "./leitura";

interface Props {
  pneu: PneuResumo;
  onFeito: () => void;
  onClose: () => void;
}

const ORDEM = ["ds-km", "ds-sulco"];

/** Tira o pneu do veículo: volta ao estoque, vai para a recapagem ou é sucateado. */
export function DesmontarModal({ pneu, onFeito, onClose }: Props) {
  const { erros, mostrar, limpar } = useErrosDeCampo();
  const [destino, setDestino] = useState<DestinoDoPneu>("estoque");
  const [km, setKm] = useState("");
  const [sulco, setSulco] = useState("");
  const [observacoes, setObservacoes] = useState("");

  async function desmontar(): Promise<boolean | void> {
    const lidoKm = lerInteiroOpcional(km, "Km do veículo");
    const lidoSulco = lerSulco(sulco);
    const problemas: Record<string, string> = {};

    if (!lidoKm.ok) problemas["ds-km"] = lidoKm.mensagem;
    if (!lidoSulco.ok) problemas["ds-sulco"] = lidoSulco.mensagem;

    if (Object.keys(problemas).length > 0 || !lidoKm.ok || !lidoSulco.ok) {
      mostrar(problemas, ORDEM);
      return false;
    }

    await pneusService.desmontar(pneu.id, {
      destino,
      kmVeiculo: lidoKm.valor,
      sulcoMm: lidoSulco.valor,
      observacoes: textoOuNulo(observacoes),
    });

    onFeito();
  }

  return (
    <FormularioEmModal
      titulo="Desmontar pneu"
      subtitulo={`${pneu.identificacao} · ${pneu.veiculo?.placa ?? "veículo"} (${pneu.posicao ?? "—"})`}
      icone={<Disc3 size={16} />}
      id="form-desmontar-pneu"
      rotuloDoEnvio="Desmontar"
      rotuloEnviando="Desmontando..."
      aoEnviar={desmontar}
      onClose={onClose}
    >
      <Campo id="ds-destino" rotulo="O que fazer com o pneu">
        {(a) => (
          <CampoSelect {...a} value={destino} onChange={(e) => setDestino(e.target.value as DestinoDoPneu)}>
            {Object.entries(DESTINOS_DO_PNEU).map(([valor, texto]) => (
              <option key={valor} value={valor}>{texto}</option>
            ))}
          </CampoSelect>
        )}
      </Campo>

      {destino === "sucata" && (
        <p role="note" className="text-xs text-(--tom-warning-texto)">
          Pneu sucateado sai de circulação e não pode mais ser montado nem medido.
        </p>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <Campo id="ds-km" rotulo="Km do veículo" erro={erros["ds-km"]} ajuda="Soma o que o pneu rodou nesta montagem.">
          {(a) => <CampoDeTexto {...a} inputMode="numeric" value={km} onChange={(e) => { setKm(e.target.value); limpar("ds-km"); }} />}
        </Campo>
        <Campo id="ds-sulco" rotulo="Sulco ao sair (mm)" erro={erros["ds-sulco"]}>
          {(a) => <CampoDeTexto {...a} inputMode="decimal" value={sulco} onChange={(e) => { setSulco(e.target.value); limpar("ds-sulco"); }} />}
        </Campo>
      </div>

      <Campo id="ds-observacoes" rotulo="Observações">
        {(a) => <AreaDeTexto {...a} rows={2} maxLength={2000} value={observacoes} onChange={(e) => setObservacoes(e.target.value)} />}
      </Campo>
    </FormularioEmModal>
  );
}
