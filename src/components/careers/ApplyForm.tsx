"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Container, Eyebrow } from "@/components/ui/Primitives";
import { Heading } from "@/components/utils/Heading";
import { ViewReveal } from "@/components/animation";
import { useCareerStore } from "@/store/useCareerStore";
import {
  CAREERS_EMAIL,
  CAREERS_SELECT_ROLE_EVENT,
  SelectedCareerRolePayload,
} from "@/data/careers/careersData";

const MAX_CV_BYTES = 4 * 1024 * 1024;

const labelClass =
  "font-mono uppercase text-[11px] lg:text-[14px] text-muted mb-2 block";
const inputClass =
  "w-full rounded-[10px] sm:rounded-[12px] bg-white/70 border border-ink/15 px-4 py-3 font-sans text-[16px] sm:text-[14px] text-ink focus:bg-white focus:outline-none focus:border-ink transition-all disabled:opacity-60";

export default function ApplyForm() {
  const { publicVacancies, isSubmittingApplication, submitApplication } =
    useCareerStore();

  const [selectedVacancyId, setSelectedVacancyId] = useState("");
  const [selectedRole, setSelectedRole] = useState("");
  const [cvFile, setCvFile] = useState<File | null>(null);
  const [status, setStatus] = useState<{
    kind: "idle" | "sent" | "error";
    text?: string;
  }>({ kind: "idle" });

  useEffect(() => {
    const handleSelectRole = (event: Event) => {
      const customEvent = event as CustomEvent<SelectedCareerRolePayload>;
      if (customEvent.detail) {
        setSelectedVacancyId(customEvent.detail.id || "");
        setSelectedRole(customEvent.detail.title || "");
        setStatus({ kind: "idle" });
      }
    };

    window.addEventListener(CAREERS_SELECT_ROLE_EVENT, handleSelectRole);
    return () => {
      window.removeEventListener(CAREERS_SELECT_ROLE_EVENT, handleSelectRole);
    };
  }, []);

  const handleRoleChange = (value: string) => {
    if (!value) {
      setSelectedVacancyId("");
      setSelectedRole("");
      return;
    }
    if (value === "General application") {
      setSelectedVacancyId("");
      setSelectedRole("General application");
      return;
    }
    const matched = publicVacancies.find((v) => v.id === value);
    if (matched) {
      setSelectedVacancyId(matched.id);
      setSelectedRole(matched.title);
    } else {
      setSelectedVacancyId("");
      setSelectedRole(value);
    }
  };

  const selectValue =
    selectedRole === "General application"
      ? "General application"
      : selectedVacancyId || selectedRole;

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (isSubmittingApplication) return;

    const formEl = e.currentTarget;
    const formData = new FormData(formEl);

    if (!cvFile) {
      setStatus({
        kind: "error",
        text: "Please attach your CV (PDF or Word file, up to 4 MB).",
      });
      return;
    }

    if (cvFile.size > MAX_CV_BYTES) {
      setStatus({
        kind: "error",
        text: "Your CV is larger than 4 MB. Please choose a smaller file.",
      });
      return;
    }

    formData.set("role", selectedRole || "General application");
    if (selectedVacancyId) {
      formData.set("vacancyId", selectedVacancyId);
    } else {
      formData.delete("vacancyId");
    }

    setStatus({ kind: "idle" });
    const res = await submitApplication(formData);

    if (res.success) {
      formEl.reset();
      setSelectedVacancyId("");
      setSelectedRole("");
      setCvFile(null);
      setStatus({
        kind: "sent",
        text: res.message || "Thank you. We have received your application.",
      });
    } else {
      setStatus({
        kind: "error",
        text:
          res.message ||
          `We could not send your application. Please try again, or email your CV to ${CAREERS_EMAIL}.`,
      });
    }
  };

  return (
    <section id="apply" className="scroll-mt-6 py-8 sm:py-12 lg:py-16">
      <Container className="space-y-4 sm:space-y-8 lg:space-y-12">
        <Eyebrow>Apply</Eyebrow>

        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-16">
          <div className="lg:col-span-5">
            <Heading
              as="h2"
              title1="Tell us about"
              title2="You."
              className="uppercase"
            />
            <p className="font-sans text-[15px] sm:text-[17px] lg:text-[19px] leading-[1.45] tracking-[-0.025em] text-muted mt-5 max-w-[40ch] lg:mt-6">
              Fill in the form, or email your CV directly if you prefer.
            </p>
            <a
              href={`mailto:${CAREERS_EMAIL}`}
              className="mt-5 inline-block break-all border-b border-ink/30 pb-1 font-sans text-[17px] lg:text-[20px] text-ink transition-colors hover:border-ink"
            >
              {CAREERS_EMAIL}
            </a>
          </div>

          <ViewReveal duration={800} startDelay={150} className="lg:col-span-7">
            <form
              onSubmit={handleSubmit}
              className="space-y-4 sm:space-y-4.5"
            >
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="c-name" className={labelClass}>
                    Full name *
                  </label>
                  <input
                    id="c-name"
                    name="name"
                    type="text"
                    required
                    maxLength={100}
                    autoComplete="name"
                    disabled={isSubmittingApplication}
                    className={inputClass}
                  />
                </div>

                <div>
                  <label htmlFor="c-mobile" className={labelClass}>
                    Mobile number *
                  </label>
                  <input
                    id="c-mobile"
                    name="mobile"
                    type="tel"
                    required
                    pattern="[0-9+ \-]{10,16}"
                    title="Enter a 10-digit mobile number"
                    autoComplete="tel"
                    disabled={isSubmittingApplication}
                    className={inputClass}
                  />
                </div>

                <div>
                  <label htmlFor="c-email" className={labelClass}>
                    Email *
                  </label>
                  <input
                    id="c-email"
                    name="email"
                    type="email"
                    required
                    maxLength={150}
                    autoComplete="email"
                    disabled={isSubmittingApplication}
                    className={inputClass}
                  />
                </div>

                <div>
                  <label htmlFor="c-exp" className={labelClass}>
                    Years of experience *
                  </label>
                  <input
                    id="c-exp"
                    name="experience"
                    type="number"
                    min={0}
                    max={50}
                    required
                    disabled={isSubmittingApplication}
                    className={inputClass}
                  />
                </div>
              </div>

              <div>
                <label htmlFor="c-role" className={labelClass}>
                  Role *
                </label>
                <div className="relative">
                  <select
                    id="c-role"
                    name="roleSelect"
                    required
                    value={selectValue}
                    onChange={(e) => handleRoleChange(e.target.value)}
                    disabled={isSubmittingApplication}
                    className={`${inputClass} cursor-pointer appearance-none`}
                  >
                    <option value="">Select a role</option>
                    {publicVacancies.map((role) => (
                      <option key={role.id} value={role.id}>
                        {role.title}
                      </option>
                    ))}
                    <option value="General application">
                      General application
                    </option>
                  </select>
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 16 16"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.2"
                    className="pointer-events-none absolute right-4 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink/60"
                  >
                    <path d="M3 6l5 5 5-5" />
                  </svg>
                </div>
              </div>

              <div>
                <span className={labelClass}>Your CV *</span>
                <label className="flex cursor-pointer items-center justify-between gap-4 rounded-[10px] sm:rounded-[12px] border border-dashed border-ink/30 bg-white/70 px-4 py-3.5 transition-colors focus-within:border-ink hover:border-ink">
                  <span className="min-w-0 truncate font-sans text-[14px] text-ink">
                    {cvFile ? cvFile.name : "PDF or Word file, up to 4 MB"}
                  </span>
                  <span className="shrink-0 font-mono uppercase text-[11px] tracking-[1.5px] text-ink underline underline-offset-4">
                    {cvFile ? "Change" : "Choose file"}
                  </span>
                  <input
                    name="cv"
                    type="file"
                    required
                    accept=".pdf,.doc,.docx"
                    aria-label="Your CV"
                    disabled={isSubmittingApplication}
                    onChange={(e) => setCvFile(e.target.files?.[0] ?? null)}
                    className="sr-only"
                  />
                </label>
              </div>

              <div>
                <label htmlFor="c-msg" className={labelClass}>
                  Message (optional)
                </label>
                <textarea
                  id="c-msg"
                  name="message"
                  rows={4}
                  maxLength={1500}
                  disabled={isSubmittingApplication}
                  className={`${inputClass} resize-none`}
                />
              </div>

              <input
                name="website"
                type="text"
                tabIndex={-1}
                autoComplete="off"
                aria-hidden="true"
                className="hidden"
              />

              <label className="flex cursor-pointer items-start gap-2.5">
                <input
                  type="checkbox"
                  required
                  className="mt-0.5 h-4 w-4 shrink-0 accent-black"
                />
                <span className="font-sans text-[13px] lg:text-[14px] leading-snug text-muted">
                  I agree to the{" "}
                  <Link href="/privacy" className="underline hover:text-ink">
                    Privacy Policy
                  </Link>{" "}
                  and to being contacted by Aurus about my application.
                </span>
              </label>

              <button
                type="submit"
                disabled={isSubmittingApplication}
                className="flex w-full cursor-pointer items-center justify-center rounded-full bg-ink py-4 font-mono uppercase text-[12px] font-medium tracking-[2px] text-paper transition-all duration-300 hover:bg-neutral-800 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isSubmittingApplication ? "Sending…" : "Submit application"}
              </button>

              <p
                role="status"
                className={`min-h-[1.5em] font-sans text-[14px] lg:text-[15px] ${status.kind === "error" ? "text-[#B3261E]" : "text-ink"
                  }`}
              >
                {status.text}
              </p>
            </form>
          </ViewReveal>
        </div>
      </Container>
    </section>
  );
}
