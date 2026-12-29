import { timingSafeEqual } from "node:crypto";
import { Buffer } from "node:buffer";

const deny = status => new Response("Zugriff gesperrt.", {
  status, headers: { "Cache-Control": "private, no-store", "X-Robots-Tag": "noindex, nofollow" },
});

function previewAuthorized(request, secret) {
  if (typeof secret !== "string" || !/^[A-Za-z0-9_-]{32,128}$/.test(secret)) return false;
  const supplied = Buffer.from(request.headers.get("authorization") || "");
  const expected = Buffer.from(`Bearer ${secret}`);
  return supplied.length === expected.length && timingSafeEqual(supplied, expected);
}

export function standaloneWorker(site) {
  return {
    async fetch(request, env, ctx) {
      // Both the Worker and the application must see the same explicit mode.
      if (env.CAPPATEX_HOST_MODE !== "cloudflare" || process.env.CAPPATEX_HOST_MODE !== "cloudflare"
        || !["test", "production"].includes(env.CAPPATEX_STAGE)) return deny(503);
      if (env.CAPPATEX_STAGE === "test") {
        if (!previewAuthorized(request, env.CAPPATEX_PREVIEW_TOKEN)) return deny(403);
      } else if (env.CAPPATEX_PUBLIC_ACCESS_ENABLED !== "true") return deny(403);

      const url = new URL(request.url);
      if (url.protocol !== "https:") return deny(403);
      let path;
      try { path = decodeURIComponent(url.pathname).toLowerCase(); }
      catch { return deny(400); }
      if (path.includes("%") || path.includes("\\") || path.includes("//")
        || /^\/(?:signin-with-chatgpt|signout-with-chatgpt|callback|signout|api\/auth\/callback|api\/meshy)(?:\/|$)/.test(path))
        return deny(404);
      const headers = new Headers(request.headers);
      for (const name of [...headers.keys()]) {
        if (name.startsWith("oai-") || name === "authorization") headers.delete(name);
      }
      const response = await site.fetch(new Request(request, { headers }), env, ctx);
      if (env.CAPPATEX_STAGE !== "test") return response;
      const privateResponse = new Response(response.body, response);
      privateResponse.headers.set("Cache-Control", "private, no-store");
      privateResponse.headers.set("X-Robots-Tag", "noindex, nofollow");
      return privateResponse;
    },
  };
}
