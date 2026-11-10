import { createFileRoute } from "@tanstack/react-router";
import { ProductWorkspace } from "@/components/crm/ProductWorkspace";

export const Route = createFileRoute("/products_/$productId")({
  head: ({ params }) => ({ meta: [
    { title: `Тауар #${params.productId} — Aza Market` },
    { name: "description", content: "Тауардың атауы, сатып алу көзі, бағалары, қордағы саны және сипаттамасы." },
    { property: "og:title", content: `Тауар #${params.productId} — Aza Market` },
    { property: "og:description", content: "Тауардың атауы, сатып алу көзі, бағалары, қордағы саны және сипаттамасы." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: ProductDetailsPage,
});

function ProductDetailsPage() {
  const { productId } = Route.useParams();
  return <ProductWorkspace productId={productId} />;
}