import { NextRequest } from "next/server";
import { createPublic } from "@/controllers/career-lead.controller";

export async function POST(request: NextRequest) {
  return createPublic(request);
}
