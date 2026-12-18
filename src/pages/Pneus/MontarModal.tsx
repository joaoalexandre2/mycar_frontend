import { useState } from "react";
import { Disc3 } from "lucide-react";
import { AreaDeTexto, Campo, CampoDeTexto, CampoSelect } from "../../components/ui/Campo";
import { useErrosDeCampo } from "../../hooks/useErrosDeCampo";
import { pneusService } from "../../services/pneus";
import type { VeiculoConta } from "../../types/conta";
import type { PneuResumo } from "../../types/pneus";
import { lerInteiroOpcional, textoOuNulo } from "../Refrigeracao/leitura";
import { FormularioEmModal } from "./FormularioEmModal";
import { posicaoValida } from "./leitura";

interface Props {
  pneu: PneuResumo;
  veiculos: VeiculoConta[];
  onMontado: () => void;
  onClose: () => void;
}

const ORDEM = ["mn-veiculo", "mn-posicao", "mn-km"];

/** Põe um pneu do estoque numa posição de um veículo. */
export function MontarModal({ pneu, veiculos, onMontado, onClose }: Props) {
  const { erros, mostrar, limpar } = useErrosDeCampo();
  const [veiculoId, setVeiculoId] = useState("");
  const [posicao, setPosicao] = useState("");
  const [km, setKm] = useState("");
  const [observacoes, setObservacoes] = useState("");

  async function montar(): Promise<boolean | void> {
    const lidoKm = lerInteiroOpcional(km, "Km do veículo");
    const problemas: Record<string, string> = {};

    if (!veiculoId) problemas["mn-veiculo"] = "Escolha o veículo.";
    if (!posicaoValida(posicao)) problemas["mn-posicao"] = "Informe a posição com letras, números ou hífen (ex.: DE, T1E).";
    if (!lidoKm.ok) problemas["mn-km"] = lidoKm.mensagem;

    if (Object.keys(problemas).length > 0 || !lidoKm.ok) {
      mostrar(problemas, ORDEM);
      return false;
    }

    await pneusService.montar(pneu.id, {
      veiculoId: Number(veiculoId),
      posicao: posicao.trim().toUpperCase(),
      kmVeiculo: lidoKm.valor,
      observacoes: textoOuNulo(observacoes),
    });

    onMontado();
  }

  return (
    <FormularioEmModal
      titulo="Montar pneu"
      subtitulo={pneu.identificacao}
      icone={<Disc3 size={16} />}
      id="form-montar-pneu"
      rotuloDoEnvio="Montar"
      rotuloEnviando="Montando..."
      aoEnviar={montar}
      onClose={onClose}
    >
      <Campo id="mn-veiculo" rotulo="Veículo" obrigatorio erro={erros["mn-veiculo"]}>
        {(a) => (
          <CampoSelect {...a} value={veiculoId} onChange={(e) => { setVeiculoId(e.target.value); limpar("mn-veiculo"); }}>
            <option value="">Escolha...</option>
            {veiculos.map((v) => (
              <option key={v.id} value={v.id}>{v.placa} · {v.marca} {v.modelo}</option>
            ))}
          </CampoSelect>
        )}
      </Campo>

      <div className="grid gap-4 sm:grid-cols-2">
        <Campo id="mn-posicao" rotulo="Posição" obrigatorio erro={erros["mn-posicao"]} ajuda="Ex.: DE (dianteiro esquerdo), T1E (traseiro 1 esquerdo).">
          {(a) => (
            <CampoDeTexto {...a} maxLength={10} value={posicao} onChange={(e) => { setPosicao(e.target.value); limpar("mn-posicao"); }} />
          )}
        </Campo>
        <Campo id="mn-km" rotulo="Km do veículo" erro={erros["mn-km"]} ajuda="Para somar o que o pneu rodar.">
          {(a) => (
            <CampoDeTexto {...a} inputMode="numeric" value={km} onChange={(e) => { setKm(e.target.value); limpar("mn-km"); }} />
          )}
        </Campo>
      </div>

      <Campo id="mn-observacoes" rotulo="Observações">
        {(a) => <AreaDeTexto {...a} rows={2} maxLength={2000} value={observacoes} onChange={(e) => setObservacoes(e.target.value)} />}
      </Campo>
    </FormularioEmModal>
  );
}
