import { useState } from "react";
import { Lock, CheckCircle2 } from "lucide-react";
import { toast } from "sonner";
import paymentService from "../../services/paymentService";

const RAZORPAY_SCRIPT_URL = "https://checkout.razorpay.com/v1/checkout.js";

const loadRazorpay = () =>
  new Promise((resolve, reject) => {
    if (window.Razorpay) return resolve(true);
    const existing = document.querySelector(
      `script[src="${RAZORPAY_SCRIPT_URL}"]`
    );
    if (existing) {
      existing.addEventListener("load", () => resolve(true), { once: true });
      existing.addEventListener(
        "error",
        () => reject(new Error("Unable to load payment checkout.")),
        { once: true }
      );
      return;
    }
    const script = document.createElement("script");
    script.src = RAZORPAY_SCRIPT_URL;
    script.async = true;
    script.onload = () => resolve(true);
    script.onerror = () => reject(new Error("Unable to load payment checkout."));
    document.body.appendChild(script);
  });

function UnlockSeriesButton({ series, isUnlocked = false, onUnlocked }) {
  const [loading, setLoading] = useState(false);

  if (!series?.isPaid || Number(series?.price || 0) <= 0 || isUnlocked) {
    return isUnlocked && series?.isPaid ? (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 bg-emerald-50 px-3 py-1.5 rounded-lg">
        <CheckCircle2 className="w-4 h-4" />
        Unlocked
      </span>
    ) : null;
  }

  const handleUnlock = async () => {
    if (loading) return;
    try {
      setLoading(true);
      const res = await paymentService.createSeriesOrder(series._id);
      const data = res?.data;

      if (data?.alreadyPaid) {
        toast.success("Test Series already unlocked!");
        onUnlocked?.(series._id);
        return;
      }

      if (data?.mock) {
        await paymentService.verifySeriesPayment({
          testSeriesId: series._id,
          razorpay_order_id: data.orderId,
          razorpay_payment_id: `mock_series_pay_${Date.now()}`,
          razorpay_signature: "mock_signature",
        });
        toast.success("Test Series unlocked successfully!");
        onUnlocked?.(series._id);
        return;
      }

      await loadRazorpay();

      await new Promise((resolve, reject) => {
        let done = false;
        const checkout = new window.Razorpay({
          key: data.keyId,
          amount: data.amount,
          currency: data.currency || "INR",
          name: "RankPe",
          description: data.title || series.title,
          order_id: data.orderId,
          handler: async (payRes) => {
            try {
              if (done) return;
              done = true;
              await paymentService.verifySeriesPayment({
                testSeriesId: series._id,
                razorpay_order_id: payRes.razorpay_order_id,
                razorpay_payment_id: payRes.razorpay_payment_id,
                razorpay_signature: payRes.razorpay_signature,
              });
              resolve();
            } catch (err) {
              reject(err);
            }
          },
          modal: {
            ondismiss: () => {
              if (done) return;
              done = true;
              reject(new Error("Payment was cancelled."));
            },
          },
          theme: { color: "#2563eb" },
        });
        checkout.open();
      });

      toast.success("Test Series unlocked successfully!");
      onUnlocked?.(series._id);
    } catch (err) {
      toast.error(
        err?.response?.data?.message ||
          err?.message ||
          "Unable to unlock test series."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <button
      type="button"
      disabled={loading}
      onClick={handleUnlock}
      className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-amber-500 hover:bg-amber-600 text-white font-semibold text-sm transition disabled:opacity-60"
    >
      <Lock className="w-4 h-4" />
      {loading ? "Opening Checkout..." : `Unlock Series • ₹${series.price}`}
    </button>
  );
}

export default UnlockSeriesButton;
