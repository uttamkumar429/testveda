import LegalLayout from "../../components/common/LegalLayout";
import { LEGAL_CONFIG } from "../../constants/legalConfig";

function RefundPolicyPage() {
  return (
    <LegalLayout
      title="Refund & Cancellation Policy"
      subtitle={`Clear, transparent refund rules for all one-time purchases on ${LEGAL_CONFIG.brandName}.`}
    >
      <section>
        <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
          1. Digital Exam Products
        </h2>
        <p className="mt-2">
          All paid products on {LEGAL_CONFIG.brandName} (Individual Mock Tests,
          Test Series Bundles, Board Exam Pass, and Govt Exam Pass) are digital
          educational services delivered instantly upon successful payment. Once
          a test, series, or pass is unlocked on your account, the purchase is
          generally <strong>non-refundable</strong>.
        </p>
      </section>

      <section>
        <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
          2. When You Are Eligible for a Full Refund
        </h2>
        <p className="mt-2">
          We guarantee a full resolution or 100% refund in the following genuine
          cases:
        </p>
        <ul className="mt-2 list-disc space-y-1.5 pl-5">
          <li>
            <strong>Duplicate Payment:</strong> Your bank/UPI was charged more
            than once for the same test, test series, or pass.
          </li>
          <li>
            <strong>Payment Deducted but Not Unlocked:</strong> Amount was
            debited from your account, and the test or pass was not activated
            automatically within 24 hours.
          </li>
        </ul>
      </section>

      <section>
        <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
          3. How to Request Support or a Refund
        </h2>
        <p className="mt-2">
          Write to us within <strong>7 days</strong> of the transaction at{" "}
          <a
            href={`mailto:${LEGAL_CONFIG.supportEmail}`}
            className="font-medium text-blue-600 hover:underline"
          >
            {LEGAL_CONFIG.supportEmail}
          </a>{" "}
          (or reach us via our Contact Us page) with:
        </p>
        <ul className="mt-2 list-disc space-y-1.5 pl-5">
          <li>Your registered email address or mobile number on RankPe</li>
          <li>Razorpay Payment ID / Order ID or UPI UTR reference number</li>
          <li>Date and amount of payment (with screenshot, if available)</li>
        </ul>
      </section>

      <section>
        <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
          4. Refund Processing Timeline
        </h2>
        <p className="mt-2">
          Once verified with our payment gateway (Razorpay), approved refunds
          are initiated within 2 working days and credited back to your original
          payment method (UPI / Bank Account / Card) within{" "}
          <strong>5–7 working days</strong>, depending on your bank.
        </p>
      </section>

      <section>
        <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
          5. Cancellation & Auto-Renewal Policy
        </h2>
        <p className="mt-2">
          {LEGAL_CONFIG.brandName} does <strong>not</strong> use automatic
          monthly recurring billing or auto-debit mandates. Every purchase is a
          strictly one-time payment that expires naturally after its validity
          period — no manual cancellation is required.
        </p>
      </section>
    </LegalLayout>
  );
}

export default RefundPolicyPage;
