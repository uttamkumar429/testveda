import LegalLayout from "../../components/common/LegalLayout";
import { LEGAL_CONFIG } from "../../constants/legalConfig";

function TermsPage() {
  return (
    <LegalLayout
      title="Terms & Conditions"
      subtitle={`Rules and guidelines for using ${LEGAL_CONFIG.brandName}.`}
    >
      <section>
        <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
          1. Acceptance of Terms
        </h2>
        <p className="mt-2">
          By creating an account or accessing {LEGAL_CONFIG.brandName}, you
          agree to follow these Terms & Conditions. If you are under 18 years of
          age, please use paid features with the consent of a parent or
          guardian.
        </p>
      </section>

      <section>
        <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
          2. Free Access & Paid Exam Products
        </h2>
        <p className="mt-2">
          Core learning features on {LEGAL_CONFIG.brandName} — including account
          access, chapter-wise practice tests, PYQs, daily current affairs, and
          free study notes — are free to use. Paid offerings (Individual Mock
          Tests, Test Series Bundles, Board Exam Pass, and Govt Exam Pass) are
          sold as <strong>one-time payments</strong> valid strictly for the
          stated exam category and validity period, with{" "}
          <strong>no automatic monthly recurring billing</strong>.
        </p>
      </section>

      <section>
        <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
          3. Account Responsibility & Fair Use
        </h2>
        <ul className="mt-2 list-disc space-y-1.5 pl-5">
          <li>
            Each account is for individual personal study only; sharing login
            credentials across multiple users is not permitted.
          </li>
          <li>
            Automated scraping, bulk downloading, or unauthorized commercial
            redistribution of RankPe questions, explanations, or PDFs is
            prohibited and may result in account suspension.
          </li>
        </ul>
      </section>

      <section>
        <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
          4. Intellectual Property
        </h2>
        <p className="mt-2">
          All original mock test papers, bilingual explanations, Ranker&apos;s
          Notes, PDFs, UI designs, and the {LEGAL_CONFIG.brandName} brand name
          and logo belong to {LEGAL_CONFIG.brandName}.
        </p>
      </section>

      <section>
        <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
          5. Independent Preparation Platform
        </h2>
        <p className="mt-2">
          {LEGAL_CONFIG.brandName} is an independent educational preparation
          platform and is not officially affiliated with BSEB, CBSE, SSC, RRB,
          BPSC, or any government body. While we carefully verify questions and
          solutions, exam results depend on individual student preparation.
        </p>
      </section>

      <section>
        <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
          6. Pricing & Service Updates
        </h2>
        <p className="mt-2">
          We may update test schedules, add new practice sets, or revise prices
          for future purchases. Any price change will never affect tests or
          passes you have already purchased during their active validity period.
        </p>
      </section>

      <section>
        <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
          7. Governing Law
        </h2>
        <p className="mt-2">
          These terms are governed by the laws of India, and any disputes shall
          be subject to the jurisdiction of the courts in{" "}
          {LEGAL_CONFIG.jurisdiction}.
        </p>
      </section>
    </LegalLayout>
  );
}

export default TermsPage;
