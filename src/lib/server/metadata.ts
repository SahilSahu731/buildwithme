import "server-only";
import { headers } from "next/headers";
import { getRequestOrigin } from "@/lib/request-origin";

export async function publicMetadataBase() {
  const requestHeaders = await headers();
  return new URL(
    getRequestOrigin(
      new Request("http://localhost", { headers: requestHeaders }),
    ),
  );
}
