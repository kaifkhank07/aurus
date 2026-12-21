import { z } from "zod";
import { objectIdSchema } from "./admin.validation";
import {
  CHATBOT_LEAD_EVENTS,
  CHATBOT_LEAD_INTENTS,
  CHATBOT_LEAD_STATUSES,
  CHATBOT_MESSAGE_SENDERS,
  CHATBOT_REQUEST_TYPES,
} from "@/types/chatbot-lead.types";

export { objectIdSchema };

/**
 * Strips ASCII control characters and trims whitespace, bounded to `maxLen`.
 */
function sanitizeString(value: string, maxLen: number): string {
  return value.replace(/[\u0000-\u001f]+/g, " ").trim().slice(0, maxLen);
}

function optionalBoundedString(maxLen: number) {
  return z
    .string()
    .transform((val) => sanitizeString(val, maxLen))
    .optional()
    .transform((val) => (val && val.length > 0 ? val : undefined));
}

export const chatbotSessionIdSchema = z
  .string()
  .trim()
  .min(1, { message: "sessionId is required." })
  .max(64, { message: "sessionId cannot exceed 64 characters." })
  .regex(/^[A-Za-z0-9_-]+$/, {
    message: "sessionId contains invalid characters.",
  });

export const chatbotPhoneSchema = z
  .union([z.string(), z.number()])
  .transform((val) => String(val).replace(/\D/g, "").slice(-10))
  .refine((digits) => /^[6-9]\d{9}$/.test(digits), {
    message: "Valid 10-digit Indian mobile number is required.",
  });

export const chatbotLeadStatusSchema = z.enum(CHATBOT_LEAD_STATUSES);
export const chatbotLeadIntentSchema = z.enum(CHATBOT_LEAD_INTENTS);
export const chatbotLeadEventSchema = z
  .string()
  .optional()
  .transform((val) =>
    val && (CHATBOT_LEAD_EVENTS as readonly string[]).includes(val)
      ? (val as (typeof CHATBOT_LEAD_EVENTS)[number])
      : "enquiry"
  );

export const transcriptMessageSchema = z.object({
  from: z
    .string()
    .optional()
    .transform((val) =>
      val === "visitor"
        ? CHATBOT_MESSAGE_SENDERS[0]
        : CHATBOT_MESSAGE_SENDERS[1]
    ),
  text: z
    .string()
    .optional()
    .default("")
    .transform((val) => sanitizeString(val, 1500)),
  typed: z.boolean().optional().default(false),
  at: z
    .union([z.string(), z.number(), z.date()])
    .optional()
    .transform((val) => {
      if (val instanceof Date && !isNaN(val.getTime())) return val;
      if (typeof val === "string" || typeof val === "number") {
        const parsed = new Date(val);
        if (!isNaN(parsed.getTime())) return parsed;
      }
      return new Date();
    }),
});

export const requestItemSchema = z.object({
  type: z.enum(CHATBOT_REQUEST_TYPES),
  residence: optionalBoundedString(120),
  collegeName: optionalBoundedString(120),
  moveIn: optionalBoundedString(40),
  at: z
    .union([z.string(), z.number(), z.date()])
    .optional()
    .transform((val) => {
      if (val instanceof Date && !isNaN(val.getTime())) return val;
      if (typeof val === "string" || typeof val === "number") {
        const parsed = new Date(val);
        if (!isNaN(parsed.getTime())) return parsed;
      }
      return new Date();
    }),
});

export const createChatbotLeadEventSchema = z.object({
  sessionId: chatbotSessionIdSchema,
  event: chatbotLeadEventSchema,
  name: z
    .string()
    .transform((val) => sanitizeString(val, 80))
    .refine((val) => val.length >= 1, {
      message: "Name is required.",
    }),
  number: chatbotPhoneSchema,
  city: optionalBoundedString(40),
  collegeName: optionalBoundedString(120),
  residence: optionalBoundedString(120),
  moveIn: optionalBoundedString(40),
  page: optionalBoundedString(300),
  transcript: z
    .array(transcriptMessageSchema)
    .optional()
    .default([])
    .transform((arr) => arr.slice(-200)),
  website: z.string().optional(), // Honeypot field for bot detection
});

export const chatbotLeadQuerySchema = z.object({
  page: z
    .string()
    .optional()
    .transform((val) => (val ? parseInt(val, 10) : 1))
    .pipe(z.number().int().min(1, "Page must be greater than or equal to 1.")),
  limit: z
    .string()
    .optional()
    .transform((val) => (val ? parseInt(val, 10) : 20))
    .pipe(
      z
        .number()
        .int()
        .min(1, "Limit must be at least 1.")
        .max(100, "Limit cannot exceed 100 items per page.")
    ),
  status: z
    .enum(["all", ...CHATBOT_LEAD_STATUSES])
    .optional()
    .default("all"),
  intent: z
    .enum(["all", ...CHATBOT_LEAD_INTENTS])
    .optional()
    .default("all"),
  search: z
    .string()
    .trim()
    .max(60, "Search query cannot exceed 60 characters.")
    .optional(),
  sortBy: z
    .enum(["updatedAt", "createdAt", "name", "status", "intent"])
    .optional()
    .default("updatedAt"),
  sortOrderDir: z.enum(["asc", "desc"]).optional().default("desc"),
});

export const updateChatbotLeadSchema = z
  .object({
    status: chatbotLeadStatusSchema.optional(),
    notes: z
      .string()
      .transform((val) => sanitizeString(val, 2000))
      .optional(),
  })
  .strict()
  .refine((data) => data.status !== undefined || data.notes !== undefined, {
    message: "At least one field (status or notes) must be provided for update.",
  });
