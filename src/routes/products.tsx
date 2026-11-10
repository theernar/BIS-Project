import { createFileRoute } from "@tanstack/react-router";
import { ProductWorkspace } from "@/components/crm/ProductWorkspace";

export const Route = createFileRoute("/products")({
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { title: "Тауарлар және қойма — Aza Market" },
      { name: "description", content: "Суреттері, бағалары, жеткізушілері және қор есебі бар маркетплейс стиліндегі тауар каталогы." },
      { property: "og:title", content: "Тауарлар және қойма — Aza Market" },
      { property: "og:description", content: "Суреттері, бағалары, жеткізушілері және қор есебі бар маркетплейс стиліндегі тауар каталогы." },
    ],
  }),
  component: ProductWorkspace,
});

