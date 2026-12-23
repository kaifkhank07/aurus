import { NextRequest, NextResponse } from "next/server";
import { ZodError } from "zod";
import connectToDatabase from "@/lib/mongodb";
import {
  ChatbotLead,
  IChatbotLeadDocument,
  IChatbotRequestItem,
  IChatbotTranscriptMessage,
} from "@/models/chatbot-lead.model";
import { authenticateAdmin } from "@/middleware/admin-auth";
import {
  apiSuccess,
  apiError,
  formatZodErrors,
  formatZodErrorMessage,
  AppError,
  isNextBailoutError,
} from "@/lib/api-response";
import {
  createChatbotLeadEventSchema,
  chatbotLeadQuerySchema,
  updateChatbotLeadSchema,
  objectIdSchema,
} from "@/validations/chatbot-lead.validation";
import {
  ChatbotLeadIntent,
  ChatbotLeadIntentCounts,
  ChatbotRequestType,
  PaginatedChatbotLeadsResult,
  SafeChatbotLead,
} from "@/types/chatbot-lead.types";
import { createLogger } from "@/lib/logger";
import { sendChatbotLeadToTeleCRM } from "@/services/telecrm.service";

const logger = createLogger("ChatbotLeadController");

const REQUEST_EVENTS: readonly ChatbotRequestType[] = [
  "callback",
  "callback_details",
  "visit",
];

const MAX_TRANSCRIPT_MESSAGES = 200;
const REQUEST_DEDUP_WINDOW_MS = 10 * 1000; // 10s window to suppress accidental network retries
const MAX_CAS_RETRIES = 5;

// Simple in-memory per-IP rate limiter (60 events per 10 minutes).
// Assumes the reverse proxy (e.g. Nginx) sets/sanitizes x-forwarded-for / x-real-ip.
// Limitation: In multi-instance PM2 cluster mode, each Node.js worker maintains its own Map.
const RATE_LIMIT_WINDOW_MS = 10 * 60 * 1000;
const RATE_LIMIT_MAX_REQUESTS = 60;
const ipHits = new Map<string, number[]>();

function isRateLimited(ip: string): boolean {
  const now = Date.now();
  const windowStart = now - RATE_LIMIT_WINDOW_MS;

  // Opportunistically prune stale IPs if the map grows large
  if (ipHits.size > 1000) {
    for (const [key, timestamps] of ipHits.entries()) {
      const recent = timestamps.filter((t) => t > windowStart);
      if (recent.length === 0) {
        ipHits.delete(key);
      } else {
        ipHits.set(key, recent);
      }
    }
  }

  const recentHits = (ipHits.get(ip) || []).filter((t) => t > windowStart);
  recentHits.push(now);
  ipHits.set(ip, recentHits);

  return recentHits.length > RATE_LIMIT_MAX_REQUESTS;
}

function getClientIp(request: NextRequest): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  return request.headers.get("x-real-ip")?.trim() || "local";
}

function toIsoString(value: Date | string | undefined | null): string {
  if (!value) return new Date().toISOString();
  const d = value instanceof Date ? value : new Date(value);
  return isNaN(d.getTime()) ? new Date().toISOString() : d.toISOString();
}

function formatSafeChatbotLead(
  doc: IChatbotLeadDocument | (Record<string, unknown> & { _id: unknown }),
  includeTranscript = false
): SafeChatbotLead {
  const raw = doc as unknown as {
    _id: { toString(): string };
    sessionId: string;
    name: string;
    number: string;
    city?: string;
    collegeName?: string;
    residence?: string;
    moveIn?: string;
    intent?: ChatbotLeadIntent;
    requests?: IChatbotRequestItem[];
    transcript?: IChatbotTranscriptMessage[];
    lastMessage?: string;
    messageCount?: number;
    page?: string;
    status?: SafeChatbotLead["status"];
    notes?: string;
    createdAt?: Date | string;
    updatedAt?: Date | string;
  };

  const base: SafeChatbotLead = {
    id: raw._id.toString(),
    sessionId: raw.sessionId,
    name: raw.name,
    number: raw.number,
    city: raw.city ?? null,
    collegeName: raw.collegeName ?? null,
    residence: raw.residence ?? null,
    moveIn: raw.moveIn ?? null,
    intent: raw.intent || "chat",
    requests: (raw.requests || []).map((req) => ({
      type: req.type,
      residence: req.residence ?? null,
      collegeName: req.collegeName ?? null,
      moveIn: req.moveIn ?? null,
      at: toIsoString(req.at),
    })),
    lastMessage: raw.lastMessage ?? null,
    messageCount: raw.messageCount ?? 0,
    page: raw.page ?? null,
    status: raw.status || "new",
    notes: raw.notes ?? null,
    createdAt: toIsoString(raw.createdAt),
    updatedAt: toIsoString(raw.updatedAt),
  };

  if (includeTranscript) {
    base.transcript = (raw.transcript || []).map((msg) => ({
      from: msg.from,
      text: msg.text || "",
      typed: Boolean(msg.typed),
      at: toIsoString(msg.at),
    }));
  }

  return base;
}

function parseValidDate(value: Date | string | number | undefined | null, fallbackMs: number): Date {
  if (value instanceof Date && !isNaN(value.getTime())) {
    return value;
  }
  if (typeof value === "string" || typeof value === "number") {
    const parsed = new Date(value);
    if (!isNaN(parsed.getTime())) {
      return parsed;
    }
  }
  return new Date(fallbackMs);
}

/**
 * Merges existing and incoming transcript arrays while preserving chronological
 * ordering by timestamp, preventing duplicate entries, and capping to the latest 200 messages.
 */
function mergeTranscript(
  existing: IChatbotTranscriptMessage[],
  incoming: IChatbotTranscriptMessage[]
): IChatbotTranscriptMessage[] {
  const fallbackMs = Date.now();
  const merged: IChatbotTranscriptMessage[] = [];
  const seen = new Set<string>();

  const addMessage = (msg: IChatbotTranscriptMessage, index: number) => {
    const validDate = parseValidDate(msg.at, fallbackMs + index);
    const timeMs = validDate.getTime();
    const text = typeof msg.text === "string" ? msg.text : "";
    const typed = Boolean(msg.typed);
    const key = `${msg.from}|${typed ? 1 : 0}|${text}|${timeMs}`;

    if (!seen.has(key)) {
      seen.add(key);
      merged.push({
        from: msg.from,
        text,
        typed,
        at: validDate,
      });
    }
  };

  existing.forEach((msg, idx) => addMessage(msg, idx));
  incoming.forEach((msg, idx) => addMessage(msg, existing.length + idx));

  merged.sort((a, b) => a.at.getTime() - b.at.getTime());

  return merged.slice(-MAX_TRANSCRIPT_MESSAGES);
}

async function resolveIdParam(
  paramsPromise: Promise<{ id: string }> | { id: string }
): Promise<string> {
  const resolved = await paramsPromise;
  const validated = objectIdSchema.safeParse(resolved.id);
  if (!validated.success) {
    throw new AppError("Invalid Chatbot Lead ID format.", 400);
  }
  return validated.data;
}

function handleError(
  error: unknown,
  operation = "general",
  exposeDetails = true
): NextResponse {
  if (isNextBailoutError(error)) {
    throw error;
  }

  if (error instanceof AppError) {
    if (error.statusCode >= 500) {
      logger.error(error.message, error, { operation, statusCode: error.statusCode });
    } else {
      logger.warn(error.message, {
        operation,
        statusCode: error.statusCode,
        errors: error.errors,
      });
    }
    return apiError(error.message, error.statusCode, exposeDetails ? error.errors : undefined);
  }

  if (error instanceof ZodError) {
    const formattedErrors = formatZodErrors(error);
    const message = formatZodErrorMessage(error);
    logger.warn("Validation failed", {
      operation,
      statusCode: 400,
      errors: formattedErrors,
    });
    return apiError(message, 400, exposeDetails ? formattedErrors : undefined);
  }

  logger.error("Unhandled server error", error, { operation, statusCode: 500 });
  return apiError("Internal server error", 500);
}

/**
 * POST /api/chatbot-leads
 * Public endpoint — receives widget session events, callback/visit requests, and transcripts.
 */
export async function createPublic(request: NextRequest): Promise<NextResponse> {
  const operation = "createPublic";
  try {
    const ip = getClientIp(request);
    if (isRateLimited(ip)) {
      logger.warn("Rate limit exceeded on public chatbot-leads endpoint", { operation, ip });
      return apiError("Too many requests. Please try again later.", 429);
    }

    const body = await request.json().catch(() => null);
    if (!body || typeof body !== "object") {
      throw new AppError("Invalid JSON request body.", 400);
    }

    // Honeypot bot check — return success silently without writing to DB
    const rawBody = body as Record<string, unknown>;
    if (typeof rawBody.website === "string" && rawBody.website.trim().length > 0) {
      return apiSuccess({ ignored: true }, "Success");
    }

    const validated = createChatbotLeadEventSchema.parse(body);

    await connectToDatabase();

    // 1. Atomic upsert for visitor fields (preserving existing non-empty values)
    const setFields: Record<string, unknown> = {
      name: validated.name,
      number: validated.number,
    };
    if (validated.city) setFields.city = validated.city;
    if (validated.collegeName) setFields.collegeName = validated.collegeName;
    if (validated.residence) setFields.residence = validated.residence;
    if (validated.moveIn) setFields.moveIn = validated.moveIn;
    if (validated.page) setFields.page = validated.page;

    const upsertOptions = {
      upsert: true,
      new: true,
      setDefaultsOnInsert: true,
    };

    const upsertUpdate = {
      $set: setFields,
      $setOnInsert: {
        sessionId: validated.sessionId,
        intent: "chat" as ChatbotLeadIntent,
        status: "new" as SafeChatbotLead["status"],
      },
    };

    let leadDoc: IChatbotLeadDocument | null = null;
    try {
      leadDoc = await ChatbotLead.findOneAndUpdate(
        { sessionId: validated.sessionId },
        upsertUpdate,
        upsertOptions
      );
    } catch (upsertErr: unknown) {
      // Handle rare concurrent initial insert race on unique sessionId
      const mongoErr = upsertErr as { code?: number };
      if (mongoErr?.code === 11000) {
        leadDoc = await ChatbotLead.findOneAndUpdate(
          { sessionId: validated.sessionId },
          { $set: setFields },
          { new: true }
        );
      } else {
        throw upsertErr;
      }
    }

    if (!leadDoc) {
      throw new AppError("Unable to save chatbot lead.", 500);
    }

    // 2. Atomic callback/visit request append (with 10s retry deduplication) + forward-only intent & reopen
    let shouldSyncTeleCrm = validated.event === "enquiry";

    if ((REQUEST_EVENTS as readonly string[]).includes(validated.event)) {
      const reqType = validated.event as ChatbotRequestType;
      const now = new Date();
      const dedupCutoff = new Date(now.getTime() - REQUEST_DEDUP_WINDOW_MS);

      const reqUpdateResult = await ChatbotLead.updateOne(
        {
          _id: leadDoc._id,
          requests: {
            $not: {
              $elemMatch: {
                type: reqType,
                residence: validated.residence ?? null,
                collegeName: validated.collegeName ?? null,
                moveIn: validated.moveIn ?? null,
                at: { $gte: dedupCutoff },
              },
            },
          },
        },
        {
          $push: {
            requests: {
              type: reqType,
              residence: validated.residence,
              collegeName: validated.collegeName,
              moveIn: validated.moveIn,
              at: now,
            },
          },
        }
      );

      shouldSyncTeleCrm = reqUpdateResult.modifiedCount > 0;

      if (reqType === "visit") {
        await ChatbotLead.updateOne(
          { _id: leadDoc._id, intent: { $ne: "visit" } },
          { $set: { intent: "visit" } }
        );
      } else {
        // Only upgrade chat -> callback; never downgrade visit -> callback
        await ChatbotLead.updateOne(
          { _id: leadDoc._id, intent: "chat" },
          { $set: { intent: "callback" } }
        );
      }

      // Reopen closed lead when a new callback or visit request arrives
      await ChatbotLead.updateOne(
        { _id: leadDoc._id, status: "closed" },
        { $set: { status: "new" } }
      );
    }

    // 3. Optimistic concurrency (CAS) loop for transcript merge so concurrent events never drop messages
    if (validated.transcript.length > 0) {
      let transcriptSaved = false;

      for (let attempt = 0; attempt < MAX_CAS_RETRIES; attempt++) {
        const current = await ChatbotLead.findById(leadDoc._id)
          .select("transcript __v")
          .lean();
        if (!current) {
          throw new AppError("Chatbot lead was removed during transcript update.", 404);
        }

        const merged = mergeTranscript(
          current.transcript || [],
          validated.transcript
        );

        const reversed = [...merged].reverse();
        const lastVisitorMessage =
          reversed.find((m) => m.from === "visitor" && m.typed) ||
          reversed.find((m) => m.from === "visitor");

        // Limitation: transcript is capped at 200 messages; once a session exceeds 200 messages,
        // messageCount reflects visitor messages in the retained 200-message window rather than lifetime total.
        const transcriptUpdate: Record<string, unknown> = {
          transcript: merged,
          messageCount: merged.filter((m) => m.from === "visitor").length,
        };
        if (lastVisitorMessage?.text) {
          transcriptUpdate.lastMessage = lastVisitorMessage.text.slice(0, 300);
        }

        const casUpdated = await ChatbotLead.findOneAndUpdate(
          { _id: leadDoc._id, __v: current.__v ?? 0 },
          { $set: transcriptUpdate, $inc: { __v: 1 } },
          { new: true }
        );

        if (casUpdated) {
          transcriptSaved = true;
          break;
        }
      }

      if (!transcriptSaved) {
        throw new AppError(
          "Concurrent update conflict while saving chat transcript. Please retry.",
          409
        );
      }
    }

    if (shouldSyncTeleCrm) {
      try {
        const latestLead = await ChatbotLead.findById(leadDoc._id)
          .select("-transcript")
          .lean();

        if (latestLead) {
          await sendChatbotLeadToTeleCRM({
            name: latestLead.name,
            number: latestLead.number,
            city: latestLead.city,
            collegeName: latestLead.collegeName,
            residence: latestLead.residence,
            moveIn: latestLead.moveIn,
            intent: latestLead.intent || "chat",
            event: validated.event,
            lastMessage: latestLead.lastMessage,
            page: latestLead.page,
            status: latestLead.status || "new",
            source: "Website Chatbot",
          });
        }
      } catch (crmError) {
        logger.error("Non-fatal error forwarding chatbot lead to TeleCRM", crmError, {
          operation,
          leadId: leadDoc._id.toString(),
          event: validated.event,
        });
      }
    }

    return apiSuccess(
      { id: leadDoc._id.toString() },
      "Chatbot lead saved successfully."
    );
  } catch (error) {
    return handleError(error, operation, false);
  }
}

/**
 * GET /api/admin/chatbot-leads
 * Admin endpoint — paginated chatbot leads with search, status/intent filters, sorting, and intent counts.
 */
export async function list(request: NextRequest): Promise<NextResponse> {
  const operation = "list";
  try {
    await authenticateAdmin(request);

    const { searchParams } = new URL(request.url);
    const rawQuery: Record<string, string> = {};
    searchParams.forEach((val, key) => {
      rawQuery[key] = val;
    });

    const validatedQuery = chatbotLeadQuerySchema.parse(rawQuery);
    const { page, limit, status, intent, search, sortBy, sortOrderDir } =
      validatedQuery;

    await connectToDatabase();

    const filter: Record<string, unknown> = {};
    if (status && status !== "all") {
      filter.status = status;
    }
    if (intent && intent !== "all") {
      filter.intent = intent;
    }
    if (search) {
      const escaped = search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const searchRegex = new RegExp(escaped, "i");
      filter.$or = [
        { name: searchRegex },
        { number: searchRegex },
        { sessionId: searchRegex },
        { city: searchRegex },
        { collegeName: searchRegex },
        { residence: searchRegex },
        { lastMessage: searchRegex },
      ];
    }

    const sortOptions: Record<string, 1 | -1> = {
      [sortBy || "updatedAt"]: sortOrderDir === "asc" ? 1 : -1,
    };

    const skip = (page - 1) * limit;

    const [total, docs, countsAgg] = await Promise.all([
      ChatbotLead.countDocuments(filter),
      ChatbotLead.find(filter)
        .select("-transcript")
        .sort(sortOptions)
        .skip(skip)
        .limit(limit)
        .lean(),
      ChatbotLead.aggregate<{ _id: ChatbotLeadIntent; count: number }>([
        { $group: { _id: "$intent", count: { $sum: 1 } } },
      ]),
    ]);

    const totalPages = Math.ceil(total / limit) || 1;
    const counts: ChatbotLeadIntentCounts = {};
    for (const row of countsAgg) {
      if (row._id) {
        counts[row._id] = row.count;
      }
    }

    const result: PaginatedChatbotLeadsResult = {
      items: docs.map((doc) => formatSafeChatbotLead(doc, false)),
      pagination: {
        total,
        page,
        limit,
        totalPages,
        hasNextPage: page < totalPages,
        hasPrevPage: page > 1,
      },
      counts,
    };

    return apiSuccess(result, "Chatbot leads retrieved successfully.");
  } catch (error) {
    return handleError(error, operation);
  }
}

/**
 * GET /api/admin/chatbot-leads/[id]
 * Admin endpoint — retrieve a single chatbot lead including full conversation transcript.
 */
export async function getById(
  request: NextRequest,
  context: { params: Promise<{ id: string }> | { id: string } }
): Promise<NextResponse> {
  const operation = "getById";
  try {
    await authenticateAdmin(request);
    const id = await resolveIdParam(context.params);

    await connectToDatabase();
    const doc = await ChatbotLead.findById(id).lean();
    if (!doc) {
      throw new AppError("Chatbot lead not found.", 404);
    }

    return apiSuccess(
      { lead: formatSafeChatbotLead(doc, true) },
      "Chatbot lead retrieved successfully."
    );
  } catch (error) {
    return handleError(error, operation);
  }
}

/**
 * PATCH /api/admin/chatbot-leads/[id]
 * Admin endpoint — update status and/or notes for a chatbot lead.
 */
export async function updateById(
  request: NextRequest,
  context: { params: Promise<{ id: string }> | { id: string } }
): Promise<NextResponse> {
  const operation = "updateById";
  try {
    await authenticateAdmin(request);
    const id = await resolveIdParam(context.params);

    const body = await request.json().catch(() => null);
    if (!body) {
      throw new AppError("Request body is required.", 400);
    }

    const validated = updateChatbotLeadSchema.parse(body);

    await connectToDatabase();
    const updated = await ChatbotLead.findByIdAndUpdate(
      id,
      { $set: validated },
      { new: true, runValidators: true }
    )
      .select("-transcript")
      .lean();

    if (!updated) {
      throw new AppError("Chatbot lead not found.", 404);
    }

    return apiSuccess(
      { lead: formatSafeChatbotLead(updated, false) },
      "Chatbot lead updated successfully."
    );
  } catch (error) {
    return handleError(error, operation);
  }
}

/**
 * DELETE /api/admin/chatbot-leads/[id]
 * Admin endpoint — delete a chatbot lead by ID.
 */
export async function deleteById(
  request: NextRequest,
  context: { params: Promise<{ id: string }> | { id: string } }
): Promise<NextResponse> {
  const operation = "deleteById";
  try {
    await authenticateAdmin(request);
    const id = await resolveIdParam(context.params);

    await connectToDatabase();
    const deleted = await ChatbotLead.findByIdAndDelete(id).lean();
    if (!deleted) {
      throw new AppError("Chatbot lead not found.", 404);
    }

    return apiSuccess(null, "Chatbot lead deleted successfully.");
  } catch (error) {
    return handleError(error, operation);
  }
}
