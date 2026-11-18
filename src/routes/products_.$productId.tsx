import { t, useLanguage } from "@/lib/i18n";
import { createFileRoute } from "@tanstack/react-router";
import { ProductWorkspace } from "@/components/crm/ProductWorkspace";

export const Route = createFileRoute("/products_/$productId")({
  head: ({ params }) => ({ meta: [
    { title: `${t("Тауар #")}${params.productId} — Aza Market` },
    { name: "description", content: t("Тауардың атауы, сатып алу көзі, бағалары, қордағы саны және сипаттамасы.") },
    { property: "og:title", content: `${t("Тауар #")}${params.productId} — Aza Market` },
    { property: "og:description", content: t("Тауардың атауы, сатып алу көзі, бағалары, қордағы саны және сипаттамасы.") },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: ProductDetailsPage,
});

function ProductDetailsPage() {
  useLanguage();
  const { productId } = Route.useParams();
  return <ProductWorkspace productId={productId} />;
}