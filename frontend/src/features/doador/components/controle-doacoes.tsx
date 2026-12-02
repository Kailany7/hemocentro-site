import { useEffect, useState } from "react";
import { CalendarDays, Check, ChevronLeft, ChevronRight, Heart, LockKeyhole } from "lucide-react";
import { toast } from "sonner";
import {
  buscarDoacoes,
  escolherGeneroDoacao,
  registrarDoacao,
  removerDoacao,
  type GeneroDoacao,
  type HistoricoDoacoes,
} from "@/features/auth/doador-auth-service";

const MESES = [
  "Janeiro",
  "Fevereiro",
  "Março",
  "Abril",
  "Maio",
  "Junho",
  "Julho",
  "Agosto",
  "Setembro",
  "Outubro",
  "Novembro",
  "Dezembro",
];
const posicao = (ano: number, mes: number) => ano * 12 + mes - 1;

export function ControleDoacoes() {
  const [hoje] = useState(() => new Date());
  const [ano, setAno] = useState(() => new Date().getFullYear());
  const [historico, setHistorico] = useState<HistoricoDoacoes | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [salvando, setSalvando] = useState(false);

  useEffect(() => {
    let ativo = true;
    buscarDoacoes()
      .then((dados) => {
        if (ativo) setHistorico(dados);
      })
      .catch((erro: unknown) => {
        if (ativo)
          toast.error(
            erro instanceof Error ? erro.message : "Não foi possível carregar as doações.",
          );
      })
      .finally(() => {
        if (ativo) setCarregando(false);
      });
    return () => {
      ativo = false;
    };
  }, []);

  async function executar(acao: () => Promise<HistoricoDoacoes>, mensagem: string) {
    if (salvando) return;
    setSalvando(true);
    try {
      setHistorico(await acao());
      toast.success(mensagem);
    } catch (erro) {
      toast.error(
        erro instanceof Error ? erro.message : "Não foi possível salvar. Tente novamente.",
      );
    } finally {
      setSalvando(false);
    }
  }

  const genero = historico?.genero;
  const intervalo = genero === "homem" ? 3 : 4;
  const marcadas = historico?.doacoes ?? [];
  const totalAno = marcadas.filter((d) => d.ano === ano).length;

  return (
    <section
      aria-labelledby="titulo-doacoes"
      className="mt-8 overflow-hidden rounded-3xl border border-border bg-card shadow-panel"
    >
      <div className="border-b border-border bg-gradient-to-br from-primary-soft via-card to-card p-5 sm:p-8">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-start lg:justify-between">
          <div className="max-w-xl">
            <span className="inline-flex items-center gap-2 rounded-full bg-card px-3 py-1 text-sm font-semibold text-primary shadow-sm">
              <Heart className="size-4" /> Meu histórico
            </span>
            <h2
              id="titulo-doacoes"
              className="mt-4 text-2xl font-extrabold tracking-tight sm:text-3xl"
            >
              Suas doações, mês a mês
            </h2>
            <p className="mt-2 text-base text-muted-foreground">
              Marque os meses em que você doou sangue e acompanhe seu histórico ao longo do ano.
            </p>
          </div>
          <div className="rounded-2xl border border-border bg-card p-4 shadow-sm sm:min-w-64">
            <p className="text-sm font-semibold text-muted-foreground">
              Selecione para organizar seu calendário
            </p>
            <div
              role="group"
              aria-label="Intervalo de doação"
              className="mt-3 grid grid-cols-2 gap-1 rounded-full bg-secondary p-1"
            >
              {(["homem", "mulher"] as const).map((opcao: GeneroDoacao) => (
                <button
                  key={opcao}
                  type="button"
                  aria-pressed={genero === opcao}
                  disabled={salvando || carregando || !historico}
                  onClick={() =>
                    void executar(() => escolherGeneroDoacao(opcao), "Calendário atualizado.")
                  }
                  className={`min-h-11 rounded-full px-4 text-sm font-bold transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:opacity-60 ${genero === opcao ? "bg-primary text-primary-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"}`}
                >
                  {opcao === "homem" ? "Homem" : "Mulher"}
                </button>
              ))}
            </div>
            <p className="mt-3 text-sm text-muted-foreground" role="status">
              {genero
                ? `Intervalo de ${genero === "homem" ? "60" : "90"} dias: os ${genero === "homem" ? "2" : "3"} meses seguintes ficam bloqueados após cada marcação.`
                : "Escolha uma opção para começar."}
            </p>
          </div>
        </div>
      </div>

      <div className="p-5 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-sm font-semibold uppercase tracking-widest text-muted-foreground">
              Calendário
            </p>
            <h3 className="mt-1 text-xl font-bold">
              {ano}{" "}
              <span className="ml-2 text-base font-medium text-muted-foreground">
                · {totalAno} {totalAno === 1 ? "doação" : "doações"} neste ano
              </span>
            </h3>
            {historico && (
              <p className="mt-1 text-sm text-muted-foreground">
                Total registrado: {historico.totalDoacoes}
              </p>
            )}
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              aria-label="Ano anterior"
              onClick={() => setAno((a) => Math.max(2000, a - 1))}
              disabled={ano <= 2000}
              className="flex size-11 items-center justify-center rounded-xl border border-border hover:bg-secondary disabled:opacity-40"
            >
              <ChevronLeft className="size-5" />
            </button>
            <button
              type="button"
              aria-label="Próximo ano"
              onClick={() => setAno((a) => Math.min(hoje.getFullYear(), a + 1))}
              disabled={ano >= hoje.getFullYear()}
              className="flex size-11 items-center justify-center rounded-xl border border-border hover:bg-secondary disabled:opacity-40"
            >
              <ChevronRight className="size-5" />
            </button>
          </div>
        </div>

        {carregando ? (
          <p className="mt-6 text-base text-muted-foreground" role="status">
            Carregando seu histórico...
          </p>
        ) : !historico ? (
          <div className="mt-6">
            <p className="text-base text-muted-foreground">
              Não foi possível carregar seu histórico.
            </p>
            <button
              type="button"
              className="mt-3 rounded-xl border border-border px-4 py-2 font-semibold"
              onClick={() => {
                setCarregando(true);
                buscarDoacoes()
                  .then(setHistorico)
                  .catch((erro: unknown) =>
                    toast.error(erro instanceof Error ? erro.message : "Falha ao carregar."),
                  )
                  .finally(() => setCarregando(false));
              }}
            >
              Tentar novamente
            </button>
          </div>
        ) : (
          <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {MESES.map((nome, indice) => {
              const mes = indice + 1;
              const atual = posicao(ano, mes);
              const marcada = marcadas.some((d) => d.ano === ano && d.mes === mes);
              const bloqueada =
                !marcada &&
                !!genero &&
                marcadas.some((d) => Math.abs(posicao(d.ano, d.mes) - atual) < intervalo);
              const futura = atual > posicao(hoje.getFullYear(), hoje.getMonth() + 1);
              const disponivel = !!genero && !bloqueada && !futura;
              const desabilitada = salvando || (!marcada && !disponivel);
              const descricao = marcada
                ? "Doação registrada · toque para remover"
                : futura
                  ? "Mês futuro"
                  : bloqueada
                    ? "Intervalo de espera"
                    : !genero
                      ? "Selecione homem ou mulher"
                      : "Disponível para registrar";
              return (
                <button
                  key={nome}
                  type="button"
                  disabled={desabilitada}
                  aria-pressed={marcada}
                  aria-label={`${nome} de ${ano}: ${marcada ? "doação registrada, ativar para remover" : descricao}`}
                  onClick={() =>
                    void executar(
                      marcada ? () => removerDoacao(ano, mes) : () => registrarDoacao(ano, mes),
                      marcada ? "Marcação removida." : `${nome} registrado no seu histórico.`,
                    )
                  }
                  className={`flex min-h-32 w-full flex-col items-start rounded-2xl border p-4 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:cursor-default ${marcada ? "border-success bg-success-soft hover:border-success hover:bg-success-soft/70" : bloqueada ? "border-border bg-muted/70" : futura || !genero ? "border-border bg-card" : "border-primary/30 bg-card hover:border-primary hover:bg-primary-soft/40"}`}
                >
                  <span
                    className={`flex size-9 items-center justify-center rounded-xl ${marcada ? "bg-success text-white" : bloqueada ? "bg-secondary text-muted-foreground" : "bg-primary-soft text-primary"}`}
                  >
                    {marcada ? (
                      <Check className="size-5" />
                    ) : bloqueada ? (
                      <LockKeyhole className="size-4" />
                    ) : (
                      <CalendarDays className="size-4" />
                    )}
                  </span>
                  <span className="mt-3 text-base font-bold">{nome}</span>
                  <span className="mt-1 text-sm text-muted-foreground">{descricao}</span>
                </button>
              );
            })}
          </div>
        )}
        <p className="mt-6 text-sm text-muted-foreground">
          O bloqueio é uma orientação por mês. Para saber o intervalo exato em dias e sua aptidão,
          confirme a data da última doação com o hemocentro.
        </p>
      </div>
    </section>
  );
}
