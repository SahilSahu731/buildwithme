import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  authenticateWorkspace,
  privateHeaders as headers,
} from "@/lib/server/workspace-http";
import { builderDirectory } from "@/lib/server/discovery";
const filters = z.object({
  view: z.enum(["Matches", "Directory"]),
  q: z.string().max(200).default(""),
  role: z
    .enum(["Everyone", "Engineering", "Design", "Product", "Marketing"])
    .default("Everyone"),
  open: z.enum(["true", "false"]).default("false"),
  page: z.coerce.number().int().min(1).max(100000).default(1),
});
export async function GET(request: NextRequest) {
  const parsed = filters.safeParse(
    Object.fromEntries(request.nextUrl.searchParams),
  );
  if (!parsed.success)
    return NextResponse.json(
      { error: "Invalid directory filter." },
      { status: 400, headers },
    );
  try {
    const auth = await authenticateWorkspace();
    if (auth.response) return auth.response;
    const p = parsed.data;
    return NextResponse.json(
      await builderDirectory(
        auth.client,
        p.view === "Matches",
        p.q,
        p.role,
        p.open === "true",
        p.page,
      ),
      { headers },
    );
  } catch {
    return NextResponse.json(
      { error: "Couldn’t load builders." },
      { status: 503, headers },
    );
  }
}
