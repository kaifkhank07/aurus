import { NextRequest, NextResponse } from "next/server";
import { ZodError } from "zod";
import connectToDatabase from "@/lib/mongodb";
import {
  CareerVacancy,
  ICareerVacancyDocument,
} from "@/models/career-vacancy.model";
import { authenticateAdmin } from "@/middleware/admin-auth";
import {
  apiSuccess,
  apiError,
  formatZodErrors,
  formatZodErrorMessage,
  AppError,
  isNextBailoutError,
} from "@/lib/api-response";
import { generateUniqueSlug } from "@/lib/slug";
import {
  createCareerVacancySchema,
  updateCareerVacancySchema,
  careerVacancyQuerySchema,
  objectIdSchema,
} from "@/validations/career-vacancy.validation";
import {
  CAREER_PREFERENCES,
  CareerPreference,
  CareerSalary,
  PaginatedCareerVacanciesResult,
  SafeCareerVacancy,
} from "@/types/career-vacancy.types";
import { createLogger } from "@/lib/logger";

const logger = createLogger("CareerVacancyController");

function normalizePreference(raw: unknown): CareerPreference {
  if (
    typeof raw === "string" &&
    (CAREER_PREFERENCES as readonly string[]).includes(raw)
  ) {
    return raw as CareerPreference;
  }
  if (typeof raw === "string") {
    const lower = raw.toLowerCase();
    if (lower.includes("female") && !lower.includes("male and female")) {
      return "female";
    }
    if (lower.includes("male") && !lower.includes("female")) {
      return "male";
    }
  }
  return "all";
}

function normalizeSalary(raw: unknown): CareerSalary {
  if (raw && typeof raw === "object") {
    const obj = raw as Record<string, unknown>;
    return {
      min: typeof obj.min === "number" ? obj.min : null,
      max: typeof obj.max === "number" ? obj.max : null,
      description:
        typeof obj.description === "string" ? obj.description : "",
      frequency: obj.frequency === "year" ? "year" : "month",
    };
  }
  return {
    min: null,
    max: null,
    description: typeof raw === "string" ? raw : "",
    frequency: "month",
  };
}

export function formatSafeCareerVacancy(
  doc: ICareerVacancyDocument
): SafeCareerVacancy {
  return {
    id: doc._id.toString(),
    title: doc.title,
    slug: doc.slug,
    team: doc.team,
    location: doc.location,
    type: doc.type,
    salary: normalizeSalary(doc.salary),
    experience: doc.experience,
    preference: normalizePreference(doc.preference),
    summary: doc.summary,
    remit: doc.remit || [],
    lookFor: doc.lookFor || [],
    isActive: Boolean(doc.isActive),
    createdAt: doc.createdAt
      ? doc.createdAt.toISOString()
      : new Date().toISOString(),
    updatedAt: doc.updatedAt
      ? doc.updatedAt.toISOString()
      : new Date().toISOString(),
  };
}

async function resolveIdParam(
  paramsPromise: Promise<{ id: string }> | { id: string }
): Promise<string> {
  const resolved = await paramsPromise;
  const validated = objectIdSchema.safeParse(resolved.id);
  if (!validated.success) {
    throw new AppError("Invalid Career Vacancy ID format.", 400);
  }
  return validated.data;
}

function handleError(error: unknown, operation = "general"): NextResponse {
  if (isNextBailoutError(error)) {
    throw error;
  }

  if (error instanceof AppError) {
    if (error.statusCode >= 500) {
      logger.error(error.message, error, {
        operation,
        statusCode: error.statusCode,
      });
    } else {
      logger.warn(error.message, {
        operation,
        statusCode: error.statusCode,
        errors: error.errors,
      });
    }
    return apiError(error.message, error.statusCode, error.errors);
  }

  if (error instanceof ZodError) {
    const formattedErrors = formatZodErrors(error);
    const message = formatZodErrorMessage(error);
    logger.warn("Validation failed", {
      operation,
      statusCode: 400,
      errors: formattedErrors,
    });
    return apiError(message, 400, formattedErrors);
  }

  logger.error("Unhandled server error", error, { operation, statusCode: 500 });
  return apiError("Internal server error", 500);
}

/**
 * GET /api/careers/vacancies
 * Public endpoint — returns all active career vacancies ordered chronologically.
 */
export async function listPublic(request: NextRequest): Promise<NextResponse> {
  const operation = "listPublic";
  try {
    const { searchParams } = new URL(request.url);
    const team = searchParams.get("team")?.trim();
    const location = searchParams.get("location")?.trim();
    const search = searchParams.get("search")?.trim();

    await connectToDatabase();

    const filter: Record<string, unknown> = { isActive: true };
    if (team && team !== "all") {
      const escaped = team.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      filter.team = new RegExp(`^${escaped}$`, "i");
    }
    if (location && location !== "all") {
      const escaped = location.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      filter.location = new RegExp(`^${escaped}$`, "i");
    }
    if (search) {
      const escaped = search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const re = new RegExp(escaped, "i");
      filter.$or = [{ title: re }, { team: re }, { location: re }, { summary: re }];
    }

    const docs = await CareerVacancy.find(filter).sort({ createdAt: 1 }).exec();
    const items = docs.map(formatSafeCareerVacancy);

    return apiSuccess(
      { items, total: items.length },
      "Active career vacancies retrieved successfully."
    );
  } catch (error) {
    return handleError(error, operation);
  }
}

/**
 * GET /api/careers/vacancies/[slug]
 * Public endpoint — returns a single active vacancy by slug.
 */
export async function getPublicBySlug(
  _request: NextRequest,
  context: { params: Promise<{ slug: string }> | { slug: string } }
): Promise<NextResponse> {
  const operation = "getPublicBySlug";
  try {
    const resolved = await context.params;
    const slug = (resolved.slug || "").trim().toLowerCase();
    if (!slug) {
      throw new AppError("Vacancy slug is required.", 400);
    }

    await connectToDatabase();
    const doc = await CareerVacancy.findOne({ slug, isActive: true }).exec();
    if (!doc) {
      throw new AppError("Career vacancy not found.", 404);
    }

    return apiSuccess(
      { vacancy: formatSafeCareerVacancy(doc) },
      "Career vacancy retrieved successfully."
    );
  } catch (error) {
    return handleError(error, operation);
  }
}

/**
 * GET /api/admin/career-vacancies
 * Admin endpoint — paginated list of all vacancies with search and filters.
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

    const validatedQuery = careerVacancyQuerySchema.parse(rawQuery);
    const { page, limit, search, team, location, isActive, sortBy, sortOrderDir } =
      validatedQuery;

    await connectToDatabase();

    const filter: Record<string, unknown> = {};
    if (isActive === "true") filter.isActive = true;
    else if (isActive === "false") filter.isActive = false;

    if (team && team !== "all") {
      const escaped = team.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      filter.team = new RegExp(`^${escaped}$`, "i");
    }

    if (location && location !== "all") {
      const escaped = location.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      filter.location = new RegExp(`^${escaped}$`, "i");
    }

    if (search) {
      const escaped = search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const re = new RegExp(escaped, "i");
      filter.$or = [
        { title: re },
        { team: re },
        { location: re },
        { "salary.description": re },
        { summary: re },
      ];
    }

    const sortOptions: Record<string, 1 | -1> = {
      [sortBy || "createdAt"]: sortOrderDir === "asc" ? 1 : -1,
    };
    const skip = (page - 1) * limit;

    const [total, docs] = await Promise.all([
      CareerVacancy.countDocuments(filter),
      CareerVacancy.find(filter)
        .sort(sortOptions)
        .skip(skip)
        .limit(limit)
        .exec(),
    ]);

    const totalPages = Math.ceil(total / limit) || 1;
    const result: PaginatedCareerVacanciesResult = {
      items: docs.map(formatSafeCareerVacancy),
      pagination: {
        total,
        page,
        limit,
        totalPages,
        hasNextPage: page < totalPages,
        hasPrevPage: page > 1,
      },
    };

    return apiSuccess(result, "Career vacancies retrieved successfully.");
  } catch (error) {
    return handleError(error, operation);
  }
}

/**
 * GET /api/admin/career-vacancies/[id]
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
    const doc = await CareerVacancy.findById(id).exec();
    if (!doc) {
      throw new AppError("Career vacancy not found.", 404);
    }

    return apiSuccess(
      { vacancy: formatSafeCareerVacancy(doc) },
      "Career vacancy retrieved successfully."
    );
  } catch (error) {
    return handleError(error, operation);
  }
}

/**
 * POST /api/admin/career-vacancies
 */
export async function create(request: NextRequest): Promise<NextResponse> {
  const operation = "create";
  try {
    await authenticateAdmin(request);

    const body = await request.json().catch(() => null);
    if (!body) {
      throw new AppError("Request body is required.", 400);
    }

    const validated = createCareerVacancySchema.parse(body);

    await connectToDatabase();
    const slugSource = validated.slug || validated.title;
    const slug = await generateUniqueSlug(CareerVacancy, slugSource);

    const created = await CareerVacancy.create({
      ...validated,
      slug,
    });

    return apiSuccess(
      { vacancy: formatSafeCareerVacancy(created) },
      "Career vacancy created successfully.",
      201
    );
  } catch (error) {
    return handleError(error, operation);
  }
}

/**
 * PATCH /api/admin/career-vacancies/[id]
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

    const validated = updateCareerVacancySchema.parse(body);

    await connectToDatabase();
    const existing = await CareerVacancy.findById(id).exec();
    if (!existing) {
      throw new AppError("Career vacancy not found.", 404);
    }

    if (validated.slug !== undefined && validated.slug !== existing.slug) {
      existing.slug = await generateUniqueSlug(
        CareerVacancy,
        validated.slug || validated.title || existing.title,
        id
      );
    } else if (
      validated.title !== undefined &&
      validated.title !== existing.title &&
      validated.slug === undefined
    ) {
      existing.slug = await generateUniqueSlug(
        CareerVacancy,
        validated.title,
        id
      );
    }

    if (validated.title !== undefined) existing.title = validated.title;
    if (validated.team !== undefined) existing.team = validated.team;
    if (validated.location !== undefined) existing.location = validated.location;
    if (validated.type !== undefined) existing.type = validated.type;
    if (validated.salary !== undefined) existing.salary = validated.salary;
    if (validated.experience !== undefined)
      existing.experience = validated.experience;
    if (validated.preference !== undefined)
      existing.preference = validated.preference;
    if (validated.summary !== undefined) existing.summary = validated.summary;
    if (validated.remit !== undefined) existing.remit = validated.remit;
    if (validated.lookFor !== undefined) existing.lookFor = validated.lookFor;
    if (validated.isActive !== undefined) existing.isActive = validated.isActive;

    await existing.save();

    return apiSuccess(
      { vacancy: formatSafeCareerVacancy(existing) },
      "Career vacancy updated successfully."
    );
  } catch (error) {
    return handleError(error, operation);
  }
}

/**
 * DELETE /api/admin/career-vacancies/[id]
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
    const deleted = await CareerVacancy.findByIdAndDelete(id).exec();
    if (!deleted) {
      throw new AppError("Career vacancy not found.", 404);
    }

    return apiSuccess(null, "Career vacancy deleted successfully.");
  } catch (error) {
    return handleError(error, operation);
  }
}
