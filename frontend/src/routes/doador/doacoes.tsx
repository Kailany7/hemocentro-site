import { createFileRoute, Link } from "@tanstack/react-router";
import { ControleDoacoes } from "@/features/doador/components/controle-doacoes";

export const Route = createFileRoute("/doador/doacoes")({
  head: () => ({
    meta: [
      { title: "Minhas doações - HemoHelp" },
      { name: "description", content: "Registre e acompanhe suas doações por mês." },
    ],
  }),
  component: PaginaDoacoes,
});

function PaginaDoacoes() {
  return (
    <div className="mx-auto max-w-5xl px-5 py-8 sm:py-12">
      <Link
        to="/doador"
        className="inline-flex min-h-11 items-center rounded-lg text-sm font-semibold text-primary hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
      >
        Voltar à área do doador
      </Link>
      <ControleDoacoes />
    </div>
  );
}
