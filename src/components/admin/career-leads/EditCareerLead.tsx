"use client";

import React, { useState } from "react";
import { useCareerStore } from "@/store/useCareerStore";
import { Btn, FormField, TextInput } from "@/components/admin/ui/AdminUI";
import Icon from "@/components/admin/ui/AdminIcons";
import {
  CAREER_LEAD_STATUS_LABELS,
  CAREER_LEAD_STATUSES,
  CareerLeadStatus,
  SafeCareerLead,
} from "@/types/career-lead.types";

export interface EditCareerLeadProps {
  open: boolean;
  lead: SafeCareerLead | null;
  onClose: () => void;
  onSuccess: () => void;
}

const MAX_CV_BYTES = 4 * 1024 * 1024;

function resolveInitialVacancyId(lead: SafeCareerLead | null): string {
  if (!lead?.vacancy) return "";
  if (typeof lead.vacancy === "object") return lead.vacancy.id || "";
  return lead.vacancy;
}

export default function EditCareerLead({
  open,
  lead,
  onClose,
  onSuccess,
}: EditCareerLeadProps) {
  const { vacancies, updateLead, isMutating } = useCareerStore();

  const [name, setName] = useState(lead?.name || "");
  const [mobile, setMobile] = useState(lead?.mobile || "");
  const [email, setEmail] = useState(lead?.email || "");
  const [experience, setExperience] = useState(
    lead !== null && lead !== undefined ? String(lead.experience ?? 0) : "0"
  );
  const [vacancyId, setVacancyId] = useState(() => resolveInitialVacancyId(lead));
  const [role, setRole] = useState(lead?.role || "");
  const [cvFile, setCvFile] = useState<File | null>(null);
  const [message, setMessage] = useState(lead?.message ?? "");
  const [status, setStatus] = useState<CareerLeadStatus>(lead?.status || "new");
  const [remarks, setRemarks] = useState(lead?.remarks ?? "");

  const [clientErrors, setClientErrors] = useState<Record<string, string>>({});
  const [apiError, setApiError] = useState<string | null>(null);

  if (!open || !lead) return null;

  const handleClose = () => {
    if (isMutating) return;
    onClose();
  };

  const handleVacancyChange = (nextVacancyId: string) => {
    setVacancyId(nextVacancyId);
    if (nextVacancyId) {
      const matched = vacancies.find((v) => v.id === nextVacancyId);
      if (matched) {
        setRole(matched.title);
      }
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] || null;
    if (file && file.size > MAX_CV_BYTES) {
      setClientErrors((prev) => ({
        ...prev,
        cv: "CV file must be 4 MB or smaller.",
      }));
      setCvFile(null);
      return;
    }
    setClientErrors((prev) => {
      const next = { ...prev };
      delete next.cv;
      return next;
    });
    setCvFile(file);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setClientErrors({});
    setApiError(null);

    const errors: Record<string, string> = {};

    if (name.trim().length < 2) {
      errors.name = "Full name is required (at least 2 characters).";
    }
    if (!/^[0-9+\-\s]{10,16}$/.test(mobile.trim())) {
      errors.mobile = "Enter a valid 10-digit mobile number.";
    }
    if (!/^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/.test(email.trim())) {
      errors.email = "Please enter a valid email address.";
    }
    const expNum = Number(experience);
    if (Number.isNaN(expNum) || expNum < 0 || expNum > 50) {
      errors.experience = "Experience must be between 0 and 50 years.";
    }
    if (role.trim().length < 2) {
      errors.role = "Role / position is required.";
    }

    if (Object.keys(errors).length > 0) {
      setClientErrors(errors);
      return;
    }

    let res;
    if (cvFile) {
      const formData = new FormData();
      formData.append("name", name.trim());
      formData.append("mobile", mobile.trim());
      formData.append("email", email.trim().toLowerCase());
      formData.append("experience", String(expNum));
      formData.append("vacancyId", vacancyId);
      formData.append("role", role.trim());
      formData.append("message", message.trim());
      formData.append("status", status);
      formData.append("remarks", remarks.trim());
      formData.append("cv", cvFile);
      res = await updateLead(lead.id, formData);
    } else {
      res = await updateLead(lead.id, {
        name: name.trim(),
        mobile: mobile.trim(),
        email: email.trim().toLowerCase(),
        experience: expNum,
        vacancyId: vacancyId || null,
        role: role.trim(),
        message: message.trim() || null,
        status,
        remarks: remarks.trim() || null,
      });
    }

    if (res.success) {
      onSuccess();
      onClose();
    } else {
      setApiError(res.message || "Failed to update career lead.");
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-200 overflow-y-auto"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !isMutating) handleClose();
      }}
    >
      <div className="w-full max-w-lg bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col my-8 animate-in zoom-in-95 duration-200">
        <div className="p-5 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
              <Icon name="pen" size={16} />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900 tracking-tight">
                Edit Career Application
              </h3>
              <p className="text-xs text-slate-500 font-medium">
                Update candidate details, CV, status, or remarks
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleClose}
            disabled={isMutating}
            className="w-8 h-8 rounded-full flex items-center justify-center text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer disabled:opacity-50"
            aria-label="Close"
          >
            <Icon name="x" size={15} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col">
          <div className="p-6 space-y-4 max-h-[70vh] overflow-y-auto">
            {apiError && (
              <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold flex items-start gap-2.5 shadow-2xs">
                <span className="text-rose-500 shrink-0 font-bold">!</span>
                <span className="leading-relaxed">{apiError}</span>
              </div>
            )}

            <FormField label="Candidate Full Name *" error={clientErrors.name}>
              <TextInput
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Candidate full name"
                disabled={isMutating}
              />
            </FormField>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <FormField label="Mobile Number *" error={clientErrors.mobile}>
                <TextInput
                  type="tel"
                  value={mobile}
                  onChange={(e) => setMobile(e.target.value)}
                  placeholder="10-digit mobile number"
                  disabled={isMutating}
                />
              </FormField>

              <FormField label="Experience (Years) *" error={clientErrors.experience}>
                <TextInput
                  type="number"
                  min={0}
                  max={50}
                  step="0.5"
                  value={experience}
                  onChange={(e) => setExperience(e.target.value)}
                  placeholder="0"
                  disabled={isMutating}
                />
              </FormField>
            </div>

            <FormField label="Email Address *" error={clientErrors.email}>
              <TextInput
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="candidate@example.com"
                disabled={isMutating}
              />
            </FormField>

            <FormField label="Linked Vacancy (Optional)">
              <select
                value={vacancyId}
                onChange={(e) => handleVacancyChange(e.target.value)}
                disabled={isMutating}
                className="w-full text-xs font-semibold text-slate-800 bg-white border border-slate-200 rounded-xl px-3.5 py-2.5 focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500 transition cursor-pointer"
              >
                <option value="">General Application / Custom Role</option>
                {vacancies.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.title} ({v.team} · {v.location})
                  </option>
                ))}
              </select>
            </FormField>

            <FormField label="Applied Role / Position *" error={clientErrors.role}>
              <TextInput
                value={role}
                onChange={(e) => setRole(e.target.value)}
                placeholder="e.g. Community Manager"
                disabled={isMutating}
              />
            </FormField>

            <FormField
              label={
                lead.cv?.url
                  ? "Replace CV / Resume (Optional — leave empty to keep current)"
                  : "Upload CV / Resume (Optional — PDF, DOC, DOCX, max 4 MB)"
              }
              error={clientErrors.cv}
            >
              <input
                type="file"
                accept=".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                onChange={handleFileChange}
                disabled={isMutating}
                className="w-full text-xs text-slate-700 file:mr-3 file:py-2 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-slate-100 file:text-slate-700 hover:file:bg-slate-200 border border-slate-200 rounded-xl p-1.5 cursor-pointer"
              />
            </FormField>

            <FormField label="Candidate Message / Cover Note (Optional)">
              <textarea
                rows={3}
                maxLength={1500}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Applicant cover note…"
                disabled={isMutating}
                className="w-full text-xs text-slate-800 bg-white border border-slate-200 rounded-xl p-3 focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500 transition resize-none disabled:opacity-50"
              />
            </FormField>

            <FormField label="Application Status *">
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as CareerLeadStatus)}
                disabled={isMutating}
                className="w-full text-xs font-semibold text-slate-800 bg-white border border-slate-200 rounded-xl px-3.5 py-2.5 focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500 transition cursor-pointer"
              >
                {CAREER_LEAD_STATUSES.map((st) => (
                  <option key={st} value={st}>
                    {CAREER_LEAD_STATUS_LABELS[st]}
                  </option>
                ))}
              </select>
            </FormField>

            <FormField label="Internal Admin Remarks (Optional)">
              <textarea
                rows={3}
                maxLength={2000}
                value={remarks}
                onChange={(e) => setRemarks(e.target.value)}
                placeholder="Add interview feedback, screening notes, or next steps…"
                disabled={isMutating}
                className="w-full text-xs text-slate-800 bg-white border border-slate-200 rounded-xl p-3 focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500 transition resize-none disabled:opacity-50"
              />
            </FormField>
          </div>

          <div className="p-4 bg-slate-50 border-t border-slate-100 flex items-center justify-end gap-2.5">
            <Btn
              variant="ghost"
              size="md"
              onClick={handleClose}
              disabled={isMutating}
            >
              Cancel
            </Btn>
            <Btn variant="brand" size="md" type="submit" disabled={isMutating}>
              {isMutating ? (
                <>
                  <span className="inline-block animate-spin">
                    <Icon name="refresh" size={13} />
                  </span>
                  <span>Saving…</span>
                </>
              ) : (
                <>
                  <Icon name="check" size={13} />
                  <span>Save Changes</span>
                </>
              )}
            </Btn>
          </div>
        </form>
      </div>
    </div>
  );
}
