import { t, useLanguage } from "@/lib/i18n";
import { createFileRoute } from "@tanstack/react-router";
import { ProductWorkspace } from "@/components/crm/ProductWorkspace";

export const Route = createFileRoute("/products")({
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { title: t("Тауарлар және қойма — Aza Market") },
      { name: "description", content: t("Суреттері, бағалары, жеткізушілері және қор есебі бар маркетплейс стиліндегі тауар каталогы.") },
      { property: "og:title", content: t("Тауарлар және қойма — Aza Market") },
      { property: "og:description", content: t("Суреттері, бағалары, жеткізушілері және қор есебі бар маркетплейс стиліндегі тауар каталогы.") },
    ],
  }),
  component: ProductWorkspace,
});

