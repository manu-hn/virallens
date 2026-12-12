
import { NextRequest, NextResponse } from "next/server";

const BACKEND_URL = process.env.BACKEND_API_BASE_URL;

export async function GET(request: NextRequest) {
  try {
    const token = request.cookies.get("access_token")?.value;

    if (!token) {
      return NextResponse.json(
        { success: false, message: "Authentication required" },
        { status: 401 }
      );
    }

    if (!BACKEND_URL) {
      return NextResponse.json(
        { success: false, message: "Backend URL is not configured" },
        { status: 500 }
      );
    }

    const backendResponse = await fetch(
      `${BACKEND_URL}/api/auth/me`,
      {
        method: "GET",
        headers: {
          Authorization: `Bearer ${token}`,
        },
        cache: "no-store",
      }
    );

    const result = await backendResponse.json();

    if (!backendResponse.ok) {
      const response = NextResponse.json(result, {
        status: backendResponse.status,
      });

      if (backendResponse.status === 401) {
        response.cookies.delete("access_token");
      }

      return response;
    }

    return NextResponse.json(result);
  } catch {
    return NextResponse.json(
      { success: false, message: "Unable to verify session" },
      { status: 502 }
    );
  }
}
