import { NextRequest } from "next/server";
import { getPublicBySlug } from "@/controllers/career-vacancy.controller";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  return getPublicBySlug(request, context);
}
