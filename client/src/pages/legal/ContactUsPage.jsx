import { Mail, Phone, MapPin, Clock, Send, ShieldCheck } from "lucide-react";
import LegalLayout from "../../components/common/LegalLayout";
import { LEGAL_CONFIG } from "../../constants/legalConfig";

function ContactUsPage() {
  return (
    <LegalLayout
      title="Contact Us"
      subtitle={`Need help with tests, RankPe Pass, or a payment? Reach our student support team.`}
    >
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-5 dark:border-slate-800 dark:bg-slate-950">
          <div className="flex items-center gap-2.5 text-blue-600 dark:text-blue-400">
            <Mail className="h-5 w-5" />
            <h2 className="font-semibold text-slate-900 dark:text-white">
              Email Support
            </h2>
          </div>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
            Best for payment verification, refunds, or account issues.
          </p>
          <a
            href={`mailto:${LEGAL_CONFIG.supportEmail}`}
            className="mt-3 inline-block font-semibold text-blue-600 hover:underline dark:text-blue-400"
          >
            {LEGAL_CONFIG.supportEmail}
          </a>
        </div>

        <div className="rounded-xl border border-slate-200 bg-slate-50 p-5 dark:border-slate-800 dark:bg-slate-950">
          <div className="flex items-center gap-2.5 text-emerald-600 dark:text-emerald-400">
            <Phone className="h-5 w-5" />
            <h2 className="font-semibold text-slate-900 dark:text-white">
              Phone / WhatsApp Support
            </h2>
          </div>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
            Direct student helpline during support hours.
          </p>
          <a
            href={`tel:${LEGAL_CONFIG.supportPhone.replace(/\s+/g, "")}`}
            className="mt-3 inline-block font-semibold text-slate-900 hover:text-blue-600 dark:text-white"
          >
            {LEGAL_CONFIG.supportPhone}
          </a>
        </div>

        <div className="rounded-xl border border-slate-200 bg-slate-50 p-5 dark:border-slate-800 dark:bg-slate-950">
          <div className="flex items-center gap-2.5 text-indigo-600 dark:text-indigo-400">
            <Clock className="h-5 w-5" />
            <h2 className="font-semibold text-slate-900 dark:text-white">
              Support Hours
            </h2>
          </div>
          <p className="mt-2 text-sm text-slate-700 dark:text-slate-300">
            {LEGAL_CONFIG.supportHours}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Typical response time: within 24 hours.
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-slate-50 p-5 dark:border-slate-800 dark:bg-slate-950">
          <div className="flex items-center gap-2.5 text-amber-600 dark:text-amber-400">
            <MapPin className="h-5 w-5" />
            <h2 className="font-semibold text-slate-900 dark:text-white">
              Operating Location
            </h2>
          </div>
          <p className="mt-2 text-sm text-slate-700 dark:text-slate-300">
            {LEGAL_CONFIG.brandName} ({LEGAL_CONFIG.ownerName})
          </p>
          <p className="mt-0.5 text-sm text-slate-600 dark:text-slate-400">
            {LEGAL_CONFIG.address}
          </p>
        </div>
      </div>

      {/* Payment Help Callout */}
      <div className="rounded-xl border border-blue-200 bg-blue-50 p-5 dark:border-blue-900/60 dark:bg-blue-950/30">
        <div className="flex items-start gap-3">
          <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-blue-600 dark:text-blue-400" />
          <div>
            <h3 className="font-semibold text-blue-950 dark:text-blue-100">
              Payment Deducted but Test / Pass Not Unlocked?
            </h3>
            <p className="mt-1 text-sm text-blue-900/80 dark:text-blue-200/80">
              Do not worry — your money is safe. Simply email{" "}
              <strong>{LEGAL_CONFIG.supportEmail}</strong> with your{" "}
              <strong>Registered Mobile/Email</strong> and{" "}
              <strong>UPI UTR / Razorpay Payment ID</strong>. We will verify and
              unlock your access or initiate a refund promptly.
            </p>
          </div>
        </div>
      </div>

      {/* Telegram Channels */}
      <div className="flex flex-wrap items-center gap-3 pt-2">
        <a
          href={LEGAL_CONFIG.telegramBoard}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 rounded-xl bg-sky-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-sky-700"
        >
          <Send className="h-4 w-4" />
          Bihar Board Updates (@RankPeBoard)
        </a>
        <a
          href={LEGAL_CONFIG.telegramGovt}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
        >
          <Send className="h-4 w-4 text-sky-500" />
          Govt Exams Updates (@RankPeIn)
        </a>
      </div>
    </LegalLayout>
  );
}

export default ContactUsPage;
