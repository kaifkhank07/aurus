"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useCareerStore } from "@/store/useCareerStore";
import { useMasterStore } from "@/store/useMasterStore";
import { Btn, TextInput } from "@/components/admin/ui/AdminUI";
import Icon from "@/components/admin/ui/AdminIcons";
import {
  CAREER_EMPLOYMENT_TYPES,
  CAREER_PREFERENCES,
  CAREER_SALARY_FREQUENCIES,
  CAREER_SALARY_FREQUENCY_LABELS,
  CAREER_TEAM_OPTIONS,
  CareerEmploymentType,
  CareerPreference,
  CareerSalaryFrequency,
  CareerTeam,
  SafeCareerVacancy,
  UpdateCareerVacancyInput,
} from "@/types/career-vacancy.types";

const ADMIN_PREFERENCE_LABELS: Record<CareerPreference, string> = {
  all: "All",
  male: "Male",
  female: "Female",
};

const selectClass =
  "w-full text-xs font-semibold text-slate-800 bg-white border border-slate-200 rounded-xl px-3 py-2.5 focus:outline-none focus:ring-2 focus:ring-slate-300 cursor-pointer";

export interface EditCareerVacancyProps {
  open: boolean;
  vacancy: SafeCareerVacancy | null;
  onClose: () => void;
  onSuccess: () => void;
}

export default function EditCareerVacancy({
  open,
  vacancy,
  onClose,
  onSuccess,
}: EditCareerVacancyProps) {
  const { updateVacancy, isMutating } = useCareerStore();
  const { cities, isLoadingCities, fetchCities } = useMasterStore();

  const [title, setTitle] = useState(vacancy?.title || "");
  const [team, setTeam] = useState<CareerTeam | string>(
    vacancy?.team || CAREER_TEAM_OPTIONS[0]
  );
  const [location, setLocation] = useState(vacancy?.location || "");
  const [type, setType] = useState<CareerEmploymentType | string>(
    vacancy?.type || CAREER_EMPLOYMENT_TYPES[0]
  );
  const [salaryMin, setSalaryMin] = useState(
    vacancy?.salary?.min != null ? String(vacancy.salary.min) : ""
  );
  const [salaryMax, setSalaryMax] = useState(
    vacancy?.salary?.max != null ? String(vacancy.salary.max) : ""
  );
  const [salaryDescription, setSalaryDescription] = useState(
    vacancy?.salary?.description || ""
  );
  const [salaryFrequency, setSalaryFrequency] =
    useState<CareerSalaryFrequency>(vacancy?.salary?.frequency || "month");
  const [experience, setExperience] = useState(vacancy?.experience || "");
  const [preference, setPreference] = useState<CareerPreference>(
    vacancy?.preference || "all"
  );
  const [summary, setSummary] = useState(vacancy?.summary || "");
  const [remitText, setRemitText] = useState(
    (vacancy?.remit || []).join("\n")
  );
  const [lookForText, setLookForText] = useState(
    (vacancy?.lookFor || []).join("\n")
  );
  const [isActive, setIsActive] = useState(vacancy?.isActive ?? true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open && cities.length === 0) {
      fetchCities({ page: 1, limit: 100 });
    }
  }, [open, cities.length, fetchCities]);

  const cityOptions = useMemo(() => {
    const names = cities
      .map((c) => c.city?.trim())
      .filter((name): name is string => Boolean(name));
    if (location && !names.includes(location)) {
      names.unshift(location);
    }
    return Array.from(new Set(names));
  }, [cities, location]);

  if (!open || !vacancy) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!location.trim()) {
      setError("Please select a city location.");
      return;
    }

    const parsedMin = salaryMin.trim() !== "" ? Number(salaryMin) : null;
    const parsedMax = salaryMax.trim() !== "" ? Number(salaryMax) : null;
    if (
      parsedMin !== null &&
      parsedMax !== null &&
      !isNaN(parsedMin) &&
      !isNaN(parsedMax) &&
      parsedMax < parsedMin
    ) {
      setError("Maximum salary must be greater than or equal to minimum salary.");
      return;
    }

    const remit = remitText
      .split("\n")
      .map((s) => s.trim())
      .filter(Boolean);
    const lookFor = lookForText
      .split("\n")
      .map((s) => s.trim())
      .filter(Boolean);

    if (remit.length === 0 || lookFor.length === 0) {
      setError("Please provide responsibilities and requirements.");
      return;
    }

    const payload: UpdateCareerVacancyInput = {
      title: title.trim(),
      team,
      location: location.trim(),
      type,
      salary: {
        min: parsedMin,
        max: parsedMax,
        description: salaryDescription.trim(),
        frequency: salaryFrequency,
      },
      experience: experience.trim(),
      preference,
      summary: summary.trim(),
      remit,
      lookFor,
      isActive,
    };

    const res = await updateVacancy(vacancy.id, payload);
    if (res.success) {
      onSuccess();
      onClose();
    } else {
      setError(res.message || "Failed to update vacancy.");
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs animate-in fade-in duration-200"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !isMutating) onClose();
      }}
    >
      <div className="w-full max-w-2xl max-h-[90vh] bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col animate-in zoom-in-95 duration-200">
        <div className="p-5 border-b border-slate-100 flex items-center justify-between bg-slate-50/70">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-slate-900 text-white flex items-center justify-center shrink-0">
              <Icon name="pen" size={15} />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900 tracking-tight">
                Edit Career Vacancy
              </h3>
              <p className="text-xs text-slate-500 font-medium">
                {vacancy.title}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isMutating}
            className="w-8 h-8 rounded-full flex items-center justify-center text-slate-400 hover:text-slate-600 hover:bg-slate-100 cursor-pointer"
          >
            <Icon name="x" size={15} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4 overflow-y-auto">
          {error && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Role Title *
              </label>
              <TextInput
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Team *
              </label>
              <select
                required
                value={team}
                onChange={(e) => setTeam(e.target.value)}
                className={selectClass}
              >
                {CAREER_TEAM_OPTIONS.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Location (City) *
              </label>
              <select
                required
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                disabled={isLoadingCities && cityOptions.length === 0}
                className={selectClass}
              >
                <option value="">
                  {isLoadingCities ? "Loading cities…" : "Select city"}
                </option>
                {cityOptions.map((cityName) => (
                  <option key={cityName} value={cityName}>
                    {cityName}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Employment Type *
              </label>
              <select
                required
                value={type}
                onChange={(e) => setType(e.target.value)}
                className={selectClass}
              >
                {CAREER_EMPLOYMENT_TYPES.map((empType) => (
                  <option key={empType} value={empType}>
                    {empType}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Experience *
              </label>
              <TextInput
                required
                value={experience}
                onChange={(e) => setExperience(e.target.value)}
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Candidate Preference *
              </label>
              <select
                required
                value={preference}
                onChange={(e) =>
                  setPreference(e.target.value as CareerPreference)
                }
                className={selectClass}
              >
                {CAREER_PREFERENCES.map((pref) => (
                  <option key={pref} value={pref}>
                    {ADMIN_PREFERENCE_LABELS[pref]}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 space-y-3">
            <div className="text-xs font-bold text-slate-800">
              Compensation / Salary
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  Min (₹)
                </label>
                <TextInput
                  type="number"
                  min={0}
                  value={salaryMin}
                  onChange={(e) => setSalaryMin(e.target.value)}
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  Max (₹)
                </label>
                <TextInput
                  type="number"
                  min={0}
                  value={salaryMax}
                  onChange={(e) => setSalaryMax(e.target.value)}
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  Description
                </label>
                <TextInput
                  value={salaryDescription}
                  onChange={(e) => setSalaryDescription(e.target.value)}
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  Frequency *
                </label>
                <select
                  required
                  value={salaryFrequency}
                  onChange={(e) =>
                    setSalaryFrequency(e.target.value as CareerSalaryFrequency)
                  }
                  className={selectClass}
                >
                  {CAREER_SALARY_FREQUENCIES.map((freq) => (
                    <option key={freq} value={freq}>
                      {CAREER_SALARY_FREQUENCY_LABELS[freq]}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Role Summary Quote *
            </label>
            <textarea
              required
              rows={2}
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              className="w-full text-xs text-slate-800 bg-white border border-slate-200 rounded-xl p-3 focus:outline-none focus:ring-2 focus:ring-slate-300"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                What you will do (one per line) *
              </label>
              <textarea
                required
                rows={4}
                value={remitText}
                onChange={(e) => setRemitText(e.target.value)}
                className="w-full text-xs text-slate-800 bg-white border border-slate-200 rounded-xl p-3 focus:outline-none focus:ring-2 focus:ring-slate-300"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                What we look for (one per line) *
              </label>
              <textarea
                required
                rows={4}
                value={lookForText}
                onChange={(e) => setLookForText(e.target.value)}
                className="w-full text-xs text-slate-800 bg-white border border-slate-200 rounded-xl p-3 focus:outline-none focus:ring-2 focus:ring-slate-300"
              />
            </div>
          </div>

          <label className="flex items-center gap-2.5 text-xs font-semibold text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={isActive}
              onChange={(e) => setIsActive(e.target.checked)}
              className="w-4 h-4 rounded accent-slate-900"
            />
            <span>Active (visible on public Careers page)</span>
          </label>

          <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2.5">
            <Btn
              variant="ghost"
              size="md"
              onClick={onClose}
              disabled={isMutating}
            >
              Cancel
            </Btn>
            <Btn type="submit" variant="brand" size="md" disabled={isMutating}>
              {isMutating ? "Saving…" : "Update Vacancy"}
            </Btn>
          </div>
        </form>
      </div>
    </div>
  );
}
