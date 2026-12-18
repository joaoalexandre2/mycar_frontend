import { useState, type FormEvent } from "react";
import { CalendarClock } from "lucide-react";
import { Modal } from "../../components/ui/Modal";
import { AreaDeTexto, Campo, CampoDeTexto, CampoSelect } from "../../components/ui/Campo";
import { RodapeDeFormulario } from "../../components/ui/RodapeDeFormulario";
import { useEnvio } from "../../hooks/useEnvio";
import { useErrosDeCampo } from "../../hooks/useErrosDeCampo";
import { mensagemErro } from "../../services/api";
import { refrigeracaoService } from "../../services/refrigeracao";
import type { ModeloDeRefrigeracao, PlanoPreventivo } from "../../types/refrigeracao";
import { lerInteiroOpcional, numeroParaCampo, textoOuNulo } from "./leitura";

interface Props {
  /** `null` cadastra um plano novo. */
  plano: PlanoPreventivo | null;
  modelos: ModeloDeRefrigeracao[];
  onSalvo: () => void;
  onClose: () => void;
}

const ORDEM_DOS_CAMPOS = ["pl-nome", "pl-dias", "pl-horas", "pl-antec-dias", "pl-antec-horas"];

/** Plano de preventiva: de quanto em quanto tempo (dias, horas ou os dois) e com que antecedência avisar. */
export function PlanoModal({ plano, modelos, onSalvo, onClose }: Props) {
  const { enviando, enviar } = useEnvio();
  const { erros, mostrar, limpar } = useErrosDeCampo();
  const [erro, setErro] = useState<string | null>(null);
  const [nome, setNome] = useState(plano?.nome ?? "");
  const [descricao, setDescricao] = useState(plano?.descricao ?? "");
  const [modeloId, setModeloId] = useState(numeroParaCampo(plano?.modeloId));
  const [dias, setDias] = useState(numeroParaCampo(plano?.intervaloDias));
  const [horas, setHoras] = useState(numeroParaCampo(plano?.intervaloHoras));
  const [antecedenciaDias, setAntecedenciaDias] = useState(String(plano?.antecedenciaDias ?? 15));
  const [antecedenciaHoras, setAntecedenciaHoras] = useState(String(plano?.antecedenciaHoras ?? 100));
  const [ativo, setAtivo] = useState(plano?.ativo ?? true);

  async function salvar(evento: FormEvent) {
    evento.preventDefault();
    setErro(null);

    const lidoDias = lerInteiroOpcional(dias, "Intervalo em dias");
    const lidoHoras = lerInteiroOpcional(horas, "Intervalo em horas");
    const lidoAntecedenciaDias = lerInteiroOpcional(antecedenciaDias, "Antecedência em dias");
    const lidoAntecedenciaHoras = lerInteiroOpcional(antecedenciaHoras, "Antecedência em horas");

    const problemas: Record<string, string> = {};
    if (!nome.trim()) problemas["pl-nome"] = "Dê um nome ao plano.";
    if (!lidoDias.ok) problemas["pl-dias"] = lidoDias.mensagem;
    if (!lidoHoras.ok) problemas["pl-horas"] = lidoHoras.mensagem;
    if (!lidoAntecedenciaDias.ok) problemas["pl-antec-dias"] = lidoAntecedenciaDias.mensagem;
    if (!lidoAntecedenciaHoras.ok) problemas["pl-antec-horas"] = lidoAntecedenciaHoras.mensagem;

    if (!lidoDias.ok || !lidoHoras.ok || !lidoAntecedenciaDias.ok || !lidoAntecedenciaHoras.ok) {
      mostrar(problemas, ORDEM_DOS_CAMPOS);
      return;
    }

    // O plano precisa de pelo menos um intervalo: sem ele não há como calcular o vencimento.
    if (!lidoDias.valor && !lidoHoras.valor) {
      problemas["pl-dias"] = "Informe o intervalo em dias, em horas, ou nos dois.";
    }

    if (Object.keys(problemas).length > 0) {
      mostrar(problemas, ORDEM_DOS_CAMPOS);
      return;
    }

    await enviar(async () => {
      try {
        const payload = {
          nome: nome.trim(),
          descricao: textoOuNulo(descricao),
          modeloId: modeloId ? Number(modeloId) : null,
          intervaloDias: lidoDias.valor || null,
          intervaloHoras: lidoHoras.valor || null,
          antecedenciaDias: lidoAntecedenciaDias.valor ?? 15,
          antecedenciaHoras: lidoAntecedenciaHoras.valor ?? 100,
          ativo,
        };

        if (plano) {
          await refrigeracaoService.atualizarPlano(plano.id, payload);
        } else {
          await refrigeracaoService.criarPlano(payload);
        }

        onSalvo();
      } catch (error) {
        setErro(mensagemErro(error));
      }
    });
  }

  return (
    <Modal
      titulo={plano ? "Editar plano" : "Novo plano de preventiva"}
      subtitulo="Vence o que chegar primeiro: a data ou as horas de uso."
      icone={<CalendarClock size={16} />}
      onClose={onClose}
      rodape={<RodapeDeFormulario formulario="form-plano" erro={erro} enviando={enviando} onCancelar={onClose} />}
    >
      <form id="form-plano" onSubmit={(e) => void salvar(e)} noValidate className="space-y-4 px-6 py-5">
        <Campo id="pl-nome" rotulo="Nome do plano" obrigatorio erro={erros["pl-nome"]}>
          {(a) => (
            <CampoDeTexto {...a} maxLength={80} value={nome} onChange={(e) => { setNome(e.target.value); limpar("pl-nome"); }} />
          )}
        </Campo>

        <Campo id="pl-descricao" rotulo="O que a revisão inclui" ajuda="Ex.: filtros, correias, óleo do motor, fluido.">
          {(a) => <AreaDeTexto {...a} rows={2} maxLength={2000} value={descricao} onChange={(e) => setDescricao(e.target.value)} />}
        </Campo>

        <Campo id="pl-modelo" rotulo="Vale para" ajuda="Todos os modelos, ou só um deles.">
          {(a) => (
            <CampoSelect {...a} value={modeloId} onChange={(e) => setModeloId(e.target.value)}>
              <option value="">Todos os modelos</option>
              {modelos.map((m) => (
                <option key={m.id} value={m.id}>{m.fabricante ? `${m.fabricante} · ` : ""}{m.nome}</option>
              ))}
            </CampoSelect>
          )}
        </Campo>

        <div className="grid gap-4 sm:grid-cols-2">
          <Campo id="pl-dias" rotulo="A cada (dias)" erro={erros["pl-dias"]} ajuda="Ex.: 180 para seis meses.">
            {(a) => (
              <CampoDeTexto {...a} inputMode="numeric" value={dias} onChange={(e) => { setDias(e.target.value); limpar("pl-dias"); }} />
            )}
          </Campo>
          <Campo id="pl-horas" rotulo="A cada (horas de uso)" erro={erros["pl-horas"]} ajuda="Ex.: 1000.">
            {(a) => (
              <CampoDeTexto {...a} inputMode="numeric" value={horas} onChange={(e) => { setHoras(e.target.value); limpar("pl-horas"); }} />
            )}
          </Campo>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Campo id="pl-antec-dias" rotulo="Avisar com (dias)" erro={erros["pl-antec-dias"]}>
            {(a) => (
              <CampoDeTexto {...a} inputMode="numeric" value={antecedenciaDias} onChange={(e) => { setAntecedenciaDias(e.target.value); limpar("pl-antec-dias"); }} />
            )}
          </Campo>
          <Campo id="pl-antec-horas" rotulo="Avisar com (horas)" erro={erros["pl-antec-horas"]}>
            {(a) => (
              <CampoDeTexto {...a} inputMode="numeric" value={antecedenciaHoras} onChange={(e) => { setAntecedenciaHoras(e.target.value); limpar("pl-antec-horas"); }} />
            )}
          </Campo>
        </div>

        {plano && (
          <label className="flex items-center gap-2 text-xs text-gray-700">
            <input type="checkbox" checked={ativo} onChange={(e) => setAtivo(e.target.checked)} className="h-4 w-4 rounded border-gray-300" />
            Plano ativo (desativado, ele deixa de aparecer nos vencimentos)
          </label>
        )}
      </form>
    </Modal>
  );
}
