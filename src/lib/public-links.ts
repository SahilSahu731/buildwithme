// Generated preview records belong to this browser; fixed demo examples can be shared.
const uuid = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i;
export function recordLink(
  kind: "projects" | "posts",
  id: string,
  preview = false,
) {
  return `/${kind}/${encodeURIComponent(id)}${preview && uuid.test(id) ? "?preview=1" : ""}`;
}

export function workspaceSection(pathname: string) {
  if (pathname.startsWith("/projects/")) return "/explore";
  if (pathname.startsWith("/builders/")) return "/cofounders";
  if (pathname.startsWith("/posts/")) return "/feed";
  return pathname;
}
