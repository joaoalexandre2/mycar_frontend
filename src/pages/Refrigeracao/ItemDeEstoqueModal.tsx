import { useState } from "react";
import { Package } from "lucide-react";
import { Campo, CampoDeTexto } from "../../components/ui/Campo";
import { useErrosDeCampo } from "../../hooks/useErrosDeCampo";
import { refrigeracaoService } from "../../services/refrigeracao";
import { lerNumeroBR } from "../../utils/numero";
import type { ItemDeEstoque } from "../../types/refrigeracao";
import { FormularioEmModal } from "../Pneus/FormularioEmModal";
import { textoOuNulo } from "./leitura";

interface Props {
  equipamentoId: number;
  /** `null` inclui um item novo. */
  item: ItemDeEstoque | null;
  onSalvo: () => void;
  onClose: () => void;
}

const ORDEM_DOS_CAMPOS = ["it-nome", "it-quantidade"];

/** Item de reposição do equipamento (jogo de correias, óleo em litros, fluido) e quanto há. */
export function ItemDeEstoqueModal({ equipamentoId, item, onSalvo, onClose }: Props) {
  const { erros, mostrar, limpar } = useErrosDeCampo();
  const [nome, setNome] = useState(item?.nome ?? "");
  const [unidade, setUnidade] = useState(item?.unidade ?? "");
  const [quantidade, setQuantidade] = useState(item ? String(item.quantidade).replace(".", ",") : "0");

  async function enviar(): Promise<boolean> {
    const lida = lerNumeroBR(quantidade, { pontoComoMilhar: false });
    const problemas: Record<string, string> = {};

    if (!nome.trim()) problemas["it-nome"] = "Dê um nome ao item.";
    if (lida.estado === "invalido" || (lida.estado === "ok" && lida.valor < 0)) {
      problemas["it-quantidade"] = "Informe a quantidade com números, como 2 ou 1,5.";
    }

    if (Object.keys(problemas).length > 0) {
      mostrar(problemas, ORDEM_DOS_CAMPOS);
      return false;
    }

    const payload = {
      nome: nome.trim(),
      unidade: textoOuNulo(unidade),
      quantidade: lida.estado === "ok" ? lida.valor : 0,
    };

    if (item) {
      await refrigeracaoService.atualizarItemDeEstoque(equipamentoId, item.id, payload);
    } else {
      await refrigeracaoService.criarItemDeEstoque(equipamentoId, payload);
    }

    onSalvo();

    return true;
  }

  return (
    <FormularioEmModal
      id="form-item-estoque"
      titulo={item ? "Editar item do inventário" : "Novo item do inventário"}
      subtitulo="O que acompanha o equipamento de reposição."
      icone={<Package size={16} />}
      aoEnviar={enviar}
      onClose={onClose}
    >
      <Campo id="it-nome" rotulo="Item" obrigatorio erro={erros["it-nome"]} ajuda="Ex.: jogo de correias, óleo, fluido.">
        {(a) => <CampoDeTexto {...a} maxLength={80} value={nome} onChange={(e) => { setNome(e.target.value); limpar("it-nome"); }} />}
      </Campo>

      <div className="grid gap-4 sm:grid-cols-2">
        <Campo id="it-quantidade" rotulo="Quantidade" erro={erros["it-quantidade"]}>
          {(a) => (
            <CampoDeTexto {...a} inputMode="decimal" value={quantidade} onChange={(e) => { setQuantidade(e.target.value); limpar("it-quantidade"); }} />
          )}
        </Campo>
        <Campo id="it-unidade" rotulo="Unidade" ajuda="Ex.: L. Vazio para peças.">
          {(a) => <CampoDeTexto {...a} maxLength={10} value={unidade} onChange={(e) => setUnidade(e.target.value)} />}
        </Campo>
      </div>
    </FormularioEmModal>
  );
}
