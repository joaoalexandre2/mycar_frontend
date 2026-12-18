import { useId, useState, type FormEvent } from "react";
import { CalendarPlus } from "lucide-react";
import { Alert } from "../ui/Alert";
import { Modal } from "../ui/Modal";
import { usosService } from "../../services/frota";
import { mensagemErro } from "../../services/api";
import { fimAoMudarInicio, hojeAs } from "../../utils/agenda";
import type { VeiculoConta } from "../../types/conta";
import type { CentroCusto, Motorista, UsoVeiculo } from "../../types/frota";
import { classeDaAreaDeTexto, classeDoCampo, classeDoRotulo } from "../ui/Campo";

/**
 * Reserva de um veículo: quem vai usar, quando e para quê. O servidor bloqueia
 * o mesmo veículo e o mesmo motorista no mesmo horário e a mensagem aparece aqui.
 */
export function UsoFormModal({
  uso,
  diaInicial,
  veiculos,
  motoristas,
  centros,
  modoMotorista,
  onSalvo,
  onClose,
}: {
  /** Vazio para uma reserva nova. */
  uso?: UsoVeiculo | null;
  /** "2026-11-10": dia clicado no calendário, para preencher o início e o fim. */
  diaInicial?: string;
  veiculos: VeiculoConta[];
  motoristas: Motorista[];
  centros: CentroCusto[];
  /** Quando quem reserva é o motorista: a reserva sai no centro dele, sem escolher motorista nem centro. */
  modoMotorista?: { centro: { id: number; nome: string } | null } | null;
  onSalvo: (uso: UsoVeiculo) => void;
  onClose: () => void;
}) {
  const emUso = uso?.status === "em_uso";

  const [veiculoId, setVeiculoId] = useState(uso ? String(uso.veiculoId) : "");
  const [motoristaId, setMotoristaId] = useState(uso?.motoristaId ? String(uso.motoristaId) : "");
  const [centroId, setCentroId] = useState(uso?.centroCustoId ? String(uso.centroCustoId) : "");
  const [inicio, setInicio] = useState(
    uso?.inicioPrevisto ?? (diaInicial ? `${diaInicial}T08:00` : hojeAs(8)),
  );
  const [fim, setFim] = useState(uso?.fimPrevisto ?? (diaInicial ? `${diaInicial}T18:00` : hojeAs(18)));
  const [finalidade, setFinalidade] = useState(uso?.finalidade ?? "");
  const [origemLocal, setOrigemLocal] = useState(uso?.origemLocal ?? "");
  const [destinoLocal, setDestinoLocal] = useState(uso?.destinoLocal ?? "");
  const [observacoes, setObservacoes] = useState(uso?.observacoes ?? "");
  const [erro, setErro] = useState<string | null>(null);
  const [salvando, setSalvando] = useState(false);
  const idFormulario = useId();

  /** Escolhido o veículo, sugere o centro de custo padrão dele (se ainda não escolheu outro). */
  function escolherVeiculo(id: string) {
    setVeiculoId(id);

    const padrao = veiculos.find((v) => String(v.id) === id)?.centroCustoId;

    if (padrao && !centroId) {
      setCentroId(String(padrao));
    }
  }

  async function salvar(evento: FormEvent) {
    evento.preventDefault();
    setErro(null);

    if (!veiculoId) {
      setErro("Escolha o veículo.");
      return;
    }

    if (!inicio || !fim) {
      setErro("Informe o início e o fim da reserva.");
      return;
    }

    if (fim <= inicio) {
      setErro("O fim da reserva precisa ser depois do início.");
      return;
    }

    const payload = {
      veiculo_conta_id: Number(veiculoId),
      motorista_id: motoristaId ? Number(motoristaId) : null,
      centro_custo_id: centroId ? Number(centroId) : null,
      inicio_previsto: inicio,
      fim_previsto: fim,
      finalidade: finalidade.trim() || null,
      origem_local: origemLocal.trim() || null,
      destino_local: destinoLocal.trim() || null,
      observacoes: observacoes.trim() || null,
    };

    try {
      setSalvando(true);
      onSalvo(uso ? await usosService.atualizar(uso.id, payload) : await usosService.criar(payload));
    } catch (error) {
      setErro(mensagemErro(error));
    } finally {
      setSalvando(false);
    }
  }

  return (
    <Modal
      titulo={uso ? "Editar uso do veículo" : "Reservar veículo"}
      subtitulo="Quem vai usar, quando e para quê."
      icone={<CalendarPlus size={16} />}
      onClose={onClose}
      larguraMax="max-w-xl"
      rodape={
        <div className="space-y-2">
          {erro && (
            <Alert tone="danger">
              {erro}
            </Alert>
          )}

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="h-11 flex-1 rounded-lg border border-gray-200 px-4 text-xs font-semibold text-gray-600 hover:bg-gray-50 sm:flex-none md:h-10"
            >
              Cancelar
            </button>
            {/* Fora do <form>, mas ligado a ele: o Enter num campo continua enviando. */}
            <button
              type="submit"
              form={idFormulario}
              disabled={salvando}
              className="h-11 flex-1 rounded-lg bg-blue-600 px-4 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-60 sm:flex-none md:h-10"
            >
              {salvando ? "Salvando..." : uso ? "Salvar alterações" : "Reservar"}
            </button>
          </div>
        </div>
      }
    >
      <form id={idFormulario} onSubmit={(e) => void salvar(e)} noValidate className="space-y-4 px-6 py-5">
        <div>
          <label htmlFor="uso-veiculo" className={classeDoRotulo}>
            Veículo
          </label>
          <select
            id="uso-veiculo"
            value={veiculoId}
            onChange={(e) => escolherVeiculo(e.target.value)}
            disabled={emUso}
            className={classeDoCampo}
          >
            <option value="">Selecione o veículo</option>
            {veiculos.map((v) => (
              <option key={v.id} value={v.id}>
                {v.placa} · {v.apelido || `${v.marca} ${v.modelo}`}
              </option>
            ))}
          </select>
        </div>

        {modoMotorista ? (
          <div className="space-y-2 rounded-lg border border-gray-200 bg-gray-50 px-4 py-3 text-xs text-gray-700">
            <p>Motorista: <span className="font-semibold">você</span></p>
            {modoMotorista.centro ? (
              <p>
                Centro de custo: <span className="font-semibold">{modoMotorista.centro.nome}</span>{" "}
                <span className="text-gray-500">(definido pelo gestor)</span>
              </p>
            ) : (
              <p role="alert" className="text-red-600">
                Você ainda não está amarrado a um centro de custo. Peça ao gestor.
              </p>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="uso-motorista" className={classeDoRotulo}>
                Motorista
              </label>
              <select
                id="uso-motorista"
                value={motoristaId}
                onChange={(e) => setMotoristaId(e.target.value)}
                className={classeDoCampo}
              >
                <option value="">Sem motorista definido</option>
                {motoristas.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.nome}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="uso-centro" className={classeDoRotulo}>
                Centro de custo
              </label>
              <select
                id="uso-centro"
                value={centroId}
                onChange={(e) => setCentroId(e.target.value)}
                className={classeDoCampo}
              >
                <option value="">Padrão do veículo</option>
                {centros.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.nome}
                  </option>
                ))}
              </select>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="uso-inicio" className={classeDoRotulo}>
              Início
            </label>
            <input
              id="uso-inicio"
              type="datetime-local"
              value={inicio}
              onChange={(e) => {
                const novo = e.target.value;

                // O fim acompanha o início: nunca fica antes dele.
                setFim((atual) => fimAoMudarInicio(inicio, novo, atual));
                setInicio(novo);
              }}
              disabled={emUso}
              required
              className={classeDoCampo}
            />
          </div>

          <div>
            <label htmlFor="uso-fim" className={classeDoRotulo}>
              Fim previsto
            </label>
            <input
              id="uso-fim"
              type="datetime-local"
              value={fim}
              min={inicio || undefined}
              onChange={(e) => setFim(e.target.value)}
              required
              className={classeDoCampo}
            />
          </div>
        </div>

        <div>
          <label htmlFor="uso-finalidade" className={classeDoRotulo}>
            Finalidade
          </label>
          <input
            id="uso-finalidade"
            type="text"
            value={finalidade}
            maxLength={160}
            onChange={(e) => setFinalidade(e.target.value)}
            placeholder="Ex.: visita a clientes, entrega em Campinas"
            className={classeDoCampo}
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="uso-origem" className={classeDoRotulo}>
              Origem
            </label>
            <input
              id="uso-origem"
              type="text"
              value={origemLocal}
              maxLength={160}
              onChange={(e) => setOrigemLocal(e.target.value)}
              placeholder="Ex.: Matriz, Porto Alegre"
              className={classeDoCampo}
            />
          </div>
          <div>
            <label htmlFor="uso-destino" className={classeDoRotulo}>
              Destino
            </label>
            <input
              id="uso-destino"
              type="text"
              value={destinoLocal}
              maxLength={160}
              onChange={(e) => setDestinoLocal(e.target.value)}
              placeholder="Ex.: Cliente em Campinas"
              className={classeDoCampo}
            />
          </div>
        </div>

        <div>
          <label htmlFor="uso-obs" className={classeDoRotulo}>
            Observações
          </label>
          <textarea
            id="uso-obs"
            value={observacoes}
            maxLength={2000}
            rows={2}
            onChange={(e) => setObservacoes(e.target.value)}
            className={classeDaAreaDeTexto}
          />
        </div>

      </form>
    </Modal>
  );
}
