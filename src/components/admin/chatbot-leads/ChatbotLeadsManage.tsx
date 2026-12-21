"use client";

import React, { useState, useEffect, useCallback, useMemo } from "react";
import Link from "next/link";
import {
  fetchChatbotLeads,
  updateChatbotLead,
} from "@/lib/chatbot-leads-api";
import { Card, Chip, Btn, TextInput, Tone } from "@/components/admin/ui/AdminUI";
import Icon from "@/components/admin/ui/AdminIcons";
import DeleteChatbotLead from "./DeleteChatbotLead";
import {
  CHATBOT_LEAD_INTENT_LABELS,
  CHATBOT_LEAD_STATUSES,
  CHATBOT_LEAD_STATUS_LABELS,
  ChatbotLeadIntent,
  ChatbotLeadIntentCounts,
  ChatbotLeadQueryParams,
  ChatbotLeadStatus,
  SafeChatbotLead,
} from "@/types/chatbot-lead.types";
import { PaginationMeta } from "@/types/general.types";

const PAGE_LIMIT = 20;
type StatusFilter = "all" | ChatbotLeadStatus;
type IntentFilter = "all" | ChatbotLeadIntent;
type SortField = NonNullable<ChatbotLeadQueryParams["sortBy"]>;

const INTENT_TONE: Record<ChatbotLeadIntent, Tone> = {
  visit: "mint",
  callback: "amber",
  chat: "slate",
};

const STATUS_SELECT_STYLE: Record<ChatbotLeadStatus, string> = {
  new: "bg-amber-50 text-amber-800 border-amber-200",
  contacted: "bg-sky-50 text-sky-800 border-sky-200",
  visit_scheduled: "bg-orange-50 text-orange-800 border-orange-200",
  converted: "bg-emerald-50 text-emerald-800 border-emerald-200",
  closed: "bg-slate-100 text-slate-700 border-slate-200",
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

function formatDateTime(iso?: string | null): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (isNaN(d.getTime())) return "—";
  return d.toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
  });
}

function formatPhone(num: string): string {
  return num.length === 10 ? `${num.slice(0, 5)} ${num.slice(5)}` : num;
}

export default function ChatbotLeadsManage() {
  const [items, setItems] = useState<SafeChatbotLead[]>([]);
  const [pagination, setPagination] = useState<PaginationMeta | null>(null);
  const [counts, setCounts] = useState<ChatbotLeadIntentCounts>({});
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Search, Filters, Sorting, Pagination
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [intentFilter, setIntentFilter] = useState<IntentFilter>("all");
  const [sortBy, setSortBy] = useState<SortField>("updatedAt");
  const [sortOrderDir, setSortOrderDir] = useState<"asc" | "desc">("desc");
  const [currentPage, setCurrentPage] = useState(1);

  // Inline updates & modals
  const [updatingStatusId, setUpdatingStatusId] = useState<string | null>(null);
  const [deletingLead, setDeletingLead] = useState<SafeChatbotLead | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  // Debounce search input
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search);
      setCurrentPage(1);
    }, 350);
    return () => clearTimeout(timer);
  }, [search]);

  // Auto-dismiss feedback toast
  useEffect(() => {
    if (!feedback) return;
    const timer = setTimeout(() => setFeedback(null), 4000);
    return () => clearTimeout(timer);
  }, [feedback]);

  const loadLeads = useCallback(async (showSpinner = true) => {
    if (showSpinner) setIsLoading(true);
    setError(null);

    const params: Partial<ChatbotLeadQueryParams> = {
      page: currentPage,
      limit: PAGE_LIMIT,
      sortBy,
      sortOrderDir,
    };
    if (debouncedSearch.trim()) params.search = debouncedSearch.trim();
    if (statusFilter !== "all") params.status = statusFilter;
    if (intentFilter !== "all") params.intent = intentFilter;

    const res = await fetchChatbotLeads(params);
    if (res.success && res.data) {
      setItems(res.data.items);
      setPagination(res.data.pagination);
      setCounts(res.data.counts || {});
    } else {
      setError(res.message || "Could not load chatbot leads.");
    }
    setIsLoading(false);
  }, [currentPage, debouncedSearch, statusFilter, intentFilter, sortBy, sortOrderDir]);

  useEffect(() => {
    let active = true;
    const params: Partial<ChatbotLeadQueryParams> = {
      page: currentPage,
      limit: PAGE_LIMIT,
      sortBy,
      sortOrderDir,
    };
    if (debouncedSearch.trim()) params.search = debouncedSearch.trim();
    if (statusFilter !== "all") params.status = statusFilter;
    if (intentFilter !== "all") params.intent = intentFilter;

    fetchChatbotLeads(params).then((res) => {
      if (!active) return;
      if (res.success && res.data) {
        setItems(res.data.items);
        setPagination(res.data.pagination);
        setCounts(res.data.counts || {});
        setError(null);
      } else {
        setError(res.message || "Could not load chatbot leads.");
      }
      setIsLoading(false);
    });

    return () => {
      active = false;
    };
  }, [currentPage, debouncedSearch, statusFilter, intentFilter, sortBy, sortOrderDir]);

  const handleCopyPhone = (number: string, id: string) => {
    navigator.clipboard.writeText(number);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleInlineStatusChange = async (
    lead: SafeChatbotLead,
    newStatus: ChatbotLeadStatus
  ) => {
    if (lead.status === newStatus || updatingStatusId) return;

    setUpdatingStatusId(lead.id);
    const res = await updateChatbotLead(lead.id, { status: newStatus });
    setUpdatingStatusId(null);

    if (res.success && res.data?.lead) {
      setItems((prev) =>
        prev.map((item) =>
          item.id === lead.id ? { ...item, ...res.data!.lead } : item
        )
      );
      setFeedback({
        type: "success",
        message: `Status for "${lead.name}" updated to ${CHATBOT_LEAD_STATUS_LABELS[newStatus]}.`,
      });
    } else {
      setFeedback({
        type: "error",
        message: res.message || "Failed to update lead status.",
      });
    }
  };

  const handleResetFilters = () => {
    setSearch("");
    setDebouncedSearch("");
    setStatusFilter("all");
    setIntentFilter("all");
    setSortBy("updatedAt");
    setSortOrderDir("desc");
    setCurrentPage(1);
  };

  const hasActiveFilters = useMemo(
    () =>
      search.trim().length > 0 ||
      statusFilter !== "all" ||
      intentFilter !== "all" ||
      sortBy !== "updatedAt" ||
      sortOrderDir !== "desc",
    [search, statusFilter, intentFilter, sortBy, sortOrderDir]
  );

  const totalAllChats =
    (counts.chat ?? 0) + (counts.callback ?? 0) + (counts.visit ?? 0);
  const totalCount = pagination?.total ?? items.length;
  const totalPages = pagination?.totalPages ?? 1;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5 flex-wrap">
            <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight">
              Chatbot Leads
            </h1>
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold bg-slate-100 text-slate-700 border border-slate-200">
              {totalCount} {totalCount === 1 ? "lead" : "leads"}
            </span>
          </div>
          <p className="text-xs sm:text-sm text-slate-500 font-medium mt-1">
            Website visitors who engaged with Ask Aurus — callback requests,
            visit requests, and chat sessions.
          </p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <Btn
            variant="ghost"
            size="md"
            onClick={() => loadLeads()}
            disabled={isLoading}
          >
            <Icon
              name="refresh"
              size={14}
              className={isLoading ? "animate-spin" : ""}
            />
            <span>Refresh</span>
          </Btn>
        </div>
      </div>

      {/* Summary Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card>
          <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
            All Chat Sessions
          </div>
          <div className="text-2xl font-extrabold text-slate-900 mt-1">
            {totalAllChats}
          </div>
        </Card>
        <Card>
          <div className="text-xs font-semibold text-amber-600 uppercase tracking-wider">
            Callback Requests
          </div>
          <div className="text-2xl font-extrabold text-slate-900 mt-1">
            {counts.callback ?? 0}
          </div>
        </Card>
        <Card>
          <div className="text-xs font-semibold text-emerald-600 uppercase tracking-wider">
            Visit Requests
          </div>
          <div className="text-2xl font-extrabold text-slate-900 mt-1">
            {counts.visit ?? 0}
          </div>
        </Card>
      </div>

      {/* Feedback Toast */}
      {feedback && (
        <div
          className={`p-3.5 rounded-xl text-xs font-semibold flex items-center justify-between gap-3 shadow-sm transition-all duration-300 ${
            feedback.type === "success"
              ? "bg-emerald-50 border border-emerald-200 text-emerald-800"
              : "bg-rose-50 border border-rose-200 text-rose-800"
          }`}
        >
          <div className="flex items-center gap-2.5">
            <span
              className={`w-2 h-2 rounded-full ${
                feedback.type === "success" ? "bg-emerald-500" : "bg-rose-500"
              }`}
            />
            <span>{feedback.message}</span>
          </div>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="text-slate-400 hover:text-slate-600 transition cursor-pointer"
            aria-label="Dismiss notification"
          >
            <Icon name="x" size={13} />
          </button>
        </div>
      )}

      {/* Main Table Card */}
      <Card className="p-0 overflow-hidden">
        {/* Controls Bar */}
        <div className="p-4 sm:p-5 border-b border-slate-100 flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3.5 bg-slate-50/50">
          <div className="relative flex-1 max-w-md">
            <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
              <Icon name="search" size={14} />
            </div>
            <TextInput
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, mobile, city, college, residence, or message…"
              className="pl-9 pr-9"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch("")}
                className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-600 cursor-pointer"
                title="Clear search"
              >
                <Icon name="x" size={13} />
              </button>
            )}
          </div>

          <div className="flex items-center gap-2.5 flex-wrap">
            <select
              value={intentFilter}
              onChange={(e) => {
                setIntentFilter(e.target.value as IntentFilter);
                setCurrentPage(1);
              }}
              className="text-xs font-semibold text-slate-700 bg-white border border-slate-200 rounded-xl px-3 py-2 focus:outline-none focus:ring-2 focus:ring-slate-300 transition cursor-pointer"
              aria-label="Filter by intent"
            >
              <option value="all">All Intents</option>
              <option value="visit">Visit</option>
              <option value="callback">Callback</option>
              <option value="chat">Chat only</option>
            </select>

            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value as StatusFilter);
                setCurrentPage(1);
              }}
              className="text-xs font-semibold text-slate-700 bg-white border border-slate-200 rounded-xl px-3 py-2 focus:outline-none focus:ring-2 focus:ring-slate-300 transition cursor-pointer"
              aria-label="Filter by status"
            >
              <option value="all">All Statuses</option>
              {CHATBOT_LEAD_STATUSES.map((st) => (
                <option key={st} value={st}>
                  {CHATBOT_LEAD_STATUS_LABELS[st]}
                </option>
              ))}
            </select>

            <select
              value={`${sortBy}:${sortOrderDir}`}
              onChange={(e) => {
                const [field, dir] = e.target.value.split(":") as [
                  SortField,
                  "asc" | "desc",
                ];
                setSortBy(field);
                setSortOrderDir(dir);
                setCurrentPage(1);
              }}
              className="text-xs font-semibold text-slate-700 bg-white border border-slate-200 rounded-xl px-3 py-2 focus:outline-none focus:ring-2 focus:ring-slate-300 transition cursor-pointer"
              aria-label="Sort leads"
            >
              <option value="updatedAt:desc">Last Active (Newest)</option>
              <option value="updatedAt:asc">Last Active (Oldest)</option>
              <option value="createdAt:desc">Created (Newest)</option>
              <option value="createdAt:asc">Created (Oldest)</option>
              <option value="name:asc">Name (A–Z)</option>
              <option value="intent:desc">Intent</option>
              <option value="status:asc">Status</option>
            </select>

            {hasActiveFilters && (
              <Btn variant="ghost" size="sm" onClick={handleResetFilters}>
                Reset
              </Btn>
            )}
          </div>
        </div>

        {/* Error State */}
        {error && (
          <div className="p-6 text-center space-y-3 bg-rose-50/40 border-b border-rose-100">
            <p className="text-sm font-semibold text-rose-700">{error}</p>
            <Btn variant="ghost" size="sm" onClick={() => loadLeads()}>
              Try Again
            </Btn>
          </div>
        )}

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-100 bg-slate-50/70 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                <th className="py-3.5 px-4">Visitor</th>
                <th className="py-3.5 px-4">Contact</th>
                <th className="py-3.5 px-4">City / Residence</th>
                <th className="py-3.5 px-4">Intent / College</th>
                <th className="py-3.5 px-4">Last Message</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-4">Activity</th>
                <th className="py-3.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {isLoading && (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-slate-500">
                    Loading chatbot leads…
                  </td>
                </tr>
              )}

              {!isLoading && !error && items.length === 0 && (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-slate-500">
                    {hasActiveFilters
                      ? "No chatbot leads match your current search or filters."
                      : "No chatbot leads recorded yet."}
                  </td>
                </tr>
              )}

              {!isLoading &&
                items.map((lead) => (
                  <tr
                    key={lead.id}
                    className="hover:bg-slate-50/70 transition-colors"
                  >
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-2.5">
                        <span className="w-8 h-8 rounded-full bg-slate-900 text-white flex items-center justify-center font-bold text-xs shrink-0">
                          {(lead.name || "?").charAt(0).toUpperCase()}
                        </span>
                        <div>
                          <Link
                            href={`/admin/chatbot-leads/${lead.id}`}
                            className="font-bold text-slate-900 hover:underline"
                          >
                            {lead.name}
                          </Link>
                          <div className="text-[11px] text-slate-500">
                            {lead.messageCount}{" "}
                            {lead.messageCount === 1 ? "msg" : "msgs"}
                          </div>
                        </div>
                      </div>
                    </td>

                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <div className="flex items-center gap-1.5">
                        <span className="font-semibold text-slate-800">
                          {formatPhone(lead.number)}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleCopyPhone(lead.number, lead.id)}
                          className="text-slate-400 hover:text-slate-700 cursor-pointer"
                          title="Copy number"
                        >
                          <Icon
                            name={copiedId === lead.id ? "check" : "copy"}
                            size={12}
                          />
                        </button>
                      </div>
                      <div className="text-[11px] text-slate-500 mt-0.5 flex items-center gap-1.5">
                        <a
                          href={`tel:+91${lead.number}`}
                          className="hover:text-slate-800 underline"
                        >
                          Call
                        </a>
                        <span>·</span>
                        <a
                          href={`https://wa.me/91${lead.number}`}
                          target="_blank"
                          rel="noreferrer"
                          className="hover:text-emerald-700 underline"
                        >
                          WhatsApp
                        </a>
                      </div>
                    </td>

                    <td className="py-3.5 px-4">
                      <div className="font-semibold text-slate-800">
                        {lead.city || "—"}
                      </div>
                      {lead.residence && (
                        <div className="text-[11px] text-slate-500 truncate max-w-[180px]">
                          {lead.residence}
                        </div>
                      )}
                    </td>

                    <td className="py-3.5 px-4">
                      <Chip tone={INTENT_TONE[lead.intent]}>
                        {CHATBOT_LEAD_INTENT_LABELS[lead.intent]}
                      </Chip>
                      {(lead.collegeName || lead.moveIn) && (
                        <div className="text-[11px] text-slate-500 mt-1 truncate max-w-[180px]">
                          {[lead.collegeName, lead.moveIn]
                            .filter(Boolean)
                            .join(" · ")}
                        </div>
                      )}
                    </td>

                    <td className="py-3.5 px-4 max-w-[220px]">
                      {lead.lastMessage ? (
                        <p className="text-slate-700 line-clamp-2">
                          {lead.lastMessage}
                        </p>
                      ) : (
                        <span className="text-slate-400 italic">No message</span>
                      )}
                    </td>

                    <td className="py-3.5 px-4">
                      <select
                        value={lead.status}
                        disabled={updatingStatusId === lead.id}
                        onChange={(e) =>
                          handleInlineStatusChange(
                            lead,
                            e.target.value as ChatbotLeadStatus
                          )
                        }
                        className={`text-[11px] font-bold rounded-lg px-2.5 py-1.5 border cursor-pointer focus:outline-none focus:ring-2 focus:ring-slate-300 disabled:opacity-50 ${
                          STATUS_SELECT_STYLE[lead.status]
                        }`}
                        aria-label={`Status for ${lead.name}`}
                      >
                        {CHATBOT_LEAD_STATUSES.map((st) => (
                          <option key={st} value={st}>
                            {CHATBOT_LEAD_STATUS_LABELS[st]}
                          </option>
                        ))}
                      </select>
                    </td>

                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <div className="text-slate-800 font-medium">
                        {formatDateTime(lead.updatedAt)}
                      </div>
                      <div className="text-[11px] text-slate-400">
                        Created {formatDate(lead.createdAt)}
                      </div>
                    </td>

                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <Link
                          href={`/admin/chatbot-leads/${lead.id}`}
                          className="p-2 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition"
                          title="View transcript & details"
                        >
                          <Icon name="eye" size={14} />
                        </Link>
                        <button
                          type="button"
                          onClick={() => setDeletingLead(lead)}
                          className="p-2 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition cursor-pointer"
                          title="Delete lead"
                        >
                          <Icon name="trash" size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="px-4 sm:px-5 py-3.5 border-t border-slate-100 bg-slate-50/50 flex items-center justify-between gap-3 text-xs">
            <span className="text-slate-500 font-medium">
              Page {currentPage} of {totalPages} ({totalCount} total)
            </span>
            <div className="flex items-center gap-2">
              <Btn
                variant="ghost"
                size="sm"
                disabled={!pagination?.hasPrevPage || isLoading}
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              >
                Prev
              </Btn>
              <Btn
                variant="ghost"
                size="sm"
                disabled={!pagination?.hasNextPage || isLoading}
                onClick={() => setCurrentPage((p) => p + 1)}
              >
                Next
              </Btn>
            </div>
          </div>
        )}
      </Card>

      {/* Delete Confirmation Modal */}
      <DeleteChatbotLead
        open={Boolean(deletingLead)}
        lead={deletingLead}
        onClose={() => setDeletingLead(null)}
        onSuccess={() => {
          setFeedback({
            type: "success",
            message: "Chatbot lead deleted successfully.",
          });
          loadLeads();
        }}
      />
    </div>
  );
}
