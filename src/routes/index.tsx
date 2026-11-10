import { createFileRoute, Navigate } from "@tanstack/react-router";
export const Route = createFileRoute("/")({
  head: () => ({ meta: [
    { title: "Aza Market — Сатылым шолуына өту" },
    { name: "description", content: "Aza Market сатылым мен қойма шолуына өту." },
    { property: "og:title", content: "Aza Market — Сатылым шолуына өту" },
    { property: "og:description", content: "Aza Market сатылым мен қойма шолуына өту." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" },
  ] }), component: Entry,
});
function Entry() { return <Navigate to="/dashboard" replace />; }
