import { useState } from "react";
import { CalendarClock, ClipboardList, Snowflake, Tags } from "lucide-react";
import { Abas, type ItemDeAba } from "../../components/ui/Abas";
import { useCarregarLista } from "../../hooks/useCarregarLista";
import { useUsuarioDaFrota } from "../../hooks/usePodeNaFrota";
import { refrigeracaoService } from "../../services/refrigeracao";
import { ehAdministradorOuGestor } from "../../utils/permissoes";
import type { Fabricante, ModeloDeRefrigeracao } from "../../types/refrigeracao";
import { CadastrosDeRefrigeracao } from "../Refrigeracao/CadastrosDeRefrigeracao";
import { ListaDeEquipamentos } from "../Refrigeracao/ListaDeEquipamentos";
import { PainelPreventiva } from "../Refrigeracao/PainelPreventiva";
import { PlanosPreventivos } from "../Refrigeracao/PlanosPreventivos";

type Aba = "preventiva" | "equipamentos" | "planos" | "cadastros";

const ABAS: readonly ItemDeAba<Aba>[] = [
  { chave: "preventiva", titulo: "Preventiva", icone: CalendarClock },
  { chave: "equipamentos", titulo: "Equipamentos", icone: Snowflake },
  { chave: "planos", titulo: "Planos", icone: ClipboardList },
  { chave: "cadastros", titulo: "Fabricantes e modelos", icone: Tags },
];

/**
 * Refrigeração da frota: o que vence primeiro, os equipamentos e em que veículo estão,
 * os planos de preventiva e o catálogo de fabricantes e modelos. Todos da frota veem;
 * cadastrar e registrar revisão é só de administrador e gestor (o backend também barra).
 */
export function Refrigeracao() {
  const gerencia = ehAdministradorOuGestor(useUsuarioDaFrota());
  const [aba, setAba] = useState<Aba>("preventiva");
  const [fabricantes, setFabricantes] = useState<Fabricante[]>([]);
  const [modelos, setModelos] = useState<ModeloDeRefrigeracao[]>([]);

  // O catálogo serve às abas de equipamentos e planos: carrega uma vez e recarrega quando muda.
  const catalogo = useCarregarLista("catalogo", async (ativo) => {
    const [listaDeFabricantes, listaDeModelos] = await Promise.all([
      refrigeracaoService.listarFabricantes(),
      refrigeracaoService.listarModelos(),
    ]);

    if (ativo()) {
      setFabricantes(listaDeFabricantes);
      setModelos(listaDeModelos);
    }
  });

  return (
    <div className="space-y-6 p-4 sm:p-8">
      {catalogo.erro && (
        <p role="alert" className="text-xs text-(--tom-danger-texto)">
          Não foi possível carregar fabricantes e modelos ({catalogo.erro}).{" "}
          <button type="button" onClick={catalogo.recarregar} className="font-semibold underline">Tentar de novo</button>
        </p>
      )}

      <Abas itens={ABAS} atual={aba} onMudar={setAba} rotulo="Refrigeração">
        <div className="pt-5">
          {aba === "preventiva" && <PainelPreventiva gerencia={gerencia} />}
          {aba === "equipamentos" && <ListaDeEquipamentos gerencia={gerencia} modelos={modelos} />}
          {aba === "planos" && <PlanosPreventivos gerencia={gerencia} modelos={modelos} />}
          {aba === "cadastros" && (
            <CadastrosDeRefrigeracao gerencia={gerencia} fabricantes={fabricantes} modelos={modelos} onMudou={catalogo.recarregar} />
          )}
        </div>
      </Abas>
    </div>
  );
}
