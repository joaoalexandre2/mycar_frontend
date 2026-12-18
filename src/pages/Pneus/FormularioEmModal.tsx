import { useState, type FormEvent, type ReactNode } from "react";
import { Modal } from "../../components/ui/Modal";
import { RodapeDeFormulario } from "../../components/ui/RodapeDeFormulario";
import { useEnvio } from "../../hooks/useEnvio";
import { mensagemErro } from "../../services/api";

interface Props {
  titulo: string;
  subtitulo?: string;
  icone: ReactNode;
  /** Id do <form>: o botão de envio fica no rodapé do modal e se liga a ele. */
  id: string;
  rotuloDoEnvio?: string;
  rotuloEnviando?: string;
  /**
   * Valida e envia. Devolva `false` quando a validação barrou (o formulário já mostrou os
   * erros no campo); um erro lançado pela API aparece no rodapé.
   */
  aoEnviar: () => Promise<boolean | void>;
  onClose: () => void;
  children: ReactNode;
}

/** Modal com formulário, envio travado contra clique duplo e o erro da API no rodapé. */
export function FormularioEmModal({
  titulo,
  subtitulo,
  icone,
  id,
  rotuloDoEnvio,
  rotuloEnviando,
  aoEnviar,
  onClose,
  children,
}: Props) {
  const { enviando, enviar } = useEnvio();
  const [erro, setErro] = useState<string | null>(null);

  async function submeter(evento: FormEvent) {
    evento.preventDefault();
    setErro(null);

    await enviar(async () => {
      try {
        await aoEnviar();
      } catch (error) {
        setErro(mensagemErro(error));
      }
    });
  }

  return (
    <Modal
      titulo={titulo}
      subtitulo={subtitulo}
      icone={icone}
      onClose={onClose}
      rodape={
        <RodapeDeFormulario
          formulario={id}
          erro={erro}
          enviando={enviando}
          rotuloDoEnvio={rotuloDoEnvio}
          rotuloEnviando={rotuloEnviando}
          onCancelar={onClose}
        />
      }
    >
      <form id={id} onSubmit={(e) => void submeter(e)} noValidate className="space-y-4 px-6 py-5">
        {children}
      </form>
    </Modal>
  );
}
