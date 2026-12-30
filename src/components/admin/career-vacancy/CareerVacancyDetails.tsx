"use client";

import React from "react";
import { Btn, Chip } from "@/components/admin/ui/AdminUI";
import Icon from "@/components/admin/ui/AdminIcons";
import {
  CareerPreference,
  formatCareerSalary,
  SafeCareerVacancy,
} from "@/types/career-vacancy.types";

const ADMIN_PREFERENCE_LABELS: Record<CareerPreference, string> = {
  all: "All",
  male: "Male",
  female: "Female",
};

export interface CareerVacancyDetailsProps {
  open: boolean;
  vacancy: SafeCareerVacancy | null;
  onClose: () => void;
  onEdit?: () => void;
  onDelete?: () => void;
}

export default function CareerVacancyDetails({
  open,
  vacancy,
  onClose,
  onEdit,
  onDelete,
}: CareerVacancyDetailsProps) {
  if (!open || !vacancy) return null;

  const formattedCreated = vacancy.createdAt
    ? new Date(vacancy.createdAt).toLocaleString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
    })
    : "—";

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
            <div className="w-9 h-9 rounded-xl bg-slate-900 text-white flex items-center justify-center shrink-0">
              <Icon name="fileText" size={16} />
            </div>
            <div className="min-w-0">
              <h3 className="text-base font-bold text-slate-900 truncate">
                {vacancy.title}
              </h3>
              <p className="text-xs text-slate-500 font-mono truncate">
                /{vacancy.slug}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <Chip tone={vacancy.isActive ? "mint" : "slate"} dot>
              {vacancy.isActive ? "Active" : "Inactive"}
            </Chip>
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
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 p-4 rounded-xl bg-slate-50 border border-slate-200/70">
            <div>
              <span className="text-slate-400 font-semibold block">Team</span>
              <span className="font-bold text-slate-900 mt-0.5 block">
                {vacancy.team}
              </span>
            </div>
            <div>
              <span className="text-slate-400 font-semibold block">
                Location
              </span>
              <span className="font-bold text-slate-900 mt-0.5 block">
                {vacancy.location}
              </span>
            </div>
            <div>
              <span className="text-slate-400 font-semibold block">Type</span>
              <span className="font-bold text-slate-900 mt-0.5 block">
                {vacancy.type}
              </span>
            </div>
            <div>
              <span className="text-slate-400 font-semibold block">Salary</span>
              <span className="font-bold text-slate-900 mt-0.5 block">
                {formatCareerSalary(vacancy.salary)}
              </span>
            </div>
            <div>
              <span className="text-slate-400 font-semibold block">
                Experience
              </span>
              <span className="font-bold text-slate-900 mt-0.5 block">
                {vacancy.experience}
              </span>
            </div>
            <div>
              <span className="text-slate-400 font-semibold block">
                Preference
              </span>
              <span className="font-bold text-slate-900 mt-0.5 block">
                {ADMIN_PREFERENCE_LABELS[vacancy.preference] || "All"}
              </span>
            </div>
          </div>

          <div>
            <span className="text-slate-500 font-bold uppercase tracking-wider text-[11px] block mb-1.5">
              Summary Quote
            </span>
            <p className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/70 text-slate-800 italic leading-relaxed">
              “{vacancy.summary}”
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <span className="text-slate-500 font-bold uppercase tracking-wider text-[11px] block mb-1.5">
                What you will do
              </span>
              <ul className="space-y-1.5 list-disc list-inside text-slate-700">
                {vacancy.remit.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>
            <div>
              <span className="text-slate-500 font-bold uppercase tracking-wider text-[11px] block mb-1.5">
                What we look for
              </span>
              <ul className="space-y-1.5 list-disc list-inside text-slate-700">
                {vacancy.lookFor.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>
          </div>

          <div className="text-[11px] text-slate-400 pt-2 border-t border-slate-100">
            Created {formattedCreated}
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-4 bg-slate-50 border-t border-slate-100 flex items-center justify-between gap-2.5">
          {onDelete ? (
            <Btn variant="danger" size="sm" onClick={onDelete}>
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
            {onEdit && (
              <Btn variant="brand" size="sm" onClick={onEdit}>
                <Icon name="pen" size={13} />
                <span>Edit Vacancy</span>
              </Btn>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
