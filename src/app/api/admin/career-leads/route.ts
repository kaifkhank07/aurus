import { NextRequest } from "next/server";
import { list, createAdmin } from "@/controllers/career-lead.controller";

export async function GET(request: NextRequest) {
  return list(request);
}

export async function POST(request: NextRequest) {
  return createAdmin(request);
}
