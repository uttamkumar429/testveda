import LegalLayout from "../../components/common/LegalLayout";
import { LEGAL_CONFIG } from "../../constants/legalConfig";

function PrivacyPolicyPage() {
  return (
    <LegalLayout
      title="Privacy Policy"
      subtitle={`How ${LEGAL_CONFIG.brandName} collects, uses, and protects student information.`}
    >
      <section>
        <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
          1. Information We Collect
        </h2>
        <p className="mt-2">
          When you register or practice on {LEGAL_CONFIG.brandName}, we collect
          only the information required to run your learning account: your name,
          email address, mobile number (for OTP verification and support),
          selected exam preference (such as Bihar Board 10th/12th or Government
          Exams), and your test attempts, scores, and rank analytics.
        </p>
      </section>

      <section>
        <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
          2. How We Use Your Information
        </h2>
        <ul className="mt-2 list-disc space-y-1.5 pl-5">
          <li>Create and secure your student account and login session.</li>
          <li>
            Deliver chapter tests, full-length mock tests, test series, rank
            lists, and performance reports tailored to your chosen exam.
          </li>
          <li>
            Verify one-time purchases of individual mock tests, test series
            bundles, or RankPe Exam Passes and resolve payment support requests.
          </li>
          <li>
            Send important exam alerts, OTPs, or service updates related to your
            account.
          </li>
        </ul>
      </section>

      <section>
        <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
          3. Payment & Financial Data Security
        </h2>
        <p className="mt-2">
          All paid transactions on {LEGAL_CONFIG.brandName} are processed
          through <strong>Razorpay</strong>, a PCI-DSS compliant payment
          gateway. We <strong>never store</strong> your debit/credit card
          number, CVV, bank password, or UPI PIN on our servers. We store only
          the transaction reference ID (Order ID / Payment ID) and payment
          status to unlock your purchased tests or pass.
        </p>
      </section>

      <section>
        <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
          4. Cookies & Local Storage
        </h2>
        <p className="mt-2">
          We use browser storage strictly to keep you signed in securely,
          remember your exam preference, and protect your in-progress test
          answers against accidental page reloads.
        </p>
      </section>

      <section>
        <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
          5. Data Sharing & Protection
        </h2>
        <p className="mt-2">
          We do <strong>not sell or rent</strong> student personal data to third
          parties. Data is shared only with trusted infrastructure providers
          (such as payment and OTP delivery services) strictly to operate the
          platform, or when required by applicable Indian law.
        </p>
      </section>

      <section>
        <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
          6. Your Rights & Account Deletion
        </h2>
        <p className="mt-2">
          You may update your profile details anytime from your account settings
          or request correction/deletion of your account data by emailing{" "}
          <a
            href={`mailto:${LEGAL_CONFIG.supportEmail}`}
            className="font-medium text-blue-600 hover:underline"
          >
            {LEGAL_CONFIG.supportEmail}
          </a>
          .
        </p>
      </section>

      <section>
        <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
          7. Grievance & Privacy Contact
        </h2>
        <p className="mt-2">
          For privacy questions or data concerns, contact{" "}
          <strong>{LEGAL_CONFIG.ownerName}</strong> ({LEGAL_CONFIG.brandName},{" "}
          {LEGAL_CONFIG.address}) at{" "}
          <a
            href={`mailto:${LEGAL_CONFIG.supportEmail}`}
            className="font-medium text-blue-600 hover:underline"
          >
            {LEGAL_CONFIG.supportEmail}
          </a>{" "}
          or call {LEGAL_CONFIG.supportPhone}.
        </p>
      </section>
    </LegalLayout>
  );
}

export default PrivacyPolicyPage;
