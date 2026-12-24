import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, Calendar, CheckCircle2, Clock, RefreshCw, Sparkles, XCircle } from "lucide-react";
import { fetchEnquiryById, getApiBaseUrl } from "@/lib/api";

export const Route = createFileRoute("/enquiry/$enquiryId")({
  head: () => ({ meta: [{ title: "Enquiry Confirmation — SweetSpot" }] }),
  component: EnquiryReceiptPage,
});

function EnquiryReceiptPage() {
  const { enquiryId } = Route.useParams();

  const enquiryQuery = useQuery({
    queryKey: ["enquiry-receipt", enquiryId],
    queryFn: () => fetchEnquiryById(enquiryId),
  });

  if (enquiryQuery.isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center text-sm text-muted-foreground">
        Loading your enquiry confirmation...
      </div>
    );
  }

  if (enquiryQuery.isError || !enquiryQuery.data?.enquiry) {
    return (
      <div className="min-h-screen bg-background px-4 py-16 flex items-center justify-center">
        <div className="max-w-md rounded-2xl border border-border bg-white p-8 text-center shadow-sm">
          <Sparkles className="mx-auto mb-3 text-primary" size={28} />
          <h1 className="font-display text-2xl font-semibold">Enquiry Not Found</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            We couldn&apos;t locate this enquiry reference. Please check your reference ID or submit
            a new enquiry.
          </p>
          <Link to="/" className="button-primary mt-6 inline-flex">
            <ArrowLeft size={16} /> Back to SweetSpot
          </Link>
        </div>
      </div>
    );
  }

  const enquiry = enquiryQuery.data.enquiry;
  const statusLabel = enquiry.status.charAt(0).toUpperCase() + enquiry.status.slice(1);

  return (
    <div className="min-h-screen bg-background px-4 py-10">
      <div className="mx-auto max-w-2xl">
        <Link
          to="/"
          className="mb-6 inline-flex items-center gap-2 text-sm font-medium text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft size={16} /> Back to Bakery Menu
        </Link>

        <div className="rounded-3xl border border-border bg-white p-6 shadow-sm sm:p-9 space-y-6">
          <div className="border-b border-border pb-6 text-center">
            {enquiry.status === "confirmed" ? (
              <CheckCircle2 className="mx-auto mb-3 text-emerald-600" size={40} />
            ) : enquiry.status === "rejected" ? (
              <XCircle className="mx-auto mb-3 text-red-600" size={40} />
            ) : (
              <CheckCircle2 className="mx-auto mb-3 text-primary" size={40} />
            )}

            <span className="dialog-eyebrow">Enquiry Confirmation Receipt</span>
            <h1 className="font-display text-3xl font-medium text-foreground mt-1">
              Thank You, {enquiry.name}!
            </h1>
            <p className="mt-2 text-sm text-muted-foreground">
              Your enquiry has been submitted successfully! Our team will contact you shortly.
            </p>

            <div className="mt-4 inline-flex flex-wrap items-center justify-center gap-3">
              <span className="rounded-full border border-border bg-background px-4 py-1.5 text-xs font-semibold text-foreground">
                Reference ID: {enquiry.referenceId || enquiry.id}
              </span>
              <span
                className={`inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-semibold ${
                  enquiry.status === "confirmed"
                    ? "bg-emerald-50 text-emerald-700"
                    : enquiry.status === "rejected"
                      ? "bg-red-50 text-red-700"
                      : "bg-amber-50 text-amber-800"
                }`}
              >
                <Clock size={12} /> Status: {statusLabel}
              </span>
            </div>
          </div>

          <div className="grid gap-4 text-sm sm:grid-cols-2">
            <div>
              <span className="text-xs text-muted-foreground block">Customer Name</span>
              <strong>{enquiry.name}</strong>
            </div>
            <div>
              <span className="text-xs text-muted-foreground block">Contact Details</span>
              <strong>{enquiry.phone || "—"}</strong>
              {enquiry.email && <span className="block text-xs text-muted-foreground">{enquiry.email}</span>}
            </div>
            {enquiry.type === "custom-cake" && (
              <>
                <div>
                  <span className="text-xs text-muted-foreground block">Selected Flavour</span>
                  <strong>{enquiry.flavour || "—"}</strong>
                </div>
                <div>
                  <span className="text-xs text-muted-foreground block">Cake Shape / Model</span>
                  <strong>{enquiry.shape || "—"}</strong>
                </div>
                <div>
                  <span className="text-xs text-muted-foreground block">Approximate Size</span>
                  <strong>{enquiry.approximateSize || "—"}</strong>
                </div>
                <div>
                  <span className="text-xs text-muted-foreground block">Preferred Delivery Date</span>
                  <strong className="inline-flex items-center gap-1.5">
                    <Calendar size={14} className="text-primary" />
                    {enquiry.preferredDeliveryDate || "Flexible"}
                  </strong>
                </div>
              </>
            )}
          </div>

          <div className="rounded-2xl border border-border bg-background p-4">
            <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground block mb-1">
              Design Description / Message
            </span>
            <p className="text-sm text-foreground leading-relaxed">
              {enquiry.designRequirements || enquiry.message}
            </p>
            {enquiry.quotedPrice !== null && enquiry.quotedPrice !== undefined && (
              <p className="mt-3 text-sm font-semibold text-primary">
                Confirmed / Quoted Price: ₹{enquiry.quotedPrice}
              </p>
            )}
          </div>

          {enquiry.referenceImageUrl && (
            <div>
              <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground block mb-2">
                Uploaded Reference Image
              </span>
              <img
                src={`${getApiBaseUrl()}${enquiry.referenceImageUrl}`}
                alt="Cake design reference"
                className="max-h-60 rounded-2xl border border-border object-cover"
              />
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
            <button
              type="button"
              onClick={() => void enquiryQuery.refetch()}
              className="button-outline py-2 px-4 text-xs"
            >
              <RefreshCw size={14} /> Refresh Status
            </button>
            <Link to="/" className="button-primary py-2 px-5 text-xs">
              Continue Browsing Menu
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
