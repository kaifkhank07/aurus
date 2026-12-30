"use client";

import React, { useState } from "react";
import { useCareerStore } from "@/store/useCareerStore";
import { Btn, Chip, Tone } from "@/components/admin/ui/AdminUI";
import Icon from "@/components/admin/ui/AdminIcons";
import {
  CAREER_LEAD_STATUS_LABELS,
  CareerLeadStatus,
  SafeCareerLead,
} from "@/types/career-lead.types";

interface DeleteCareerLeadProps {
  open: boolean;
  lead: SafeCareerLead | null;
  onClose: () => void;
  onSuccess: () => void;
}

const STATUS_TONE: Record<CareerLeadStatus, Tone> = {
  new: "amber",
  reviewed: "sea",
  shortlisted: "ember",
  rejected: "rose",
  hired: "mint",
};

export default function DeleteCareerLead({
  open,
  lead,
  onClose,
  onSuccess,
}: DeleteCareerLeadProps) {
  const { deleteLead } = useCareerStore();
  const [isDeleting, setIsDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!open || !lead) return null;

  const handleDelete = async () => {
    setError(null);
    setIsDeleting(true);
    const res = await deleteLead(lead.id);
    setIsDeleting(false);

    if (res.success) {
      onSuccess();
      onClose();
    } else {
      setError(res.message || "Failed to delete career application.");
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !isDeleting) onClose();
      }}
    >
      <div className="w-full max-w-md bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden">
        <div className="p-5 border-b border-slate-100 flex items-center justify-between bg-rose-50/40">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-rose-100 text-rose-600 flex items-center justify-center shrink-0">
              <Icon name="trash" size={17} />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900">
                Delete Application
              </h3>
              <p className="text-xs text-slate-500">
                Removes application &amp; uploaded CV
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isDeleting}
            className="w-8 h-8 rounded-full flex items-center justify-center text-slate-400 hover:text-slate-600 hover:bg-slate-100 cursor-pointer"
          >
            <Icon name="x" size={15} />
          </button>
        </div>

        <div className="p-6 space-y-4">
          {error && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold">
              {error}
            </div>
          )}

          <p className="text-sm text-slate-600">
            Are you sure you want to permanently delete the application from{" "}
            <strong className="text-slate-900">{lead.name}</strong> ({lead.email}
            )?
          </p>

          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/70 flex items-center justify-between gap-3">
            <div>
              <div className="text-xs font-bold text-slate-800">
                {lead.role}
              </div>
              <div className="text-[11px] text-slate-500 mt-0.5">
                {lead.experience} yrs exp · {lead.mobile}
              </div>
            </div>
            <Chip tone={STATUS_TONE[lead.status]}>
              {CAREER_LEAD_STATUS_LABELS[lead.status]}
            </Chip>
          </div>
        </div>

        <div className="px-6 py-4 bg-slate-50 border-t border-slate-100 flex items-center justify-end gap-2.5">
          <Btn variant="ghost" size="md" onClick={onClose} disabled={isDeleting}>
            Cancel
          </Btn>
          <Btn
            variant="danger"
            size="md"
            onClick={handleDelete}
            disabled={isDeleting}
          >
            {isDeleting ? "Deleting…" : "Delete Application"}
          </Btn>
        </div>
      </div>
    </div>
  );
}
