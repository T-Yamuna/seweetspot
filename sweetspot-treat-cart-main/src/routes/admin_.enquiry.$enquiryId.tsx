import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { ArrowLeft, CheckCircle2, Loader2, Save, ShieldCheck, XCircle } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/context/AuthContext";
import { fetchEnquiryById, getApiBaseUrl, updateEnquiry } from "@/lib/api";

export const Route = createFileRoute("/admin_/enquiry/$enquiryId")({
  head: () => ({ meta: [{ title: "Owner Enquiry Details — SweetSpot Admin" }] }),
  component: AdminEnquiryDetailPage,
});

function AdminEnquiryDetailPage() {
  const { enquiryId } = Route.useParams();
  const { user, loading } = useAuth();
  const queryClient = useQueryClient();

  const isAdmin = user?.role === "admin";

  const enquiryQuery = useQuery({
    queryKey: ["admin-enquiry-detail", enquiryId],
    queryFn: () => fetchEnquiryById(enquiryId),
    enabled: isAdmin,
  });

  const [status, setStatus] = useState("pending");
  const [quotedPrice, setQuotedPrice] = useState("");
  const [internalNotes, setInternalNotes] = useState("");

  useEffect(() => {
    const enq = enquiryQuery.data?.enquiry;
    if (enq) {
      setStatus(enq.status);
      setQuotedPrice(enq.quotedPrice !== null && enq.quotedPrice !== undefined ? String(enq.quotedPrice) : "");
      setInternalNotes(enq.internalNotes || "");
      if (!enq.seenByAdmin) {
        void updateEnquiry(enq.id, { seenByAdmin: true }).then(() => {
          void queryClient.invalidateQueries({ queryKey: ["admin-enquiries"] });
        });
      }
    }
  }, [enquiryQuery.data, queryClient]);

  const updateMutation = useMutation({
    mutationFn: (nextStatus?: string) => {
      const targetStatus = nextStatus || status;
      return updateEnquiry(enquiryQuery.data!.enquiry.id, {
        status: targetStatus,
        quotedPrice: quotedPrice.trim() ? Number(quotedPrice) : null,
        internalNotes,
        seenByAdmin: true,
      });
    },
    onSuccess: (res) => {
      setStatus(res.enquiry.status);
      toast.success(`Enquiry status updated to ${res.enquiry.status}`);
      void queryClient.invalidateQueries({ queryKey: ["admin-enquiries"] });
      void queryClient.invalidateQueries({ queryKey: ["admin-enquiry-detail", enquiryId] });
      void queryClient.invalidateQueries({ queryKey: ["enquiry-receipt", enquiryId] });
    },
    onError: (err) => {
      toast.error(err instanceof Error ? err.message : "Could not update enquiry.");
    },
  });

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center text-sm text-muted-foreground">
        Checking admin access...
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="min-h-screen bg-background px-4 py-12 flex items-center justify-center">
        <div className="max-w-md rounded-2xl border border-border bg-white p-8 text-center">
          <ShieldCheck className="mx-auto mb-3 text-primary" size={28} />
          <h1 className="font-display text-2xl font-semibold">Owner Access Required</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Please sign in with an owner account to manage customer enquiries.
          </p>
          <Link to="/admin" className="button-primary mt-5 inline-flex">
            Go to Owner Login
          </Link>
        </div>
      </div>
    );
  }

  if (enquiryQuery.isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center text-sm text-muted-foreground">
        Loading enquiry details...
      </div>
    );
  }

  const enquiry = enquiryQuery.data?.enquiry;
  if (!enquiry) {
    return (
      <div className="min-h-screen bg-background px-4 py-12 text-center">
        <p className="text-sm text-muted-foreground">Enquiry not found.</p>
        <Link to="/admin" className="button-primary mt-4 inline-flex">
          Back to Admin Dashboard
        </Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background px-4 py-8">
      <div className="mx-auto max-w-4xl space-y-6">
        <Link
          to="/admin"
          className="inline-flex items-center gap-2 text-sm font-medium text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft size={16} /> Back to Admin Dashboard
        </Link>

        <div className="rounded-3xl border border-border bg-white p-6 shadow-sm sm:p-8 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
            <div>
              <span className="dialog-eyebrow">
                {enquiry.type === "custom-cake" ? "Custom Cake Enquiry" : "Contact Enquiry"} ·{" "}
                {enquiry.referenceId || enquiry.id}
              </span>
              <h1 className="font-display text-3xl font-medium text-foreground mt-1">
                {enquiry.name}
              </h1>
              <p className="text-xs text-muted-foreground mt-1">
                Submitted on {new Date(enquiry.createdAt).toLocaleString()}
              </p>
            </div>
            <span className="rounded-full bg-muted px-4 py-1.5 text-xs font-semibold uppercase">
              {enquiry.status}
            </span>
          </div>

          <div className="grid gap-4 text-sm sm:grid-cols-2">
            <div>
              <span className="text-xs text-muted-foreground block">Phone</span>
              <strong>{enquiry.phone || "—"}</strong>
            </div>
            <div>
              <span className="text-xs text-muted-foreground block">Email</span>
              <strong>{enquiry.email || "—"}</strong>
            </div>
            {enquiry.type === "custom-cake" && (
              <>
                <div>
                  <span className="text-xs text-muted-foreground block">Cake Flavour</span>
                  <strong>{enquiry.flavour || "—"}</strong>
                </div>
                <div>
                  <span className="text-xs text-muted-foreground block">Cake Shape</span>
                  <strong>{enquiry.shape || "—"}</strong>
                </div>
                <div>
                  <span className="text-xs text-muted-foreground block">Approximate Size</span>
                  <strong>{enquiry.approximateSize || "—"}</strong>
                </div>
                <div>
                  <span className="text-xs text-muted-foreground block">Preferred Delivery Date</span>
                  <strong>{enquiry.preferredDeliveryDate || "—"}</strong>
                </div>
              </>
            )}
          </div>

          <div className="rounded-2xl border border-border bg-background p-4">
            <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground block mb-1">
              Customer Design Requirements / Message
            </span>
            <p className="text-sm leading-relaxed">{enquiry.designRequirements || enquiry.message}</p>
          </div>

          {enquiry.referenceImageUrl && (
            <div>
              <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground block mb-2">
                Reference Image
              </span>
              <img
                src={`${getApiBaseUrl()}${enquiry.referenceImageUrl}`}
                alt="Customer cake reference"
                className="max-h-72 rounded-2xl border border-border object-cover"
              />
            </div>
          )}

          <div className="border-t border-border pt-6 space-y-4">
            <h2 className="font-display text-xl font-semibold">Owner Actions & Response</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-medium">Enquiry Status</label>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value)}
                  className="w-full rounded-lg border border-border bg-white px-3 py-2 text-sm"
                >
                  {["pending", "reviewed", "quoted", "confirmed", "rejected", "closed"].map((st) => (
                    <option key={st} value={st}>
                      {st.charAt(0).toUpperCase() + st.slice(1)}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium">Quoted / Final Price (₹)</label>
                <input
                  type="number"
                  min={0}
                  placeholder="e.g. 1450"
                  value={quotedPrice}
                  onChange={(e) => setQuotedPrice(e.target.value)}
                  className="w-full rounded-lg border border-border px-3 py-2 text-sm"
                />
              </div>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium">Internal Notes</label>
              <textarea
                rows={3}
                placeholder="Notes from customer call/WhatsApp..."
                value={internalNotes}
                onChange={(e) => setInternalNotes(e.target.value)}
                className="w-full rounded-lg border border-border px-3 py-2 text-sm"
              />
            </div>

            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                disabled={updateMutation.isPending}
                onClick={() => updateMutation.mutate("confirmed")}
                className="button-primary"
              >
                <CheckCircle2 size={16} /> Confirm Enquiry
              </button>
              <button
                type="button"
                disabled={updateMutation.isPending}
                onClick={() => updateMutation.mutate("rejected")}
                className="button-outline text-red-700 border-red-200 hover:bg-red-50"
              >
                <XCircle size={16} /> Reject Enquiry
              </button>
              <button
                type="button"
                disabled={updateMutation.isPending}
                onClick={() => updateMutation.mutate(undefined)}
                className="button-outline"
              >
                {updateMutation.isPending ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
                <span>Save Status & Notes</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
