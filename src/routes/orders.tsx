import { t, useLanguage } from "@/lib/i18n";
import { createFileRoute } from "@tanstack/react-router";
import { ProcurementWorkspace } from "@/components/crm/ProcurementWorkspace";

export const Route = createFileRoute("/orders")({
  head: () => ({ meta: [
    { title: t("Қойманы толықтыру тапсырыстары — Aza Market") },
    { name: "description", content: t("Тауар толықтыру тапсырыстары, ішінара жеткізілімді бақылау және нақты қабылданған тауарлардың қойма есебі.") },
    { property: "og:title", content: t("Қойманы толықтыру тапсырыстары — Aza Market") },
    { property: "og:description", content: t("Тауар толықтыру тапсырыстары, ішінара жеткізілімді бақылау және нақты қабылданған тауарлардың қойма есебі.") },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: ProcurementWorkspace,
});
