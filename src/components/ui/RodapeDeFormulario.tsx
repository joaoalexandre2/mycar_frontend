import { Alert } from "./Alert";

/**
 * Faixa de baixo dos formulários em modal: o erro do envio e os botões de
 * cancelar e salvar. Vai na prop `rodape` do Modal para ficar sempre à vista.
 */
export function RodapeDeFormulario({
  formulario,
  erro,
  enviando,
  rotuloDoEnvio = "Salvar",
  rotuloEnviando = "Salvando...",
  onCancelar,
}: {
  /** O `id` do <form>: o botão fica fora dele (no rodapé) e liga-se por `form`. */
  formulario: string;
  erro: string | null;
  enviando: boolean;
  rotuloDoEnvio?: string;
  rotuloEnviando?: string;
  onCancelar: () => void;
}) {
  return (
    <div className="space-y-3">
      {erro && <Alert tone="danger">{erro}</Alert>}
      <div className="flex justify-end gap-2">
        <button
          type="button"
          onClick={onCancelar}
          className="h-10 rounded-lg border border-gray-200 px-4 text-xs font-semibold text-gray-600 hover:bg-gray-50"
        >
          Cancelar
        </button>
        <button
          type="submit"
          form={formulario}
          disabled={enviando}
          className="h-10 rounded-lg bg-blue-600 px-4 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
        >
          {enviando ? rotuloEnviando : rotuloDoEnvio}
        </button>
      </div>
    </div>
  );
}
