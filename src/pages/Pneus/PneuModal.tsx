import { useState } from "react";
import { Disc3 } from "lucide-react";
import { AreaDeTexto, Campo, CampoDeData, CampoDeTexto } from "../../components/ui/Campo";
import { CampoEmReais } from "../../components/frota/CampoEmReais";
import { useErrosDeCampo } from "../../hooks/useErrosDeCampo";
import { pneusService } from "../../services/pneus";
import { lerValorEmReais, valorEmReaisParaCampo } from "../../utils/numero";
import type { PneuDetalhe } from "../../types/pneus";
import { textoOuNulo } from "../Refrigeracao/leitura";
import { FormularioEmModal } from "./FormularioEmModal";
import { lerSulco, sulcoParaCampo } from "./leitura";

interface Props {
  /** `null` cadastra um pneu novo (sempre no estoque). */
  pneu: PneuDetalhe | null;
  onSalvo: () => void;
  onClose: () => void;
}

const ORDEM = ["pn-identificacao", "pn-sulco"];

/** Cadastro e edição dos dados do pneu. Situação e posição só mudam pelas ações (montar, desmontar...). */
export function PneuModal({ pneu, onSalvo, onClose }: Props) {
  const { erros, mostrar, limpar } = useErrosDeCampo();
  const [identificacao, setIdentificacao] = useState(pneu?.identificacao ?? "");
  const [marca, setMarca] = useState(pneu?.marca ?? "");
  const [modelo, setModelo] = useState(pneu?.modelo ?? "");
  const [medida, setMedida] = useState(pneu?.medida ?? "");
  const [dot, setDot] = useState(pneu?.dot ?? "");
  const [dataAquisicao, setDataAquisicao] = useState(pneu?.dataAquisicao ?? "");
  const [valor, setValor] = useState(valorEmReaisParaCampo(pneu?.valorAquisicao));
  const [erroDoValor, setErroDoValor] = useState<string | null>(null);
  const [sulcoInicial, setSulcoInicial] = useState(sulcoParaCampo(pneu?.sulcoInicialMm));
  const [observacoes, setObservacoes] = useState(pneu?.observacoes ?? "");

  async function salvar(): Promise<boolean | void> {
    const lidoSulco = lerSulco(sulcoInicial, "Sulco inicial");
    const lidoValor = lerValorEmReais(valor);
    const problemas: Record<string, string> = {};

    if (!identificacao.trim()) problemas["pn-identificacao"] = "Informe o número de fogo ou a identificação do pneu.";
    if (!lidoSulco.ok) problemas["pn-sulco"] = lidoSulco.mensagem;

    if (lidoValor.estado === "invalido") {
      setErroDoValor(lidoValor.mensagem);
    } else {
      setErroDoValor(null);
    }

    if (Object.keys(problemas).length > 0 || !lidoSulco.ok || lidoValor.estado === "invalido") {
      mostrar(problemas, ORDEM);
      return false;
    }

    const payload = {
      identificacao: identificacao.trim(),
      marca: textoOuNulo(marca),
      modelo: textoOuNulo(modelo),
      medida: textoOuNulo(medida),
      dot: textoOuNulo(dot),
      dataAquisicao: dataAquisicao || null,
      valorAquisicao: lidoValor.estado === "ok" ? lidoValor.valor : null,
      sulcoInicialMm: lidoSulco.valor,
      observacoes: textoOuNulo(observacoes),
    };

    if (pneu) {
      await pneusService.atualizar(pneu.id, payload);
    } else {
      await pneusService.criar(payload);
    }

    onSalvo();
  }

  return (
    <FormularioEmModal
      titulo={pneu ? "Editar pneu" : "Novo pneu"}
      subtitulo={pneu ? undefined : "Entra no estoque; depois você monta no veículo."}
      icone={<Disc3 size={16} />}
      id="form-pneu"
      aoEnviar={salvar}
      onClose={onClose}
    >
      <Campo id="pn-identificacao" rotulo="Número de fogo" obrigatorio erro={erros["pn-identificacao"]} ajuda="A marcação gravada no pneu.">
        {(a) => (
          <CampoDeTexto {...a} maxLength={40} value={identificacao} onChange={(e) => { setIdentificacao(e.target.value); limpar("pn-identificacao"); }} />
        )}
      </Campo>

      <div className="grid gap-4 sm:grid-cols-2">
        <Campo id="pn-marca" rotulo="Marca">
          {(a) => <CampoDeTexto {...a} maxLength={60} value={marca} onChange={(e) => setMarca(e.target.value)} />}
        </Campo>
        <Campo id="pn-modelo" rotulo="Modelo">
          {(a) => <CampoDeTexto {...a} maxLength={60} value={modelo} onChange={(e) => setModelo(e.target.value)} />}
        </Campo>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Campo id="pn-medida" rotulo="Medida" ajuda="Ex.: 295/80R22.5">
          {(a) => <CampoDeTexto {...a} maxLength={30} value={medida} onChange={(e) => setMedida(e.target.value)} />}
        </Campo>
        <Campo id="pn-dot" rotulo="DOT" ajuda="Semana e ano de fabricação.">
          {(a) => <CampoDeTexto {...a} maxLength={8} value={dot} onChange={(e) => setDot(e.target.value)} />}
        </Campo>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Campo id="pn-data" rotulo="Data da compra">
          {(a) => <CampoDeData {...a} value={dataAquisicao} onChange={(e) => setDataAquisicao(e.target.value)} />}
        </Campo>
        <CampoEmReais id="pn-valor" rotulo="Valor pago" valor={valor} onChange={(t) => { setValor(t); setErroDoValor(null); }} erro={erroDoValor} />
      </div>

      <Campo id="pn-sulco" rotulo="Sulco inicial (mm)" erro={erros["pn-sulco"]} ajuda="Profundidade do sulco quando novo ou recapado.">
        {(a) => (
          <CampoDeTexto {...a} inputMode="decimal" value={sulcoInicial} onChange={(e) => { setSulcoInicial(e.target.value); limpar("pn-sulco"); }} />
        )}
      </Campo>

      <Campo id="pn-observacoes" rotulo="Observações">
        {(a) => <AreaDeTexto {...a} rows={3} maxLength={2000} value={observacoes} onChange={(e) => setObservacoes(e.target.value)} />}
      </Campo>
    </FormularioEmModal>
  );
}
