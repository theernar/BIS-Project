import { createFileRoute } from "@tanstack/react-router";
import { ProcurementWorkspace } from "@/components/crm/ProcurementWorkspace";

export const Route = createFileRoute("/orders")({
  head: () => ({ meta: [
    { title: "Қойманы толықтыру тапсырыстары — Aza Market" },
    { name: "description", content: "Тауар толықтыру тапсырыстары, ішінара жеткізілімді бақылау және нақты қабылданған тауарлардың қойма есебі." },
    { property: "og:title", content: "Қойманы толықтыру тапсырыстары — Aza Market" },
    { property: "og:description", content: "Тауар толықтыру тапсырыстары, ішінара жеткізілімді бақылау және нақты қабылданған тауарлардың қойма есебі." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: ProcurementWorkspace,
});
