"use client";

import { useState, type FormEvent } from "react";
import {
  BookOpen,
  Bug,
  ChevronDown,
  Clock3,
  Globe,
  Headphones,
  HelpCircle,
  Lightbulb,
  ListChecks,
  Mail,
  MessageSquare,
  Phone,
  Search,
  Send,
  UserRound,
  Wrench,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { FAQ_ITEMS } from "@/lib/mock-data";
import type { SupportContactPayload } from "@/types/visionfit";

export default function HelpPage() {
  const [searchQuery, setSearchQuery] = useState("");
  const [faqCategoryFilter, setFaqCategoryFilter] = useState<
    "all" | "FAQs" | "Troubleshooting"
  >("all");
  const [openFaqId, setOpenFaqId] = useState<string>("faq-1");

  const [form, setForm] = useState<SupportContactPayload>({
    name: "",
    email: "",
    contactNumber: "",
    subject: "General Question",
    message: "",
  });
  const [submittedNotice, setSubmittedNotice] = useState<string | null>(null);

  const visibleFaqs = FAQ_ITEMS.filter((item) => {
    if (faqCategoryFilter !== "all" && item.category !== faqCategoryFilter) {
      return false;
    }
    const q = searchQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      item.question.toLowerCase().includes(q) ||
      item.answer.toLowerCase().includes(q)
    );
  });

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmittedNotice(
      "This support form is not connected yet. Your message has not been sent."
    );
    setForm((prev) => ({
      ...prev,
      message: "",
    }));
  }

  return (
    <AppShell
      activeNav="help"
      title="Help & Support"
      subtitle="Get help, find answers, report issues or contact our support team."
      titleIcon={<HelpCircle />}
    >
      <section className="vf-help-quick-grid">
        <button
          type="button"
          className={`vf-help-quick-card ${
            faqCategoryFilter === "FAQs" ? "active" : ""
          }`}
          onClick={() =>
            setFaqCategoryFilter((prev) => (prev === "FAQs" ? "all" : "FAQs"))
          }
        >
          <span className="vf-help-quick-icon">
            <BookOpen />
          </span>
          <div>
            <strong>FAQs</strong>
            <span>Find quick answers</span>
          </div>
        </button>

        <button
          type="button"
          className={`vf-help-quick-card ${
            faqCategoryFilter === "Troubleshooting" ? "active" : ""
          }`}
          onClick={() => {
            setFaqCategoryFilter((prev) =>
              prev === "Troubleshooting" ? "all" : "Troubleshooting"
            );
            setOpenFaqId("faq-4");
          }}
        >
          <span className="vf-help-quick-icon">
            <Wrench />
          </span>
          <div>
            <strong>Troubleshooting</strong>
            <span>Fix common issues</span>
          </div>
        </button>

        <button
          type="button"
          className="vf-help-quick-card"
          onClick={() =>
            setForm((prev) => ({ ...prev, subject: "Report a Bug" }))
          }
        >
          <span className="vf-help-quick-icon">
            <Bug />
          </span>
          <div>
            <strong>Report a Bug</strong>
            <span>Let us know about an issue</span>
          </div>
        </button>

        <button
          type="button"
          className="vf-help-quick-card"
          onClick={() =>
            setForm((prev) => ({ ...prev, subject: "Feature Request" }))
          }
        >
          <span className="vf-help-quick-icon">
            <Lightbulb />
          </span>
          <div>
            <strong>Feature Request</strong>
            <span>Suggest a new feature</span>
          </div>
        </button>
      </section>

      <section className="vf-help-main-grid">
        <article className="vf-panel-card">
          <div className="vf-help-faq-header">
            <div className="vf-panel-heading">
              <MessageSquare />
              <h3>Frequently Asked Questions (FAQs)</h3>
            </div>

            <div className="vf-search-control compact">
              <Search />
              <input
                type="search"
                placeholder="Search FAQs..."
                aria-label="Search FAQs"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
          </div>

          <div className="vf-faq-list">
            {visibleFaqs.length === 0 ? (
              <div className="vf-empty-state">
                <p>No FAQs match your search.</p>
              </div>
            ) : (
              visibleFaqs.map((faq) => {
                const isOpen = openFaqId === faq.id;
                return (
                  <div
                    key={faq.id}
                    className={`vf-faq-item ${isOpen ? "open" : ""}`}
                  >
                    <button
                      type="button"
                      className="vf-faq-trigger"
                      aria-expanded={isOpen}
                      onClick={() =>
                        setOpenFaqId((prev) => (prev === faq.id ? "" : faq.id))
                      }
                    >
                      <span>{faq.question}</span>
                      <ChevronDown />
                    </button>

                    {isOpen && <p className="vf-faq-answer">{faq.answer}</p>}
                  </div>
                );
              })
            )}
          </div>
        </article>

        <article className="vf-panel-card">
          <div className="vf-panel-heading">
            <Mail />
            <div>
              <h3>Contact Us</h3>
              <p className="vf-panel-sub">
                Still need help? Send us a message and we&apos;ll get back to
                you soon.
              </p>
            </div>
          </div>

          <form className="vf-contact-form" onSubmit={handleSubmit}>
            <div className="vf-contact-two-col">
              <label className="vf-contact-field">
                <UserRound />
                <input
                  type="text"
                  placeholder="Your Name *"
                  required
                  value={form.name}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, name: e.target.value }))
                  }
                />
              </label>

              <label className="vf-contact-field">
                <Mail />
                <input
                  type="email"
                  placeholder="Your Email *"
                  required
                  value={form.email}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, email: e.target.value }))
                  }
                />
              </label>
            </div>

            <label className="vf-contact-field">
              <Phone />
              <input
                type="tel"
                placeholder="Your Contact Number (Optional)"
                value={form.contactNumber}
                onChange={(e) =>
                  setForm((p) => ({ ...p, contactNumber: e.target.value }))
                }
              />
            </label>

            <label className="vf-contact-field">
              <ListChecks />
              <select
                aria-label="Subject"
                value={form.subject}
                onChange={(e) =>
                  setForm((p) => ({
                    ...p,
                    subject: e.target.value as SupportContactPayload["subject"],
                  }))
                }
              >
                <option value="General Question">General Question</option>
                <option value="Troubleshooting">Troubleshooting</option>
                <option value="Report a Bug">Report a Bug</option>
                <option value="Feature Request">Feature Request</option>
                <option value="Account & Privacy">Account &amp; Privacy</option>
              </select>
            </label>

            <label className="vf-contact-textarea">
              <MessageSquare />
              <textarea
                rows={3}
                placeholder="Your Message *"
                required
                value={form.message}
                onChange={(e) =>
                  setForm((p) => ({ ...p, message: e.target.value }))
                }
              />
            </label>

            {submittedNotice && (
              <p className="vf-contact-success" role="status">
                {submittedNotice}
              </p>
            )}

            <button type="submit" className="vf-action-primary full">
              <Send />
              <span>Send Message</span>
            </button>
          </form>
        </article>
      </section>

      <section className="vf-help-footer-strip">
        <div className="vf-help-strip-item title">
          <Headphones />
          <strong>Other Ways to Reach Us</strong>
        </div>

        <a
          href="mailto:support@udayzaware.in"
          className="vf-help-strip-item link"
        >
          <Mail />
          <span>support@udayzaware.in</span>
        </a>

        <a
          href="https://www.udayzaware.in"
          target="_blank"
          rel="noreferrer"
          className="vf-help-strip-item link"
        >
          <Globe />
          <span>www.udayzaware.in</span>
        </a>

        <div className="vf-help-strip-item">
          <Clock3 />
          <div>
            <strong>Response Time</strong>
            <span>Usually within 24 hours</span>
          </div>
        </div>
      </section>
    </AppShell>
  );
}
