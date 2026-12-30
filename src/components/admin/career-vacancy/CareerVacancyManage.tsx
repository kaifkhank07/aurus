"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useCareerStore } from "@/store/useCareerStore";
import { Btn, Card, Chip, TextInput } from "@/components/admin/ui/AdminUI";
import Icon from "@/components/admin/ui/AdminIcons";
import CareerVacancyHeader from "./CareerVacancyHeader";
import CareerVacancyDetails from "./CareerVacancyDetails";
import CreateCareerVacancy from "./CreateCareerVacancy";
import EditCareerVacancy from "./EditCareerVacancy";
import DeleteCareerVacancy from "./DeleteCareerVacancy";
import {
  CAREER_TEAM_OPTIONS,
  formatCareerSalary,
  SafeCareerVacancy,
} from "@/types/career-vacancy.types";

const PAGE_LIMIT = 10;

export default function CareerVacancyManage() {
  const {
    vacancies,
    vacanciesPagination,
    isLoadingVacancies,
    vacanciesError,
    fetchVacancies,
    updateVacancy,
  } = useCareerStore();

  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "true" | "false">(
    "all"
  );
  const [teamFilter, setTeamFilter] = useState("all");
  const [currentPage, setCurrentPage] = useState(1);

  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [detailsVacancy, setDetailsVacancy] =
    useState<SafeCareerVacancy | null>(null);
  const [editingVacancy, setEditingVacancy] =
    useState<SafeCareerVacancy | null>(null);
  const [deletingVacancy, setDeletingVacancy] =
    useState<SafeCareerVacancy | null>(null);
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search);
      setCurrentPage(1);
    }, 350);
    return () => clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    if (!feedback) return;
    const timer = setTimeout(() => setFeedback(null), 4000);
    return () => clearTimeout(timer);
  }, [feedback]);

  const reloadVacancies = () => {
    fetchVacancies({
      page: currentPage,
      limit: PAGE_LIMIT,
      search: debouncedSearch.trim() || undefined,
      isActive: statusFilter,
      team: teamFilter !== "all" ? teamFilter : undefined,
      sortBy: "createdAt",
      sortOrderDir: "asc",
    });
  };

  useEffect(() => {
    fetchVacancies({
      page: currentPage,
      limit: PAGE_LIMIT,
      search: debouncedSearch.trim() || undefined,
      isActive: statusFilter,
      team: teamFilter !== "all" ? teamFilter : undefined,
      sortBy: "createdAt",
      sortOrderDir: "asc",
    });
  }, [currentPage, debouncedSearch, statusFilter, teamFilter, fetchVacancies]);

  const handleToggleActive = async (vacancy: SafeCareerVacancy) => {
    setTogglingId(vacancy.id);
    const res = await updateVacancy(vacancy.id, {
      isActive: !vacancy.isActive,
    });
    setTogglingId(null);

    if (res.success) {
      setFeedback({
        type: "success",
        message: `"${vacancy.title}" marked as ${!vacancy.isActive ? "Active" : "Inactive"
          }.`,
      });
    } else {
      setFeedback({
        type: "error",
        message: res.message || "Failed to update vacancy status.",
      });
    }
  };

  const hasFilters = useMemo(
    () =>
      search.trim().length > 0 ||
      statusFilter !== "all" ||
      teamFilter !== "all",
    [search, statusFilter, teamFilter]
  );

  const totalCount = vacanciesPagination?.total ?? vacancies.length;
  const totalPages = vacanciesPagination?.totalPages ?? 1;

  return (
    <div className="space-y-6">
      <CareerVacancyHeader
        totalCount={totalCount}
        onRefresh={reloadVacancies}
        refreshing={isLoadingVacancies}
        onAdd={() => setIsCreateOpen(true)}
      />

      {feedback && (
        <div
          className={`p-3.5 rounded-xl text-xs font-semibold flex items-center justify-between gap-3 shadow-sm ${feedback.type === "success"
            ? "bg-emerald-50 border border-emerald-200 text-emerald-800"
            : "bg-rose-50 border border-rose-200 text-rose-800"
            }`}
        >
          <div className="flex items-center gap-2.5">
            <span
              className={`w-2 h-2 rounded-full ${feedback.type === "success" ? "bg-emerald-500" : "bg-rose-500"
                }`}
            />
            <span>{feedback.message}</span>
          </div>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="text-slate-400 hover:text-slate-600 cursor-pointer"
          >
            <Icon name="x" size={13} />
          </button>
        </div>
      )}

      <Card className="p-0 overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-slate-100 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3.5 bg-slate-50/50">
          <div className="relative flex-1 max-w-md">
            <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
              <Icon name="search" size={14} />
            </div>
            <TextInput
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by role title, team, location, or salary…"
              className="pl-9 pr-9"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch("")}
                className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <Icon name="x" size={13} />
              </button>
            )}
          </div>

          <div className="flex items-center gap-2.5 flex-wrap">
            <select
              value={teamFilter}
              onChange={(e) => {
                setTeamFilter(e.target.value);
                setCurrentPage(1);
              }}
              className="text-xs font-semibold text-slate-700 bg-white border border-slate-200 rounded-xl px-3 py-2 cursor-pointer"
            >
              <option value="all">All Teams</option>
              {CAREER_TEAM_OPTIONS.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>

            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value as "all" | "true" | "false");
                setCurrentPage(1);
              }}
              className="text-xs font-semibold text-slate-700 bg-white border border-slate-200 rounded-xl px-3 py-2 cursor-pointer"
            >
              <option value="all">All Statuses</option>
              <option value="true">Active Only</option>
              <option value="false">Inactive Only</option>
            </select>

            {hasFilters && (
              <Btn
                variant="ghost"
                size="sm"
                onClick={() => {
                  setSearch("");
                  setDebouncedSearch("");
                  setStatusFilter("all");
                  setTeamFilter("all");
                  setCurrentPage(1);
                }}
              >
                Reset
              </Btn>
            )}
          </div>
        </div>

        {vacanciesError && (
          <div className="p-6 text-center space-y-3 bg-rose-50/40 border-b border-rose-100">
            <p className="text-sm font-semibold text-rose-700">
              {vacanciesError}
            </p>
            <Btn variant="ghost" size="sm" onClick={reloadVacancies}>
              Try Again
            </Btn>
          </div>
        )}

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-100 bg-slate-50/70 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                <th className="py-3.5 px-4">Role</th>
                <th className="py-3.5 px-4">Team / Type</th>
                <th className="py-3.5 px-4">Location / Exp</th>
                <th className="py-3.5 px-4">Salary</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {isLoadingVacancies && (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-slate-500">
                    Loading career vacancies…
                  </td>
                </tr>
              )}

              {!isLoadingVacancies &&
                !vacanciesError &&
                vacancies.length === 0 && (
                  <tr>
                    <td
                      colSpan={6}
                      className="py-12 text-center text-slate-500"
                    >
                      {hasFilters
                        ? "No vacancies match your current filters."
                        : "No career vacancies found."}
                    </td>
                  </tr>
                )}

              {!isLoadingVacancies &&
                vacancies.map((v) => (
                  <tr
                    key={v.id}
                    className="hover:bg-slate-50/70 transition-colors"
                  >
                    <td className="py-3.5 px-4">
                      <button
                        type="button"
                        onClick={() => setDetailsVacancy(v)}
                        className="font-bold text-slate-900 hover:underline text-left cursor-pointer"
                      >
                        {v.title}
                      </button>
                      <div className="text-[11px] text-slate-400 font-mono">
                        /{v.slug}
                      </div>
                    </td>

                    <td className="py-3.5 px-4">
                      <div className="font-semibold text-slate-800">
                        {v.team}
                      </div>
                      <div className="text-[11px] text-slate-500">{v.type}</div>
                    </td>

                    <td className="py-3.5 px-4">
                      <div className="font-semibold text-slate-800">
                        {v.location}
                      </div>
                      <div className="text-[11px] text-slate-500">
                        {v.experience}
                      </div>
                    </td>

                    <td className="py-3.5 px-4 font-medium text-slate-700">
                      {formatCareerSalary(v.salary)}
                    </td>

                    <td className="py-3.5 px-4">
                      <Chip tone={v.isActive ? "mint" : "rose"} dot>
                        {v.isActive ? "Active" : "Inactive"}
                      </Chip>
                    </td>

                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        {/* Quick Toggle Status */}
                        <button
                          type="button"
                          onClick={() => handleToggleActive(v)}
                          disabled={togglingId === v.id}
                          title={
                            v.isActive
                              ? "Deactivate vacancy"
                              : "Activate vacancy"
                          }
                          className={`p-1.5 rounded-lg border transition cursor-pointer disabled:opacity-50 ${v.isActive
                            ? "border-slate-200 text-slate-600 hover:text-amber-700 hover:bg-amber-50 hover:border-amber-200"
                            : "border-emerald-200 text-emerald-700 hover:bg-emerald-50"
                            }`}
                        >
                          {togglingId === v.id ? (
                            <span className="inline-block animate-spin">
                              <Icon name="refresh" size={13} />
                            </span>
                          ) : (
                            <Icon name={v.isActive ? "x" : "check"} size={13} />
                          )}
                        </button>

                        <button
                          type="button"
                          onClick={() => setDetailsVacancy(v)}
                          className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:text-orange-600 hover:bg-orange-50 hover:border-orange-200 transition cursor-pointer"
                          title="View details"
                        >
                          <Icon name="eye" size={13} />
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingVacancy(v)}
                          className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:text-slate-900 hover:bg-slate-100 hover:border-slate-300 transition cursor-pointer"
                          title="Edit vacancy"
                        >
                          <Icon name="pen" size={13} />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeletingVacancy(v)}
                          className="p-1.5 rounded-lg border border-slate-200 text-slate-400 hover:text-rose-600 hover:bg-rose-50 hover:border-rose-200 transition cursor-pointer"
                          title="Delete vacancy"
                        >
                          <Icon name="trash" size={13} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>

        {totalPages > 1 && (
          <div className="px-4 sm:px-5 py-3.5 border-t border-slate-100 bg-slate-50/50 flex items-center justify-between gap-3 text-xs">
            <span className="text-slate-500 font-medium">
              Page {currentPage} of {totalPages} ({totalCount} total)
            </span>
            <div className="flex items-center gap-2">
              <Btn
                variant="ghost"
                size="sm"
                disabled={!vacanciesPagination?.hasPrevPage || isLoadingVacancies}
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              >
                Prev
              </Btn>
              <Btn
                variant="ghost"
                size="sm"
                disabled={!vacanciesPagination?.hasNextPage || isLoadingVacancies}
                onClick={() => setCurrentPage((p) => p + 1)}
              >
                Next
              </Btn>
            </div>
          </div>
        )}
      </Card>

      <CareerVacancyDetails
        open={Boolean(detailsVacancy)}
        vacancy={detailsVacancy}
        onClose={() => setDetailsVacancy(null)}
        onEdit={() => {
          const target = detailsVacancy;
          setDetailsVacancy(null);
          if (target) setEditingVacancy(target);
        }}
        onDelete={() => {
          const target = detailsVacancy;
          setDetailsVacancy(null);
          if (target) setDeletingVacancy(target);
        }}
      />

      <CreateCareerVacancy
        open={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        onSuccess={() => {
          setFeedback({
            type: "success",
            message: "Career vacancy created successfully.",
          });
          reloadVacancies();
        }}
      />

      <EditCareerVacancy
        key={editingVacancy?.id || "edit"}
        open={Boolean(editingVacancy)}
        vacancy={editingVacancy}
        onClose={() => setEditingVacancy(null)}
        onSuccess={() => {
          setFeedback({
            type: "success",
            message: "Career vacancy updated successfully.",
          });
          reloadVacancies();
        }}
      />

      <DeleteCareerVacancy
        open={Boolean(deletingVacancy)}
        vacancy={deletingVacancy}
        onClose={() => setDeletingVacancy(null)}
        onSuccess={() => {
          setFeedback({
            type: "success",
            message: "Career vacancy deleted successfully.",
          });
          reloadVacancies();
        }}
      />
    </div>
  );
}
