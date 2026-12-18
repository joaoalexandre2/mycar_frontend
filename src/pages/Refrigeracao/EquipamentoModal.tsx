import { useState, type FormEvent } from "react";
import { Snowflake } from "lucide-react";
import { Modal } from "../../components/ui/Modal";
import { AreaDeTexto, Campo, CampoDeData, CampoDeTexto, CampoSelect } from "../../components/ui/Campo";
import { RodapeDeFormulario } from "../../components/ui/RodapeDeFormulario";
import { useEnvio } from "../../hooks/useEnvio";
import { useErrosDeCampo } from "../../hooks/useErrosDeCampo";
import { mensagemErro } from "../../services/api";
import { refrigeracaoService } from "../../services/refrigeracao";
import { dataISO } from "../../utils/formatters";
import {
  SITUACOES_DO_EQUIPAMENTO,
  type EquipamentoDetalhe,
  type EquipamentoPayload,
  type ModeloDeRefrigeracao,
  type SituacaoDoEquipamento,
} from "../../types/refrigeracao";
import type { VeiculoConta } from "../../types/conta";
import { lerInteiroOpcional, numeroParaCampo, textoOuNulo } from "./leitura";

interface Props {
  /** `null` cadastra um equipamento novo. */
  equipamento: EquipamentoDetalhe | null;
  modelos: ModeloDeRefrigeracao[];
  veiculos: VeiculoConta[];
  onSalvo: () => void;
  onClose: () => void;
}

const ORDEM_DOS_CAMPOS = ["eq-ano", "eq-horimetro", "eq-btu", "eq-tensao"];

/** Cadastro e edição de um equipamento de refrigeração (a troca de veículo é pela transferência). */
export function EquipamentoModal({ equipamento, modelos, veiculos, onSalvo, onClose }: Props) {
  const { enviando, enviar } = useEnvio();
  const { erros, mostrar, limpar } = useErrosDeCampo();
  const [erro, setErro] = useState<string | null>(null);

  const [identificacao, setIdentificacao] = useState(equipamento?.identificacao ?? "");
  const [motorista, setMotorista] = useState(equipamento?.motorista ?? "");
  const [numeroSerie, setNumeroSerie] = useState(equipamento?.numeroSerie ?? "");
  const [modeloId, setModeloId] = useState(numeroParaCampo(equipamento?.modeloId));
  const [veiculoId, setVeiculoId] = useState("");
  const [situacao, setSituacao] = useState<SituacaoDoEquipamento>(equipamento?.situacao ?? "disponivel");
  const [ano, setAno] = useState(numeroParaCampo(equipamento?.anoFabricacao));
  const [dataAquisicao, setDataAquisicao] = useState(dataISO(equipamento?.dataAquisicao));
  const [dataInstalacao, setDataInstalacao] = useState(dataISO(equipamento?.dataInstalacao));
  const [garantiaAte, setGarantiaAte] = useState(dataISO(equipamento?.garantiaAte));
  const [fornecedor, setFornecedor] = useState(equipamento?.fornecedor ?? "");
  const [horimetro, setHorimetro] = useState(numeroParaCampo(equipamento?.horimetro));
  const [horimetroZerado, setHorimetroZerado] = useState(false);
  const [refrigerante, setRefrigerante] = useState(equipamento?.refrigerante ?? "");
  const [btu, setBtu] = useState(numeroParaCampo(equipamento?.capacidadeBtu));
  const [tensao, setTensao] = useState(numeroParaCampo(equipamento?.tensaoV));
  const [observacoes, setObservacoes] = useState(equipamento?.observacoes ?? "");

  async function salvar(evento: FormEvent) {
    evento.preventDefault();
    setErro(null);

    const lidoAno = lerInteiroOpcional(ano, "Ano de fabricação");
    const lidoHorimetro = lerInteiroOpcional(horimetro, "Horímetro");
    const lidoBtu = lerInteiroOpcional(btu, "Capacidade");
    const lidoTensao = lerInteiroOpcional(tensao, "Tensão");

    const problemas: Record<string, string> = {};
    if (!lidoAno.ok) problemas["eq-ano"] = lidoAno.mensagem;
    if (!lidoHorimetro.ok) problemas["eq-horimetro"] = lidoHorimetro.mensagem;
    if (!lidoBtu.ok) problemas["eq-btu"] = lidoBtu.mensagem;
    if (!lidoTensao.ok) problemas["eq-tensao"] = lidoTensao.mensagem;

    if (!lidoAno.ok || !lidoHorimetro.ok || !lidoBtu.ok || !lidoTensao.ok) {
      mostrar(problemas, ORDEM_DOS_CAMPOS);
      return;
    }

    const payload: EquipamentoPayload = {
      modeloId: modeloId ? Number(modeloId) : null,
      identificacao: textoOuNulo(identificacao),
      motorista: textoOuNulo(motorista),
      numeroSerie: textoOuNulo(numeroSerie),
      anoFabricacao: lidoAno.valor,
      dataAquisicao: dataAquisicao || null,
      dataInstalacao: dataInstalacao || null,
      fornecedor: textoOuNulo(fornecedor),
      garantiaAte: garantiaAte || null,
      horimetro: lidoHorimetro.valor,
      ...(equipamento && horimetroZerado ? { horimetroZerado: true } : {}),
      refrigerante: textoOuNulo(refrigerante),
      capacidadeBtu: lidoBtu.valor,
      tensaoV: lidoTensao.valor,
      observacoes: textoOuNulo(observacoes),
      // O veículo só se escolhe no cadastro; depois disso a troca é pela transferência, que fica no histórico.
      ...(equipamento ? { situacao } : { veiculoContaId: veiculoId ? Number(veiculoId) : null }),
    };

    await enviar(async () => {
      try {
        if (equipamento) {
          await refrigeracaoService.atualizarEquipamento(equipamento.id, payload);
        } else {
          await refrigeracaoService.criarEquipamento(payload);
        }

        onSalvo();
      } catch (error) {
        setErro(mensagemErro(error));
      }
    });
  }

  return (
    <Modal
      titulo={equipamento ? "Editar equipamento" : "Novo equipamento"}
      subtitulo="Equipamento de refrigeração (baú frigorífico, ar-condicionado e similares)."
      icone={<Snowflake size={16} />}
      larguraMax="max-w-2xl"
      onClose={onClose}
      rodape={
        <RodapeDeFormulario formulario="form-equipamento" erro={erro} enviando={enviando} onCancelar={onClose} />
      }
    >
      <form id="form-equipamento" onSubmit={(e) => void salvar(e)} noValidate className="space-y-4 px-6 py-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <Campo id="eq-identificacao" rotulo="Identificação" ajuda="Como a equipe chama: “Frio 03”.">
            {(a) => <CampoDeTexto {...a} maxLength={40} value={identificacao} onChange={(e) => setIdentificacao(e.target.value)} />}
          </Campo>
          <Campo id="eq-motorista" rotulo="Motorista atual" ajuda="Quem opera o equipamento hoje.">
            {(a) => <CampoDeTexto {...a} maxLength={80} value={motorista} onChange={(e) => setMotorista(e.target.value)} />}
          </Campo>
          <Campo id="eq-serie" rotulo="Número de série">
            {(a) => <CampoDeTexto {...a} maxLength={60} value={numeroSerie} onChange={(e) => setNumeroSerie(e.target.value)} />}
          </Campo>
          <Campo id="eq-modelo" rotulo="Modelo">
            {(a) => (
              <CampoSelect {...a} value={modeloId} onChange={(e) => setModeloId(e.target.value)}>
                <option value="">Sem modelo</option>
                {modelos.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.fabricante ? `${m.fabricante} · ` : ""}{m.nome}
                  </option>
                ))}
              </CampoSelect>
            )}
          </Campo>
          {equipamento ? (
            <Campo id="eq-situacao" rotulo="Situação">
              {(a) => (
                <CampoSelect {...a} value={situacao} onChange={(e) => setSituacao(e.target.value as SituacaoDoEquipamento)}>
                  {Object.entries(SITUACOES_DO_EQUIPAMENTO).map(([valor, texto]) => (
                    <option key={valor} value={valor}>{texto}</option>
                  ))}
                </CampoSelect>
              )}
            </Campo>
          ) : (
            <Campo id="eq-veiculo" rotulo="Veículo" ajuda="Deixe em branco para guardar no estoque.">
              {(a) => (
                <CampoSelect {...a} value={veiculoId} onChange={(e) => setVeiculoId(e.target.value)}>
                  <option value="">Estoque (sem veículo)</option>
                  {veiculos.map((v) => (
                    <option key={v.id} value={v.id}>{v.placa} · {v.marca} {v.modelo}</option>
                  ))}
                </CampoSelect>
              )}
            </Campo>
          )}
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <Campo id="eq-ano" rotulo="Ano de fabricação" erro={erros["eq-ano"]}>
            {(a) => (
              <CampoDeTexto {...a} inputMode="numeric" value={ano} onChange={(e) => { setAno(e.target.value); limpar("eq-ano"); }} />
            )}
          </Campo>
          <Campo id="eq-horimetro" rotulo="Horímetro (h)" erro={erros["eq-horimetro"]}>
            {(a) => (
              <CampoDeTexto {...a} inputMode="numeric" value={horimetro} onChange={(e) => { setHorimetro(e.target.value); limpar("eq-horimetro"); }} />
            )}
          </Campo>
          <Campo id="eq-fornecedor" rotulo="Fornecedor">
            {(a) => <CampoDeTexto {...a} maxLength={120} value={fornecedor} onChange={(e) => setFornecedor(e.target.value)} />}
          </Campo>
        </div>

        {equipamento && (
          <label className="flex items-center gap-2 text-xs text-gray-700">
            <input
              type="checkbox"
              checked={horimetroZerado}
              onChange={(e) => setHorimetroZerado(e.target.checked)}
              className="h-4 w-4 rounded border-gray-300"
            />
            Horímetro zerado (troca do motor ou do horímetro): aceita um valor menor que o atual
          </label>
        )}

        <div className="grid gap-4 sm:grid-cols-3">
          <Campo id="eq-aquisicao" rotulo="Data de aquisição">
            {(a) => <CampoDeData {...a} value={dataAquisicao} onChange={(e) => setDataAquisicao(e.target.value)} />}
          </Campo>
          <Campo id="eq-instalacao" rotulo="Data de instalação" ajuda="Base da primeira preventiva.">
            {(a) => <CampoDeData {...a} value={dataInstalacao} onChange={(e) => setDataInstalacao(e.target.value)} />}
          </Campo>
          <Campo id="eq-garantia" rotulo="Garantia até">
            {(a) => <CampoDeData {...a} value={garantiaAte} onChange={(e) => setGarantiaAte(e.target.value)} />}
          </Campo>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <Campo id="eq-refrigerante" rotulo="Gás refrigerante">
            {(a) => <CampoDeTexto {...a} maxLength={40} value={refrigerante} onChange={(e) => setRefrigerante(e.target.value)} />}
          </Campo>
          <Campo id="eq-btu" rotulo="Capacidade (BTU)" erro={erros["eq-btu"]}>
            {(a) => (
              <CampoDeTexto {...a} inputMode="numeric" value={btu} onChange={(e) => { setBtu(e.target.value); limpar("eq-btu"); }} />
            )}
          </Campo>
          <Campo id="eq-tensao" rotulo="Tensão (V)" erro={erros["eq-tensao"]}>
            {(a) => (
              <CampoDeTexto {...a} inputMode="numeric" value={tensao} onChange={(e) => { setTensao(e.target.value); limpar("eq-tensao"); }} />
            )}
          </Campo>
        </div>

        <Campo id="eq-observacoes" rotulo="Observações">
          {(a) => <AreaDeTexto {...a} rows={3} maxLength={2000} value={observacoes} onChange={(e) => setObservacoes(e.target.value)} />}
        </Campo>
      </form>
    </Modal>
  );
}
