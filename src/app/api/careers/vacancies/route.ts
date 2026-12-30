import { NextRequest } from "next/server";
import { listPublic } from "@/controllers/career-vacancy.controller";

export async function GET(request: NextRequest) {
  return listPublic(request);
}
