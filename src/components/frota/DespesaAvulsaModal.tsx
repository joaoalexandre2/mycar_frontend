import { useEffect, useState, type FormEvent } from "react";
import { Receipt } from "lucide-react";
import { Alert } from "../ui/Alert";
import { Modal } from "../ui/Modal";
import { despesasAvulsasService } from "../../services/financeiro";
import { usosService } from "../../services/frota";
import { mensagemErro } from "../../services/api";
import { dataISOLocal, formatarData } from "../../utils/formatters";
import { lerValorEmReais, valorEmReaisParaCampo } from "../../utils/numero";
import { CampoEmReais } from "./CampoEmReais";
import type { CategoriaDeDespesa, DespesaAvulsa, DespesaAvulsaPayload } from "../../types/financeiro";
import type { Motorista, UsoVeiculo } from "../../types/frota";
import type { VeiculoConta } from "../../types/conta";
import { classeDoCampo, classeDoRotulo } from "../ui/Campo";

interface Props {
  despesa: DespesaAvulsa | null;
  categorias: CategoriaDeDespesa[];
  veiculos: VeiculoConta[];
  motoristas: Motorista[];
  centros: { id: number; nome: string }[];
  onSalva: () => void;
  onClose: () => void;
}

/** Cadastro e edição de uma despesa avulsa (pedágio, estacionamento, lavagem...). */
export function DespesaAvulsaModal({ despesa, categorias, veiculos, motoristas, centros, onSalva, onClose }: Props) {
  const [categoriaId, setCategoriaId] = useState(String(despesa?.categoria?.id ?? ""));
  const [veiculoId, setVeiculoId] = useState(String(despesa?.veiculo?.id ?? ""));
  const [motoristaId, setMotoristaId] = useState(String(despesa?.motorista?.id ?? ""));
  const [centroId, setCentroId] = useState(String(despesa?.centroCusto?.id ?? ""));
  const [data, setData] = useState(despesa?.data ?? dataISOLocal());
  // O valor do servidor volta ao campo no formato que lerValorEmReais lê de novo ("1500,50").
  const [valor, setValor] = useState(valorEmReaisParaCampo(despesa?.valor));
  const [erroValor, setErroValor] = useState<string | null>(null);
  const [descricao, setDescricao] = useState(despesa?.descricao ?? "");
  const [comprovante, setComprovante] = useState(despesa?.comprovante ?? "");
  const [usoId, setUsoId] = useState("");
  const [viagens, setViagens] = useState<UsoVeiculo[]>([]);
  const [viagensIndisponiveis, setViagensIndisponiveis] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [salvando, setSalvando] = useState(false);

  // A viagem só se escolhe ao lançar a despesa: a API não devolve a viagem de uma despesa já gravada,
  // então na edição o campo não aparece (e a ligação que existir continua como está).
  useEffect(() => {
    if (despesa) return;

    let ativo = true;
    const ate = new Date();
    const de = new Date();
    de.setDate(de.getDate() - 60);

    usosService
      .listar({ de: dataISOLocal(de), ate: dataISOLocal(ate) })
      .then((usos) => {
        if (ativo) setViagens(usos.filter((u) => u.status === "em_uso" || u.status === "concluido").reverse());
      })
      .catch(() => {
        if (ativo) setViagensIndisponiveis(true);
      });

    return () => {
      ativo = false;
    };
  }, [despesa]);

  const viagemEscolhida = viagens.find((u) => String(u.id) === usoId);
  const categoriasAtivas = categorias.filter((c) => c.ativo || c.id === despesa?.categoria?.id);

  async function salvar(evento: FormEvent) {
    evento.preventDefault();
    setErro(null);

    if (!categoriaId) {
      setErro("Escolha a categoria da despesa.");
      return;
    }

    if (!data) {
      setErro("Informe a data da despesa.");
      return;
    }

    // O backend exige valor maior que zero (gt:0); "1500.50" não pode virar 150050.
    const valorLido = lerValorEmReais(valor);

    if (valorLido.estado !== "ok" || valorLido.valor <= 0) {
      setErroValor(valorLido.estado === "invalido" ? valorLido.mensagem : "Informe um valor maior que zero.");
      setErro("Corrija o valor da despesa.");
      return;
    }

    const valorNumero = valorLido.valor;

    const payload: DespesaAvulsaPayload = {
      categoriaId: Number(categoriaId),
      veiculoId: veiculoId ? Number(veiculoId) : null,
      motoristaId: motoristaId ? Number(motoristaId) : null,
      centroCustoId: centroId ? Number(centroId) : null,
      data,
      valor: valorNumero,
      descricao: descricao.trim() || null,
      comprovante: comprovante.trim() || null,
      ...(usoId ? { usoId: Number(usoId) } : {}),
    };

    try {
      setSalvando(true);

      if (despesa) {
        await despesasAvulsasService.atualizar(despesa.id, payload);
      } else {
        await despesasAvulsasService.criar(payload);
      }

      onSalva();
    } catch (error) {
      setErro(mensagemErro(error));
    } finally {
      setSalvando(false);
    }
  }

  return (
    <Modal
      titulo={despesa ? "Editar despesa" : "Nova despesa"}
      icone={<Receipt size={16} />}
      onClose={onClose}
      larguraMax="max-w-lg"
    >
      <form onSubmit={(e) => void salvar(e)} className="space-y-4 px-6 py-5">
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label htmlFor="despesa-data" className={classeDoRotulo}>Data</label>
            <input id="despesa-data" type="date" value={data} onChange={(e) => setData(e.target.value)} className={classeDoCampo} />
          </div>
          <CampoEmReais
            id="despesa-valor"
            rotulo="Valor (R$)"
            valor={valor}
            onChange={(texto) => {
              setValor(texto);
              setErroValor(null);
            }}
            erro={erroValor}
          />
        </div>

        <div>
          <label htmlFor="despesa-categoria" className={classeDoRotulo}>Categoria</label>
          <select id="despesa-categoria" value={categoriaId} onChange={(e) => setCategoriaId(e.target.value)} className={classeDoCampo}>
            <option value="">Escolha...</option>
            {categoriasAtivas.map((c) => (
              <option key={c.id} value={c.id}>{c.nome}</option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label htmlFor="despesa-veiculo" className={classeDoRotulo}>Veículo (opcional)</label>
            <select
              id="despesa-veiculo"
              value={viagemEscolhida ? String(viagemEscolhida.veiculoId) : veiculoId}
              disabled={!!viagemEscolhida}
              onChange={(e) => setVeiculoId(e.target.value)}
              className={classeDoCampo}
            >
              <option value="">Sem veículo</option>
              {veiculos.map((v) => (
                <option key={v.id} value={v.id}>{v.placa} · {v.marca} {v.modelo}</option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="despesa-motorista" className={classeDoRotulo}>Motorista (opcional)</label>
            <select id="despesa-motorista" value={motoristaId} onChange={(e) => setMotoristaId(e.target.value)} className={classeDoCampo}>
              <option value="">Sem motorista</option>
              {motoristas.map((m) => (
                <option key={m.id} value={m.id}>{m.nome}</option>
              ))}
            </select>
          </div>
        </div>

        {!despesa && (viagens.length > 0 || viagensIndisponiveis) && (
          <div>
            <label htmlFor="despesa-viagem" className={classeDoRotulo}>Viagem (opcional)</label>
            <select id="despesa-viagem" value={usoId} onChange={(e) => setUsoId(e.target.value)} className={classeDoCampo} disabled={viagensIndisponiveis}>
              <option value="">{viagensIndisponiveis ? "Não foi possível carregar as viagens" : "Sem viagem"}</option>
              {viagens.map((u) => (
                <option key={u.id} value={u.id}>
                  {formatarData(u.saidaEm ?? u.inicioPrevisto)} · {u.veiculo?.placa ?? "veículo"}
                  {u.origemLocal || u.destinoLocal ? ` · ${u.origemLocal ?? "—"} → ${u.destinoLocal ?? "—"}` : u.motorista ? ` · ${u.motorista}` : ""}
                </option>
              ))}
            </select>
            <p className="mt-1 text-xs text-gray-500">
              {viagemEscolhida ? "A despesa fica no veículo da viagem e entra no relatório Custo por viagem." : "Pedágio, estacionamento e outros gastos da viagem entram no relatório Custo por viagem."}
            </p>
          </div>
        )}

        <div>
          <label htmlFor="despesa-centro" className={classeDoRotulo}>Centro de custo (opcional)</label>
          <select id="despesa-centro" value={centroId} onChange={(e) => setCentroId(e.target.value)} className={classeDoCampo}>
            <option value="">Sem centro de custo</option>
            {centros.map((c) => (
              <option key={c.id} value={c.id}>{c.nome}</option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label htmlFor="despesa-descricao" className={classeDoRotulo}>Descrição</label>
            <input id="despesa-descricao" type="text" maxLength={160} value={descricao} onChange={(e) => setDescricao(e.target.value)} className={classeDoCampo} />
          </div>
          <div>
            <label htmlFor="despesa-comprovante" className={classeDoRotulo}>Nº do comprovante</label>
            <input id="despesa-comprovante" type="text" maxLength={80} value={comprovante} onChange={(e) => setComprovante(e.target.value)} className={classeDoCampo} />
          </div>
        </div>

        {erro && <Alert tone="danger">{erro}</Alert>}

        <div className="flex justify-end gap-2">
          <button type="button" onClick={onClose} className="h-10 rounded-lg border border-gray-200 px-4 text-xs font-semibold text-gray-600 hover:bg-gray-50">
            Cancelar
          </button>
          <button type="submit" disabled={salvando} className="h-10 rounded-lg bg-blue-600 px-4 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-60">
            {salvando ? "Salvando..." : "Salvar"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
