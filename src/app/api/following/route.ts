import type { NextRequest } from "next/server";
import { postCollection } from "@/lib/server/post-collection";
export function GET(request: NextRequest) {
  return postCollection(request, "following");
}
