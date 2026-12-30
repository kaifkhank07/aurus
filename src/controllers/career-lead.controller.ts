import { NextRequest, NextResponse } from "next/server";
import { ZodError } from "zod";
import mongoose from "mongoose";
import connectToDatabase from "@/lib/mongodb";
import { CareerLead, ICareerLeadDocument } from "@/models/career-lead.model";
import { CareerVacancy } from "@/models/career-vacancy.model";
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
  uploadFileToS3,
  deleteFileFromS3,
  getFileUrl,
} from "@/lib/s3";
import {
  adminCreateCareerLeadSchema,
  createCareerLeadSchema,
  updateCareerLeadSchema,
  careerLeadQuerySchema,
  objectIdSchema,
} from "@/validations/career-lead.validation";
import {
  PaginatedCareerLeadsResult,
  SafeCareerLead,
  SafeCareerLeadVacancyRef,
} from "@/types/career-lead.types";
import { createLogger } from "@/lib/logger";

const logger = createLogger("CareerLeadController");

const MAX_CV_BYTES = 4 * 1024 * 1024; // 4 MB

const CV_EXTENSION_MIME_MAP: Record<string, string> = {
  pdf: "application/pdf",
  doc: "application/msword",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
};

function resolveCvMimeType(file: File): string {
  const declared = (file.type || "").toLowerCase();
  if (
    declared === "application/pdf" ||
    declared === "application/msword" ||
    declared ===
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
  ) {
    return declared;
  }
  const ext = file.name.split(".").pop()?.toLowerCase() || "";
  return CV_EXTENSION_MIME_MAP[ext] || declared;
}

export function formatSafeCareerLead(
  doc: ICareerLeadDocument
): SafeCareerLead {
  let vacancyRef: SafeCareerLeadVacancyRef | string | null = null;
  if (doc.vacancy) {
    if (
      typeof doc.vacancy === "object" &&
      "_id" in doc.vacancy &&
      "title" in doc.vacancy
    ) {
      const pop = doc.vacancy as unknown as {
        _id: { toString(): string };
        title: string;
        slug: string;
        team: string;
        location: string;
        isActive: boolean;
      };
      vacancyRef = {
        id: pop._id.toString(),
        title: pop.title,
        slug: pop.slug,
        team: pop.team,
        location: pop.location,
        isActive: Boolean(pop.isActive),
      };
    } else {
      vacancyRef = doc.vacancy.toString();
    }
  }

  return {
    id: doc._id.toString(),
    name: doc.name,
    mobile: doc.mobile,
    email: doc.email,
    experience: doc.experience,
    vacancy: vacancyRef,
    role: doc.role,
    cv: {
      url: doc.cv?.url || "",
      publickey: doc.cv?.publickey || "",
    },
    message: doc.message ?? null,
    status: doc.status || "new",
    remarks: doc.remarks ?? null,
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
    throw new AppError("Invalid Career Lead ID format.", 400);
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
    return apiError(
      error.message,
      error.statusCode,
      exposeDetails ? error.errors : undefined
    );
  }

  if (error instanceof ZodError) {
    const formattedErrors = formatZodErrors(error);
    const message = formatZodErrorMessage(error);
    logger.warn("Validation failed", {
      operation,
      statusCode: 400,
      errors: formattedErrors,
    });
    return apiError(
      message,
      400,
      exposeDetails ? formattedErrors : undefined
    );
  }

  logger.error("Unhandled server error", error, { operation, statusCode: 500 });
  return apiError("Internal server error", 500);
}

/**
 * POST /api/careers/apply
 * Public endpoint — receives multipart/form-data career application + CV upload to S3.
 */
export async function createPublic(request: NextRequest): Promise<NextResponse> {
  const operation = "createPublic";
  let uploadedKey: string | null = null;

  try {
    const formData = await request.formData().catch(() => null);
    if (!formData) {
      throw new AppError("Multipart form data is required.", 400);
    }

    const honeypot = formData.get("website");
    if (typeof honeypot === "string" && honeypot.trim().length > 0) {
      return apiSuccess({ ignored: true }, "Application received.");
    }

    const rawPayload = {
      name: String(formData.get("name") || ""),
      mobile: String(formData.get("mobile") || ""),
      email: String(formData.get("email") || ""),
      experience: formData.get("experience"),
      vacancyId: formData.get("vacancyId")
        ? String(formData.get("vacancyId"))
        : undefined,
      role: String(formData.get("role") || ""),
      message: formData.get("message")
        ? String(formData.get("message"))
        : undefined,
    };

    const validated = createCareerLeadSchema.parse(rawPayload);

    const cvEntry = formData.get("cv");
    if (!cvEntry || !(cvEntry instanceof File) || cvEntry.size === 0) {
      throw new AppError("CV file (PDF or Word) is required.", 400);
    }
    if (cvEntry.size > MAX_CV_BYTES) {
      throw new AppError(
        "Your CV is larger than 4 MB. Please choose a smaller file.",
        413
      );
    }

    await connectToDatabase();

    let resolvedVacancyId: mongoose.Types.ObjectId | null = null;
    let resolvedRole = validated.role;

    if (validated.vacancyId) {
      if (!mongoose.Types.ObjectId.isValid(validated.vacancyId)) {
        throw new AppError("Invalid vacancy reference.", 400);
      }
      const vacancyDoc = await CareerVacancy.findById(validated.vacancyId)
        .select("title isActive")
        .lean();
      if (!vacancyDoc || !vacancyDoc.isActive) {
        throw new AppError(
          "Selected vacancy is no longer active or does not exist.",
          400
        );
      }
      resolvedVacancyId = new mongoose.Types.ObjectId(validated.vacancyId);
      resolvedRole = vacancyDoc.title;
    } else if (
      validated.role.toLowerCase() !== "general application"
    ) {
      const escapedTitle = validated.role.replace(
        /[.*+?^${}()|[\]\\]/g,
        "\\$&"
      );
      const matchedVacancy = await CareerVacancy.findOne({
        title: new RegExp(`^${escapedTitle}$`, "i"),
      })
        .select("title isActive")
        .lean();

      if (matchedVacancy) {
        if (!matchedVacancy.isActive) {
          throw new AppError(
            "Selected vacancy is no longer active.",
            400
          );
        }
        resolvedVacancyId = matchedVacancy._id as mongoose.Types.ObjectId;
        resolvedRole = matchedVacancy.title;
      }
    }

    const arrayBuffer = await cvEntry.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    const mimeType = resolveCvMimeType(cvEntry);

    const uploadResult = await uploadFileToS3({
      buffer,
      originalName: cvEntry.name || "cv.pdf",
      mimeType,
      folder: "careers",
    });
    uploadedKey = uploadResult.file.publickey;

    const lead = await CareerLead.create({
      name: validated.name,
      mobile: validated.mobile,
      email: validated.email,
      experience: validated.experience,
      vacancy: resolvedVacancyId,
      role: resolvedRole,
      cv: uploadResult.file,
      message: validated.message ?? null,
      status: "new",
    });

    return apiSuccess(
      { lead: formatSafeCareerLead(lead) },
      "Thank you. We have received your application.",
      201
    );
  } catch (error) {
    if (uploadedKey) {
      await deleteFileFromS3(uploadedKey).catch(() => {});
    }
    return handleError(error, operation, false);
  }
}

/**
 * POST /api/admin/career-leads
 * Admin endpoint — creates a career lead (accepts JSON or multipart/form-data with optional CV upload).
 */
export async function createAdmin(request: NextRequest): Promise<NextResponse> {
  const operation = "createAdmin";
  let uploadedKey: string | null = null;

  try {
    await authenticateAdmin(request);

    const contentType = (request.headers.get("content-type") || "").toLowerCase();
    let rawPayload: Record<string, unknown> = {};
    let cvEntry: File | null = null;

    if (contentType.includes("multipart/form-data")) {
      const formData = await request.formData().catch(() => null);
      if (!formData) {
        throw new AppError("Invalid multipart form data.", 400);
      }
      rawPayload = {
        name: formData.get("name") !== null ? String(formData.get("name")) : "",
        mobile:
          formData.get("mobile") !== null ? String(formData.get("mobile")) : "",
        email:
          formData.get("email") !== null ? String(formData.get("email")) : "",
        experience: formData.get("experience"),
        vacancyId:
          formData.get("vacancyId") !== null
            ? String(formData.get("vacancyId"))
            : null,
        role: formData.get("role") !== null ? String(formData.get("role")) : "",
        message:
          formData.get("message") !== null
            ? String(formData.get("message"))
            : null,
        status:
          formData.get("status") !== null
            ? String(formData.get("status"))
            : undefined,
        remarks:
          formData.get("remarks") !== null
            ? String(formData.get("remarks"))
            : null,
      };
      const fileCandidate = formData.get("cv");
      if (fileCandidate instanceof File && fileCandidate.size > 0) {
        cvEntry = fileCandidate;
      }
    } else {
      const body = await request.json().catch(() => null);
      if (!body || typeof body !== "object") {
        throw new AppError("Request body is required.", 400);
      }
      rawPayload = body as Record<string, unknown>;
    }

    const validated = adminCreateCareerLeadSchema.parse(rawPayload);

    if (cvEntry && cvEntry.size > MAX_CV_BYTES) {
      throw new AppError(
        "CV file is larger than 4 MB. Please choose a smaller file.",
        413
      );
    }

    await connectToDatabase();

    let resolvedVacancyId: mongoose.Types.ObjectId | null = null;
    if (validated.vacancyId) {
      if (!mongoose.Types.ObjectId.isValid(validated.vacancyId)) {
        throw new AppError("Invalid vacancy reference.", 400);
      }
      const vacancyDoc = await CareerVacancy.findById(validated.vacancyId)
        .select("_id title")
        .lean();
      if (!vacancyDoc) {
        throw new AppError("Selected vacancy does not exist.", 404);
      }
      resolvedVacancyId = new mongoose.Types.ObjectId(validated.vacancyId);
    }

    let cvFile = { url: "", publickey: "" };
    if (cvEntry) {
      const arrayBuffer = await cvEntry.arrayBuffer();
      const buffer = Buffer.from(arrayBuffer);
      const mimeType = resolveCvMimeType(cvEntry);
      const uploadResult = await uploadFileToS3({
        buffer,
        originalName: cvEntry.name || "cv.pdf",
        mimeType,
        folder: "careers",
      });
      uploadedKey = uploadResult.file.publickey;
      cvFile = uploadResult.file;
    }

    const lead = await CareerLead.create({
      name: validated.name,
      mobile: validated.mobile,
      email: validated.email,
      experience: validated.experience,
      vacancy: resolvedVacancyId,
      role: validated.role,
      cv: cvFile,
      message: validated.message ?? null,
      status: validated.status ?? "new",
      remarks: validated.remarks ?? null,
    });

    await lead.populate("vacancy", "title slug team location isActive");

    return apiSuccess(
      { lead: formatSafeCareerLead(lead) },
      "Career lead created successfully.",
      201
    );
  } catch (error) {
    if (uploadedKey) {
      await deleteFileFromS3(uploadedKey).catch(() => {});
    }
    return handleError(error, operation);
  }
}

/**
 * GET /api/admin/career-leads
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

    const validatedQuery = careerLeadQuerySchema.parse(rawQuery);
    const { page, limit, status, vacancyId, search, sortBy, sortOrderDir } =
      validatedQuery;

    await connectToDatabase();

    const filter: Record<string, unknown> = {};
    if (status && status !== "all") {
      filter.status = status;
    }

    if (vacancyId && vacancyId !== "all") {
      if (vacancyId === "general") {
        filter.vacancy = null;
      } else if (mongoose.Types.ObjectId.isValid(vacancyId)) {
        filter.vacancy = new mongoose.Types.ObjectId(vacancyId);
      }
    }

    if (search) {
      const escaped = search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const re = new RegExp(escaped, "i");
      filter.$or = [
        { name: re },
        { mobile: re },
        { email: re },
        { role: re },
        { message: re },
        { remarks: re },
      ];
    }

    const sortOptions: Record<string, 1 | -1> = {
      [sortBy || "createdAt"]: sortOrderDir === "asc" ? 1 : -1,
    };
    const skip = (page - 1) * limit;

    const [total, docs] = await Promise.all([
      CareerLead.countDocuments(filter),
      CareerLead.find(filter)
        .populate("vacancy", "title slug team location isActive")
        .sort(sortOptions)
        .skip(skip)
        .limit(limit)
        .exec(),
    ]);

    const totalPages = Math.ceil(total / limit) || 1;
    const result: PaginatedCareerLeadsResult = {
      items: docs.map(formatSafeCareerLead),
      pagination: {
        total,
        page,
        limit,
        totalPages,
        hasNextPage: page < totalPages,
        hasPrevPage: page > 1,
      },
    };

    return apiSuccess(result, "Career leads retrieved successfully.");
  } catch (error) {
    return handleError(error, operation);
  }
}

/**
 * GET /api/admin/career-leads/[id]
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
    const doc = await CareerLead.findById(id)
      .populate("vacancy", "title slug team location isActive")
      .exec();

    if (!doc) {
      throw new AppError("Career lead not found.", 404);
    }

    const safeLead = formatSafeCareerLead(doc);
    if (safeLead.cv.publickey) {
      try {
        safeLead.cv.url = await getFileUrl(safeLead.cv.publickey, {
          expiresInSeconds: 3600,
        });
      } catch {
        // Keep stored URL if presigning is unavailable
      }
    }

    return apiSuccess(
      { lead: safeLead },
      "Career lead retrieved successfully."
    );
  } catch (error) {
    return handleError(error, operation);
  }
}

/**
 * PATCH /api/admin/career-leads/[id]
 */
export async function updateById(
  request: NextRequest,
  context: { params: Promise<{ id: string }> | { id: string } }
): Promise<NextResponse> {
  const operation = "updateById";
  let uploadedKey: string | null = null;

  try {
    await authenticateAdmin(request);
    const id = await resolveIdParam(context.params);

    const contentType = (request.headers.get("content-type") || "").toLowerCase();
    let rawPayload: Record<string, unknown> = {};
    let cvEntry: File | null = null;

    if (contentType.includes("multipart/form-data")) {
      const formData = await request.formData().catch(() => null);
      if (!formData) {
        throw new AppError("Invalid multipart form data.", 400);
      }
      const fields = [
        "name",
        "mobile",
        "email",
        "experience",
        "vacancyId",
        "role",
        "message",
        "status",
        "remarks",
      ];
      for (const field of fields) {
        if (formData.has(field)) {
          const val = formData.get(field);
          rawPayload[field] = val !== null ? String(val) : null;
        }
      }
      const fileCandidate = formData.get("cv");
      if (fileCandidate instanceof File && fileCandidate.size > 0) {
        cvEntry = fileCandidate;
      }
    } else {
      const body = await request.json().catch(() => null);
      if (!body || typeof body !== "object") {
        throw new AppError("Request body is required.", 400);
      }
      rawPayload = body as Record<string, unknown>;
    }

    const validated = updateCareerLeadSchema.parse(rawPayload);

    const hasUpdates =
      Object.values(validated).some((v) => v !== undefined) ||
      cvEntry !== null;
    if (!hasUpdates) {
      throw new AppError("At least one field must be provided to update.", 400);
    }

    if (cvEntry && cvEntry.size > MAX_CV_BYTES) {
      throw new AppError(
        "CV file is larger than 4 MB. Please choose a smaller file.",
        413
      );
    }

    await connectToDatabase();
    const existing = await CareerLead.findById(id).exec();
    if (!existing) {
      throw new AppError("Career lead not found.", 404);
    }

    if (validated.name !== undefined) existing.name = validated.name;
    if (validated.mobile !== undefined) existing.mobile = validated.mobile;
    if (validated.email !== undefined) existing.email = validated.email;
    if (validated.experience !== undefined)
      existing.experience = validated.experience;
    if (validated.role !== undefined) existing.role = validated.role;
    if (validated.message !== undefined) existing.message = validated.message;
    if (validated.status !== undefined) existing.status = validated.status;
    if (validated.remarks !== undefined) existing.remarks = validated.remarks;

    if (validated.vacancyId !== undefined) {
      if (validated.vacancyId === null) {
        existing.vacancy = null;
      } else {
        if (!mongoose.Types.ObjectId.isValid(validated.vacancyId)) {
          throw new AppError("Invalid vacancy reference.", 400);
        }
        const vacancyDoc = await CareerVacancy.findById(validated.vacancyId)
          .select("_id")
          .lean();
        if (!vacancyDoc) {
          throw new AppError("Selected vacancy does not exist.", 404);
        }
        existing.vacancy = new mongoose.Types.ObjectId(validated.vacancyId);
      }
    }

    const previousCvKey = existing.cv?.publickey;
    if (cvEntry) {
      const arrayBuffer = await cvEntry.arrayBuffer();
      const buffer = Buffer.from(arrayBuffer);
      const mimeType = resolveCvMimeType(cvEntry);
      const uploadResult = await uploadFileToS3({
        buffer,
        originalName: cvEntry.name || "cv.pdf",
        mimeType,
        folder: "careers",
      });
      uploadedKey = uploadResult.file.publickey;
      existing.cv = uploadResult.file;
    }

    await existing.save();

    if (cvEntry && previousCvKey && previousCvKey !== uploadedKey) {
      await deleteFileFromS3(previousCvKey).catch(() => {});
    }

    await existing.populate("vacancy", "title slug team location isActive");

    return apiSuccess(
      { lead: formatSafeCareerLead(existing) },
      "Career lead updated successfully."
    );
  } catch (error) {
    if (uploadedKey) {
      await deleteFileFromS3(uploadedKey).catch(() => {});
    }
    return handleError(error, operation);
  }
}

/**
 * DELETE /api/admin/career-leads/[id]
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
    const doc = await CareerLead.findById(id).exec();
    if (!doc) {
      throw new AppError("Career lead not found.", 404);
    }

    const cvKey = doc.cv?.publickey;
    await CareerLead.findByIdAndDelete(id).exec();

    if (cvKey) {
      await deleteFileFromS3(cvKey).catch(() => {});
    }

    return apiSuccess(null, "Career lead deleted successfully.");
  } catch (error) {
    return handleError(error, operation);
  }
}
