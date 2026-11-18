import { t, useLanguage } from "@/lib/i18n";
import { createFileRoute, Navigate } from "@tanstack/react-router";
export const Route = createFileRoute("/")({
  head: () => ({ meta: [
    { title: t("Aza Market — Сатылым шолуына өту") },
    { name: "description", content: t("Aza Market сатылым мен қойма шолуына өту.") },
    { property: "og:title", content: t("Aza Market — Сатылым шолуына өту") },
    { property: "og:description", content: t("Aza Market сатылым мен қойма шолуына өту.") },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" },
  ] }), component: Entry,
});
function Entry() {
  useLanguage(); return <Navigate to="/dashboard" replace />; }
