import type {NextRequest} from "next/server";

/**
 * Proxy for the Čarobni pasulj backend.
 *
 * The upstream API rejects cross-site requests ("Cross-site request validation failed")
 * unless the `Origin` header matches its own domain, so the browser cannot call it
 * directly from this app. Every `/api/*` request is forwarded server-side with the
 * upstream origin set.
 */
const UPSTREAM = (process.env.CAROBNIPASULJ_API_URL ?? "https://app.carobnipasulj.ba").replace(
    /\/$/,
    "",
);

const FORWARDED_REQUEST_HEADERS = [
    "authorization",
    "content-type",
    "accept",
    "accept-language",
    "x-input-filename",
];

const FORWARDED_RESPONSE_HEADERS = ["content-type", "content-disposition", "cache-control"];

const proxy = async (request: NextRequest, ctx: RouteContext<"/api/[...path]">) => {
    const {path} = await ctx.params;
    const target = `${UPSTREAM}/api/${path.map(encodeURIComponent).join("/")}${request.nextUrl.search}`;

    const headers = new Headers();
    for (const name of FORWARDED_REQUEST_HEADERS) {
        const value = request.headers.get(name);
        if (value) headers.set(name, value);
    }
    headers.set("origin", UPSTREAM);
    headers.set("referer", `${UPSTREAM}/`);

    const hasBody = request.method !== "GET" && request.method !== "HEAD";

    let upstream: Response;
    try {
        upstream = await fetch(target, {
            method: request.method,
            headers,
            body: hasBody ? await request.arrayBuffer() : undefined,
            redirect: "manual",
            cache: "no-store",
        });
    } catch {
        return Response.json({message: "Nije moguće povezati se sa serverom."}, {status: 502});
    }

    const responseHeaders = new Headers();
    for (const name of FORWARDED_RESPONSE_HEADERS) {
        const value = upstream.headers.get(name);
        if (value) responseHeaders.set(name, value);
    }

    return new Response(upstream.body, {status: upstream.status, headers: responseHeaders});
};

export {proxy as GET, proxy as POST, proxy as PUT, proxy as PATCH, proxy as DELETE};
