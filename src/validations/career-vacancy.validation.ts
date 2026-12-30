import { z } from "zod";
import { objectIdSchema } from "./admin.validation";
import {
  CAREER_EMPLOYMENT_TYPES,
  CAREER_PREFERENCES,
  CAREER_SALARY_FREQUENCIES,
  CAREER_TEAM_OPTIONS,
} from "@/types/career-vacancy.types";

export { objectIdSchema };

const nonEmptyLineArray = z
  .array(z.string().trim().min(1, "Item cannot be empty.").max(300))
  .min(1, { message: "At least one item is required." });

export const careerSalarySchema = z
  .object({
    min: z
      .number()
      .min(0, { message: "Minimum salary cannot be negative." })
      .nullable()
      .optional()
      .default(null),
    max: z
      .number()
      .min(0, { message: "Maximum salary cannot be negative." })
      .nullable()
      .optional()
      .default(null),
    description: z
      .string()
      .trim()
      .max(100, { message: "Salary description cannot exceed 100 characters." })
      .optional()
      .default(""),
    frequency: z.enum(CAREER_SALARY_FREQUENCIES).default("month"),
  })
  .strict()
  .refine(
    (s) =>
      s.min == null ||
      s.max == null ||
      s.max >= s.min,
    { message: "Maximum salary must be greater than or equal to minimum salary." }
  );

export const createCareerVacancySchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(2, { message: "Vacancy title is required." })
      .max(150, { message: "Title cannot exceed 150 characters." }),
    slug: z
      .string()
      .trim()
      .max(180, { message: "Slug cannot exceed 180 characters." })
      .optional(),
    team: z.enum(CAREER_TEAM_OPTIONS, {
      message: "Please select a valid team.",
    }),
    location: z
      .string()
      .trim()
      .min(2, { message: "Location is required." })
      .max(100, { message: "Location cannot exceed 100 characters." }),
    type: z.enum(CAREER_EMPLOYMENT_TYPES, {
      message: "Please select a valid employment type.",
    }),
    salary: careerSalarySchema,
    experience: z
      .string()
      .trim()
      .min(2, { message: "Experience is required." })
      .max(120, { message: "Experience cannot exceed 120 characters." }),
    preference: z.enum(CAREER_PREFERENCES).optional().default("all"),
    summary: z
      .string()
      .trim()
      .min(5, { message: "Summary is required." })
      .max(500, { message: "Summary cannot exceed 500 characters." }),
    remit: nonEmptyLineArray,
    lookFor: nonEmptyLineArray,
    isActive: z.boolean().optional().default(true),
  })
  .strict();

export const updateCareerVacancySchema = z
  .object({
    title: z.string().trim().min(2).max(150).optional(),
    slug: z.string().trim().max(180).optional(),
    team: z.enum(CAREER_TEAM_OPTIONS).optional(),
    location: z.string().trim().min(2).max(100).optional(),
    type: z.enum(CAREER_EMPLOYMENT_TYPES).optional(),
    salary: careerSalarySchema.optional(),
    experience: z.string().trim().min(2).max(120).optional(),
    preference: z.enum(CAREER_PREFERENCES).optional(),
    summary: z.string().trim().min(5).max(500).optional(),
    remit: nonEmptyLineArray.optional(),
    lookFor: nonEmptyLineArray.optional(),
    isActive: z.boolean().optional(),
  })
  .strict()
  .refine((data) => Object.values(data).some((val) => val !== undefined), {
    message: "At least one field must be provided for update.",
  });

export const careerVacancyQuerySchema = z.object({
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
  search: z.string().trim().max(80).optional(),
  team: z.string().trim().optional(),
  location: z.string().trim().optional(),
  isActive: z.enum(["true", "false", "all"]).optional().default("all"),
  sortBy: z
    .enum(["createdAt", "updatedAt", "title", "team", "location"])
    .optional()
    .default("createdAt"),
  sortOrderDir: z.enum(["asc", "desc"]).optional().default("asc"),
});
