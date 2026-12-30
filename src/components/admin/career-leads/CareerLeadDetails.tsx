"use client";

import React, { useEffect, useState } from "react";
import { useCareerStore } from "@/store/useCareerStore";
import { Btn, Chip, Tone } from "@/components/admin/ui/AdminUI";
import Icon from "@/components/admin/ui/AdminIcons";
import {
  CAREER_LEAD_STATUS_LABELS,
  CAREER_LEAD_STATUSES,
  CareerLeadStatus,
  SafeCareerLead,
} from "@/types/career-lead.types";

export interface CareerLeadDetailsProps {
  open: boolean;
  leadId: string | null;
  onClose: () => void;
  onEdit?: (lead: SafeCareerLead) => void;
  onDelete?: (lead: SafeCareerLead) => void;
  onStatusChange?: (lead: SafeCareerLead, newStatus: CareerLeadStatus) => void;
}

const STATUS_TONE: Record<CareerLeadStatus, Tone> = {
  new: "amber",
  reviewed: "sea",
  shortlisted: "ember",
  rejected: "rose",
  hired: "mint",
};

function formatDateTime(iso?: string | null): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (isNaN(d.getTime())) return "—";
  return d.toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });
}

export default function CareerLeadDetails({
  open,
  leadId,
  onClose,
  onEdit,
  onDelete,
  onStatusChange,
}: CareerLeadDetailsProps) {
  const { selectedLead, isLoadingLeadDetail, getLeadById, updateLead } =
    useCareerStore();

  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [isUpdatingStatus, setIsUpdatingStatus] = useState(false);

  useEffect(() => {
    if (!open || !leadId) return;
    getLeadById(leadId);
  }, [open, leadId, getLeadById]);

  if (!open || !leadId) return null;

  const lead: SafeCareerLead | null =
    selectedLead?.id === leadId ? selectedLead : null;

  const handleCopy = (text: string, fieldName: string) => {
    navigator.clipboard.writeText(text);
    setCopiedField(fieldName);
    setTimeout(() => setCopiedField(null), 2000);
  };

  const handleQuickStatusUpdate = async (newStatus: CareerLeadStatus) => {
    if (!lead || newStatus === lead.status || isUpdatingStatus) return;
    setIsUpdatingStatus(true);
    try {
      const res = await updateLead(lead.id, { status: newStatus });
      if (res.success && res.data) {
        onStatusChange?.(res.data, newStatus);
      }
    } finally {
      setIsUpdatingStatus(false);
    }
  };

  const vacancyTitle =
    lead?.vacancy && typeof lead.vacancy === "object"
      ? `${lead.vacancy.title} (${lead.vacancy.team} · ${lead.vacancy.location})`
      : lead?.role || "—";

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs animate-in fade-in duration-200"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-2xl max-h-[90vh] bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col animate-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="p-5 border-b border-slate-100 flex items-center justify-between bg-slate-50/70">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-slate-900 text-white flex items-center justify-center font-bold text-sm shrink-0">
              {(lead?.name || "?").charAt(0).toUpperCase()}
            </div>
            <div className="min-w-0">
              <h3 className="text-base font-bold text-slate-900 truncate">
                {lead ? lead.name : "Application Details"}
              </h3>
              <p className="text-xs text-slate-500">
                {lead
                  ? `Submitted ${formatDateTime(lead.createdAt)}`
                  : "Loading…"}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {lead && (
              <Chip tone={STATUS_TONE[lead.status]} dot>
                {CAREER_LEAD_STATUS_LABELS[lead.status]}
              </Chip>
            )}
            <button
              type="button"
              onClick={onClose}
              className="w-8 h-8 rounded-full flex items-center justify-center text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
              aria-label="Close"
            >
              <Icon name="x" size={15} />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="p-6 space-y-5 overflow-y-auto text-xs">
          {isLoadingLeadDetail && !lead && (
            <div className="py-12 text-center text-sm text-slate-500">
              Loading applicant details…
            </div>
          )}

          {lead && (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 rounded-xl bg-slate-50 border border-slate-200/70">
                <div>
                  <span className="text-slate-400 font-semibold block">
                    Mobile
                  </span>
                  <div className="font-bold text-slate-900 mt-0.5 flex items-center gap-2">
                    <span>{lead.mobile}</span>
                    <button
                      type="button"
                      onClick={() => handleCopy(lead.mobile, "mobile")}
                      className="text-slate-400 hover:text-slate-700 cursor-pointer"
                      title="Copy mobile"
                    >
                      <Icon
                        name={copiedField === "mobile" ? "check" : "copy"}
                        size={12}
                      />
                    </button>
                    <a
                      href={`tel:${lead.mobile}`}
                      className="text-sky-600 hover:underline font-semibold"
                    >
                      Call
                    </a>
                  </div>
                </div>

                <div>
                  <span className="text-slate-400 font-semibold block">
                    Email
                  </span>
                  <div className="mt-0.5 flex items-center gap-2">
                    <a
                      href={`mailto:${lead.email}`}
                      className="font-semibold text-sky-700 hover:underline break-all"
                    >
                      {lead.email}
                    </a>
                    <button
                      type="button"
                      onClick={() => handleCopy(lead.email, "email")}
                      className="text-slate-400 hover:text-slate-700 cursor-pointer shrink-0"
                      title="Copy email"
                    >
                      <Icon
                        name={copiedField === "email" ? "check" : "copy"}
                        size={12}
                      />
                    </button>
                  </div>
                </div>

                <div>
                  <span className="text-slate-400 font-semibold block">
                    Applied Vacancy / Role
                  </span>
                  <span className="font-bold text-slate-800 mt-0.5 block">
                    {vacancyTitle}
                  </span>
                </div>

                <div>
                  <span className="text-slate-400 font-semibold block">
                    Experience
                  </span>
                  <span className="font-bold text-slate-800 mt-0.5 block">
                    {lead.experience}{" "}
                    {lead.experience === 1 ? "year" : "years"}
                  </span>
                </div>
              </div>

              {/* CV Card */}
              <div className="p-4 rounded-xl border border-slate-200 flex items-center justify-between gap-3">
                <div>
                  <div className="text-xs font-bold text-slate-800">
                    Uploaded CV / Resume
                  </div>
                  <div className="text-[11px] text-slate-500 mt-0.5">
                    Stored securely in S3
                  </div>
                </div>
                {lead.cv?.url ? (
                  <a
                    href={lead.cv.url}
                    target="_blank"
                    rel="noreferrer"
                    className="px-3.5 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 transition"
                  >
                    View / Download CV
                  </a>
                ) : (
                  <span className="text-xs text-slate-400 italic">
                    No CV available
                  </span>
                )}
              </div>

              {/* Quick Status Switcher */}
              <div>
                <span className="text-slate-500 font-bold uppercase tracking-wider text-[11px] block mb-2">
                  Quick Status Update
                </span>
                <div className="flex flex-wrap gap-2">
                  {CAREER_LEAD_STATUSES.map((st) => {
                    const active = lead.status === st;
                    return (
                      <button
                        key={st}
                        type="button"
                        disabled={isUpdatingStatus || active}
                        onClick={() => handleQuickStatusUpdate(st)}
                        className={`px-3 py-1.5 rounded-full text-[11px] font-bold border transition cursor-pointer disabled:cursor-default ${active
                            ? "bg-slate-900 text-white border-slate-900"
                            : "bg-white text-slate-600 border-slate-200 hover:border-slate-400"
                          }`}
                      >
                        {CAREER_LEAD_STATUS_LABELS[st]}
                      </button>
                    );
                  })}
                </div>
              </div>

              {lead.message && (
                <div>
                  <span className="text-slate-500 font-bold uppercase tracking-wider text-[11px] block mb-1.5">
                    Applicant Message
                  </span>
                  <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/70 text-slate-700 whitespace-pre-line leading-relaxed">
                    {lead.message}
                  </div>
                </div>
              )}

              <div>
                <span className="text-slate-500 font-bold uppercase tracking-wider text-[11px] block mb-1.5">
                  Internal Admin Remarks
                </span>
                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/70 text-slate-700 whitespace-pre-line leading-relaxed">
                  {lead.remarks || (
                    <span className="text-slate-400 italic">
                      No remarks added yet. Click Edit to add notes.
                    </span>
                  )}
                </div>
              </div>

              <div className="text-[11px] text-slate-400 pt-2 border-t border-slate-100">
                Last updated {formatDateTime(lead.updatedAt)}
              </div>
            </>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 bg-slate-50 border-t border-slate-100 flex items-center justify-between gap-2.5">
          {lead && onDelete ? (
            <Btn variant="danger" size="sm" onClick={() => onDelete(lead)}>
              <Icon name="trash" size={13} />
              <span>Delete</span>
            </Btn>
          ) : (
            <div />
          )}

          <div className="flex items-center gap-2">
            <Btn variant="ghost" size="sm" onClick={onClose}>
              Close
            </Btn>
            {lead && onEdit && (
              <Btn variant="brand" size="sm" onClick={() => onEdit(lead)}>
                <Icon name="pen" size={13} />
                <span>Edit Status &amp; Remarks</span>
              </Btn>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
