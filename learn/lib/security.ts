/**
 * The API runs arbitrary Python on this machine, so only requests that come from this app
 * in a browser on this machine are allowed:
 *  - Host must be localhost (blocks DNS-rebinding attacks)
 *  - Origin, when present, must be localhost (blocks other websites)
 *  - a custom header must be present: browsers can't send it cross-site without a CORS
 *    preflight, which this app never approves.
 */
export function isTrusted(req: Request): boolean {
  const local = (h: string | null) => {
    if (!h) return false;
    const host = h.replace(/^https?:\/\//, "").split(":")[0];
    return host === "localhost" || host === "127.0.0.1";
  };
  if (!local(req.headers.get("host"))) return false;
  const origin = req.headers.get("origin");
  if (origin && !local(origin)) return false;
  return req.headers.get("x-route-ai-learn") === "1";
}

export const forbidden = () => new Response("forbidden", { status: 403 });
