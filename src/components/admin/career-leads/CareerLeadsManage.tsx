"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useCareerStore } from "@/store/useCareerStore";
import { Btn, Card, TextInput } from "@/components/admin/ui/AdminUI";
import Icon from "@/components/admin/ui/AdminIcons";
import CareerLeadsHeader from "./CareerLeadsHeader";
import CareerLeadDetails from "./CareerLeadDetails";
import CreateCareerLead from "./CreateCareerLead";
import EditCareerLead from "./EditCareerLead";
import DeleteCareerLead from "./DeleteCareerLead";
import {
  CAREER_LEAD_STATUS_LABELS,
  CAREER_LEAD_STATUSES,
  CareerLeadStatus,
  SafeCareerLead,
} from "@/types/career-lead.types";

const PAGE_LIMIT = 10;
type StatusFilter = "all" | CareerLeadStatus;

const STATUS_SELECT_STYLE: Record<CareerLeadStatus, string> = {
  new: "bg-amber-50 text-amber-800 border-amber-200",
  reviewed: "bg-sky-50 text-sky-800 border-sky-200",
  shortlisted: "bg-orange-50 text-orange-800 border-orange-200",
  rejected: "bg-rose-50 text-rose-800 border-rose-200",
  hired: "bg-emerald-50 text-emerald-800 border-emerald-200",
};

function formatDate(iso?: string | null): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export default function CareerLeadsManage() {
  const {
    leads,
    leadsPagination,
    isLoadingLeads,
    leadsError,
    vacancies,
    fetchLeads,
    fetchVacancies,
    updateLead,
  } = useCareerStore();

  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [vacancyFilter, setVacancyFilter] = useState("all");
  const [sortOrderDir, setSortOrderDir] = useState<"asc" | "desc">("desc");
  const [currentPage, setCurrentPage] = useState(1);

  const [updatingStatusId, setUpdatingStatusId] = useState<string | null>(null);
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [detailLeadId, setDetailLeadId] = useState<string | null>(null);
  const [editingLead, setEditingLead] = useState<SafeCareerLead | null>(null);
  const [deletingLead, setDeletingLead] = useState<SafeCareerLead | null>(null);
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

  useEffect(() => {
    fetchVacancies({ page: 1, limit: 100, isActive: "all" });
  }, [fetchVacancies]);

  const reloadLeads = () => {
    fetchLeads({
      page: currentPage,
      limit: PAGE_LIMIT,
      search: debouncedSearch.trim() || undefined,
      status: statusFilter !== "all" ? statusFilter : undefined,
      vacancyId: vacancyFilter !== "all" ? vacancyFilter : undefined,
      sortBy: "createdAt",
      sortOrderDir,
    });
  };

  useEffect(() => {
    fetchLeads({
      page: currentPage,
      limit: PAGE_LIMIT,
      search: debouncedSearch.trim() || undefined,
      status: statusFilter !== "all" ? statusFilter : undefined,
      vacancyId: vacancyFilter !== "all" ? vacancyFilter : undefined,
      sortBy: "createdAt",
      sortOrderDir,
    });
  }, [
    currentPage,
    debouncedSearch,
    statusFilter,
    vacancyFilter,
    sortOrderDir,
    fetchLeads,
  ]);

  const handleInlineStatusChange = async (
    lead: SafeCareerLead,
    newStatus: CareerLeadStatus
  ) => {
    if (lead.status === newStatus || updatingStatusId) return;
    setUpdatingStatusId(lead.id);
    const res = await updateLead(lead.id, { status: newStatus });
    setUpdatingStatusId(null);

    if (res.success) {
      setFeedback({
        type: "success",
        message: `Status for "${lead.name}" updated to ${CAREER_LEAD_STATUS_LABELS[newStatus]}.`,
      });
    } else {
      setFeedback({
        type: "error",
        message: res.message || "Failed to update application status.",
      });
    }
  };

  const hasFilters = useMemo(
    () =>
      search.trim().length > 0 ||
      statusFilter !== "all" ||
      vacancyFilter !== "all" ||
      sortOrderDir !== "desc",
    [search, statusFilter, vacancyFilter, sortOrderDir]
  );

  const totalCount = leadsPagination?.total ?? leads.length;
  const totalPages = leadsPagination?.totalPages ?? 1;

  return (
    <div className="space-y-6">
      <CareerLeadsHeader
        totalCount={totalCount}
        onRefresh={reloadLeads}
        refreshing={isLoadingLeads}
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
        <div className="p-4 sm:p-5 border-b border-slate-100 flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3.5 bg-slate-50/50">
          <div className="relative flex-1 max-w-md">
            <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
              <Icon name="search" size={14} />
            </div>
            <TextInput
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by applicant name, mobile, email, or role…"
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
              value={vacancyFilter}
              onChange={(e) => {
                setVacancyFilter(e.target.value);
                setCurrentPage(1);
              }}
              className="text-xs font-semibold text-slate-700 bg-white border border-slate-200 rounded-xl px-3 py-2 cursor-pointer max-w-[200px]"
            >
              <option value="all">All Vacancies</option>
              <option value="general">General Application</option>
              {vacancies.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.title}
                </option>
              ))}
            </select>

            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value as StatusFilter);
                setCurrentPage(1);
              }}
              className="text-xs font-semibold text-slate-700 bg-white border border-slate-200 rounded-xl px-3 py-2 cursor-pointer"
            >
              <option value="all">All Statuses</option>
              {CAREER_LEAD_STATUSES.map((st) => (
                <option key={st} value={st}>
                  {CAREER_LEAD_STATUS_LABELS[st]}
                </option>
              ))}
            </select>

            <select
              value={sortOrderDir}
              onChange={(e) => {
                setSortOrderDir(e.target.value as "asc" | "desc");
                setCurrentPage(1);
              }}
              className="text-xs font-semibold text-slate-700 bg-white border border-slate-200 rounded-xl px-3 py-2 cursor-pointer"
            >
              <option value="desc">Newest First</option>
              <option value="asc">Oldest First</option>
            </select>

            {hasFilters && (
              <Btn
                variant="ghost"
                size="sm"
                onClick={() => {
                  setSearch("");
                  setDebouncedSearch("");
                  setStatusFilter("all");
                  setVacancyFilter("all");
                  setSortOrderDir("desc");
                  setCurrentPage(1);
                }}
              >
                Reset
              </Btn>
            )}
          </div>
        </div>

        {leadsError && (
          <div className="p-6 text-center space-y-3 bg-rose-50/40 border-b border-rose-100">
            <p className="text-sm font-semibold text-rose-700">{leadsError}</p>
            <Btn variant="ghost" size="sm" onClick={reloadLeads}>
              Try Again
            </Btn>
          </div>
        )}

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-100 bg-slate-50/70 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                <th className="py-3.5 px-4">Applicant</th>
                <th className="py-3.5 px-4">Contact</th>
                <th className="py-3.5 px-4">Applied Role</th>
                <th className="py-3.5 px-4">Experience</th>
                <th className="py-3.5 px-4">CV</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-4">Submitted</th>
                <th className="py-3.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {isLoadingLeads && (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-slate-500">
                    Loading career applications…
                  </td>
                </tr>
              )}

              {!isLoadingLeads && !leadsError && leads.length === 0 && (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-slate-500">
                    {hasFilters
                      ? "No applications match your current search or filters."
                      : "No career applications submitted yet."}
                  </td>
                </tr>
              )}

              {!isLoadingLeads &&
                leads.map((lead) => {
                  const vacancyLabel =
                    lead.vacancy && typeof lead.vacancy === "object"
                      ? lead.vacancy.title
                      : lead.role;

                  return (
                    <tr
                      key={lead.id}
                      className="hover:bg-slate-50/70 transition-colors"
                    >
                      <td className="py-3.5 px-4">
                        <button
                          type="button"
                          onClick={() => setDetailLeadId(lead.id)}
                          className="font-bold text-slate-900 hover:underline text-left cursor-pointer"
                        >
                          {lead.name}
                        </button>
                        {lead.remarks && (
                          <div className="text-[11px] text-slate-500 truncate max-w-[180px]">
                            Note: {lead.remarks}
                          </div>
                        )}
                      </td>

                      <td className="py-3.5 px-4">
                        <div className="font-semibold text-slate-800">
                          {lead.mobile}
                        </div>
                        <div className="text-[11px] text-slate-500">
                          {lead.email}
                        </div>
                      </td>

                      <td className="py-3.5 px-4 font-semibold text-slate-800">
                        {vacancyLabel}
                      </td>

                      <td className="py-3.5 px-4 text-slate-700 whitespace-nowrap">
                        {lead.experience}{" "}
                        {lead.experience === 1 ? "yr" : "yrs"}
                      </td>

                      <td className="py-3.5 px-4 whitespace-nowrap">
                        {lead.cv?.url ? (
                          <a
                            href={lead.cv.url}
                            target="_blank"
                            rel="noreferrer"
                            className="text-sky-600 hover:underline font-semibold"
                          >
                            View CV
                          </a>
                        ) : (
                          <span className="text-slate-400">—</span>
                        )}
                      </td>

                      <td className="py-3.5 px-4">
                        <select
                          value={lead.status}
                          disabled={updatingStatusId === lead.id}
                          onChange={(e) =>
                            handleInlineStatusChange(
                              lead,
                              e.target.value as CareerLeadStatus
                            )
                          }
                          className={`text-[11px] font-bold rounded-lg px-2.5 py-1.5 border cursor-pointer disabled:opacity-50 ${STATUS_SELECT_STYLE[lead.status]
                            }`}
                        >
                          {CAREER_LEAD_STATUSES.map((st) => (
                            <option key={st} value={st}>
                              {CAREER_LEAD_STATUS_LABELS[st]}
                            </option>
                          ))}
                        </select>
                      </td>

                      <td className="py-3.5 px-4 whitespace-nowrap text-slate-600">
                        {formatDate(lead.createdAt)}
                      </td>

                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setDetailLeadId(lead.id)}
                            className="p-2 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition cursor-pointer"
                            title="View details"
                          >
                            <Icon name="eye" size={14} />
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingLead(lead)}
                            className="p-2 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition cursor-pointer"
                            title="Edit application"
                          >
                            <Icon name="pen" size={14} />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeletingLead(lead)}
                            className="p-2 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition cursor-pointer"
                            title="Delete application"
                          >
                            <Icon name="trash" size={14} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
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
                disabled={!leadsPagination?.hasPrevPage || isLoadingLeads}
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              >
                Prev
              </Btn>
              <Btn
                variant="ghost"
                size="sm"
                disabled={!leadsPagination?.hasNextPage || isLoadingLeads}
                onClick={() => setCurrentPage((p) => p + 1)}
              >
                Next
              </Btn>
            </div>
          </div>
        )}
      </Card>

      <CareerLeadDetails
        open={Boolean(detailLeadId)}
        leadId={detailLeadId}
        onClose={() => setDetailLeadId(null)}
        onEdit={(lead) => {
          setDetailLeadId(null);
          setEditingLead(lead);
        }}
        onDelete={(lead) => {
          setDetailLeadId(null);
          setDeletingLead(lead);
        }}
        onStatusChange={(lead, newStatus) => {
          setFeedback({
            type: "success",
            message: `Status for "${lead.name}" updated to ${CAREER_LEAD_STATUS_LABELS[newStatus]}.`,
          });
        }}
      />

      <CreateCareerLead
        open={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        onSuccess={() => {
          setFeedback({
            type: "success",
            message: "Career application created successfully.",
          });
          reloadLeads();
        }}
      />

      <EditCareerLead
        key={editingLead?.id || "edit-lead"}
        open={Boolean(editingLead)}
        lead={editingLead}
        onClose={() => setEditingLead(null)}
        onSuccess={() => {
          setFeedback({
            type: "success",
            message: "Career application updated successfully.",
          });
          reloadLeads();
        }}
      />

      <DeleteCareerLead
        open={Boolean(deletingLead)}
        lead={deletingLead}
        onClose={() => setDeletingLead(null)}
        onSuccess={() => {
          setFeedback({
            type: "success",
            message: "Career application deleted successfully.",
          });
          reloadLeads();
        }}
      />
    </div>
  );
}
