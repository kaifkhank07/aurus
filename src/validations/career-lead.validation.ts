import { z } from "zod";
import { objectIdSchema } from "./admin.validation";
import { CAREER_LEAD_STATUSES } from "@/types/career-lead.types";

export { objectIdSchema };

export const careerLeadStatusSchema = z.enum(CAREER_LEAD_STATUSES);

export const createCareerLeadSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, { message: "Full name is required." })
    .max(100, { message: "Full name cannot exceed 100 characters." }),
  mobile: z
    .string()
    .trim()
    .regex(/^[0-9+\-\s]{10,16}$/, {
      message: "Enter a valid 10-digit mobile number.",
    }),
  email: z
    .string()
    .trim()
    .toLowerCase()
    .email({ message: "Please provide a valid email address." })
    .max(150, { message: "Email cannot exceed 150 characters." }),
  experience: z.coerce
    .number()
    .min(0, { message: "Years of experience cannot be negative." })
    .max(50, { message: "Years of experience cannot exceed 50." }),
  vacancyId: z
    .string()
    .trim()
    .optional()
    .transform((val) => (val && val.length > 0 ? val : undefined)),
  role: z
    .string()
    .trim()
    .min(2, { message: "Role is required." })
    .max(150, { message: "Role cannot exceed 150 characters." }),
  message: z
    .string()
    .trim()
    .max(1500, { message: "Message cannot exceed 1500 characters." })
    .optional()
    .transform((val) => (val && val.length > 0 ? val : undefined)),
  website: z.string().optional(), // Honeypot
});

export const adminCreateCareerLeadSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, { message: "Full name is required." })
    .max(100, { message: "Full name cannot exceed 100 characters." }),
  mobile: z
    .string()
    .trim()
    .regex(/^[0-9+\-\s]{10,16}$/, {
      message: "Enter a valid 10-digit mobile number.",
    }),
  email: z
    .string()
    .trim()
    .toLowerCase()
    .email({ message: "Please provide a valid email address." })
    .max(150, { message: "Email cannot exceed 150 characters." }),
  experience: z.coerce
    .number()
    .min(0, { message: "Years of experience cannot be negative." })
    .max(50, { message: "Years of experience cannot exceed 50." }),
  vacancyId: z
    .string()
    .trim()
    .nullable()
    .optional()
    .transform((val) => (val && val.length > 0 ? val : null)),
  role: z
    .string()
    .trim()
    .min(2, { message: "Role is required." })
    .max(150, { message: "Role cannot exceed 150 characters." }),
  message: z
    .string()
    .trim()
    .max(1500, { message: "Message cannot exceed 1500 characters." })
    .nullable()
    .optional()
    .transform((val) => (val && val.length > 0 ? val : null)),
  status: careerLeadStatusSchema.optional().default("new"),
  remarks: z
    .string()
    .trim()
    .max(2000, { message: "Remarks cannot exceed 2000 characters." })
    .nullable()
    .optional()
    .transform((val) => (val && val.length > 0 ? val : null)),
});

export const updateCareerLeadSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, { message: "Full name is required." })
      .max(100, { message: "Full name cannot exceed 100 characters." })
      .optional(),
    mobile: z
      .string()
      .trim()
      .regex(/^[0-9+\-\s]{10,16}$/, {
        message: "Enter a valid 10-digit mobile number.",
      })
      .optional(),
    email: z
      .string()
      .trim()
      .toLowerCase()
      .email({ message: "Please provide a valid email address." })
      .max(150, { message: "Email cannot exceed 150 characters." })
      .optional(),
    experience: z.coerce
      .number()
      .min(0, { message: "Years of experience cannot be negative." })
      .max(50, { message: "Years of experience cannot exceed 50." })
      .optional(),
    vacancyId: z
      .string()
      .trim()
      .nullable()
      .optional()
      .transform((val) =>
        val === undefined ? undefined : val && val.length > 0 ? val : null
      ),
    role: z
      .string()
      .trim()
      .min(2, { message: "Role is required." })
      .max(150, { message: "Role cannot exceed 150 characters." })
      .optional(),
    message: z
      .string()
      .trim()
      .max(1500, { message: "Message cannot exceed 1500 characters." })
      .nullable()
      .optional()
      .transform((val) =>
        val === undefined ? undefined : val && val.length > 0 ? val : null
      ),
    status: careerLeadStatusSchema.optional(),
    remarks: z
      .string()
      .trim()
      .max(2000, { message: "Remarks cannot exceed 2000 characters." })
      .nullable()
      .optional()
      .transform((val) =>
        val === undefined ? undefined : val && val.length > 0 ? val : null
      ),
  })
  .strict();

export const careerLeadQuerySchema = z.object({
  page: z
    .string()
    .optional()
    .transform((val) => (val ? parseInt(val, 10) : 1))
    .pipe(z.number().int().min(1, "Page must be greater than or equal to 1.")),
  limit: z
    .string()
    .optional()
    .transform((val) => (val ? parseInt(val, 10) : 10))
    .pipe(
      z
        .number()
        .int()
        .min(1, "Limit must be at least 1.")
        .max(100, "Limit cannot exceed 100 items per page.")
    ),
  status: z
    .enum(["all", ...CAREER_LEAD_STATUSES])
    .optional()
    .default("all"),
  vacancyId: z.string().trim().optional(),
  search: z.string().trim().max(80).optional(),
  sortBy: z
    .enum(["createdAt", "updatedAt", "name", "status", "experience"])
    .optional()
    .default("createdAt"),
  sortOrderDir: z.enum(["asc", "desc"]).optional().default("desc"),
});
