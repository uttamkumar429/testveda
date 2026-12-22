import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import {
  LifeBuoy,
  Search,
  ChevronDown,
  ChevronUp,
  Send,
  Ticket,
  CheckCircle2,
  Clock,
  AlertCircle,
  MessageSquare,
  Mail,
  Copy,
  Check,
  ExternalLink,
  HelpCircle,
} from "lucide-react";
import supportService from "../../services/supportService";

const FAQ_CATEGORIES = [
  "All",
  "Exams & Anti-Cheat",
  "Results & Negative Marking",
  "Payments & Plans",
  "Account & Preferences",
];

const FAQS = [
  {
    id: "exam-pref",
    category: "Account & Preferences",
    question: "Mujhe sirf mere target exam ke tests kaise dikhenge?",
    answer:
      "Profile page par jaakar 'Edit Profile' click karein aur apna Exam Preference (jaise SSC CGL, Railway NTPC, Bihar Police/Daroga, BPSC, Class 10th/12th) select karke save karein. Uske baad Dashboard aur Available Exams mein sirf aapke chosen exam aur general tests hi dikhenge.",
  },
  {
    id: "negative-marking",
    category: "Results & Negative Marking",
    question: "Test mein Negative Marking kaise calculate hoti hai?",
    answer:
      "Har test ke instructions mein positive marks aur negative marks likhe hote hain. Sahi answer par full marks milte hain, galat answer par specified negative marks (jaise -0.25 ya -0.33) cut hote hain, aur unattempted (skipped) questions par koi marks nahi kat'te. Result Review page par aapko exact deduction breakdown milta hai.",
  },
  {
    id: "anti-cheat",
    category: "Exams & Anti-Cheat",
    question: "Exam ke dauran tab switch ya screen minimize karne par kya hota hai?",
    answer:
      "Fair exam environment ke liye AbhyasVeda tab switching aur window blur detect karta hai. Aapko maximum 3 warnings milti hain â€” 3rd violation par exam automatically submit ho jata hai. Best experience ke liye exam Fullscreen mode mein bina tab badle attempt karein.",
  },
  {
    id: "network-disconnect",
    category: "Exams & Anti-Cheat",
    question: "Agar test dete waqt internet disconnect ho jaye toh kya mera progress save rahega?",
    answer:
      "Haan, aapke selected answers automatically sync hote rehte hain. Internet wapas aane par aap bache hue timer ke andar apna exam continue kar sakte hain. Agar koi technical issue aaye toh neeche support ticket raise kar dein.",
  },
  {
    id: "payment-deducted",
    category: "Payments & Plans",
    question: "Payment kat gaya par Subscription activate nahi hua â€” kya karein?",
    answer:
      "Kabhi-kabhi bank/UPI confirmation mein 5â€“10 minute lag sakte hain. Ek baar logout karke dubara login karein aur Subscription page refresh karein. Agar 15 minute baad bhi plan active na ho, toh 'Payment & Subscription' category mein apna Payment ID / transaction date ke saath ticket submit karein.",
  },
  {
    id: "wrong-question",
    category: "Results & Negative Marking",
    question: "Kisi question ka answer ya Hindi/English translation galat lage toh kaise report karein?",
    answer:
      "Neeche 'Raise a Support Ticket' form mein category 'Question Error' select karein aur Test ka naam + Question number + sahi explanation likh kar submit kar dein. Humari team review karke use fix kar degi.",
  },
  {
    id: "leaderboard-rank",
    category: "Results & Negative Marking",
    question: "Leaderboard aur Percentile kaise calculate hota hai?",
    answer:
      "Leaderboard mein sirf active students ke submitted mock tests count hote hain. Ranking aapke percentage score aur time taken ke basis par hoti hai â€” zyada score aur kam time lene wale students upar rank karte hain.",
  },
  {
    id: "saved-questions",
    category: "Exams & Anti-Cheat",
    question: "Important questions ko baad mein revise karne ke liye kaise save karein?",
    answer:
      "Chapter Tests practice karte waqt kisi bhi question par Bookmark icon click karein. Saare bookmarked questions sidebar ke 'Saved Questions' section mein ek jagah mil jayenge.",
  },
  {
    id: "forgot-password",
    category: "Account & Preferences",
    question: "Password bhool gaya hoon, account recover kaise karein?",
    answer:
      "Login page par 'Forgot Password?' link par click karein, apna registered email enter karein, aur email par aaye OTP ke zariye naya password set kar lein.",
  },
];

const TICKET_CATEGORIES = [
  "Payment & Subscription",
  "Exam & Result",
  "Question Error",
  "Account & Login",
  "Technical Issue",
  "Other",
];

const STATUS_META = {
  open: {
    label: "Open",
    badge: "bg-amber-100 text-amber-800 border-amber-200",
    icon: AlertCircle,
  },
  in_progress: {
    label: "In Progress",
    badge: "bg-blue-100 text-blue-800 border-blue-200",
    icon: Clock,
  },
  resolved: {
    label: "Resolved",
    badge: "bg-emerald-100 text-emerald-800 border-emerald-200",
    icon: CheckCircle2,
  },
};

function HelpCentrePage() {
  const [activeTab, setActiveTab] = useState("faq");
  const [searchQuery, setSearchQuery] = useState("");
  const [faqCategory, setFaqCategory] = useState("All");
  const [openFaqId, setOpenFaqId] = useState("exam-pref");

  const [tickets, setTickets] = useState([]);
  const [loadingTickets, setLoadingTickets] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [form, setForm] = useState({
    category: "Exam & Result",
    priority: "normal",
    subject: "",
    message: "",
  });

  const supportEmail =
    import.meta.env.VITE_SUPPORT_EMAIL || "utpattiuttam@gmail.com";
  const [copiedEmail, setCopiedEmail] = useState(false);

  const gmailComposeUrl = `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(
    supportEmail
  )}&su=${encodeURIComponent("AbhyasVeda Support Query")}`;

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(supportEmail);
      setCopiedEmail(true);
      toast.success(`Email copied: ${supportEmail}`);
      setTimeout(() => setCopiedEmail(false), 2000);
    } catch {
      toast.info(`Support Email: ${supportEmail}`);
    }
  };

  const loadMyTickets = async () => {
    try {
      setLoadingTickets(true);
      const list = await supportService.getMyTickets();
      setTickets(list);
    } catch {
      toast.error("Failed to load your support tickets.");
    } finally {
      setLoadingTickets(false);
    }
  };

  useEffect(() => {
    loadMyTickets();
  }, []);

  const filteredFaqs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return FAQS.filter((item) => {
      const catMatch = faqCategory === "All" || item.category === faqCategory;
      const textMatch =
        !q ||
        item.question.toLowerCase().includes(q) ||
        item.answer.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q);
      return catMatch && textMatch;
    });
  }, [searchQuery, faqCategory]);

  const handleSubmitTicket = async (e) => {
    e.preventDefault();
    if (!form.subject.trim()) {
      toast.error("Please enter a subject.");
      return;
    }
    if (form.message.trim().length < 10) {
      toast.error("Please write at least 10 characters describing your issue.");
      return;
    }

    try {
      setSubmitting(true);
      const created = await supportService.createTicket({
        category: form.category,
        priority: form.priority,
        subject: form.subject.trim(),
        message: form.message.trim(),
      });
      toast.success(`Ticket ${created?.ticketCode || ""} submitted!`);
      setForm({
        category: "Exam & Result",
        priority: "normal",
        subject: "",
        message: "",
      });
      await loadMyTickets();
      setActiveTab("tickets");
    } catch (err) {
      toast.error(err?.response?.data?.message || "Could not submit ticket.");
    } finally {
      setSubmitting(false);
    }
  };

  const openTicketsCount = tickets.filter((t) => t.status !== "resolved").length;

  return (
    <div className="mx-auto max-w-6xl space-y-6 pb-10">
      {/* Hero Banner */}
      <div className="rounded-2xl bg-gradient-to-r from-indigo-600 via-blue-600 to-cyan-600 p-6 text-white shadow-sm sm:p-8">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-xs font-medium backdrop-blur-xs">
              <LifeBuoy size={14} />
              <span>AbhyasVeda Student Support</span>
            </div>
            <h1 className="text-2xl font-bold sm:text-3xl">
              Help Centre & Support
            </h1>
            <p className="max-w-xl text-sm text-blue-100 sm:text-base">
              Quick answers to exam, negative marking, and payment questions â€” or raise a ticket directly to the admin team.
            </p>
          </div>

          <div className="w-full max-w-md">
            <div className="relative">
              <Search
                size={18}
                className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-slate-400"
              />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  if (activeTab !== "faq") setActiveTab("faq");
                }}
                placeholder="Search FAQs (e.g., negative marking, payment, rank)..."
                className="w-full rounded-xl border-0 bg-white py-3 pr-4 pl-10 text-sm text-slate-900 shadow-sm outline-none ring-2 ring-transparent transition focus:ring-white/60"
              />
            </div>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="mt-6 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setActiveTab("faq")}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-medium transition ${
              activeTab === "faq"
                ? "bg-white text-blue-700 shadow-xs"
                : "bg-white/15 text-white hover:bg-white/25"
            }`}
          >
            <HelpCircle size={16} />
            <span>FAQs ({FAQS.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("new")}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-medium transition ${
              activeTab === "new"
                ? "bg-white text-blue-700 shadow-xs"
                : "bg-white/15 text-white hover:bg-white/25"
            }`}
          >
            <Send size={16} />
            <span>Raise a Ticket</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("tickets")}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-medium transition ${
              activeTab === "tickets"
                ? "bg-white text-blue-700 shadow-xs"
                : "bg-white/15 text-white hover:bg-white/25"
            }`}
          >
            <Ticket size={16} />
            <span>My Tickets ({tickets.length})</span>
            {openTicketsCount > 0 && (
              <span className="rounded-full bg-amber-400 px-2 py-0.5 text-xs font-bold text-slate-900">
                {openTicketsCount} active
              </span>
            )}
          </button>
        </div>
      </div>

      {/* Direct Email Support Card */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
        <div>
          <h2 className="text-sm font-semibold text-slate-900">
            Need direct email assistance?
          </h2>
          <p className="text-xs text-slate-500">
            Send your query, screenshot, or payment details to{" "}
            <span className="font-semibold text-slate-700">{supportEmail}</span>.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <a
            href={gmailComposeUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-sm font-medium text-white shadow-xs transition hover:bg-blue-700"
          >
            <Mail size={15} />
            <span>Send via Gmail</span>
            <ExternalLink size={13} />
          </a>
          <button
            type="button"
            onClick={handleCopyEmail}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-100"
          >
            {copiedEmail ? (
              <>
                <Check size={15} className="text-emerald-600" />
                <span className="text-emerald-700">Copied</span>
              </>
            ) : (
              <>
                <Copy size={15} />
                <span>Copy Email</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* TAB 1: FAQs */}
      {activeTab === "faq" && (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            {FAQ_CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setFaqCategory(cat)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition sm:text-sm ${
                  faqCategory === cat
                    ? "bg-blue-600 text-white shadow-xs"
                    : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          {filteredFaqs.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center">
              <p className="text-sm font-medium text-slate-700">
                No matching FAQ found for &ldquo;{searchQuery}&rdquo;.
              </p>
              <button
                type="button"
                onClick={() => setActiveTab("new")}
                className="mt-3 inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
              >
                <Send size={15} />
                <span>Raise a Support Ticket Instead</span>
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredFaqs.map((item) => {
                const isOpen = openFaqId === item.id;
                return (
                  <div
                    key={item.id}
                    className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs transition"
                  >
                    <button
                      type="button"
                      onClick={() => setOpenFaqId(isOpen ? "" : item.id)}
                      className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left hover:bg-slate-50"
                    >
                      <div className="space-y-1">
                        <span className="inline-block rounded-md bg-blue-50 px-2 py-0.5 text-[11px] font-semibold text-blue-700">
                          {item.category}
                        </span>
                        <h3 className="text-sm font-semibold text-slate-900 sm:text-base">
                          {item.question}
                        </h3>
                      </div>
                      {isOpen ? (
                        <ChevronUp size={18} className="shrink-0 text-slate-500" />
                      ) : (
                        <ChevronDown size={18} className="shrink-0 text-slate-500" />
                      )}
                    </button>
                    {isOpen && (
                      <div className="border-t border-slate-100 bg-slate-50/60 px-5 py-4 text-sm leading-relaxed text-slate-700">
                        {item.answer}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {/* Bottom CTA */}
          <div className="flex flex-col items-start justify-between gap-4 rounded-2xl border border-blue-100 bg-blue-50/70 p-5 sm:flex-row sm:items-center">
            <div>
              <h3 className="text-sm font-semibold text-slate-900">
                Still have a doubt or facing an issue?
              </h3>
              <p className="text-xs text-slate-600">
                Submit a support ticket and track the admin reply right here.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setActiveTab("new")}
              className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-medium text-white shadow-xs transition hover:bg-blue-700"
            >
              <Send size={15} />
              <span>Raise a Ticket</span>
            </button>
          </div>
        </div>
      )}

      {/* TAB 2: Raise a Ticket */}
      {activeTab === "new" && (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <h2 className="text-lg font-bold text-slate-900">
            Raise a Support Ticket
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Apni problem detail mein likhein â€” admin panel se aapko yahin reply mil jayega.
          </p>

          <form onSubmit={handleSubmitTicket} className="mt-5 space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-sm font-medium text-slate-700">
                  Issue Category
                </label>
                <select
                  value={form.category}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, category: e.target.value }))
                  }
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                >
                  {TICKET_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-medium text-slate-700">
                  Priority
                </label>
                <select
                  value={form.priority}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, priority: e.target.value }))
                  }
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                >
                  <option value="low">Low â€” General query</option>
                  <option value="normal">Normal â€” Standard issue</option>
                  <option value="high">High â€” Urgent (Payment / Exam blocked)</option>
                </select>
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">
                Subject
              </label>
              <input
                type="text"
                maxLength={160}
                value={form.subject}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, subject: e.target.value }))
                }
                placeholder="e.g., Payment deducted for Pro Plan / Wrong answer in GK Mock Test 1"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                required
              />
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">
                Describe Your Issue
              </label>
              <textarea
                rows={5}
                maxLength={2000}
                value={form.message}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, message: e.target.value }))
                }
                placeholder="Include test name, question number, or payment reference ID if applicable..."
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                required
              />
              <p className="mt-1 text-right text-xs text-slate-400">
                {form.message.length}/2000
              </p>
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-blue-700 disabled:opacity-60"
              >
                <Send size={16} />
                <span>{submitting ? "Submitting..." : "Submit Ticket"}</span>
              </button>
            </div>
          </form>
        </div>
      )}

      {/* TAB 3: My Tickets */}
      {activeTab === "tickets" && (
        <div className="space-y-4">
          {loadingTickets ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
              Loading your tickets...
            </div>
          ) : tickets.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
              <Ticket size={36} className="mx-auto text-slate-300" />
              <h3 className="mt-3 text-base font-semibold text-slate-800">
                No support tickets yet
              </h3>
              <p className="mt-1 text-sm text-slate-500">
                Agar koi dikkat aaye toh aap kabhi bhi ticket raise kar sakte hain.
              </p>
              <button
                type="button"
                onClick={() => setActiveTab("new")}
                className="mt-4 inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
              >
                <Send size={15} />
                <span>Raise Your First Ticket</span>
              </button>
            </div>
          ) : (
            tickets.map((ticket) => {
              const meta = STATUS_META[ticket.status] || STATUS_META.open;
              const StatusIcon = meta.icon;
              return (
                <div
                  key={ticket._id}
                  className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-xs font-semibold text-slate-700">
                          {ticket.ticketCode}
                        </span>
                        <span className="rounded-md bg-blue-50 px-2 py-0.5 text-xs font-medium text-blue-700">
                          {ticket.category}
                        </span>
                        <span className="text-xs text-slate-400">
                          {new Date(ticket.createdAt).toLocaleDateString("en-IN", {
                            day: "2-digit",
                            month: "short",
                            year: "numeric",
                          })}
                        </span>
                      </div>
                      <h3 className="text-base font-semibold text-slate-900">
                        {ticket.subject}
                      </h3>
                    </div>

                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${meta.badge}`}
                    >
                      <StatusIcon size={13} />
                      <span>{meta.label}</span>
                    </span>
                  </div>

                  <p className="mt-3 whitespace-pre-line text-sm text-slate-600">
                    {ticket.message}
                  </p>

                  {ticket.adminReply ? (
                    <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50/70 p-4">
                      <div className="flex items-center gap-2 text-xs font-semibold text-emerald-800">
                        <MessageSquare size={14} />
                        <span>Admin Reply</span>
                        {ticket.repliedAt && (
                          <span className="font-normal text-emerald-700">
                            â€¢{" "}
                            {new Date(ticket.repliedAt).toLocaleDateString("en-IN", {
                              day: "2-digit",
                              month: "short",
                              year: "numeric",
                            })}
                          </span>
                        )}
                      </div>
                      <p className="mt-1.5 whitespace-pre-line text-sm text-slate-800">
                        {ticket.adminReply}
                      </p>
                    </div>
                  ) : (
                    <p className="mt-3 text-xs italic text-slate-400">
                      Waiting for admin response...
                    </p>
                  )}
                </div>
              );
            })
          )}
        </div>
      )}
    </div>
  );
}

export default HelpCentrePage;

