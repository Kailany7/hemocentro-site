import { createFileRoute, Link } from "@tanstack/react-router";
import { CalendarCheck2 } from "lucide-react";
import { useDoadorAuth } from "@/features/auth/use-doador-auth";
import { CampanhasAtivas } from "@/features/doador/components/campanhas-ativas";
import { LocaisColeta } from "@/features/doador/components/locais-coleta";
import { OrientacaoIntervaloDoacao } from "@/features/doador/components/orientacao-intervalo-doacao";
import { usePublicData } from "@/features/site/hooks/use-public-data";

export const Route = createFileRoute("/doador/")({
  head: () => ({
    meta: [
      { title: "Área do doador - HemoHelp" },
      { name: "description", content: "Acompanhe suas doações, campanhas e locais de coleta." },
    ],
  }),
  component: AreaDoador,
});

function AreaDoador() {
  const { doador } = useDoadorAuth();
  const primeiroNome = doador?.nome.trim().split(" ")[0] || "Doador";
  // Mesmas rotas publicas da landing, mas sem os dados fixos de exemplo.
  const { campanhas, locais, loading, erros } = usePublicData({ usarDadosFixos: false });

  return (
    <div className="mx-auto max-w-5xl px-5 py-10 lg:py-14">
      <div className="mb-8">
        <p className="text-sm font-bold uppercase tracking-[.18em] text-primary">Área do doador</p>
        <h1 className="mt-3 text-3xl font-extrabold tracking-tight sm:text-4xl">
          Olá, {primeiroNome}
        </h1>
        <p className="mt-2 max-w-2xl text-muted-foreground">
          Veja as campanhas ativas e encontre o ponto de coleta mais perto de você.
        </p>
      </div>

      <OrientacaoIntervaloDoacao />

      <section className="mt-8 flex flex-col gap-5 rounded-2xl border border-primary/20 bg-card p-5 shadow-panel sm:flex-row sm:items-center sm:justify-between sm:p-7">
        <div className="flex items-start gap-4">
          <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-primary-soft text-primary">
            <CalendarCheck2 className="size-6" />
          </span>
          <div>
            <h2 className="text-xl font-bold">Meu controle de doações</h2>
            <p className="mt-1 max-w-lg text-base text-muted-foreground">
              Consulte os meses em que você doou e acompanhe seu histórico em um só lugar.
            </p>
          </div>
        </div>
        <Link
          to="/doador/doacoes"
          className="inline-flex min-h-11 shrink-0 items-center justify-center rounded-xl bg-primary px-5 py-2.5 text-sm font-bold text-primary-foreground shadow-brand transition-colors hover:bg-primary/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          Acessar minhas doações
        </Link>
      </section>

      <div className="mt-8 grid gap-6 lg:grid-cols-2">
        <CampanhasAtivas campanhas={campanhas} loading={loading} erro={erros.campanhas} />
        <LocaisColeta campanhas={campanhas} locais={locais} loading={loading} erro={erros.locais} />
      </div>
    </div>
  );
}
