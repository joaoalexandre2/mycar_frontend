import { useState, type FormEvent } from "react";
import { Wrench } from "lucide-react";
import { Modal } from "../../components/ui/Modal";
import { AreaDeTexto, Campo, CampoDeData, CampoDeTexto } from "../../components/ui/Campo";
import { CampoEmReais } from "../../components/frota/CampoEmReais";
import { RodapeDeFormulario } from "../../components/ui/RodapeDeFormulario";
import { useEnvio } from "../../hooks/useEnvio";
import { useErrosDeCampo } from "../../hooks/useErrosDeCampo";
import { mensagemErro } from "../../services/api";
import { refrigeracaoService } from "../../services/refrigeracao";
import { hojeISO } from "../../utils/formatters";
import { lerValorEmReais } from "../../utils/numero";
import type { LinhaDePreventiva } from "../../types/refrigeracao";
import { lerInteiroOpcional, textoOuNulo } from "./leitura";

interface Props {
  linha: LinhaDePreventiva;
  onRegistrada: () => void;
  onClose: () => void;
}

/** Registra a revisão feita; o próximo vencimento é recalculado a partir dela. */
export function ExecucaoModal({ linha, onRegistrada, onClose }: Props) {
  const { enviando, enviar } = useEnvio();
  const { erros, mostrar, limpar } = useErrosDeCampo();
  const [erro, setErro] = useState<string | null>(null);
  const [data, setData] = useState(hojeISO());
  const [horimetro, setHorimetro] = useState("");
  const [oficina, setOficina] = useState("");
  const [custo, setCusto] = useState("");
  const [erroDoCusto, setErroDoCusto] = useState<string | null>(null);
  const [observacoes, setObservacoes] = useState("");

  async function registrar(evento: FormEvent) {
    evento.preventDefault();
    setErro(null);

    const lidoHorimetro = lerInteiroOpcional(horimetro, "Horímetro");
    const lidoCusto = lerValorEmReais(custo);

    if (!lidoHorimetro.ok || lidoCusto.estado === "invalido") {
      setErroDoCusto(lidoCusto.estado === "invalido" ? lidoCusto.mensagem : null);
      mostrar(lidoHorimetro.ok ? {} : { "ex-horimetro": lidoHorimetro.mensagem }, ["ex-horimetro"]);
      return;
    }

    setErroDoCusto(null);

    await enviar(async () => {
      try {
        await refrigeracaoService.registrarExecucao(linha.equipamentoId, {
          planoId: linha.planoId,
          realizadoEm: data || null,
          horimetro: lidoHorimetro.valor,
          oficina: textoOuNulo(oficina),
          custo: lidoCusto.estado === "ok" ? lidoCusto.valor : null,
          observacoes: textoOuNulo(observacoes),
        });
        onRegistrada();
      } catch (error) {
        setErro(mensagemErro(error));
      }
    });
  }

  return (
    <Modal
      titulo="Registrar revisão"
      subtitulo={`${linha.identificacao ?? `Equipamento #${linha.equipamentoId}`} · ${linha.plano}`}
      icone={<Wrench size={16} />}
      onClose={onClose}
      rodape={
        <RodapeDeFormulario
          formulario="form-execucao"
          erro={erro}
          enviando={enviando}
          rotuloDoEnvio="Registrar"
          rotuloEnviando="Registrando..."
          onCancelar={onClose}
        />
      }
    >
      <form id="form-execucao" onSubmit={(e) => void registrar(e)} noValidate className="space-y-4 px-6 py-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <Campo id="ex-data" rotulo="Data da revisão" ajuda="Vazio vale hoje.">
            {(a) => <CampoDeData {...a} max={hojeISO()} value={data} onChange={(e) => setData(e.target.value)} />}
          </Campo>
          <Campo id="ex-horimetro" rotulo="Horímetro na revisão (h)" erro={erros["ex-horimetro"]} ajuda="Obrigatório para planos por horas.">
            {(a) => (
              <CampoDeTexto {...a} inputMode="numeric" value={horimetro} onChange={(e) => { setHorimetro(e.target.value); limpar("ex-horimetro"); }} />
            )}
          </Campo>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Campo id="ex-oficina" rotulo="Oficina">
            {(a) => <CampoDeTexto {...a} maxLength={120} value={oficina} onChange={(e) => setOficina(e.target.value)} />}
          </Campo>
          <CampoEmReais id="ex-custo" rotulo="Custo" valor={custo} onChange={(t) => { setCusto(t); setErroDoCusto(null); }} erro={erroDoCusto} />
        </div>

        <Campo id="ex-observacoes" rotulo="Observações">
          {(a) => <AreaDeTexto {...a} rows={3} maxLength={2000} value={observacoes} onChange={(e) => setObservacoes(e.target.value)} />}
        </Campo>
      </form>
    </Modal>
  );
}
