import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, LogOut, Package, ShoppingBag, User } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { fetchMyOrders } from "@/lib/api";

export const Route = createFileRoute("/profile")({
  head: () => ({ meta: [{ title: "My Profile & Orders — SweetSpot" }] }),
  component: ProfilePage,
});

function ProfilePage() {
  const { user, loading, logout } = useAuth();
  const navigate = useNavigate();

  const ordersQuery = useQuery({
    queryKey: ["my-orders", user?.id],
    queryFn: fetchMyOrders,
    enabled: Boolean(user),
  });

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center text-sm text-muted-foreground">
        Loading account...
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-background px-4 py-12 flex items-center justify-center">
        <div className="max-w-md w-full rounded-2xl border border-border bg-white p-8 text-center">
          <User className="mx-auto mb-3 text-primary" size={28} />
          <h1 className="font-display text-2xl font-semibold">Sign in required</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Please sign in to view your profile and previous orders.
          </p>
          <div className="mt-6 flex justify-center gap-3">
            <Link to="/login" className="button-primary">
              Customer Sign In
            </Link>
            <Link to="/" className="button-outline">
              Back Home
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background px-4 py-10">
      <div className="mx-auto max-w-4xl space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <Link
            to="/"
            className="inline-flex items-center gap-2 text-sm font-medium text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft size={16} /> Back to Bakery Menu
          </Link>
          <button
            type="button"
            onClick={() => {
              logout();
              void navigate({ to: "/" });
            }}
            className="button-outline"
          >
            <LogOut size={16} /> Logout
          </button>
        </div>

        <section className="rounded-2xl border border-border bg-white p-6 shadow-sm">
          <div className="dialog-eyebrow">Customer Profile</div>
          <h1 className="font-display text-3xl font-medium text-foreground mt-1">{user.name}</h1>
          <div className="mt-4 grid gap-3 text-sm sm:grid-cols-3">
            <div>
              <span className="text-xs text-muted-foreground block">Email</span>
              <strong>{user.email}</strong>
            </div>
            <div>
              <span className="text-xs text-muted-foreground block">Phone</span>
              <strong>{user.phone || "Not set"}</strong>
            </div>
            <div>
              <span className="text-xs text-muted-foreground block">Delivery Address</span>
              <strong>{user.address || "Not set"}</strong>
            </div>
          </div>
        </section>

        <section className="rounded-2xl border border-border bg-white p-6 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div>
              <div className="dialog-eyebrow">Order History</div>
              <h2 className="font-display text-2xl font-medium">My Orders</h2>
            </div>
            <ShoppingBag size={22} className="text-primary" />
          </div>

          {ordersQuery.isLoading ? (
            <p className="text-sm text-muted-foreground">Loading your orders...</p>
          ) : (ordersQuery.data?.orders.length ?? 0) === 0 ? (
            <div className="rounded-xl border border-dashed border-border p-8 text-center">
              <Package className="mx-auto mb-2 text-muted-foreground" size={26} />
              <p className="text-sm text-muted-foreground">You haven&apos;t placed any orders yet.</p>
              <Link to="/" className="button-primary mt-4 inline-flex">
                Explore Our Menu
              </Link>
            </div>
          ) : (
            <div className="space-y-4">
              {ordersQuery.data?.orders.map((order) => (
                <div key={order.id} className="rounded-xl border border-border p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-2">
                    <div>
                      <strong className="text-sm">{order.orderNumber}</strong>
                      <span className="ml-2 text-xs text-muted-foreground">
                        {new Date(order.createdAt).toLocaleString()}
                      </span>
                    </div>
                    <span className="rounded-full bg-muted px-3 py-1 text-xs font-medium">
                      {order.orderStatus}
                    </span>
                  </div>
                  <ul className="mt-3 space-y-1 text-xs text-muted-foreground">
                    {order.items.map((item, idx) => (
                      <li key={idx} className="flex justify-between">
                        <span>
                          {item.name} × {item.quantity}
                        </span>
                        <span>₹{item.price * item.quantity}</span>
                      </li>
                    ))}
                  </ul>
                  <div className="mt-3 flex justify-between border-t border-border pt-2 text-sm font-semibold">
                    <span>Total ({order.paymentMethod.toUpperCase()})</span>
                    <span>₹{order.total}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
