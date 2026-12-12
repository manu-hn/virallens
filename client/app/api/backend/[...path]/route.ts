
import { NextRequest, NextResponse } from "next/server";

const BACKEND_URL = process.env.BACKEND_API_BASE_URL;

const PUBLIC_PATHS = ["/api/auth/signup"];

async function proxyRequest(request: NextRequest) {
  try {
    if (!BACKEND_URL) {
      return NextResponse.json(
        { success: false, message: "Backend URL is not configured" },
        { status: 500 }
      );
    }

    const backendPath = request.nextUrl.pathname.replace(
      /^\/api\/backend/,
      ""
    );

    const isPublic = PUBLIC_PATHS.includes(backendPath);
    const token = request.cookies.get("access_token")?.value;

    if (!isPublic && !token) {
      return NextResponse.json(
        { success: false, message: "Authentication required" },
        { status: 401 }
      );
    }

    const headers = new Headers();
    const contentType = request.headers.get("content-type");
    const accept = request.headers.get("accept");

    if (contentType) headers.set("content-type", contentType);
    if (accept) headers.set("accept", accept);

    if (token) {
      headers.set("authorization", `Bearer ${token}`);
    }

    const hasBody = !["GET", "HEAD"].includes(request.method);
    const body = hasBody ? await request.arrayBuffer() : undefined;

    const upstream = await fetch(
      `${BACKEND_URL}${backendPath}${request.nextUrl.search}`,
      {
        method: request.method,
        headers,
        body,
        cache: "no-store",
        redirect: "manual",
      }
    );

    const responseBody = await upstream.arrayBuffer();

    const response = new NextResponse(responseBody, {
      status: upstream.status,
    });

    const upstreamContentType = upstream.headers.get("content-type");
    if (upstreamContentType) {
      response.headers.set("content-type", upstreamContentType);
    }

    const disposition = upstream.headers.get("content-disposition");
    if (disposition) {
      response.headers.set("content-disposition", disposition);
    }

    if (upstream.status === 401) {
      response.cookies.delete("access_token");
    }

    return response;
  } catch {
    return NextResponse.json(
      { success: false, message: "Backend request failed" },
      { status: 502 }
    );
  }
}

export const GET = proxyRequest;
export const POST = proxyRequest;
export const PUT = proxyRequest;
export const PATCH = proxyRequest;
export const DELETE = proxyRequest;
