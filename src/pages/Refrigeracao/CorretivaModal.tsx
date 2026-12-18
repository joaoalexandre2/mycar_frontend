import { useState } from "react";
import { Hammer } from "lucide-react";
import { AreaDeTexto, Campo, CampoDeData, CampoDeTexto, CampoSelect } from "../../components/ui/Campo";
import { CampoEmReais } from "../../components/frota/CampoEmReais";
import { useErrosDeCampo } from "../../hooks/useErrosDeCampo";
import { refrigeracaoService } from "../../services/refrigeracao";
import { dataISO } from "../../utils/formatters";
import { lerValorEmReais, valorEmReaisParaCampo } from "../../utils/numero";
import { SITUACOES_DA_CORRETIVA, type Corretiva, type SituacaoDaCorretiva } from "../../types/refrigeracao";
import { FormularioEmModal } from "../Pneus/FormularioEmModal";
import { lerInteiroOpcional, numeroParaCampo, textoOuNulo } from "./leitura";

interface Props {
  equipamentoId: number;
  /** `null` registra uma corretiva nova. */
  corretiva: Corretiva | null;
  onSalvo: () => void;
  onClose: () => void;
}

const ORDEM_DOS_CAMPOS = ["co-descricao", "co-horimetro"];

/** Manutenção corretiva: o conserto fora do plano de preventiva (feito ou ainda pendente). */
export function CorretivaModal({ equipamentoId, corretiva, onSalvo, onClose }: Props) {
  const { erros, mostrar, limpar } = useErrosDeCampo();
  const [descricao, setDescricao] = useState(corretiva?.descricao ?? "");
  const [situacao, setSituacao] = useState<SituacaoDaCorretiva>(corretiva?.situacao ?? "feito");
  const [data, setData] = useState(dataISO(corretiva?.realizadoEm));
  const [horimetro, setHorimetro] = useState(numeroParaCampo(corretiva?.horimetro));
  const [oficina, setOficina] = useState(corretiva?.oficina ?? "");
  const [custo, setCusto] = useState(valorEmReaisParaCampo(corretiva?.custo));
  const [erroDoCusto, setErroDoCusto] = useState<string | null>(null);

  async function enviar(): Promise<boolean> {
    const lidoHorimetro = lerInteiroOpcional(horimetro, "Horímetro");
    const lidoCusto = lerValorEmReais(custo);
    const problemas: Record<string, string> = {};

    if (!descricao.trim()) problemas["co-descricao"] = "Descreva o serviço.";
    if (!lidoHorimetro.ok) problemas["co-horimetro"] = lidoHorimetro.mensagem;

    if (Object.keys(problemas).length > 0 || lidoCusto.estado === "invalido") {
      setErroDoCusto(lidoCusto.estado === "invalido" ? lidoCusto.mensagem : null);
      mostrar(problemas, ORDEM_DOS_CAMPOS);
      return false;
    }

    setErroDoCusto(null);

    const payload = {
      descricao: descricao.trim(),
      situacao,
      realizadoEm: data || null,
      horimetro: lidoHorimetro.ok ? lidoHorimetro.valor : null,
      oficina: textoOuNulo(oficina),
      custo: lidoCusto.estado === "ok" ? lidoCusto.valor : null,
    };

    if (corretiva) {
      await refrigeracaoService.atualizarCorretiva(equipamentoId, corretiva.id, payload);
    } else {
      await refrigeracaoService.criarCorretiva(equipamentoId, payload);
    }

    onSalvo();

    return true;
  }

  return (
    <FormularioEmModal
      id="form-corretiva"
      titulo={corretiva ? "Editar manutenção corretiva" : "Nova manutenção corretiva"}
      subtitulo="Conserto fora do plano: vazamento, troca de peça, motor..."
      icone={<Hammer size={16} />}
      aoEnviar={enviar}
      onClose={onClose}
    >
      <Campo id="co-descricao" rotulo="Serviço" obrigatorio erro={erros["co-descricao"]}>
        {(a) => (
          <AreaDeTexto {...a} rows={3} maxLength={2000} value={descricao} onChange={(e) => { setDescricao(e.target.value); limpar("co-descricao"); }} />
        )}
      </Campo>

      <div className="grid gap-4 sm:grid-cols-2">
        <Campo id="co-situacao" rotulo="Situação">
          {(a) => (
            <CampoSelect {...a} value={situacao} onChange={(e) => setSituacao(e.target.value as SituacaoDaCorretiva)}>
              {Object.entries(SITUACOES_DA_CORRETIVA).map(([valor, texto]) => (
                <option key={valor} value={valor}>{texto}</option>
              ))}
            </CampoSelect>
          )}
        </Campo>
        <Campo id="co-data" rotulo="Data do serviço">
          {(a) => <CampoDeData {...a} value={data} onChange={(e) => setData(e.target.value)} />}
        </Campo>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Campo id="co-horimetro" rotulo="Horímetro (h)" erro={erros["co-horimetro"]}>
          {(a) => (
            <CampoDeTexto {...a} inputMode="numeric" value={horimetro} onChange={(e) => { setHorimetro(e.target.value); limpar("co-horimetro"); }} />
          )}
        </Campo>
        <Campo id="co-oficina" rotulo="Oficina">
          {(a) => <CampoDeTexto {...a} maxLength={120} value={oficina} onChange={(e) => setOficina(e.target.value)} />}
        </Campo>
      </div>

      <CampoEmReais id="co-custo" rotulo="Custo" valor={custo} onChange={(t) => { setCusto(t); setErroDoCusto(null); }} erro={erroDoCusto} />
    </FormularioEmModal>
  );
}
