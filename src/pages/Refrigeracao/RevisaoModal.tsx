import { useState } from "react";
import { Wrench } from "lucide-react";
import { AreaDeTexto, Campo, CampoDeData, CampoDeTexto } from "../../components/ui/Campo";
import { CampoEmReais } from "../../components/frota/CampoEmReais";
import { useErrosDeCampo } from "../../hooks/useErrosDeCampo";
import { refrigeracaoService } from "../../services/refrigeracao";
import { dataISO, hojeISO } from "../../utils/formatters";
import { lerValorEmReais, valorEmReaisParaCampo } from "../../utils/numero";
import type { Revisao } from "../../types/refrigeracao";
import { FormularioEmModal } from "../Pneus/FormularioEmModal";
import { lerInteiroOpcional, numeroParaCampo, textoOuNulo } from "./leitura";

interface Props {
  equipamentoId: number;
  revisao: Revisao;
  onSalvo: () => void;
  onClose: () => void;
}

/** Corrige uma revisão já registrada: data, horímetro do dia, oficina, custo e observações. */
export function RevisaoModal({ equipamentoId, revisao, onSalvo, onClose }: Props) {
  const { erros, mostrar, limpar } = useErrosDeCampo();
  const [data, setData] = useState(dataISO(revisao.realizadoEm));
  const [horimetro, setHorimetro] = useState(numeroParaCampo(revisao.horimetro));
  const [oficina, setOficina] = useState(revisao.oficina ?? "");
  const [custo, setCusto] = useState(valorEmReaisParaCampo(revisao.custo));
  const [erroDoCusto, setErroDoCusto] = useState<string | null>(null);
  const [observacoes, setObservacoes] = useState(revisao.observacoes ?? "");

  async function enviar(): Promise<boolean> {
    const lidoHorimetro = lerInteiroOpcional(horimetro, "Horímetro");
    const lidoCusto = lerValorEmReais(custo);

    if (!lidoHorimetro.ok || lidoCusto.estado === "invalido") {
      setErroDoCusto(lidoCusto.estado === "invalido" ? lidoCusto.mensagem : null);
      mostrar(lidoHorimetro.ok ? {} : { "rv-horimetro": lidoHorimetro.mensagem }, ["rv-horimetro"]);
      return false;
    }

    setErroDoCusto(null);

    await refrigeracaoService.atualizarRevisao(equipamentoId, revisao.id, {
      realizadoEm: data || null,
      horimetro: lidoHorimetro.valor,
      oficina: textoOuNulo(oficina),
      custo: lidoCusto.estado === "ok" ? lidoCusto.valor : null,
      observacoes: textoOuNulo(observacoes),
    });

    onSalvo();

    return true;
  }

  return (
    <FormularioEmModal
      id="form-revisao"
      titulo="Corrigir revisão"
      subtitulo={revisao.plano ?? "Revisão"}
      icone={<Wrench size={16} />}
      aoEnviar={enviar}
      onClose={onClose}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <Campo id="rv-data" rotulo="Data da revisão">
          {(a) => <CampoDeData {...a} max={hojeISO()} value={data} onChange={(e) => setData(e.target.value)} />}
        </Campo>
        <Campo id="rv-horimetro" rotulo="Horímetro na revisão (h)" erro={erros["rv-horimetro"]}>
          {(a) => (
            <CampoDeTexto {...a} inputMode="numeric" value={horimetro} onChange={(e) => { setHorimetro(e.target.value); limpar("rv-horimetro"); }} />
          )}
        </Campo>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Campo id="rv-oficina" rotulo="Oficina">
          {(a) => <CampoDeTexto {...a} maxLength={120} value={oficina} onChange={(e) => setOficina(e.target.value)} />}
        </Campo>
        <CampoEmReais id="rv-custo" rotulo="Custo" valor={custo} onChange={(t) => { setCusto(t); setErroDoCusto(null); }} erro={erroDoCusto} />
      </div>

      <Campo id="rv-observacoes" rotulo="Observações">
        {(a) => <AreaDeTexto {...a} rows={3} maxLength={2000} value={observacoes} onChange={(e) => setObservacoes(e.target.value)} />}
      </Campo>
    </FormularioEmModal>
  );
}
