import { createFileRoute, Navigate } from "@tanstack/react-router";
export const Route = createFileRoute("/")({
  head: () => ({ meta: [
    { title: "Ordo CRM — Сатылым шолуына өту" },
    { name: "description", content: "Ordo CRM сатылым мен қойма шолуына өту." },
    { property: "og:title", content: "Ordo CRM — Сатылым шолуына өту" },
    { property: "og:description", content: "Ordo CRM сатылым мен қойма шолуына өту." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" },
  ] }), component: Entry,
});
function Entry() { return <Navigate to="/dashboard" replace />; }
