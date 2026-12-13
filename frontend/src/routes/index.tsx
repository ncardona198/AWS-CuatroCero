import { createFileRoute } from "@tanstack/react-router";
import { TramiteFacilApp } from "@/components/TramiteFacilApp";

// The home route ships no og:image, so serve-time hosting can inject the
// project's social preview (explicit og:image or latest screenshot).
export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Trámite Fácil — Entiende tu trámite en minutos" },
      {
        name: "description",
        content:
          "Sube un documento burocrático y recibe una guía paso a paso en lenguaje claro, con lectura en voz alta y letra grande.",
      },
      { property: "og:title", content: "Trámite Fácil — Entiende tu trámite en minutos" },
      {
        property: "og:description",
        content: "Convierte documentos burocráticos en una guía paso a paso, en lenguaje claro.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

function Index() {
  return <TramiteFacilApp />;
}
