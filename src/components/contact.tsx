"use client";

import { useId, useState } from "react";
import { AnimatePresence, m, useReducedMotion } from "motion/react";
import {
  ArrowUpRight,
  Check,
  CheckCircle,
  Copy,
  GithubLogo,
  LinkedinLogo,
  PaperPlaneTilt,
  SpinnerGap,
  WarningCircle,
  XLogo,
} from "@phosphor-icons/react";
import type { ContactFormData } from "@/lib/validators";
import { site, socialLinks } from "@/lib/data";
import { SmoothInput, SmoothTextarea } from "./smooth-field";
import { cn } from "@/lib/utils";

function validateClientForm(data: ContactFormData): Record<string, string> {
  const errors: Record<string, string> = {};
  const name = data.name?.trim() || "";
  if (name.length < 2) errors.name = "Please enter at least 2 characters.";
  else if (name.length > 100) errors.name = "Please keep your name under 100 characters.";

  const email = data.email?.trim() || "";
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    errors.email = "That email doesn't look right. Check for typos.";
  }

  const message = data.message?.trim() || "";
  if (message.length < 10) errors.message = "Add a little more detail (10 characters minimum).";
  else if (message.length > 2000) errors.message = "Please keep it under 2,000 characters.";

  return errors;
}

const SOCIAL_ICON: Record<string, React.ReactNode> = {
  GitHub: <GithubLogo size={18} />,
  LinkedIn: <LinkedinLogo size={18} />,
  X: <XLogo size={18} />,
};

function Field({
  label,
  error,
  children,
  id,
}: {
  label: string;
  error?: string;
  children: React.ReactNode;
  id: string;
}) {
  return (
    <div>
      <label htmlFor={id} className="mb-2 block text-[13px] font-medium text-foreground">
        {label}
      </label>
      {children}
      <AnimatePresence initial={false}>
        {error && (
          <m.p
            id={`${id}-error`}
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden pt-1.5 text-[13px] text-destructive"
          >
            {error}
          </m.p>
        )}
      </AnimatePresence>
    </div>
  );
}

const inputClass =
  "w-full rounded-md border bg-background px-3.5 py-3 text-[15px] text-foreground outline-none transition-[border-color,box-shadow] duration-200 placeholder:text-faint hover:border-foreground/25 focus:border-accent-ink focus:shadow-[0_0_0_3px_color-mix(in_oklab,var(--accent-ink)_16%,transparent)]";

export function Contact() {
  const reduce = useReducedMotion();
  const uid = useId();
  const [form, setForm] = useState<ContactFormData>({ name: "", email: "", message: "", honeypot: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<{ delivered: boolean; message: string } | null>(null);
  const [serverError, setServerError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const onChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[name];
        return next;
      });
    }
  };

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setServerError(null);
    const clientErrors = validateClientForm(form);
    setErrors(clientErrors);
    if (Object.keys(clientErrors).length > 0) {
      const first = Object.keys(clientErrors)[0];
      document.getElementById(`${uid}-${first}`)?.focus();
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setResult({ delivered: Boolean(data.delivered), message: data.message || "Message received." });
        setForm({ name: "", email: "", message: "", honeypot: "" });
      } else {
        setServerError(data.message || "Your message couldn't be sent. Please try again, or email me directly.");
      }
    } catch {
      setServerError("Network error. Check your connection and try again, or email me directly.");
    } finally {
      setSubmitting(false);
    }
  };

  const copyEmail = async () => {
    try {
      await navigator.clipboard.writeText(site.email);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      window.location.href = `mailto:${site.email}`;
    }
  };

  return (
    <section id="contact" aria-labelledby="contact-title" className="scroll-mt-16 border-t border-line">
      <div className="mx-auto grid max-w-[1320px] gap-14 px-5 py-24 sm:px-8 md:py-36 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] lg:gap-20">
        <div>
          <h2
            id="contact-title"
            className="font-wide text-[clamp(2.6rem,6.4vw,5rem)] font-bold leading-[0.95] tracking-[-0.04em] text-foreground"
          >
            Have a role or a hard problem?
            <span className="block text-accent-ink">Let&apos;s talk.</span>
          </h2>
          <p className="mt-6 max-w-[42ch] text-lg leading-relaxed text-muted-foreground">
            Open to internships, full-time roles and collaborations. Email is the fastest way to
            reach me.
          </p>

          <div className="mt-10 flex flex-wrap items-center gap-2">
            <a
              href={`mailto:${site.email}`}
              className="cta-accent group inline-flex h-12 items-center gap-2.5 rounded-md bg-accent px-5 text-[15px] font-semibold text-accent-foreground transition-[filter,transform] duration-200 hover:brightness-105 active:scale-[0.97]"
            >
              {site.email}
              <ArrowUpRight size={15} weight="bold" className="transition-transform duration-300 ease-[var(--ease-out-expo)] group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
            </a>
            <button
              type="button"
              onClick={copyEmail}
              aria-label={copied ? "Email address copied" : "Copy email address"}
              className="relative grid size-12 place-items-center rounded-md border border-line-strong text-muted-foreground transition-colors duration-200 hover:border-foreground/30 hover:text-foreground active:scale-[0.95]"
            >
              <AnimatePresence mode="popLayout" initial={false}>
                <m.span
                  key={copied ? "done" : "copy"}
                  initial={reduce ? false : { opacity: 0, scale: 0.6, filter: "blur(4px)" }}
                  animate={{ opacity: 1, scale: 1, filter: "blur(0px)" }}
                  exit={{ opacity: 0, scale: 0.6, filter: "blur(4px)" }}
                  transition={{ type: "spring", duration: 0.3, bounce: 0 }}
                  className={copied ? "text-accent-ink" : undefined}
                >
                  {copied ? <Check size={18} weight="bold" /> : <Copy size={18} />}
                </m.span>
              </AnimatePresence>
              <span aria-live="polite" className="sr-only">
                {copied ? "Copied" : ""}
              </span>
            </button>
          </div>

          <ul className="mt-12 flex flex-wrap gap-x-7 gap-y-3">
            {socialLinks
              .filter((s) => s.href.startsWith("http"))
              .map((s) => (
                <li key={s.name}>
                  <a
                    href={s.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group inline-flex items-center gap-2 text-[15px] text-muted-foreground transition-colors duration-200 hover:text-foreground"
                  >
                    {SOCIAL_ICON[s.name]}
                    {s.name}
                    <ArrowUpRight size={12} className="text-faint transition-transform duration-300 ease-[var(--ease-out-expo)] group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                  </a>
                </li>
              ))}
          </ul>
        </div>

        <div className="paper rounded-md border border-line-strong bg-surface p-5 sm:p-7">
          <AnimatePresence mode="wait" initial={false}>
            {result ? (
              <m.div
                key="done"
                initial={reduce ? false : { opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
                className="flex min-h-[420px] flex-col items-start justify-center gap-4"
                role="status"
              >
                <CheckCircle size={40} weight="duotone" className="text-accent-ink" />
                <h3 className="font-wide text-2xl font-bold tracking-[-0.02em] text-foreground">
                  {result.delivered ? "Message sent." : "Message checked, not delivered."}
                </h3>
                <p className="max-w-[40ch] text-[15px] leading-relaxed text-muted-foreground">
                  {result.delivered
                    ? "Thanks for reaching out. I'll reply to the email you gave."
                    : `${result.message} You can email me directly at ${site.email}.`}
                </p>
                <button
                  type="button"
                  onClick={() => setResult(null)}
                  className="mt-2 h-10 rounded-md border border-line-strong px-4 text-[13.5px] font-medium text-foreground transition-colors hover:border-foreground/30"
                >
                  Write another message
                </button>
              </m.div>
            ) : (
              <m.form
                key="form"
                initial={reduce ? false : { opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onSubmit={onSubmit}
                noValidate
                className="space-y-5"
                aria-label="Contact form"
              >
                <h3 className="text-[15px] font-semibold text-foreground">Or leave a message</h3>

                {serverError && (
                  <div role="alert" className="flex items-start gap-2.5 rounded-md border border-destructive/30 bg-destructive/[0.06] p-3 text-[13.5px] text-destructive">
                    <WarningCircle size={18} className="mt-px shrink-0" />
                    {serverError}
                  </div>
                )}

                <div className="hidden" aria-hidden="true">
                  <label htmlFor={`${uid}-hp`}>Website</label>
                  <input
                    id={`${uid}-hp`}
                    type="text"
                    name="website"
                    tabIndex={-1}
                    autoComplete="off"
                    value={form.honeypot}
                    onChange={(e) => setForm({ ...form, honeypot: e.target.value })}
                  />
                </div>

                <div className="grid gap-5 sm:grid-cols-2">
                  <Field label="Name" id={`${uid}-name`} error={errors.name}>
                    <SmoothInput
                      id={`${uid}-name`}
                      name="name"
                      type="text"
                      autoComplete="name"
                      placeholder="Your name"
                      value={form.name}
                      onChange={onChange}
                      aria-invalid={Boolean(errors.name)}
                      aria-describedby={errors.name ? `${uid}-name-error` : undefined}
                      className={cn(inputClass, errors.name ? "border-destructive/60" : "border-line-strong")}
                    />
                  </Field>
                  <Field label="Email" id={`${uid}-email`} error={errors.email}>
                    <SmoothInput
                      id={`${uid}-email`}
                      name="email"
                      type="text"
                      inputMode="email"
                      autoCapitalize="none"
                      spellCheck={false}
                      autoComplete="email"
                      placeholder="you@company.com"
                      value={form.email}
                      onChange={onChange}
                      aria-invalid={Boolean(errors.email)}
                      aria-describedby={errors.email ? `${uid}-email-error` : undefined}
                      className={cn(inputClass, errors.email ? "border-destructive/60" : "border-line-strong")}
                    />
                  </Field>
                </div>

                <Field label="Message" id={`${uid}-message`} error={errors.message}>
                  <SmoothTextarea
                    id={`${uid}-message`}
                    name="message"
                    rows={6}
                    placeholder="The role, the project, or the problem you're working on."
                    value={form.message}
                    onChange={onChange}
                    aria-invalid={Boolean(errors.message)}
                    aria-describedby={errors.message ? `${uid}-message-error` : undefined}
                    className={cn(inputClass, "resize-y", errors.message ? "border-destructive/60" : "border-line-strong")}
                    data-lenis-prevent
                  />
                </Field>

                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex h-12 w-full items-center justify-center gap-2.5 rounded-md bg-foreground text-[15px] font-semibold text-background transition-[opacity,transform] duration-200 hover:opacity-90 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {submitting ? (
                    <>
                      <SpinnerGap size={18} className="animate-spin" />
                      Sending
                    </>
                  ) : (
                    <>
                      Send message
                      <PaperPlaneTilt size={17} weight="bold" />
                    </>
                  )}
                </button>
              </m.form>
            )}
          </AnimatePresence>
        </div>
      </div>
    </section>
  );
}
