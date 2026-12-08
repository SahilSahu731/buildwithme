import { NextRequest, NextResponse } from "next/server";
import {
  authenticateWorkspace,
  privateHeaders as headers,
} from "@/lib/server/workspace-http";
import { builderPortfolio } from "@/lib/server/public-builder";
export async function GET(request: NextRequest) {
  const page = Number(request.nextUrl.searchParams.get("page") || 1);
  if (!Number.isSafeInteger(page) || page < 1 || page > 100000)
    return NextResponse.json(
      { error: "Invalid page." },
      { status: 400, headers },
    );
  try {
    const auth = await authenticateWorkspace();
    if (auth.response) return auth.response;
    return NextResponse.json(
      await builderPortfolio(auth.client, auth.userId, page),
      { headers },
    );
  } catch {
    return NextResponse.json(
      { error: "Couldn't load projects." },
      { status: 503, headers },
    );
  }
}
