import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState, type FormEvent } from "react";
import {
  ArrowLeft,
  Bell,
  CakeSlice,
  Check,
  Edit3,
  ExternalLink,
  Loader2,
  LogOut,
  MessageSquare,
  Package,
  Plus,
  Settings as SettingsIcon,
  ShieldCheck,
  ShoppingBag,
  Trash2,
  Users,
} from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/context/AuthContext";
import {
  createProduct,
  deleteProduct,
  fetchAllOrders,
  fetchCustomers,
  fetchEnquiries,
  fetchProducts,
  fetchSettings,
  getApiBaseUrl,
  updateEnquiry,
  updateOrderStatus,
  updateProduct,
  updateSettings,
  type ApiProduct,
  type BakerySettings,
} from "@/lib/api";
import { CAKE_FLAVOURS, CATEGORIES, resolveProductImage } from "@/lib/bakery";

export const Route = createFileRoute("/admin")({
  head: () => ({ meta: [{ title: "Owner Admin Dashboard — SweetSpot" }] }),
  component: AdminPage,
});

type AdminTab = "overview" | "products" | "orders" | "enquiries" | "customers" | "settings";

function AdminPage() {
  const { user, loading, adminLogin, logout } = useAuth();
  const queryClient = useQueryClient();
  const [tab, setTab] = useState<AdminTab>("overview");
  const [loginForm, setLoginForm] = useState({ email: "", password: "" });
  const [loggingIn, setLoggingIn] = useState(false);

  const isAdmin = user?.role === "admin";

  const productsQuery = useQuery({
    queryKey: ["admin-products"],
    queryFn: () => fetchProducts({ includeUnavailable: true }),
    enabled: isAdmin,
  });

  const ordersQuery = useQuery({
    queryKey: ["admin-orders"],
    queryFn: fetchAllOrders,
    enabled: isAdmin,
  });

  const enquiriesQuery = useQuery({
    queryKey: ["admin-enquiries"],
    queryFn: fetchEnquiries,
    enabled: isAdmin,
  });

  const customersQuery = useQuery({
    queryKey: ["admin-customers"],
    queryFn: fetchCustomers,
    enabled: isAdmin,
  });

  const settingsQuery = useQuery({
    queryKey: ["bakery-settings"],
    queryFn: fetchSettings,
    enabled: isAdmin,
  });

  // --- Product form state ---
  const [editingProduct, setEditingProduct] = useState<ApiProduct | null>(null);
  const [productForm, setProductForm] = useState({
    name: "",
    description: "",
    category: "Cakes",
    flavour: "Chocolate",
    price: "",
    stock: "10",
    isAvailable: true,
    featured: false,
    imageKey: "truffle",
  });
  const [productFile, setProductFile] = useState<File | null>(null);

  function startEditProduct(product: ApiProduct) {
    setEditingProduct(product);
    setProductForm({
      name: product.name,
      description: product.description,
      category: product.category,
      flavour: product.flavour,
      price: String(product.price),
      stock: String(product.stock),
      isAvailable: product.isAvailable,
      featured: Boolean(product.featured),
      imageKey: product.imageKey || "truffle",
    });
    setProductFile(null);
  }

  function resetProductForm() {
    setEditingProduct(null);
    setProductForm({
      name: "",
      description: "",
      category: "Cakes",
      flavour: "Chocolate",
      price: "",
      stock: "10",
      isAvailable: true,
      featured: false,
      imageKey: "truffle",
    });
    setProductFile(null);
  }

  const saveProductMutation = useMutation({
    mutationFn: async () => {
      const fd = new FormData();
      fd.append("name", productForm.name);
      fd.append("description", productForm.description);
      fd.append("category", productForm.category);
      fd.append("flavour", productForm.flavour);
      fd.append("price", productForm.price);
      fd.append("stock", productForm.stock);
      fd.append("isAvailable", String(productForm.isAvailable));
      fd.append("featured", String(productForm.featured));
      fd.append("imageKey", productForm.imageKey);
      if (productFile) {
        fd.append("image", productFile);
      }
      if (editingProduct) {
        return updateProduct(editingProduct.id, fd);
      }
      return createProduct(fd);
    },
    onSuccess: () => {
      toast.success(editingProduct ? "Product updated!" : "Product added!");
      resetProductForm();
      void queryClient.invalidateQueries({ queryKey: ["admin-products"] });
      void queryClient.invalidateQueries({ queryKey: ["products"] });
    },
    onError: (err) => {
      toast.error(err instanceof Error ? err.message : "Failed to save product.");
    },
  });

  const deleteProductMutation = useMutation({
    mutationFn: deleteProduct,
    onSuccess: () => {
      toast.success("Product deleted.");
      void queryClient.invalidateQueries({ queryKey: ["admin-products"] });
      void queryClient.invalidateQueries({ queryKey: ["products"] });
    },
    onError: (err) => {
      toast.error(err instanceof Error ? err.message : "Could not delete product.");
    },
  });

  // --- Settings form state ---
  const [settingsForm, setSettingsForm] = useState<BakerySettings>({
    bakeryName: "SweetSpot",
    email: "[TO BE PROVIDED]",
    phone: "[TO BE PROVIDED]",
    address: "[TO BE PROVIDED]",
    hours: "Tuesday – Sunday · 10:00 AM – 8:00 PM",
    codEnabled: true,
  });

  useEffect(() => {
    if (settingsQuery.data?.settings) {
      setSettingsForm(settingsQuery.data.settings);
    }
  }, [settingsQuery.data]);

  const saveSettingsMutation = useMutation({
    mutationFn: updateSettings,
    onSuccess: (res) => {
      toast.success(res.message);
      void queryClient.invalidateQueries({ queryKey: ["bakery-settings"] });
    },
    onError: (err) => {
      toast.error(err instanceof Error ? err.message : "Failed to update settings.");
    },
  });

  async function handleAdminLogin(e: FormEvent) {
    e.preventDefault();
    setLoggingIn(true);
    try {
      const loggedIn = await adminLogin(loginForm.email, loginForm.password);
      toast.success(`Signed in as ${loggedIn.name}`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Admin login failed.");
    } finally {
      setLoggingIn(false);
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center text-sm text-muted-foreground">
        Checking admin session...
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="min-h-screen bg-background px-4 py-12 flex items-center justify-center">
        <div className="w-full max-w-md">
          <Link
            to="/"
            className="mb-6 inline-flex items-center gap-2 text-sm font-medium text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft size={16} /> Back to SweetSpot Storefront
          </Link>

          <div className="rounded-2xl border border-border bg-white p-8 shadow-sm">
            <div className="text-center mb-6">
              <ShieldCheck className="mx-auto mb-2 text-primary" size={32} />
              <span className="dialog-eyebrow">Bakery Owner Portal</span>
              <h1 className="font-display text-3xl font-medium text-foreground mt-1">
                Admin Login
              </h1>
              <p className="mt-1 text-xs text-muted-foreground">
                Restricted to SweetSpot owners. Customer accounts cannot access this dashboard.
              </p>
            </div>

            {user && user.role !== "admin" && (
              <div className="mb-4 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
                You are currently signed in as a customer ({user.email}). Sign in below with your owner account or{" "}
                <button type="button" onClick={logout} className="underline font-medium">
                  logout
                </button>
                .
              </div>
            )}

            <form className="space-y-4" onSubmit={handleAdminLogin}>
              <div>
                <label className="mb-1 block text-xs font-medium">Owner Email</label>
                <input
                  type="email"
                  required
                  value={loginForm.email}
                  onChange={(e) => setLoginForm((p) => ({ ...p, email: e.target.value }))}
                  placeholder="admin@sweetspot.local"
                  className="w-full rounded-lg border border-border px-3 py-2 text-sm outline-none focus:border-primary"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium">Password</label>
                <input
                  type="password"
                  required
                  value={loginForm.password}
                  onChange={(e) => setLoginForm((p) => ({ ...p, password: e.target.value }))}
                  placeholder="••••••••"
                  className="w-full rounded-lg border border-border px-3 py-2 text-sm outline-none focus:border-primary"
                />
              </div>
              <button
                type="submit"
                disabled={loggingIn}
                className="button-primary w-full justify-center"
              >
                {loggingIn ? <Loader2 size={16} className="animate-spin" /> : <ShieldCheck size={16} />}
                <span>{loggingIn ? "Verifying..." : "Sign In to Admin Dashboard"}</span>
              </button>
            </form>
          </div>
        </div>
      </div>
    );
  }

  const productsList = productsQuery.data?.products ?? [];
  const ordersList = ordersQuery.data?.orders ?? [];
  const enquiriesList = enquiriesQuery.data?.enquiries ?? [];
  const unseenEnquiriesCount = enquiriesQuery.data?.unseenCount ?? 0;
  const customersList = customersQuery.data?.customers ?? [];
  const lowStockCount = productsList.filter((p) => p.stock > 0 && p.stock <= 5).length;

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border bg-white px-6 py-4">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <Link to="/" className="text-xs font-medium text-muted-foreground hover:text-foreground inline-flex items-center gap-1">
              <ArrowLeft size={14} /> Storefront
            </Link>
            <div>
              <strong className="font-display text-2xl font-semibold text-foreground">
                SweetSpot<span className="brand-dot">.</span> Admin
              </strong>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <span className="text-xs text-muted-foreground">{user.email}</span>
            <button type="button" onClick={logout} className="button-outline py-2 px-3 text-xs">
              <LogOut size={14} /> Logout
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-7xl px-6 py-8">
        {unseenEnquiriesCount > 0 && (
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-5 py-3.5 text-sm text-amber-950">
            <div className="flex items-center gap-2.5">
              <Bell size={18} className="text-amber-700" />
              <span>
                You have <strong>{unseenEnquiriesCount}</strong> new customer enquiry
                {unseenEnquiriesCount > 1 ? " notifications" : " notification"} awaiting review.
              </span>
            </div>
            <button
              type="button"
              onClick={() => setTab("enquiries")}
              className="rounded-full bg-amber-900 px-3.5 py-1.5 text-xs font-medium text-white hover:opacity-90"
            >
              View Enquiries
            </button>
          </div>
        )}

        <div className="mb-6 flex flex-wrap gap-2">
          {(
            [
              ["overview", "Overview", Package],
              ["products", `Products (${productsList.length})`, CakeSlice],
              ["orders", `Orders (${ordersList.length})`, ShoppingBag],
              ["enquiries", `Enquiries (${enquiriesList.length})`, MessageSquare],
              ["customers", `Customers (${customersList.length})`, Users],
              ["settings", "Contact Settings", SettingsIcon],
            ] as const
          ).map(([id, label, Icon]) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`inline-flex items-center gap-2 rounded-full border px-4 py-2 text-xs font-medium transition ${
                tab === id
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-border bg-white text-foreground hover:bg-muted"
              }`}
            >
              <Icon size={14} /> {label}
            </button>
          ))}
        </div>

        {tab === "overview" && (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-2xl border border-border bg-white p-5">
              <span className="text-xs text-muted-foreground">Total Products</span>
              <p className="mt-1 font-display text-3xl font-semibold">{productsList.length}</p>
              <span className="text-xs text-muted-foreground">{lowStockCount} low stock</span>
            </div>
            <div className="rounded-2xl border border-border bg-white p-5">
              <span className="text-xs text-muted-foreground">Total Orders</span>
              <p className="mt-1 font-display text-3xl font-semibold">{ordersList.length}</p>
              <span className="text-xs text-muted-foreground">
                ₹{ordersList.reduce((sum, o) => sum + o.total, 0)} total sales
              </span>
            </div>
            <div className="rounded-2xl border border-border bg-white p-5">
              <span className="text-xs text-muted-foreground">Registered Customers</span>
              <p className="mt-1 font-display text-3xl font-semibold">{customersList.length}</p>
            </div>
            <div className="rounded-2xl border border-border bg-white p-5">
              <span className="text-xs text-muted-foreground">Pending Enquiries</span>
              <p className="mt-1 font-display text-3xl font-semibold">
                {enquiriesList.filter((e) => e.status === "pending").length}
              </p>
            </div>
          </div>
        )}

        {tab === "products" && (
          <div className="grid gap-6 lg:grid-cols-3">
            <form
              className="rounded-2xl border border-border bg-white p-5 space-y-3 h-fit"
              onSubmit={(e) => {
                e.preventDefault();
                saveProductMutation.mutate();
              }}
            >
              <h2 className="font-display text-xl font-semibold">
                {editingProduct ? `Edit: ${editingProduct.name}` : "Add New Product"}
              </h2>
              <input
                type="text"
                required
                placeholder="Cake / Product Name *"
                value={productForm.name}
                onChange={(e) => setProductForm((p) => ({ ...p, name: e.target.value }))}
                className="w-full rounded-lg border border-border px-3 py-2 text-sm"
              />
              <textarea
                required
                rows={2}
                placeholder="Description *"
                value={productForm.description}
                onChange={(e) => setProductForm((p) => ({ ...p, description: e.target.value }))}
                className="w-full rounded-lg border border-border px-3 py-2 text-sm"
              />
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={productForm.category}
                  onChange={(e) => setProductForm((p) => ({ ...p, category: e.target.value }))}
                  className="rounded-lg border border-border px-2.5 py-2 text-sm bg-white"
                >
                  {CATEGORIES.filter((c) => c !== "All").map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
                <select
                  value={productForm.flavour}
                  onChange={(e) => setProductForm((p) => ({ ...p, flavour: e.target.value }))}
                  className="rounded-lg border border-border px-2.5 py-2 text-sm bg-white"
                >
                  {CAKE_FLAVOURS.map((flav) => (
                    <option key={flav} value={flav}>
                      {flav}
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="number"
                  required
                  min={0}
                  placeholder="Price (₹) *"
                  value={productForm.price}
                  onChange={(e) => setProductForm((p) => ({ ...p, price: e.target.value }))}
                  className="rounded-lg border border-border px-3 py-2 text-sm"
                />
                <input
                  type="number"
                  required
                  min={0}
                  placeholder="Stock *"
                  value={productForm.stock}
                  onChange={(e) => setProductForm((p) => ({ ...p, stock: e.target.value }))}
                  className="rounded-lg border border-border px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-muted-foreground">Upload Image (optional)</label>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={(e) => setProductFile(e.target.files?.[0] || null)}
                  className="w-full text-xs"
                />
              </div>
              <div className="flex items-center gap-4 text-xs">
                <label className="inline-flex items-center gap-1.5">
                  <input
                    type="checkbox"
                    checked={productForm.isAvailable}
                    onChange={(e) => setProductForm((p) => ({ ...p, isAvailable: e.target.checked }))}
                  />
                  Available
                </label>
                <label className="inline-flex items-center gap-1.5">
                  <input
                    type="checkbox"
                    checked={productForm.featured}
                    onChange={(e) => setProductForm((p) => ({ ...p, featured: e.target.checked }))}
                  />
                  Featured
                </label>
              </div>
              <div className="flex gap-2">
                <button
                  type="submit"
                  disabled={saveProductMutation.isPending}
                  className="button-primary flex-1 justify-center py-2.5"
                >
                  {saveProductMutation.isPending ? (
                    <Loader2 size={15} className="animate-spin" />
                  ) : (
                    <Plus size={15} />
                  )}
                  <span>{editingProduct ? "Update Product" : "Add Product"}</span>
                </button>
                {editingProduct && (
                  <button type="button" onClick={resetProductForm} className="button-outline py-2.5">
                    Cancel
                  </button>
                )}
              </div>
            </form>

            <div className="lg:col-span-2 space-y-3">
              {productsList.map((product) => (
                <div
                  key={product.id}
                  className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-border bg-white p-4"
                >
                  <div className="flex items-center gap-3">
                    <img
                      src={resolveProductImage(product.imageKey, product.imageUrl, product.flavour)}
                      alt={product.name}
                      className="h-14 w-14 rounded-xl object-cover bg-muted"
                    />
                    <div>
                      <strong className="text-sm block">{product.name}</strong>
                      <span className="text-xs text-muted-foreground">
                        {product.category} · {product.flavour} · ₹{product.price} · Stock: {product.stock}
                        {!product.isAvailable && " · Unavailable"}
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => startEditProduct(product)}
                      className="rounded-lg border border-border p-2 text-xs hover:bg-muted"
                      aria-label={`Edit ${product.name}`}
                    >
                      <Edit3 size={14} />
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteProductMutation.mutate(product.id)}
                      className="rounded-lg border border-border p-2 text-xs text-destructive hover:bg-muted"
                      aria-label={`Delete ${product.name}`}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === "orders" && (
          <div className="space-y-4">
            {ordersList.length === 0 ? (
              <div className="rounded-2xl border border-border bg-white p-8 text-center text-sm text-muted-foreground">
                No customer orders yet.
              </div>
            ) : (
              ordersList.map((order) => (
                <div key={order.id} className="rounded-2xl border border-border bg-white p-5">
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-3">
                    <div>
                      <strong className="text-base">{order.orderNumber}</strong>
                      <span className="ml-3 text-xs text-muted-foreground">
                        {order.customerName} · {order.customerPhone} · {order.customerEmail}
                      </span>
                      <p className="text-xs text-muted-foreground mt-1">
                        Delivery: {order.deliveryAddress}
                        {order.preferredDeliveryDate && ` · Date: ${order.preferredDeliveryDate}`}
                      </p>
                    </div>
                    <select
                      value={order.orderStatus}
                      onChange={(e) => {
                        void updateOrderStatus(order.id, e.target.value).then(() => {
                          toast.success("Order status updated");
                          void queryClient.invalidateQueries({ queryKey: ["admin-orders"] });
                        });
                      }}
                      className="rounded-lg border border-border bg-white px-3 py-1.5 text-xs font-medium"
                    >
                      {["Pending", "Confirmed", "Preparing", "Out for Delivery", "Delivered", "Cancelled"].map(
                        (s) => (
                          <option key={s} value={s}>
                            {s}
                          </option>
                        ),
                      )}
                    </select>
                  </div>
                  <div className="mt-3 space-y-1 text-xs">
                    {order.items.map((item, idx) => (
                      <div key={idx} className="flex justify-between">
                        <span>
                          {item.name} × {item.quantity}
                        </span>
                        <span>₹{item.price * item.quantity}</span>
                      </div>
                    ))}
                    <div className="flex justify-between border-t border-border pt-2 font-semibold text-sm">
                      <span>Total</span>
                      <span>₹{order.total}</span>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {tab === "enquiries" && (
          <div className="space-y-4">
            {enquiriesList.length === 0 ? (
              <div className="rounded-2xl border border-border bg-white p-8 text-center text-sm text-muted-foreground">
                No enquiries yet.
              </div>
            ) : (
              enquiriesList.map((enq) => (
                <div key={enq.id} className="rounded-2xl border border-border bg-white p-5 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <span className="rounded-full bg-muted px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider mr-2">
                        {enq.type === "custom-cake" ? "Custom Cake" : "Contact"}
                      </span>
                      {!enq.seenByAdmin && (
                        <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-semibold text-amber-900 mr-2">
                          New
                        </span>
                      )}
                      <strong className="text-sm">{enq.name}</strong>
                      <span className="ml-2 text-xs text-muted-foreground">
                        {enq.referenceId} · {enq.phone} {enq.email && `· ${enq.email}`}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Link
                        to="/admin/enquiry/$enquiryId"
                        params={{ enquiryId: enq.id }}
                        className="inline-flex items-center gap-1 rounded-lg border border-border px-3 py-1.5 text-xs font-medium hover:bg-muted"
                      >
                        Open Details <ExternalLink size={12} />
                      </Link>
                      <select
                        value={enq.status}
                        onChange={(e) => {
                          void updateEnquiry(enq.id, { status: e.target.value, seenByAdmin: true }).then(() => {
                            toast.success("Enquiry status updated");
                            void queryClient.invalidateQueries({ queryKey: ["admin-enquiries"] });
                          });
                        }}
                        className="rounded-lg border border-border bg-white px-2.5 py-1 text-xs"
                      >
                        {["pending", "reviewed", "quoted", "confirmed", "rejected", "closed"].map((st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                  {enq.type === "custom-cake" && (
                    <p className="text-xs text-muted-foreground">
                      Flavour: <strong>{enq.flavour}</strong> · Shape: <strong>{enq.shape}</strong>
                      {enq.approximateSize && ` · Size: ${enq.approximateSize}`}
                      {enq.preferredDeliveryDate && ` · Delivery: ${enq.preferredDeliveryDate}`}
                    </p>
                  )}
                  <p className="text-sm text-foreground">{enq.designRequirements || enq.message}</p>
                  {enq.referenceImageUrl && (
                    <a
                      href={`${getApiBaseUrl()}${enq.referenceImageUrl}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-block text-xs font-medium text-primary underline"
                    >
                      View Reference Image
                    </a>
                  )}
                </div>
              ))
            )}
          </div>
        )}

        {tab === "customers" && (
          <div className="rounded-2xl border border-border bg-white overflow-x-auto">
            {customersList.length === 0 ? (
              <div className="p-8 text-center text-sm text-muted-foreground">
                No registered customers yet.
              </div>
            ) : (
              <table className="w-full text-left text-sm">
                <thead className="border-b border-border bg-muted/40 text-xs uppercase text-muted-foreground">
                  <tr>
                    <th className="px-4 py-3">Name</th>
                    <th className="px-4 py-3">Email</th>
                    <th className="px-4 py-3">Phone</th>
                    <th className="px-4 py-3">Address</th>
                  </tr>
                </thead>
                <tbody>
                  {customersList.map((c) => (
                    <tr key={c.id} className="border-b border-border last:border-0">
                      <td className="px-4 py-3 font-medium">{c.name}</td>
                      <td className="px-4 py-3">{c.email}</td>
                      <td className="px-4 py-3">{c.phone || "—"}</td>
                      <td className="px-4 py-3">{c.address || "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )}

        {tab === "settings" && (
          <form
            className="max-w-xl rounded-2xl border border-border bg-white p-6 space-y-4"
            onSubmit={(e) => {
              e.preventDefault();
              saveSettingsMutation.mutate(settingsForm);
            }}
          >
            <div>
              <span className="dialog-eyebrow">Bakery Contact Details</span>
              <h2 className="font-display text-2xl font-medium">Editable Contact Information</h2>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium">Bakery Email</label>
              <input
                type="text"
                value={settingsForm.email}
                onChange={(e) => setSettingsForm((s) => ({ ...s, email: e.target.value }))}
                className="w-full rounded-lg border border-border px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium">Phone / WhatsApp Number</label>
              <input
                type="text"
                value={settingsForm.phone}
                onChange={(e) => setSettingsForm((s) => ({ ...s, phone: e.target.value }))}
                className="w-full rounded-lg border border-border px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium">Physical Address</label>
              <input
                type="text"
                value={settingsForm.address}
                onChange={(e) => setSettingsForm((s) => ({ ...s, address: e.target.value }))}
                className="w-full rounded-lg border border-border px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium">Bakery Hours</label>
              <input
                type="text"
                value={settingsForm.hours}
                onChange={(e) => setSettingsForm((s) => ({ ...s, hours: e.target.value }))}
                className="w-full rounded-lg border border-border px-3 py-2 text-sm"
              />
            </div>
            <button
              type="submit"
              disabled={saveSettingsMutation.isPending}
              className="button-primary"
            >
              <Check size={16} /> Save Contact Details
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
