"use client";

import React, { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  fetchChatbotLeadById,
  updateChatbotLead,
} from "@/lib/chatbot-leads-api";
import { Card, CardHead, Chip, Btn, Tone } from "@/components/admin/ui/AdminUI";
import Icon from "@/components/admin/ui/AdminIcons";
import DeleteChatbotLead from "./DeleteChatbotLead";
import {
  CHATBOT_LEAD_INTENT_LABELS,
  CHATBOT_LEAD_STATUSES,
  CHATBOT_LEAD_STATUS_LABELS,
  ChatbotLeadIntent,
  ChatbotLeadStatus,
  ChatbotRequestType,
  SafeChatbotLead,
} from "@/types/chatbot-lead.types";

const INTENT_TONE: Record<ChatbotLeadIntent, Tone> = {
  visit: "mint",
  callback: "amber",
  chat: "slate",
};

const STATUS_TONE: Record<ChatbotLeadStatus, Tone> = {
  new: "amber",
  contacted: "sea",
  visit_scheduled: "ember",
  converted: "mint",
  closed: "slate",
};

const REQUEST_TYPE_LABEL: Record<ChatbotRequestType, string> = {
  callback: "Callback Request",
  callback_details: "Callback Details Added",
  visit: "Visit Request",
};

function formatDateTime(iso?: string | null): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (isNaN(d.getTime())) return "—";
  return d.toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

function formatPhone(num: string): string {
  return num.length === 10 ? `${num.slice(0, 5)} ${num.slice(5)}` : num;
}

export default function ChatbotLeadDetailView({ leadId }: { leadId: string }) {
  const router = useRouter();

  const [lead, setLead] = useState<SafeChatbotLead | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Editable status & notes
  const [status, setStatus] = useState<ChatbotLeadStatus>("new");
  const [notes, setNotes] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  const loadLead = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    const res = await fetchChatbotLeadById(leadId);
    if (res.success && res.data?.lead) {
      const loaded = res.data.lead;
      setLead(loaded);
      setStatus(loaded.status);
      setNotes(loaded.notes ?? "");
    } else {
      setError(res.message || "Failed to load chatbot lead.");
    }
    setIsLoading(false);
  }, [leadId]);

  useEffect(() => {
    let active = true;
    fetchChatbotLeadById(leadId).then((res) => {
      if (!active) return;
      if (res.success && res.data?.lead) {
        const loaded = res.data.lead;
        setLead(loaded);
        setStatus(loaded.status);
        setNotes(loaded.notes ?? "");
        setError(null);
      } else {
        setError(res.message || "Failed to load chatbot lead.");
      }
      setIsLoading(false);
    });
    return () => {
      active = false;
    };
  }, [leadId]);

  useEffect(() => {
    if (!feedback) return;
    const timer = setTimeout(() => setFeedback(null), 4000);
    return () => clearTimeout(timer);
  }, [feedback]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!lead || isSaving) return;

    setIsSaving(true);
    const res = await updateChatbotLead(lead.id, { status, notes });
    setIsSaving(false);

    if (res.success && res.data?.lead) {
      setLead((prev) => (prev ? { ...prev, ...res.data!.lead } : res.data!.lead));
      setFeedback({
        type: "success",
        message: "Lead status and notes saved.",
      });
    } else {
      setFeedback({
        type: "error",
        message: res.message || "Failed to save changes.",
      });
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Link
          href="/admin/chatbot-leads"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-900"
        >
          <Icon name="chevLeft" size={14} />
          <span>Back to Chatbot Leads</span>
        </Link>
        <Card className="py-16 text-center text-sm text-slate-500">
          Loading chatbot lead details…
        </Card>
      </div>
    );
  }

  if (error || !lead) {
    return (
      <div className="space-y-4">
        <Link
          href="/admin/chatbot-leads"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-900"
        >
          <Icon name="chevLeft" size={14} />
          <span>Back to Chatbot Leads</span>
        </Link>
        <Card className="py-12 text-center space-y-3">
          <p className="text-sm font-semibold text-rose-700">
            {error || "Chatbot lead not found."}
          </p>
          <Btn variant="ghost" size="sm" onClick={loadLead}>
            Retry
          </Btn>
        </Card>
      </div>
    );
  }

  const transcript = lead.transcript ?? [];
  const requests = lead.requests ?? [];

  return (
    <div className="space-y-6">
      {/* Top Breadcrumb & Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1.5">
          <Link
            href="/admin/chatbot-leads"
            className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-slate-900"
          >
            <Icon name="chevLeft" size={13} />
            <span>Back to Chatbot Leads</span>
          </Link>
          <div className="flex items-center gap-2.5 flex-wrap">
            <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight">
              {lead.name}
            </h1>
            <Chip tone={INTENT_TONE[lead.intent]}>
              {CHATBOT_LEAD_INTENT_LABELS[lead.intent]}
            </Chip>
            <Chip tone={STATUS_TONE[lead.status]}>
              {CHATBOT_LEAD_STATUS_LABELS[lead.status]}
            </Chip>
          </div>
          {/* <p className="text-xs text-slate-500 font-mono">
            Session ID: {lead.sessionId}
          </p> */}
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <Btn
            variant="danger"
            size="md"
            onClick={() => setIsDeleteOpen(true)}
          >
            <Icon name="trash" size={14} />
            <span>Delete Lead</span>
          </Btn>
        </div>
      </div>

      {/* Feedback Toast */}
      {feedback && (
        <div
          className={`p-3.5 rounded-xl text-xs font-semibold flex items-center justify-between gap-3 shadow-sm ${feedback.type === "success"
            ? "bg-emerald-50 border border-emerald-200 text-emerald-800"
            : "bg-rose-50 border border-rose-200 text-rose-800"
            }`}
        >
          <span>{feedback.message}</span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="text-slate-400 hover:text-slate-600 cursor-pointer"
          >
            <Icon name="x" size={13} />
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left/Main: Chronological Chat Transcript */}
        <div className="lg:col-span-2 space-y-6">
          <Card>
            <CardHead
              title="Conversation Transcript"
              sub={`Chronological order · ${lead.messageCount} visitor ${lead.messageCount === 1 ? "message" : "messages"
                } in retained window (max 200)`}
            />

            {transcript.length === 0 ? (
              <div className="py-10 text-center text-xs text-slate-400 italic border border-dashed border-slate-200 rounded-xl">
                No transcript messages recorded for this session yet.
              </div>
            ) : (
              <div className="space-y-3 max-h-[600px] overflow-y-auto pr-1">
                {transcript.map((msg, idx) => {
                  const isVisitor = msg.from === "visitor";
                  return (
                    <div
                      key={`${msg.at}-${idx}`}
                      className={`flex flex-col ${isVisitor ? "items-end" : "items-start"
                        }`}
                    >
                      <div
                        className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-xs leading-relaxed whitespace-pre-line ${isVisitor
                          ? "bg-slate-900 text-white rounded-br-sm"
                          : "bg-slate-100 text-slate-800 border border-slate-200/80 rounded-bl-sm"
                          }`}
                      >
                        {msg.text}
                      </div>
                      <div className="flex items-center gap-2 mt-1 text-[10px] text-slate-400 px-1">
                        <span className="font-semibold">
                          {isVisitor ? "Visitor" : "Aurus Bot"}
                        </span>
                        {isVisitor && (
                          <span>· {msg.typed ? "Typed" : "Button tap"}</span>
                        )}
                        <span>· {formatDateTime(msg.at)}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </Card>

          {/* Request History */}
          <Card>
            <CardHead
              title="Request History"
              sub={`${requests.length} ${requests.length === 1 ? "request" : "requests"
                } submitted during this session`}
            />

            {requests.length === 0 ? (
              <p className="text-xs text-slate-400 italic">
                No callback or visit requests submitted in this session.
              </p>
            ) : (
              <div className="space-y-3">
                {requests.map((req, idx) => (
                  <div
                    key={`${req.type}-${req.at}-${idx}`}
                    className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/70 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                  >
                    <div className="space-y-0.5">
                      <div className="text-xs font-bold text-slate-900">
                        {REQUEST_TYPE_LABEL[req.type] || req.type}
                      </div>
                      <div className="text-[11px] text-slate-600">
                        {[
                          req.residence,
                          req.collegeName,
                          req.moveIn && `Move-in: ${req.moveIn}`,
                        ]
                          .filter(Boolean)
                          .join(" · ") || "No additional details provided"}
                      </div>
                    </div>
                    <span className="text-[11px] text-slate-500 whitespace-nowrap">
                      {formatDateTime(req.at)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>

        {/* Right Sidebar: Visitor Info + Status/Notes Form */}
        <div className="space-y-6">
          <Card>
            <CardHead title="Visitor & Lead Details" />
            <dl className="space-y-3 text-xs">
              <div>
                <dt className="text-slate-400 font-semibold">Mobile Number</dt>
                <dd className="font-bold text-slate-900 mt-0.5 flex items-center gap-2">
                  <span>{formatPhone(lead.number)}</span>
                  <a
                    href={`tel:+91${lead.number}`}
                    className="text-sky-600 hover:underline font-semibold"
                  >
                    Call
                  </a>
                  <a
                    href={`https://wa.me/91${lead.number}`}
                    target="_blank"
                    rel="noreferrer"
                    className="text-emerald-600 hover:underline font-semibold"
                  >
                    WhatsApp
                  </a>
                </dd>
              </div>
              <div>
                <dt className="text-slate-400 font-semibold">City</dt>
                <dd className="text-slate-800 font-medium mt-0.5">
                  {lead.city || "—"}
                </dd>
              </div>
              <div>
                <dt className="text-slate-400 font-semibold">College</dt>
                <dd className="text-slate-800 font-medium mt-0.5">
                  {lead.collegeName || "—"}
                </dd>
              </div>
              <div>
                <dt className="text-slate-400 font-semibold">Residence</dt>
                <dd className="text-slate-800 font-medium mt-0.5">
                  {lead.residence || "—"}
                </dd>
              </div>
              <div>
                <dt className="text-slate-400 font-semibold">Move-in</dt>
                <dd className="text-slate-800 font-medium mt-0.5">
                  {lead.moveIn || "—"}
                </dd>
              </div>
              <div>
                <dt className="text-slate-400 font-semibold">Source Page</dt>
                <dd className="text-slate-600 break-all mt-0.5">
                  {lead.page ? (
                    <a
                      href={lead.page}
                      target="_blank"
                      rel="noreferrer"
                      className="text-sky-600 hover:underline"
                    >
                      {lead.page}
                    </a>
                  ) : (
                    "—"
                  )}
                </dd>
              </div>
              <div className="pt-2 border-t border-slate-100 grid grid-cols-2 gap-2">
                <div>
                  <dt className="text-slate-400 font-semibold">Created</dt>
                  <dd className="text-slate-700 mt-0.5">
                    {formatDateTime(lead.createdAt)}
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-400 font-semibold">Last Updated</dt>
                  <dd className="text-slate-700 mt-0.5">
                    {formatDateTime(lead.updatedAt)}
                  </dd>
                </div>
              </div>
            </dl>
          </Card>

          <Card>
            <CardHead title="Manage Status & Notes" />
            <form onSubmit={handleSave} className="space-y-4">
              <div>
                <label
                  htmlFor="lead-status"
                  className="block text-xs font-bold text-slate-700 mb-1.5"
                >
                  Lead Status
                </label>
                <select
                  id="lead-status"
                  value={status}
                  onChange={(e) => setStatus(e.target.value as ChatbotLeadStatus)}
                  className="w-full text-xs font-semibold text-slate-800 bg-white border border-slate-200 rounded-xl px-3 py-2.5 focus:outline-none focus:ring-2 focus:ring-slate-300"
                >
                  {CHATBOT_LEAD_STATUSES.map((st) => (
                    <option key={st} value={st}>
                      {CHATBOT_LEAD_STATUS_LABELS[st]}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="lead-notes"
                  className="block text-xs font-bold text-slate-700 mb-1.5"
                >
                  Admin Notes
                </label>
                <textarea
                  id="lead-notes"
                  rows={5}
                  maxLength={2000}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Add internal follow-up notes, call summary, or visit schedule…"
                  className="w-full text-xs text-slate-800 bg-white border border-slate-200 rounded-xl p-3 focus:outline-none focus:ring-2 focus:ring-slate-300 resize-y"
                />
                <div className="text-[10px] text-slate-400 text-right mt-1">
                  {notes.length}/2000
                </div>
              </div>

              <Btn
                type="submit"
                variant="brand"
                size="md"
                className="w-full justify-center"
                disabled={isSaving}
              >
                {isSaving ? "Saving…" : "Save Changes"}
              </Btn>
            </form>
          </Card>
        </div>
      </div>

      {/* Delete Modal */}
      <DeleteChatbotLead
        open={isDeleteOpen}
        lead={lead}
        onClose={() => setIsDeleteOpen(false)}
        onSuccess={() => {
          router.push("/admin/chatbot-leads");
        }}
      />
    </div>
  );
}
