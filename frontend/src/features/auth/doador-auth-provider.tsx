import { useNavigate } from "@tanstack/react-router";
import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import { toast } from "sonner";
import {
  buscarPerfilDoador,
  ErroApi,
  lerToken,
  removerToken,
  type Doador,
} from "./doador-auth-service";
import { DoadorAuthContext } from "./use-doador-auth";

// Carrega o perfil do doador logado e mantém o nome disponível para a área do doador.
export function DoadorAuthProvider({ children }: { children: ReactNode }) {
  const navigate = useNavigate();
  const [doador, setDoador] = useState<Doador | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [erroPerfil, setErroPerfil] = useState<string | null>(null);
  const [tentativa, setTentativa] = useState(0);

  const sair = useCallback(() => {
    removerToken();
    setDoador(null);
    void navigate({ to: "/doador/login", replace: true });
  }, [navigate]);

  // Mantém o contexto em sincronia depois de um PATCH no perfil.
  const atualizarDoador = useCallback((novo: Doador) => setDoador(novo), []);

  useEffect(() => {
    setCarregando(true);
    setErroPerfil(null);
    // Sem token não há o que carregar: volta para o login.
    if (!lerToken()) {
      void navigate({ to: "/doador/login", replace: true });
      return;
    }

    let ativo = true;

    buscarPerfilDoador()
      .then((perfil) => {
        if (ativo) setDoador(perfil);
      })
      .catch((erro: unknown) => {
        if (!ativo) return;

        // Token inválido ou expirado: limpa a sessão e manda de volta ao login.
        if (erro instanceof ErroApi && erro.status === 401) {
          removerToken();
          setDoador(null);
          void navigate({ to: "/doador/login", replace: true });
          return;
        }

        const mensagem =
          erro instanceof Error ? erro.message : "Não foi possível carregar seu perfil.";
        setErroPerfil(mensagem);
        toast.error(mensagem);
      })
      .finally(() => {
        if (ativo) setCarregando(false);
      });

    return () => {
      ativo = false;
    };
  }, [navigate, tentativa]);

  const valor = useMemo(
    () => ({ doador, carregando, sair, atualizarDoador }),
    [doador, carregando, sair, atualizarDoador],
  );

  if (carregando) {
    return (
      <div className="landing flex min-h-screen items-center justify-center bg-background">
        <p className="text-sm text-muted-foreground">Carregando sua área...</p>
      </div>
    );
  }

  if (erroPerfil) {
    return (
      <div className="landing flex min-h-screen items-center justify-center bg-background p-5">
        <div className="max-w-md text-center" role="alert">
          <h1 className="text-xl font-bold">Não foi possível carregar seu perfil</h1>
          <p className="mt-3 text-muted-foreground">{erroPerfil}</p>
          <div className="mt-5 flex justify-center gap-3">
            <button
              type="button"
              onClick={() => setTentativa((valor) => valor + 1)}
              className="rounded-lg bg-primary px-4 py-3 font-semibold text-primary-foreground"
            >
              Tentar novamente
            </button>
            <button
              type="button"
              onClick={sair}
              className="rounded-lg border border-border px-4 py-3 font-semibold"
            >
              Voltar ao login
            </button>
          </div>
        </div>
      </div>
    );
  }
  return <DoadorAuthContext.Provider value={valor}>{children}</DoadorAuthContext.Provider>;
}
