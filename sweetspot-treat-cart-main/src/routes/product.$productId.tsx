import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { ArrowLeft, CakeSlice, CheckCircle2, Heart, ShoppingBag, Sparkles, XCircle } from "lucide-react";
import { toast } from "sonner";
import { useCart } from "@/context/CartContext";
import { fetchProductById } from "@/lib/api";
import { resolveProductImage } from "@/lib/bakery";

export const Route = createFileRoute("/product/$productId")({
  head: () => ({ meta: [{ title: "Product Details — SweetSpot" }] }),
  component: ProductDetailsPage,
});

function ProductDetailsPage() {
  const { productId } = Route.useParams();
  const navigate = useNavigate();
  const { addToCart } = useCart();
  const [selectedSize, setSelectedSize] = useState<string>("");

  const productQuery = useQuery({
    queryKey: ["product", productId],
    queryFn: () => fetchProductById(productId),
  });

  if (productQuery.isLoading) {
    return (
      <div className="min-h-screen bg-background px-4 py-12">
        <div className="mx-auto max-w-5xl animate-pulse grid gap-8 md:grid-cols-2">
          <div className="aspect-square rounded-3xl bg-muted" />
          <div className="space-y-4 py-4">
            <div className="h-4 w-32 rounded bg-muted" />
            <div className="h-10 w-3/4 rounded bg-muted" />
            <div className="h-20 w-full rounded bg-muted" />
          </div>
        </div>
      </div>
    );
  }

  if (productQuery.isError || !productQuery.data?.product) {
    return (
      <div className="min-h-screen bg-background px-4 py-16 flex items-center justify-center">
        <div className="max-w-md rounded-2xl border border-border bg-white p-8 text-center shadow-sm">
          <Sparkles className="mx-auto mb-3 text-primary" size={28} />
          <h1 className="font-display text-2xl font-semibold">Treat not found</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            This bakery item may have been removed or is currently unavailable.
          </p>
          <Link to="/" className="button-primary mt-6 inline-flex">
            <ArrowLeft size={16} /> Back to Menu
          </Link>
        </div>
      </div>
    );
  }

  const product = productQuery.data.product;
  const sizes = product.availableSizes?.length ? product.availableSizes : ["500g", "1 kg", "2 kg"];
  const activeSize = selectedSize || sizes[0] || "Standard";
  const ingredients = product.ingredients?.length
    ? product.ingredients
    : ["Fresh Cream", "Butter", "Flour", `${product.flavour} Infusion`];
  const soldOut = !product.isAvailable || product.stock <= 0;

  return (
    <div className="min-h-screen bg-background px-4 py-8 sm:py-12">
      <div className="mx-auto max-w-5xl">
        <Link
          to="/"
          className="mb-6 inline-flex items-center gap-2 text-sm font-medium text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft size={16} /> Back to Menu
        </Link>

        <div className="grid gap-8 rounded-3xl border border-border bg-white p-5 shadow-sm md:grid-cols-2 md:p-8">
          <div className="relative aspect-square overflow-hidden rounded-2xl bg-muted">
            <img
              src={resolveProductImage(product.imageKey, product.imageUrl, product.flavour)}
              alt={product.name}
              className="h-full w-full object-cover"
            />
            {product.featured && !soldOut && (
              <span className="product-badge">
                <Heart size={12} /> Fan Favorite
              </span>
            )}
          </div>

          <div className="flex flex-col justify-between space-y-6">
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-2">
                <span className="dialog-eyebrow mb-0">{product.category}</span>
                <span className="text-muted-foreground">·</span>
                <span className="text-xs font-medium text-foreground">{product.flavour}</span>
              </div>

              <h1 className="font-display text-3xl font-medium text-foreground sm:text-4xl">
                {product.name}
              </h1>

              <div className="flex items-center gap-3">
                <strong className="font-display text-3xl font-semibold text-foreground">
                  ₹{product.price}
                </strong>
                {soldOut ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-red-50 px-3 py-1 text-xs font-medium text-red-700">
                    <XCircle size={13} /> Sold Out
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-700">
                    <CheckCircle2 size={13} /> Available ({product.stock} in stock)
                  </span>
                )}
              </div>

              <p className="text-sm leading-relaxed text-muted-foreground">{product.description}</p>

              <div>
                <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2">
                  Available Sizes
                </h2>
                <div className="flex flex-wrap gap-2">
                  {sizes.map((size) => (
                    <button
                      key={size}
                      type="button"
                      onClick={() => setSelectedSize(size)}
                      className={`rounded-full border px-3.5 py-1.5 text-xs font-medium transition ${
                        activeSize === size
                          ? "border-primary bg-primary text-primary-foreground"
                          : "border-border bg-white text-foreground hover:bg-muted"
                      }`}
                    >
                      {size}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2">
                  Key Ingredients
                </h2>
                <div className="flex flex-wrap gap-2">
                  {ingredients.map((item) => (
                    <span
                      key={item}
                      className="rounded-lg border border-border bg-background px-2.5 py-1 text-xs text-foreground"
                    >
                      {item}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap gap-3 border-t border-border pt-5">
              <button
                type="button"
                disabled={soldOut}
                onClick={() => {
                  addToCart(product, 1);
                  toast.success(`${product.name} (${activeSize}) added to cart`);
                }}
                className="button-primary flex-1 justify-center"
              >
                <ShoppingBag size={16} />
                <span>{soldOut ? "Currently Sold Out" : "Add to Cart"}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  void navigate({ to: "/", hash: "custom-cake" });
                }}
                className="button-outline flex-1 justify-center"
              >
                <CakeSlice size={16} />
                <span>Enquire Now</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
