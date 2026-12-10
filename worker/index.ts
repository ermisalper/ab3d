/** Cloudflare Worker entry point for the vinext-starter template. */
import { handleImageOptimization, DEFAULT_DEVICE_SIZES, DEFAULT_IMAGE_SIZES } from "vinext/server/image-optimization";
import handler from "vinext/server/app-router-entry";

interface Env {
  ASSETS?: Fetcher;
  DB: D1Database;
  IMAGES?: {
    input(stream: ReadableStream): {
      transform(options: Record<string, unknown>): {
        output(options: { format: string; quality: number }): Promise<{ response(): Response }>;
      };
    };
  };
}

interface ExecutionContext {
  waitUntil(promise: Promise<unknown>): void;
  passThroughOnException(): void;
}

// Image security config. SVG sources with .svg extension auto-skip the
// optimization endpoint on the client side (served directly, no proxy).
// To route SVGs through the optimizer (with security headers), set
// dangerouslyAllowSVG: true in next.config.js and uncomment below:
// const imageConfig: ImageConfig = { dangerouslyAllowSVG: true };

function localImageUrl(source: string | null, origin: string): URL | null {
  if (!source || !source.startsWith("/") || source.startsWith("//") || /[\\\u0000-\u0020\u007f]/.test(source)) return null;
  try {
    const target = new URL(source, origin);
    return target.origin === origin && !target.hash && target.pathname !== "/_vinext/image" ? target : null;
  } catch { return null; }
}

const worker = {
  async fetch(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    const url = new URL(request.url);

    if (url.pathname === "/_vinext/image") {
      if (!["GET", "HEAD"].includes(request.method)) return new Response("Method not allowed", { status: 405, headers: { Allow: "GET, HEAD" } });
      const target = localImageUrl(url.searchParams.get("url"), url.origin);
      if (!target) return new Response("Invalid local image source", { status: 400 });
      // Assets are public static files. Never self-fetch through the application
      // or forward cookies/platform identity to a user-selected image URL.
      const assets = env.ASSETS;
      if (!assets) return new Response("Image assets unavailable", { status: 503 });
      const fetchAsset = async (path: string) => {
        const local = localImageUrl(path, url.origin);
        if (!local) return new Response("Invalid local image source", { status: 400 });
        const response = await assets.fetch(new Request(local, { redirect: "manual" }));
        return response.status >= 300 && response.status < 400
          ? new Response("Image asset unavailable", { status: 502 }) : response;
      };
      if (!env.IMAGES) {
        const response = await fetchAsset(`${target.pathname}${target.search}`);
        return request.method === "HEAD" ? new Response(null, response) : response;
      }
      const allowedWidths = [...DEFAULT_DEVICE_SIZES, ...DEFAULT_IMAGE_SIZES];
      const images = env.IMAGES;
      const response = await handleImageOptimization(request, {
        fetchAsset,
        transformImage: async (body, { width, format, quality }) => {
          const result = await images.input(body).transform(width > 0 ? { width } : {}).output({ format, quality });
          return result.response();
        },
      }, allowedWidths);
      return request.method === "HEAD" ? new Response(null, response) : response;
    }

    const response = await handler.fetch(request, env, ctx);
    const secured = new Response(response.body, response);
    secured.headers.set("X-Content-Type-Options", "nosniff");
    secured.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
    secured.headers.set("Permissions-Policy", "camera=(), microphone=(), geolocation=(), payment=()");
    // Observation only until the real hosting/viewer/checkout paths are reviewed.
    // No reporting endpoint: keep diagnostic URLs out of third-party collectors.
    secured.headers.set("Content-Security-Policy-Report-Only", [
      "default-src 'self'", "base-uri 'self'", "object-src 'none'",
      "script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval' https://www.gstatic.com",
      "style-src 'self' 'unsafe-inline'", "font-src 'self'",
      "img-src 'self' data: blob: https://cdn.shopify.com https://assets.meshy.ai https://images.printify.com",
      "connect-src 'self' https://assets.meshy.ai https://cdn.shopify.com https://www.gstatic.com",
      "worker-src 'self' blob:", "media-src 'self' blob:", "frame-src 'self'",
      "frame-ancestors 'self' https://chatgpt.com",
      "form-action 'self' https://1hagfh-b0.myshopify.com",
    ].join("; "));
    return secured;
  },
};

export default worker;
