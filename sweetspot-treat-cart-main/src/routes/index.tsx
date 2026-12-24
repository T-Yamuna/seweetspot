import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState, type FormEvent } from "react";
import {
  ArrowRight,
  CakeSlice,
  Clock,
  Cookie,
  Heart,
  Leaf,
  Loader2,
  LogIn,
  Mail,
  MapPin,
  Minus,
  Phone,
  Plus,
  Search,
  Send,
  ShoppingBag,
  Sparkles,
  Trash2,
  User,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { z } from "zod";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { useAuth } from "@/context/AuthContext";
import { useCart } from "@/context/CartContext";
import {
  createOrder,
  createPaymentOrder,
  fetchProducts,
  fetchSettings,
  submitEnquiry,
  verifyPayment,
  type ApiOrder,
  type ApiProduct,
} from "@/lib/api";
import {
  bakeryContact,
  buildWhatsAppUrl,
  CAKE_FLAVOURS,
  CAKE_SHAPES,
  CATEGORIES,
  resolveProductImage,
} from "@/lib/bakery";
import bakeryPhoto from "@/assets/WhatsApp Image 2026-12-14 at 1.58.00 PM.jpeg";

function WhatsAppIcon({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M12.04 2a9.9 9.9 0 0 0-8.44 15.1L2 22l5.06-1.56A9.92 9.92 0 1 0 12.04 2Zm0 18.14a8.2 8.2 0 0 1-4.18-1.14l-.3-.18-3 .92.95-2.92-.2-.31a8.22 8.22 0 1 1 6.73 3.63Zm4.51-6.15c-.25-.12-1.46-.72-1.69-.8s-.39-.12-.55.12-.64.8-.78.97-.29.18-.53.06a6.7 6.7 0 0 1-1.97-1.22 7.36 7.36 0 0 1-1.36-1.7c-.14-.24 0-.37.11-.5s.25-.29.37-.43.16-.25.25-.41.04-.31-.02-.43-.55-1.33-.76-1.82-.4-.41-.55-.42h-.47a.9.9 0 0 0-.66.31 2.75 2.75 0 0 0-.86 2.05c0 1.21.88 2.38 1 2.54s1.73 2.64 4.19 3.7a14.1 14.1 0 0 0 1.4.52 3.36 3.36 0 0 0 1.54.1 2.52 2.52 0 0 0 1.65-1.17 2.05 2.05 0 0 0 .14-1.17c-.06-.1-.22-.16-.47-.29Z" />
    </svg>
  );
}

export const Route = createFileRoute("/")({
  validateSearch: z.object({
    q: z.string().optional(),
    category: z.string().optional(),
    flavour: z.string().optional(),
  }),
  head: () => ({
    meta: [
      { title: "SweetSpot — Homemade Happiness" },
      {
        name: "description",
        content:
          "Fresh homemade cakes, cupcakes, brownies and cookies, baked with love to sweeten your special moments.",
      },
      { property: "og:title", content: "SweetSpot — Homemade Happiness" },
      {
        property: "og:description",
        content: "A little slice of happiness. Discover our freshly baked boutique bakery treats.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

function Index() {
  const { q = "", category = "All", flavour = "All" } = Route.useSearch();
  const navigate = Route.useNavigate();
  const routeNavigate = useNavigate();
  const queryClient = useQueryClient();
  const { user, logout } = useAuth();
  const { items: cartItems, totalItems, subtotal, addToCart, updateQuantity, removeFromCart, clearCart } =
    useCart();

  const [info, setInfo] = useState<"About Us" | "Contact" | null>(null);
  const [cartOpen, setCartOpen] = useState(false);
  const [lastEnquiryRef, setLastEnquiryRef] = useState<string | null>(null);
  const [confirmedOrder, setConfirmedOrder] = useState<ApiOrder | null>(null);
  const [pendingPaymentOrder, setPendingPaymentOrder] = useState<{
    order: ApiOrder;
    razorpayOrderId: string;
    mode: string;
  } | null>(null);

  const [enquiryForm, setEnquiryForm] = useState({
    name: "",
    phone: "",
    email: "",
    productName: "",
    message: "",
  });

  const [customCakeForm, setCustomCakeForm] = useState({
    flavour: "Chocolate",
    shape: "Round",
    approximateSize: "1 kg",
    preferredDeliveryDate: "",
    designRequirements: "",
    name: "",
    phone: "",
    email: "",
  });
  const [referenceImage, setReferenceImage] = useState<File | null>(null);

  const [checkoutForm, setCheckoutForm] = useState({
    customerName: "",
    customerEmail: "",
    customerPhone: "",
    deliveryAddress: "",
    preferredDeliveryDate: "",
    instructions: "",
    paymentMethod: "cod" as "cod" | "online-test",
  });

  const [hydrated, setHydrated] = useState(false);
  useEffect(() => {
    setHydrated(true);
    try {
      const savedRef = window.localStorage.getItem("sweetspot_last_enquiry_ref");
      if (savedRef) setLastEnquiryRef(savedRef);
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    if (user) {
      setCheckoutForm((prev) => ({
        ...prev,
        customerName: prev.customerName || user.name,
        customerEmail: prev.customerEmail || user.email,
        customerPhone: prev.customerPhone || user.phone || "",
        deliveryAddress: prev.deliveryAddress || user.address || "",
      }));
    }
  }, [user]);

  const productsQuery = useQuery({
    queryKey: ["products", { q, category, flavour }],
    queryFn: () => fetchProducts({ q, category, flavour }),
  });

  const settingsQuery = useQuery({
    queryKey: ["bakery-settings"],
    queryFn: fetchSettings,
  });

  const contactInfo = settingsQuery.data?.settings ?? { ...bakeryContact, codEnabled: true };

  const enquiryMutation = useMutation({
    mutationFn: submitEnquiry,
    onSuccess: (res) => {
      toast.success(res.message);
      setEnquiryForm({ name: "", phone: "", email: "", productName: "", message: "" });
      setInfo(null);
    },
    onError: (err) => {
      toast.error(err instanceof Error ? err.message : "Could not send enquiry. Please try again.");
    },
  });

  const customCakeMutation = useMutation({
    mutationFn: async () => {
      const fd = new FormData();
      fd.append("type", "custom-cake");
      fd.append("flavour", customCakeForm.flavour);
      fd.append("shape", customCakeForm.shape);
      fd.append("approximateSize", customCakeForm.approximateSize);
      fd.append("preferredDeliveryDate", customCakeForm.preferredDeliveryDate);
      fd.append("designRequirements", customCakeForm.designRequirements);
      fd.append("name", customCakeForm.name);
      fd.append("phone", customCakeForm.phone);
      fd.append("email", customCakeForm.email);
      if (referenceImage) {
        fd.append("referenceImage", referenceImage);
      }
      return submitEnquiry(fd);
    },
    onSuccess: (res) => {
      const ref = res.enquiry.referenceId || res.enquiry.id;
      try {
        window.localStorage.setItem("sweetspot_last_enquiry_ref", ref);
      } catch {
        // ignore
      }
      setLastEnquiryRef(ref);
      toast.success(res.message);
      setCustomCakeForm({
        flavour: "Chocolate",
        shape: "Round",
        approximateSize: "1 kg",
        preferredDeliveryDate: "",
        designRequirements: "",
        name: "",
        phone: "",
        email: "",
      });
      setReferenceImage(null);
      void routeNavigate({ to: "/enquiry/$enquiryId", params: { enquiryId: ref } });
    },
    onError: (err) => {
      toast.error(err instanceof Error ? err.message : "Could not submit custom cake enquiry.");
    },
  });

  const orderMutation = useMutation({
    mutationFn: async () => {
      const created = await createOrder({
        ...checkoutForm,
        items: cartItems.map((i) => ({ productId: i.product.id, quantity: i.quantity })),
      });
      if (checkoutForm.paymentMethod === "online-test") {
        const paymentInit = await createPaymentOrder(created.order.id);
        return { order: created.order, paymentInit };
      }
      return { order: created.order, paymentInit: null };
    },
    onSuccess: ({ order, paymentInit }) => {
      clearCart();
      void queryClient.invalidateQueries({ queryKey: ["products"] });
      void queryClient.invalidateQueries({ queryKey: ["my-orders"] });
      if (paymentInit) {
        setPendingPaymentOrder({
          order,
          razorpayOrderId: paymentInit.razorpayOrderId,
          mode: paymentInit.mode,
        });
        toast.info("Order created. Complete Razorpay Test Payment to confirm.");
      } else {
        setConfirmedOrder(order);
        toast.success(`Order ${order.orderNumber} confirmed (Cash on Delivery)!`);
      }
    },
    onError: (err) => {
      toast.error(err instanceof Error ? err.message : "Could not place order.");
    },
  });

  const verifyPaymentMutation = useMutation({
    mutationFn: (outcome: "success" | "failed") =>
      verifyPayment({
        orderId: pendingPaymentOrder!.order.id,
        razorpayOrderId: pendingPaymentOrder!.razorpayOrderId,
        ...(outcome === "success" ? { razorpayPaymentId: `pay_test_${Date.now()}` } : {}),
        testOutcome: outcome,
      }),
    onSuccess: (res) => {
      setPendingPaymentOrder(null);
      setConfirmedOrder(res.order);
      toast.success(res.message);
      void queryClient.invalidateQueries({ queryKey: ["my-orders"] });
    },
    onError: (err) => {
      toast.error(err instanceof Error ? err.message : "Payment was not completed.");
      setPendingPaymentOrder(null);
    },
  });

  const visibleProducts = productsQuery.data?.products ?? [];
  const whatsAppUrl = buildWhatsAppUrl(contactInfo.phone);
  const scrollMenu = () => document.getElementById("menu")?.scrollIntoView({ behavior: "smooth" });
  const scrollCustomCake = () =>
    document.getElementById("custom-cake")?.scrollIntoView({ behavior: "smooth" });

  function handleEnquirySubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    enquiryMutation.mutate({
      type: "contact",
      name: enquiryForm.name.trim(),
      message: enquiryForm.message.trim(),
      ...(enquiryForm.phone.trim() ? { phone: enquiryForm.phone.trim() } : {}),
      ...(enquiryForm.email.trim() ? { email: enquiryForm.email.trim() } : {}),
      ...(enquiryForm.productName.trim() ? { productName: enquiryForm.productName.trim() } : {}),
    });
  }

  function handleAddToCart(product: ApiProduct) {
    if (!product.isAvailable || product.stock <= 0) {
      toast.error(`${product.name} is currently sold out.`);
      return;
    }
    addToCart(product, 1);
    toast.success(`${product.name} added to cart`);
  }

  function handlePlaceOrder(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!user) {
      toast.error("Please sign in to place your order.");
      return;
    }
    orderMutation.mutate();
  }

  return (
    <div className="storefront" data-testid={hydrated ? "storefront-ready" : "storefront"}>
      <header className="site-header">
        <div className="nav-wrap">
          <a className="brand" href="#home" aria-label="SweetSpot home">
            <span className="brand-mark">
              <svg
                width="34"
                height="40"
                viewBox="0 0 40 48"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M8 25h24l-4 18H12zM9 25c-7-7 2-13 7-11-3-9 8-13 10-5 0 0 11 5 5 16M17 30l1 8m6-8-1 8" />
              </svg>
              <Heart className="brand-heart" size={12} />
            </span>
            <span>
              <strong>
                SweetSpot<span className="brand-dot">.</span>
              </strong>
              <small>Homemade Happiness</small>
            </span>
          </a>
          <nav aria-label="Main navigation">
            <a className="active-link" href="#home">
              Home
            </a>
            <a href="#menu">Our Menu</a>
            <a href="#custom-cake">Custom Cakes</a>
            <button onClick={() => setInfo("About Us")}>About Us</button>
            <button onClick={() => setInfo("Contact")}>Contact</button>
          </nav>
          <div className="nav-tools">
            <label className="search-box">
              <Search size={17} />
              <input
                aria-label="Search bakery products"
                placeholder="Find your sweet treat..."
                value={q}
                onChange={(event) => {
                  void navigate({
                    to: ".",
                    search: (previous) => ({ ...previous, q: event.target.value || undefined }),
                    replace: true,
                    resetScroll: false,
                  });
                }}
              />
              {q && (
                <button
                  aria-label="Clear search"
                  onClick={() => {
                    void navigate({
                      to: ".",
                      search: (previous) => ({ ...previous, q: undefined }),
                      resetScroll: false,
                    });
                  }}
                >
                  <X size={14} />
                </button>
              )}
            </label>

            <button
              type="button"
              onClick={() => setCartOpen(true)}
              aria-label="Open shopping cart"
              className="relative inline-flex items-center gap-1.5 rounded-full border border-border bg-white px-3.5 py-2 text-xs font-medium text-foreground hover:bg-muted"
            >
              <ShoppingBag size={16} />
              <span>Cart</span>
              {totalItems > 0 && (
                <span className="rounded-full bg-primary px-1.5 py-0.5 text-[10px] font-semibold text-primary-foreground">
                  {totalItems}
                </span>
              )}
            </button>

            {user ? (
              <div className="flex items-center gap-2">
                <Link
                  to={user.role === "admin" ? "/admin" : "/profile"}
                  className="inline-flex items-center gap-1.5 rounded-full border border-border bg-white px-3 py-2 text-xs font-medium text-foreground hover:bg-muted"
                >
                  <User size={15} />
                  <span>{user.role === "admin" ? "Admin" : user.name.split(" ")[0]}</span>
                </Link>
                <button
                  type="button"
                  onClick={logout}
                  className="text-xs font-medium text-muted-foreground hover:text-foreground"
                >
                  Logout
                </button>
              </div>
            ) : (
              <Link
                to="/login"
                className="inline-flex items-center gap-1.5 rounded-full bg-primary px-3.5 py-2 text-xs font-medium text-primary-foreground hover:opacity-90"
              >
                <LogIn size={15} />
                <span>Sign In</span>
              </Link>
            )}
          </div>
        </div>
      </header>

      <main>
        <section id="home" className="hero">
          <img
            className="hero-background"
            src={bakeryPhoto}
            alt="Pastel celebration cake, cupcakes and pastries in a warm bakery"
            width={1200}
            height={630}
            fetchPriority="high"
          />
          <div className="hero-content">
            <div className="eyebrow">
              <span /> WELCOME TO SWEETSPOT
            </div>
            <h1>
              Baked with Love,
              <br />
              Served with
              <br />
              <em>Happiness.</em>
            </h1>
            <p>
              Fresh homemade cakes, delicious cupcakes and delightful treats, specially made to
              sweeten your special moments.
            </p>
            <div className="hero-actions">
              <button className="button-primary" onClick={scrollMenu}>
                Explore Our Menu <ArrowRight size={17} />
              </button>
              <button className="button-outline" onClick={scrollCustomCake}>
                Request Custom Cake <CakeSlice size={16} />
              </button>
            </div>
            <div className="hero-note">
              <Heart size={15} /> A little homemade. A whole lot of love.
            </div>
          </div>
          <div className="hero-benefits">
            <span>
              <Leaf size={18} /> Freshly baked
            </span>
            <i />
            <span>
              <Heart size={18} /> Homemade with love
            </span>
            <i />
            <span>
              <CakeSlice size={18} /> Happiness in every bite
            </span>
          </div>
        </section>

        <section id="menu" className="menu-section">
          <div className="section-heading">
            <span className="section-eyebrow">
              <span /> THE SWEET COLLECTION <span />
            </span>
            <h2>A Little Slice of Happiness</h2>
            <p>Discover our freshly baked treats, made with love just for you.</p>
          </div>

          <div className="category-filters" aria-label="Product categories">
            {CATEGORIES.map((name) => (
              <button
                key={name}
                aria-pressed={category === name}
                className={category === name ? "selected" : ""}
                onClick={() => {
                  void navigate({
                    to: ".",
                    search: (previous) => ({
                      ...previous,
                      category: name === "All" ? undefined : name,
                    }),
                    resetScroll: false,
                  });
                }}
              >
                {name === "All" ? (
                  <Sparkles size={15} />
                ) : name === "Cookies" ? (
                  <Cookie size={15} />
                ) : (
                  <CakeSlice size={15} />
                )}{" "}
                {name}
              </button>
            ))}
          </div>

          <div className="mx-auto mb-8 flex max-w-6xl items-center justify-end gap-3 px-2">
            <label className="text-xs font-medium text-muted-foreground" htmlFor="flavour-filter">
              Filter by Flavour:
            </label>
            <select
              id="flavour-filter"
              value={flavour}
              onChange={(e) => {
                const nextFlavour = e.target.value;
                void navigate({
                  to: ".",
                  search: (prev) => ({
                    ...prev,
                    flavour: nextFlavour === "All" ? undefined : nextFlavour,
                  }),
                  resetScroll: false,
                });
              }}
              className="rounded-full border border-border bg-white px-4 py-1.5 text-xs font-medium text-foreground outline-none focus:border-primary"
            >
              <option value="All">All Flavours (12)</option>
              {CAKE_FLAVOURS.map((flav) => (
                <option key={flav} value={flav}>
                  {flav}
                </option>
              ))}
            </select>
          </div>

          {productsQuery.isLoading ? (
            <div className="product-grid" aria-label="Loading bakery treats">
              {Array.from({ length: 4 }).map((_, index) => (
                <div className="product-card animate-pulse" key={index}>
                  <div className="product-photo bg-muted" />
                  <div className="product-content space-y-3">
                    <div className="h-3 w-16 rounded bg-muted" />
                    <div className="h-5 w-3/4 rounded bg-muted" />
                    <div className="h-4 w-full rounded bg-muted" />
                    <div className="h-8 w-full rounded bg-muted" />
                  </div>
                </div>
              ))}
            </div>
          ) : productsQuery.isError ? (
            <div className="empty-results" role="alert">
              <Sparkles size={28} />
              <h3>Unable to load menu</h3>
              <p>
                {productsQuery.error instanceof Error
                  ? productsQuery.error.message
                  : "Could not connect to the SweetSpot backend."}
              </p>
              <button className="button-outline" onClick={() => void productsQuery.refetch()}>
                Try again
              </button>
            </div>
          ) : (
            <>
              <div className="product-grid">
                {visibleProducts.map((product) => {
                  const soldOut = !product.isAvailable || product.stock <= 0;
                  const lowStock = !soldOut && product.stock <= 5;
                  return (
                    <article className="product-card" key={product.id}>
                      <Link
                        to="/product/$productId"
                        params={{ productId: product.id }}
                        className="product-photo block"
                      >
                        <img
                          src={resolveProductImage(product.imageKey, product.imageUrl, product.flavour)}
                          alt={product.name}
                          width={512}
                          height={512}
                          loading="lazy"
                        />
                        {soldOut ? (
                          <span className="product-badge">Sold Out</span>
                        ) : lowStock ? (
                          <span className="product-badge">Low Stock ({product.stock})</span>
                        ) : product.featured || product.id === "truffle" ? (
                          <span className="product-badge">
                            <Heart size={11} /> A fan favorite
                          </span>
                        ) : null}
                      </Link>
                      <div className="product-content">
                        <span className="product-category">
                          {product.category} · {product.flavour}
                        </span>
                        <h3>
                          <Link
                            to="/product/$productId"
                            params={{ productId: product.id }}
                            className="hover:underline"
                          >
                            {product.name}
                          </Link>
                        </h3>
                        <p>{product.description}</p>
                        <div className="product-bottom">
                          <strong>₹{product.price}</strong>
                          <div className="flex items-center gap-1.5">
                            <Link
                              to="/product/$productId"
                              params={{ productId: product.id }}
                              className="inline-flex items-center rounded-lg border border-border bg-[var(--peach)] px-3 py-2 text-xs font-medium text-primary hover:bg-[var(--blush)]"
                            >
                              View Product
                            </Link>
                            <button
                              type="button"
                              disabled={soldOut}
                              onClick={() => handleAddToCart(product)}
                              aria-label={`Add ${product.name} to cart`}
                            >
                              {soldOut ? "Sold Out" : "Add"}
                            </button>
                          </div>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
              {visibleProducts.length === 0 && (
                <div className="empty-results">
                  <Search size={28} />
                  <h3>No treats found</h3>
                  <p>Try another search, category, or flavour to find your slice of happiness.</p>
                  <button
                    className="button-outline"
                    onClick={() => {
                      void navigate({ to: ".", search: {}, resetScroll: false });
                    }}
                  >
                    Show all treats
                  </button>
                </div>
              )}
            </>
          )}
          <div className="menu-love">
            <Heart size={16} />
            <span>Made in small batches. Made for big smiles.</span>
          </div>
        </section>

        <section
          id="custom-cake"
          className="border-t border-border bg-white/60 px-[5%] py-16"
        >
          <div className="mx-auto max-w-4xl rounded-3xl border border-border bg-white p-6 shadow-sm sm:p-10">
            <div className="section-heading">
              <span className="section-eyebrow">
                <span /> BESPOKE CELEBRATIONS <span />
              </span>
              <h2>Request a Custom Cake</h2>
              <p>
                Custom cakes are crafted to order through an enquiry so we can confirm your design
                and final price personally.
              </p>
            </div>

            <form
              className="mt-8 grid gap-4 sm:grid-cols-2"
              onSubmit={(e) => {
                e.preventDefault();
                customCakeMutation.mutate();
              }}
            >
              <div>
                <label className="mb-1 block text-xs font-medium">Preferred Cake Flavour *</label>
                <select
                  value={customCakeForm.flavour}
                  onChange={(e) =>
                    setCustomCakeForm((p) => ({ ...p, flavour: e.target.value }))
                  }
                  className="w-full rounded-lg border border-border bg-white px-3 py-2.5 text-sm"
                >
                  {CAKE_FLAVOURS.map((flav) => (
                    <option key={flav} value={flav}>
                      {flav}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium">Cake Shape / Model *</label>
                <select
                  value={customCakeForm.shape}
                  onChange={(e) => setCustomCakeForm((p) => ({ ...p, shape: e.target.value }))}
                  className="w-full rounded-lg border border-border bg-white px-3 py-2.5 text-sm"
                >
                  {CAKE_SHAPES.map((shape) => (
                    <option key={shape} value={shape}>
                      {shape}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium">Approximate Size</label>
                <input
                  type="text"
                  placeholder="e.g. 1.5 kg / 2-tier"
                  value={customCakeForm.approximateSize}
                  onChange={(e) =>
                    setCustomCakeForm((p) => ({ ...p, approximateSize: e.target.value }))
                  }
                  className="w-full rounded-lg border border-border px-3 py-2.5 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium">Preferred Delivery Date</label>
                <input
                  type="date"
                  value={customCakeForm.preferredDeliveryDate}
                  onChange={(e) =>
                    setCustomCakeForm((p) => ({ ...p, preferredDeliveryDate: e.target.value }))
                  }
                  className="w-full rounded-lg border border-border px-3 py-2.5 text-sm"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-medium">Design Requirements *</label>
                <textarea
                  required
                  rows={3}
                  placeholder="Describe colours, theme, message on cake, or dietary preferences..."
                  value={customCakeForm.designRequirements}
                  onChange={(e) =>
                    setCustomCakeForm((p) => ({ ...p, designRequirements: e.target.value }))
                  }
                  className="w-full rounded-lg border border-border px-3 py-2.5 text-sm"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-medium">
                  Reference Image (optional)
                </label>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={(e) => setReferenceImage(e.target.files?.[0] || null)}
                  className="w-full text-xs text-muted-foreground"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium">Your Name *</label>
                <input
                  type="text"
                  required
                  placeholder="Full name"
                  value={customCakeForm.name}
                  onChange={(e) => setCustomCakeForm((p) => ({ ...p, name: e.target.value }))}
                  className="w-full rounded-lg border border-border px-3 py-2.5 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium">Phone Number *</label>
                <input
                  type="tel"
                  required
                  placeholder="Phone / WhatsApp"
                  value={customCakeForm.phone}
                  onChange={(e) => setCustomCakeForm((p) => ({ ...p, phone: e.target.value }))}
                  className="w-full rounded-lg border border-border px-3 py-2.5 text-sm"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-medium">Email Address</label>
                <input
                  type="email"
                  placeholder="you@example.com"
                  value={customCakeForm.email}
                  onChange={(e) => setCustomCakeForm((p) => ({ ...p, email: e.target.value }))}
                  className="w-full rounded-lg border border-border px-3 py-2.5 text-sm"
                />
              </div>
              <div className="sm:col-span-2 flex flex-wrap items-center justify-between gap-3 pt-2">
                <div className="space-y-1">
                  <span className="block text-xs text-muted-foreground">
                    Bakery Contact: {contactInfo.phone} · {contactInfo.email}
                  </span>
                  {lastEnquiryRef && (
                    <Link
                      to="/enquiry/$enquiryId"
                      params={{ enquiryId: lastEnquiryRef }}
                      className="inline-block text-xs font-medium text-primary underline"
                    >
                      View your recent enquiry receipt ({lastEnquiryRef})
                    </Link>
                  )}
                </div>
                <button
                  type="submit"
                  disabled={customCakeMutation.isPending}
                  className="button-primary"
                >
                  {customCakeMutation.isPending ? (
                    <Loader2 size={16} className="animate-spin" />
                  ) : (
                    <Send size={16} />
                  )}
                  <span>
                    {customCakeMutation.isPending ? "Submitting..." : "Enquire for Customization"}
                  </span>
                </button>
              </div>
            </form>
          </div>
        </section>
      </main>

      <footer className="site-footer">
        <div className="footer-inner">
          <div className="footer-brand">
            <strong>
              SweetSpot<span className="brand-dot">.</span>
            </strong>
            <span>Homemade Happiness</span>
          </div>
          <div className="footer-links">
            <a href="#home">Home</a>
            <a href="#menu">Our Menu</a>
            <a href="#custom-cake">Custom Cakes</a>
            <button type="button" onClick={() => setInfo("About Us")}>
              About Us
            </button>
            <button type="button" onClick={() => setInfo("Contact")}>
              Contact
            </button>
            <Link to="/admin">Owner Admin</Link>
            {whatsAppUrl && (
              <a href={whatsAppUrl} target="_blank" rel="noopener noreferrer">
                WhatsApp Enquiry
              </a>
            )}
          </div>
          <span className="footer-location">
            <MapPin size={14} /> {contactInfo.address} · Freshly baked daily
          </span>
        </div>
      </footer>

      {whatsAppUrl && (
        <a
          className="whatsapp-float"
          href={whatsAppUrl}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Enquire on WhatsApp"
        >
          <WhatsAppIcon size={20} />
          <span>WhatsApp Enquiry</span>
        </a>
      )}

      {/* About / Contact Dialog */}
      <Dialog
        open={info !== null}
        onOpenChange={(open) => {
          if (!open) setInfo(null);
        }}
      >
        <DialogContent className="bakery-dialog">
          <div className="dialog-eyebrow">
            {info === "About Us" ? "Our Bakery Story" : "Say Hello"}
          </div>
          <DialogTitle className="dialog-heading">{info}</DialogTitle>
          <DialogDescription className="dialog-copy">
            {info === "About Us"
              ? "SweetSpot is a cozy home-style bakery dedicated to small-batch cakes, cupcakes, fudgy brownies, and golden cookies crafted with real butter, rich cocoa, and a whole lot of love."
              : "We'd love to hear from you! Reach out for quick enquiries about our treats, custom bakes, and sweet celebrations."}
          </DialogDescription>
          <div className="dialog-details">
            {info === "About Us" ? (
              <>
                <div className="dialog-row">
                  <Leaf size={17} />
                  <div>
                    <strong>Baked Fresh Every Morning</strong>
                    <small>Small batches so every slice tastes warm and homemade.</small>
                  </div>
                </div>
                <div className="dialog-row">
                  <CakeSlice size={17} />
                  <div>
                    <strong>Simple, Honest Ingredients</strong>
                    <small>Rich dark chocolate, real vanilla, and creamy frosting.</small>
                  </div>
                </div>
                <div className="dialog-row">
                  <Heart size={17} />
                  <div>
                    <strong>Made for Special Moments</strong>
                    <small>From everyday cravings to birthdays and cozy gatherings.</small>
                  </div>
                </div>
              </>
            ) : (
              <>
                <div className="dialog-row">
                  <Clock size={17} />
                  <div>
                    <strong>Bakery Hours</strong>
                    <small>{contactInfo.hours}</small>
                  </div>
                </div>
                <div className="dialog-row">
                  <MapPin size={17} />
                  <div>
                    <strong>Location</strong>
                    <small>{contactInfo.address}</small>
                  </div>
                </div>
                <div className="dialog-row">
                  <Phone size={17} />
                  <div>
                    <strong>Phone / WhatsApp</strong>
                    <small>{contactInfo.phone}</small>
                  </div>
                </div>
                <div className="dialog-row">
                  <Mail size={17} />
                  <div>
                    <strong>Email</strong>
                    <small>{contactInfo.email}</small>
                  </div>
                </div>
              </>
            )}
          </div>
          {info === "Contact" && (
            <form
              className="mt-4 space-y-3 border-t border-border pt-4"
              onSubmit={handleEnquirySubmit}
            >
              <div className="dialog-eyebrow">Send an Enquiry</div>
              {enquiryForm.productName && (
                <div className="flex items-center justify-between rounded-md bg-muted px-3 py-1.5 text-xs">
                  <span>
                    Enquiring about: <strong>{enquiryForm.productName}</strong>
                  </span>
                  <button
                    type="button"
                    aria-label="Clear selected product"
                    onClick={() => setEnquiryForm((prev) => ({ ...prev, productName: "" }))}
                  >
                    <X size={14} />
                  </button>
                </div>
              )}
              <input
                type="text"
                required
                placeholder="Your name *"
                aria-label="Your name"
                value={enquiryForm.name}
                onChange={(e) => setEnquiryForm((prev) => ({ ...prev, name: e.target.value }))}
                className="w-full rounded-md border border-border bg-white px-3 py-2 text-sm text-foreground outline-none focus:border-primary"
              />
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <input
                  type="tel"
                  placeholder="Phone number"
                  aria-label="Phone number"
                  value={enquiryForm.phone}
                  onChange={(e) => setEnquiryForm((prev) => ({ ...prev, phone: e.target.value }))}
                  className="w-full rounded-md border border-border bg-white px-3 py-2 text-sm text-foreground outline-none focus:border-primary"
                />
                <input
                  type="email"
                  placeholder="Email address"
                  aria-label="Email address"
                  value={enquiryForm.email}
                  onChange={(e) => setEnquiryForm((prev) => ({ ...prev, email: e.target.value }))}
                  className="w-full rounded-md border border-border bg-white px-3 py-2 text-sm text-foreground outline-none focus:border-primary"
                />
              </div>
              <textarea
                required
                rows={3}
                placeholder="Tell us what you'd like to order or enquire about *"
                aria-label="Enquiry message"
                value={enquiryForm.message}
                onChange={(e) => setEnquiryForm((prev) => ({ ...prev, message: e.target.value }))}
                className="w-full rounded-md border border-border bg-white px-3 py-2 text-sm text-foreground outline-none focus:border-primary"
              />
              <button
                type="submit"
                disabled={enquiryMutation.isPending}
                className="button-primary w-full justify-center"
              >
                {enquiryMutation.isPending ? (
                  <>
                    <Loader2 size={16} className="animate-spin" />
                    <span>Sending...</span>
                  </>
                ) : (
                  <>
                    <Send size={16} />
                    <span>Send Enquiry</span>
                  </>
                )}
              </button>
            </form>
          )}
          {info === "Contact" && whatsAppUrl && (
            <a
              className="whatsapp-dialog-cta"
              href={whatsAppUrl}
              target="_blank"
              rel="noopener noreferrer"
            >
              <WhatsAppIcon size={18} />
              <span>Chat on WhatsApp</span>
            </a>
          )}
        </DialogContent>
      </Dialog>

      {/* Shopping Cart & Checkout Dialog */}
      <Dialog
        open={cartOpen}
        onOpenChange={(open) => {
          setCartOpen(open);
          if (!open) {
            setConfirmedOrder(null);
            setPendingPaymentOrder(null);
          }
        }}
      >
        <DialogContent className="bakery-dialog max-w-lg">
          <div className="dialog-eyebrow">Your Sweet Bag</div>
          <DialogTitle className="dialog-heading">
            {confirmedOrder
              ? "Order Confirmed!"
              : pendingPaymentOrder
                ? "Complete Test Payment"
                : `Shopping Cart (${totalItems})`}
          </DialogTitle>
          <DialogDescription className="dialog-copy">
            {confirmedOrder
              ? `Order ${confirmedOrder.orderNumber} has been placed.`
              : pendingPaymentOrder
                ? `Razorpay Test Order (${pendingPaymentOrder.razorpayOrderId}) · Amount: ₹${pendingPaymentOrder.order.total}`
                : "Review your treats and complete your order."}
          </DialogDescription>

          {confirmedOrder ? (
            <div className="mt-4 space-y-4 rounded-2xl border border-border bg-white p-5">
              <div className="flex items-center justify-between text-sm">
                <span>Order Reference</span>
                <strong>{confirmedOrder.orderNumber}</strong>
              </div>
              <div className="flex items-center justify-between text-sm">
                <span>Payment Method</span>
                <strong>{confirmedOrder.paymentMethod.toUpperCase()}</strong>
              </div>
              <div className="flex items-center justify-between text-sm">
                <span>Payment Status</span>
                <strong className="capitalize">{confirmedOrder.paymentStatus}</strong>
              </div>
              <div className="flex items-center justify-between text-sm">
                <span>Total Paid / Payable</span>
                <strong>₹{confirmedOrder.total}</strong>
              </div>
              <div className="flex gap-2 pt-2">
                <Link
                  to="/profile"
                  onClick={() => setCartOpen(false)}
                  className="button-primary flex-1 justify-center text-xs"
                >
                  View Order History
                </Link>
                <button
                  type="button"
                  onClick={() => {
                    setConfirmedOrder(null);
                    setCartOpen(false);
                  }}
                  className="button-outline flex-1 justify-center text-xs"
                >
                  Continue Shopping
                </button>
              </div>
            </div>
          ) : pendingPaymentOrder ? (
            <div className="mt-4 space-y-4 rounded-2xl border border-border bg-white p-5">
              <p className="text-xs text-muted-foreground">
                Simulate Razorpay Test Mode verification for order{" "}
                <strong>{pendingPaymentOrder.order.orderNumber}</strong> (₹
                {pendingPaymentOrder.order.total}). Signature verification runs on the Express
                backend before marking the order as paid.
              </p>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={verifyPaymentMutation.isPending}
                  onClick={() => verifyPaymentMutation.mutate("success")}
                  className="button-primary flex-1 justify-center text-xs"
                >
                  {verifyPaymentMutation.isPending ? "Verifying..." : "Complete Test Payment"}
                </button>
                <button
                  type="button"
                  disabled={verifyPaymentMutation.isPending}
                  onClick={() => verifyPaymentMutation.mutate("failed")}
                  className="button-outline flex-1 justify-center text-xs text-red-700 border-red-200"
                >
                  Simulate Cancel / Fail
                </button>
              </div>
            </div>
          ) : cartItems.length === 0 ? (
            <div className="py-8 text-center text-sm text-muted-foreground">
              Your cart is empty. Add some freshly baked treats from the menu!
            </div>
          ) : (
            <div className="mt-4 space-y-4">
              <div className="space-y-3 max-h-56 overflow-y-auto pr-1">
                {cartItems.map(({ product, quantity }) => (
                  <div
                    key={product.id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-border bg-white p-3"
                  >
                    <div className="flex items-center gap-3">
                      <img
                        src={resolveProductImage(product.imageKey, product.imageUrl)}
                        alt={product.name}
                        className="h-12 w-12 rounded-lg object-cover"
                      />
                      <div>
                        <strong className="text-xs block">{product.name}</strong>
                        <span className="text-xs text-muted-foreground">₹{product.price} each</span>
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        aria-label="Decrease quantity"
                        onClick={() => updateQuantity(product.id, quantity - 1)}
                        className="rounded border border-border p-1"
                      >
                        <Minus size={12} />
                      </button>
                      <span className="w-6 text-center text-xs font-medium">{quantity}</span>
                      <button
                        type="button"
                        aria-label="Increase quantity"
                        onClick={() => updateQuantity(product.id, quantity + 1)}
                        className="rounded border border-border p-1"
                      >
                        <Plus size={12} />
                      </button>
                      <button
                        type="button"
                        aria-label="Remove item"
                        onClick={() => removeFromCart(product.id)}
                        className="ml-1 text-destructive"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              <div className="flex items-center justify-between border-t border-border pt-3 text-base font-semibold">
                <span>Subtotal</span>
                <span>₹{subtotal}</span>
              </div>

              {!user ? (
                <div className="rounded-xl border border-border bg-white p-4 text-center space-y-2">
                  <p className="text-xs text-muted-foreground">
                    Please sign in or create an account to place your order.
                  </p>
                  <Link
                    to="/login"
                    onClick={() => setCartOpen(false)}
                    className="button-primary inline-flex justify-center w-full"
                  >
                    Sign In / Register to Checkout
                  </Link>
                </div>
              ) : (
                <form className="space-y-3 border-t border-border pt-3" onSubmit={handlePlaceOrder}>
                  <div className="dialog-eyebrow">Delivery Details</div>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    <input
                      type="text"
                      required
                      placeholder="Full Name *"
                      value={checkoutForm.customerName}
                      onChange={(e) =>
                        setCheckoutForm((p) => ({ ...p, customerName: e.target.value }))
                      }
                      className="rounded-lg border border-border bg-white px-3 py-2 text-xs"
                    />
                    <input
                      type="tel"
                      required
                      placeholder="Phone Number *"
                      value={checkoutForm.customerPhone}
                      onChange={(e) =>
                        setCheckoutForm((p) => ({ ...p, customerPhone: e.target.value }))
                      }
                      className="rounded-lg border border-border bg-white px-3 py-2 text-xs"
                    />
                  </div>
                  <input
                    type="text"
                    required
                    placeholder="Delivery Address *"
                    value={checkoutForm.deliveryAddress}
                    onChange={(e) =>
                      setCheckoutForm((p) => ({ ...p, deliveryAddress: e.target.value }))
                    }
                    className="w-full rounded-lg border border-border bg-white px-3 py-2 text-xs"
                  />
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    <input
                      type="date"
                      value={checkoutForm.preferredDeliveryDate}
                      onChange={(e) =>
                        setCheckoutForm((p) => ({ ...p, preferredDeliveryDate: e.target.value }))
                      }
                      className="rounded-lg border border-border bg-white px-3 py-2 text-xs"
                    />
                    <select
                      value={checkoutForm.paymentMethod}
                      onChange={(e) =>
                        setCheckoutForm((p) => ({
                          ...p,
                          paymentMethod: e.target.value as "cod" | "online-test",
                        }))
                      }
                      className="rounded-lg border border-border bg-white px-3 py-2 text-xs"
                    >
                      <option value="cod">Cash on Delivery</option>
                      <option value="online-test">Online Payment (Test Mode)</option>
                    </select>
                  </div>
                  <input
                    type="text"
                    placeholder="Special instructions (optional)"
                    value={checkoutForm.instructions}
                    onChange={(e) =>
                      setCheckoutForm((p) => ({ ...p, instructions: e.target.value }))
                    }
                    className="w-full rounded-lg border border-border bg-white px-3 py-2 text-xs"
                  />
                  <button
                    type="submit"
                    disabled={orderMutation.isPending}
                    className="button-primary w-full justify-center"
                  >
                    {orderMutation.isPending ? (
                      <Loader2 size={16} className="animate-spin" />
                    ) : (
                      <ShoppingBag size={16} />
                    )}
                    <span>{orderMutation.isPending ? "Placing Order..." : `Confirm Order (₹${subtotal})`}</span>
                  </button>
                </form>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
