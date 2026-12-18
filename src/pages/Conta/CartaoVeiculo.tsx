import type { ReactNode } from "react";
import {
  Camera,
  Car,
  ClipboardList,
  CircleDollarSign,
  FileText,
  Fuel,
  Pencil,
  QrCode,
  RefreshCw,
  ShieldCheck,
  Trash2,
} from "lucide-react";
import { Placa } from "../../components/veiculos/Placa";
import { placaValida } from "../../utils/placa";
import { formatarData, formatarKm, formatarMoeda } from "../../utils/formatters";
import { diasAteData } from "../../utils/prazos";
import type { OrigemKmConhecida, VeiculoConta } from "../../types/conta";
import { ROTULO_TIPO, temEstimativas, tipoDe } from "../../utils/tipoVeiculo";
import { Alert } from "../../components/ui/Alert";

export interface AcoesDoVeiculo {
  atualizarFipe: () => void;
  fotos: () => void;
  despesas: () => void;
  documentos: () => void;
  seguro: () => void;
  abastecimentos: () => void;
  editar: () => void;
  remover: () => void;
  /** Só na frota: corrige o km atual do veículo. */
  corrigirKm?: () => void;
  /** Só na frota (administrador e gestor): abre o QR Code do veículo para imprimir. */
  qrCode?: () => void;
  /** Só na frota (administrador e gestor): motorista atual, inventário e manual de revisões. */
  ficha?: () => void;
}

function Botao({
  titulo,
  aoClicar,
  perigo = false,
  desabilitado = false,
  children,
}: {
  titulo: string;
  aoClicar: () => void;
  perigo?: boolean;
  desabilitado?: boolean;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={aoClicar}
      disabled={desabilitado}
      title={titulo}
      aria-label={titulo}
      className={`flex h-9 w-9 items-center justify-center rounded-xl text-gray-500 transition disabled:opacity-50 ${
        perigo
          ? "hover:bg-red-50 hover:text-red-600"
          : "hover:bg-blue-50 hover:text-blue-600"
      }`}
    >
      {children}
    </button>
  );
}

/** Um imposto: rótulo, valor estimado em fonte condensada e a data (cor principal se perto). */
function Imposto({
  rotulo,
  valor,
  vencimento,
  aproximado = false,
  aliquotaMedia = false,
  isento = false,
}: {
  rotulo: string;
  valor: number | null;
  vencimento: string | null;
  /** Veículo isento: no lugar do valor e da data, mostra "Isento". */
  isento?: boolean;
  /** O valor é uma aproximação (IPVA = FIPE × alíquota): mostra "≈". */
  aproximado?: boolean;
  /** Faltou a alíquota do estado e foi usada a média do país. */
  aliquotaMedia?: boolean;
}) {
  const dias = vencimento ? diasAteData(vencimento) : null;
  const perto = dias !== null && dias <= 30;

  return (
    <div className="rounded-xl bg-gray-50 px-3 py-2.5">
      <p className="text-xs font-medium tracking-wide text-gray-500 uppercase">
        {rotulo}
      </p>
      {isento ? (
        <>
          <p className="font-display text-xl leading-tight font-semibold text-(--tom-success-texto)">
            Isento
          </p>
          <p className="text-xs text-gray-500">mais de 20 anos de fabricação</p>
        </>
      ) : (
        <p className="font-display text-xl leading-tight font-semibold text-gray-900">
          {valor !== null ? `${aproximado ? "≈ " : ""}${formatarMoeda(valor)}` : "—"}
        </p>
      )}
      {aliquotaMedia && valor !== null && !isento && (
        <p className="text-xs text-(--tom-warning-texto)">alíquota média do país</p>
      )}
      {vencimento && !isento && (
        <p
          className={`mt-0.5 text-xs ${
            perto ? "font-semibold text-(--tom-warning-texto)" : "text-gray-500"
          }`}
        >
          vence (est.) {formatarData(vencimento)}
        </p>
      )}
    </div>
  );
}

/**
 * Cartão de um veículo (estilo Pista): capa com a foto mais recente do álbum (ou o
 * desenho padrão), placa e nome por cima, valor FIPE em destaque, impostos estimados
 * e a fileira de ações.
 */
const ROTULO_ORIGEM_KM: Record<OrigemKmConhecida, string | null> = {
  hodometro: null,
  abastecimento: "abastecimento",
  servico: "serviço",
};

/**
 * A km que o cartão mostra é a km conhecida do backend (a mesma dos avisos por
 * km), com a data e a origem dela. Backend antigo, sem o campo: cai no km_atual.
 */
function kmDoCartao(veiculo: VeiculoConta): { valor: number | null; em: string | null; origem: string | null } {
  if (veiculo.kmConhecida !== null && veiculo.kmConhecida !== undefined) {
    return {
      valor: veiculo.kmConhecida,
      em: veiculo.kmConhecidaEm ?? null,
      origem: veiculo.kmConhecidaOrigem ? ROTULO_ORIGEM_KM[veiculo.kmConhecidaOrigem] : null,
    };
  }

  return { valor: veiculo.kmAtual, em: veiculo.kmAtual !== null ? veiculo.kmAtualizadoEm : null, origem: null };
}

export function CartaoVeiculo({
  veiculo,
  nome,
  consultandoFipe,
  acoes,
  podeGerir = true,
  acimaDaDobra = false,
}: {
  veiculo: VeiculoConta;
  nome: string;
  consultandoFipe: boolean;
  acoes: AcoesDoVeiculo;
  /** Quem só consulta a frota (motorista) não vê os botões de gestão: o backend barra mesmo assim. */
  podeGerir?: boolean;
  /**
   * O primeiro cartão da lista aparece sem rolar: a capa dele carrega logo, em vez
   * de esperar o `loading="lazy"` (que atrasaria a maior imagem da tela).
   */
  acimaDaDobra?: boolean;
}) {
  const km = kmDoCartao(veiculo);
  // A caixa da capa tem altura fixa (h-40): a imagem não empurra o cartão ao chegar.
  const carregamentoDaCapa = acimaDaDobra ? "eager" : "lazy";
  const temCodigoFipe = Boolean(
    veiculo.fipeMarcaId && veiculo.fipeModeloId && veiculo.fipeAno,
  );

  return (
    <article className="flex flex-col overflow-hidden rounded-3xl border border-gray-200 bg-white">
      <div className="relative h-40 bg-[#1A1C23]">
        {veiculo.fotoCapaUrl ? (
          <img
            src={veiculo.fotoCapaUrl}
            alt={`Foto de ${nome}`}
            loading={carregamentoDaCapa}
            decoding="async"
            className="h-full w-full object-cover"
          />
        ) : veiculo.fotoModelo ? (
          <img
            src={veiculo.fotoModelo.url}
            alt={`Foto ilustrativa do modelo ${veiculo.fotoModelo.modelo}`}
            loading={carregamentoDaCapa}
            decoding="async"
            className="h-full w-full object-cover"
          />
        ) : (
          <Car
            size={64}
            strokeWidth={1.2}
            className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-[#3A3F4B]"
            aria-hidden="true"
          />
        )}

        <div className="absolute top-3 right-3">
          <Placa placa={veiculo.placa} uf={veiculo.uf} />
        </div>

        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 to-transparent px-4 pt-8 pb-3">
          <h3 className="font-display truncate text-2xl leading-none font-bold tracking-wide text-white uppercase">
            {nome}
          </h3>
          <p className="mt-1 truncate text-xs text-white/75">
            {veiculo.marca} {veiculo.modelo} · {veiculo.anoCompleto}
            {!temEstimativas(tipoDe(veiculo.tipoVeiculo)) && ` · ${ROTULO_TIPO[tipoDe(veiculo.tipoVeiculo)]}`}
          </p>
        </div>
      </div>

      {/* No toque a faixa ganha 44px de altura e os links (inline, com
          padding vertical) ocupam essa altura toda; no mouse fica como antes. */}
      {!veiculo.fotoCapaUrl && veiculo.fotoModelo && (
        <p className="truncate border-b border-gray-100 px-4 py-1 text-xs text-gray-500 pointer-coarse:py-3.5">
          Foto ilustrativa do modelo ·{" "}
          {veiculo.fotoModelo.autor ? `${veiculo.fotoModelo.autor} · ` : ""}
          {veiculo.fotoModelo.licencaUrl ? (
            <a
              href={veiculo.fotoModelo.licencaUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="py-3.5 underline"
            >
              {veiculo.fotoModelo.licenca}
            </a>
          ) : (
            veiculo.fotoModelo.licenca
          )}
          {" · "}
          {veiculo.fotoModelo.pagina ? (
            <a
              href={veiculo.fotoModelo.pagina}
              target="_blank"
              rel="noopener noreferrer"
              className="py-3.5 underline"
            >
              {veiculo.fotoModelo.fonte}
            </a>
          ) : (
            veiculo.fotoModelo.fonte
          )}
        </p>
      )}

      <div className="flex flex-1 flex-col gap-3 p-4">
        {!placaValida(veiculo.placa) && (
          <Alert tone="danger" className="font-semibold">
            A placa "{veiculo.placa}" está fora do padrão. Toque em editar e
            corrija a placa (ABC1234 ou ABC1D23).
          </Alert>
        )}

        <div className="flex items-end justify-between gap-3">
          <div className="valor-fluido-pai flex-1">
            <p className="text-xs font-medium tracking-wide text-gray-500 uppercase">
              Valor na FIPE
            </p>
            <p className="font-display valor-fluido leading-none font-bold text-gray-900">
              {veiculo.fipeValor !== null ? formatarMoeda(veiculo.fipeValor) : "—"}
            </p>
          </div>
          {veiculo.fipeValor !== null && veiculo.fipeConsultadoEm && (
            <p className="text-xs text-gray-500">
              em {formatarData(veiculo.fipeConsultadoEm)}
            </p>
          )}
        </div>

        {veiculo.uf || veiculo.isentoIpva ? (
          <div className="grid grid-cols-2 gap-2">
            <Imposto
              rotulo="IPVA"
              valor={veiculo.ipvaEstimado}
              vencimento={veiculo.proximoVencimentoIpva}
              aproximado
              aliquotaMedia={veiculo.ipvaAliquotaMedia}
              isento={veiculo.isentoIpva}
            />
            <Imposto
              rotulo="Licenciamento"
              valor={veiculo.licenciamentoValor}
              vencimento={veiculo.proximoVencimentoLicenciamento}
            />
          </div>
        ) : (
          <p className="rounded-xl bg-gray-50 px-3 py-2.5 text-xs text-gray-500">
            {temEstimativas(tipoDe(veiculo.tipoVeiculo))
              ? "Informe o estado de emplacamento (editar) para ver o IPVA e o licenciamento estimados."
              : "Informe o estado de emplacamento (editar) para ver o IPVA estimado e as datas de vencimento."}
          </p>
        )}

        {!temEstimativas(tipoDe(veiculo.tipoVeiculo)) && (veiculo.uf || veiculo.isentoIpva) && (
          <p className="text-xs text-gray-500">
            O valor do licenciamento é estimado só para carros; as datas seguem o final da placa.
            {tipoDe(veiculo.tipoVeiculo) === "moto" &&
              " Motos de baixa cilindrada podem ser isentas de IPVA em alguns estados."}
          </p>
        )}

        {(km.valor !== null || acoes.corrigirKm) && (
          <p className="text-xs text-gray-600">
            Km atual{" "}
            <span className="font-semibold text-gray-900">{formatarKm(km.valor)}</span>
            {km.em && ` · em ${formatarData(km.em)}`}
            {km.origem && ` (${km.origem})`}
            {acoes.corrigirKm && (
              <button
                type="button"
                onClick={acoes.corrigirKm}
                className="-my-3.5 ml-1 inline-flex min-h-11 items-center px-1 font-semibold text-blue-600 hover:text-blue-700"
              >
                {km.valor === null ? "informar" : "corrigir"}
              </button>
            )}
          </p>
        )}

        {veiculo.motorista && (
          <p className="text-xs text-gray-600">
            Motorista atual <span className="font-semibold text-gray-900">{veiculo.motorista}</span>
          </p>
        )}

        {veiculo.possivelIsencaoIpva && (
          <p className="text-xs text-(--tom-warning-texto)">
            Carro com 15 a 20 anos: alguns estados isentam o IPVA. Confira na Sefaz.
          </p>
        )}

        {veiculo.revisaoPrevistaEm && (
          <p className="text-xs text-gray-600">
            Revisão em{" "}
            <span className="font-semibold text-gray-900">
              {formatarData(veiculo.revisaoPrevistaEm)}
            </span>
          </p>
        )}

        {podeGerir && (
        <div className="mt-auto flex flex-wrap items-center justify-between gap-y-1 border-t border-gray-100 pt-3">
          <div className="flex items-center">
            <Botao titulo="Abastecimentos e consumo" aoClicar={acoes.abastecimentos}>
              <Fuel size={16} />
            </Botao>
            {acoes.ficha && (
              <Botao titulo="Ficha: motorista, inventário e manual" aoClicar={acoes.ficha}>
                <ClipboardList size={16} />
              </Botao>
            )}
            {acoes.qrCode && (
              <Botao titulo="QR Code do veículo" aoClicar={acoes.qrCode}>
                <QrCode size={16} />
              </Botao>
            )}
            <Botao titulo="Álbum de fotos" aoClicar={acoes.fotos}>
              <Camera size={16} />
            </Botao>
            <Botao titulo="Despesas: combustível, serviços e seguro" aoClicar={acoes.despesas}>
              <CircleDollarSign size={16} />
            </Botao>
            <Botao titulo="Documentos: CRLV e vencimentos" aoClicar={acoes.documentos}>
              <FileText size={16} />
            </Botao>
            <Botao titulo="Seguro: apólice e propostas" aoClicar={acoes.seguro}>
              <ShieldCheck size={16} />
            </Botao>
          </div>

          <div className="flex items-center">
            {temCodigoFipe && (
              <Botao
                titulo="Atualizar valor na FIPE"
                aoClicar={acoes.atualizarFipe}
                desabilitado={consultandoFipe}
              >
                <RefreshCw size={16} className={consultandoFipe ? "animate-spin" : ""} />
              </Botao>
            )}
            <Botao titulo="Editar" aoClicar={acoes.editar}>
              <Pencil size={16} />
            </Botao>
            <Botao titulo="Remover" aoClicar={acoes.remover} perigo>
              <Trash2 size={16} />
            </Botao>
          </div>
        </div>
        )}
      </div>
    </article>
  );
}
