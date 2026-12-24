import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { ArrowLeft, Heart, Loader2, LogIn, UserPlus } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/context/AuthContext";

export const Route = createFileRoute("/login")({
  head: () => ({ meta: [{ title: "Customer Login — SweetSpot" }] }),
  component: LoginPage,
});

function LoginPage() {
  const { user, login, register } = useAuth();
  const navigate = useNavigate();
  const [mode, setMode] = useState<"login" | "register">("login");
  const [submitting, setSubmitting] = useState(false);

  const [loginForm, setLoginForm] = useState({ email: "", password: "" });
  const [registerForm, setRegisterForm] = useState({
    name: "",
    email: "",
    phone: "",
    address: "",
    password: "",
  });

  if (user) {
    return (
      <div className="min-h-screen bg-background px-4 py-12 flex items-center justify-center">
        <div className="w-full max-w-md rounded-2xl border border-border bg-white p-8 text-center shadow-sm">
          <Heart className="mx-auto mb-3 text-rose-400" size={28} />
          <h1 className="font-display text-2xl font-semibold text-foreground">
            Welcome, {user.name}
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">
            You are signed in as {user.email} ({user.role}).
          </p>
          <div className="mt-6 flex flex-col gap-3">
            <Link to={user.role === "admin" ? "/admin" : "/profile"} className="button-primary justify-center">
              {user.role === "admin" ? "Go to Admin Dashboard" : "View My Profile & Orders"}
            </Link>
            <Link to="/" className="button-outline justify-center">
              Back to Bakery Menu
            </Link>
          </div>
        </div>
      </div>
    );
  }

  async function handleLogin(e: FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    try {
      const loggedIn = await login(loginForm.email, loginForm.password);
      toast.success(`Welcome back, ${loggedIn.name}!`);
      void navigate({ to: loggedIn.role === "admin" ? "/admin" : "/profile" });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Login failed.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleRegister(e: FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    try {
      const created = await register(registerForm);
      toast.success(`Welcome to SweetSpot, ${created.name}!`);
      void navigate({ to: "/profile" });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Registration failed.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-background px-4 py-10">
      <div className="mx-auto max-w-md">
        <Link
          to="/"
          className="mb-6 inline-flex items-center gap-2 text-sm font-medium text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft size={16} /> Back to SweetSpot
        </Link>

        <div className="rounded-2xl border border-border bg-white p-7 shadow-sm">
          <div className="text-center mb-6">
            <span className="dialog-eyebrow">SweetSpot Account</span>
            <h1 className="font-display text-3xl font-medium text-foreground mt-1">
              {mode === "login" ? "Customer Sign In" : "Create Account"}
            </h1>
            <p className="mt-1 text-xs text-muted-foreground">
              {mode === "login"
                ? "Sign in to place orders and track your sweet deliveries."
                : "Register to order freshly baked treats and view your order history."}
            </p>
          </div>

          <div className="mb-6 grid grid-cols-2 gap-2 rounded-xl bg-muted p-1">
            <button
              type="button"
              onClick={() => setMode("login")}
              className={`rounded-lg py-2 text-xs font-medium transition ${
                mode === "login" ? "bg-white text-foreground shadow-sm" : "text-muted-foreground"
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => setMode("register")}
              className={`rounded-lg py-2 text-xs font-medium transition ${
                mode === "register" ? "bg-white text-foreground shadow-sm" : "text-muted-foreground"
              }`}
            >
              Register
            </button>
          </div>

          {mode === "login" ? (
            <form className="space-y-4" onSubmit={handleLogin}>
              <div>
                <label className="mb-1 block text-xs font-medium text-foreground">Email</label>
                <input
                  type="email"
                  required
                  value={loginForm.email}
                  onChange={(e) => setLoginForm((p) => ({ ...p, email: e.target.value }))}
                  placeholder="you@example.com"
                  className="w-full rounded-lg border border-border px-3 py-2 text-sm outline-none focus:border-primary"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-foreground">Password</label>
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
                disabled={submitting}
                className="button-primary w-full justify-center"
              >
                {submitting ? <Loader2 size={16} className="animate-spin" /> : <LogIn size={16} />}
                <span>{submitting ? "Signing in..." : "Sign In"}</span>
              </button>
            </form>
          ) : (
            <form className="space-y-3" onSubmit={handleRegister}>
              <div>
                <label className="mb-1 block text-xs font-medium text-foreground">Full Name *</label>
                <input
                  type="text"
                  required
                  value={registerForm.name}
                  onChange={(e) => setRegisterForm((p) => ({ ...p, name: e.target.value }))}
                  placeholder="Your full name"
                  className="w-full rounded-lg border border-border px-3 py-2 text-sm outline-none focus:border-primary"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-foreground">Email *</label>
                <input
                  type="email"
                  required
                  value={registerForm.email}
                  onChange={(e) => setRegisterForm((p) => ({ ...p, email: e.target.value }))}
                  placeholder="you@example.com"
                  className="w-full rounded-lg border border-border px-3 py-2 text-sm outline-none focus:border-primary"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-foreground">Phone</label>
                <input
                  type="tel"
                  value={registerForm.phone}
                  onChange={(e) => setRegisterForm((p) => ({ ...p, phone: e.target.value }))}
                  placeholder="Phone number"
                  className="w-full rounded-lg border border-border px-3 py-2 text-sm outline-none focus:border-primary"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-foreground">Delivery Address</label>
                <input
                  type="text"
                  value={registerForm.address}
                  onChange={(e) => setRegisterForm((p) => ({ ...p, address: e.target.value }))}
                  placeholder="Your delivery address"
                  className="w-full rounded-lg border border-border px-3 py-2 text-sm outline-none focus:border-primary"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-foreground">Password (min 6 chars) *</label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={registerForm.password}
                  onChange={(e) => setRegisterForm((p) => ({ ...p, password: e.target.value }))}
                  placeholder="Create a password"
                  className="w-full rounded-lg border border-border px-3 py-2 text-sm outline-none focus:border-primary"
                />
              </div>
              <button
                type="submit"
                disabled={submitting}
                className="button-primary w-full justify-center"
              >
                {submitting ? <Loader2 size={16} className="animate-spin" /> : <UserPlus size={16} />}
                <span>{submitting ? "Creating account..." : "Create Account"}</span>
              </button>
            </form>
          )}

          <div className="mt-6 border-t border-border pt-4 text-center text-xs text-muted-foreground">
            Bakery Owner?{" "}
            <Link to="/admin" className="font-medium text-primary underline">
              Owner / Admin Login
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
