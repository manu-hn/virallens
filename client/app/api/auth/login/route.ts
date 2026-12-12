
import { NextRequest, NextResponse } from "next/server";

const BACKEND_URL = process.env.BACKEND_API_BASE_URL;

export async function POST(request: NextRequest) {
  try {
    if (!BACKEND_URL) {
      return NextResponse.json(
        { success: false, message: "Backend URL is not configured" },
        { status: 500 }
      );
    }

    const payload = await request.json();

    const backendResponse = await fetch(
      `${BACKEND_URL}/api/auth/login`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
        cache: "no-store",
      }
    );

    const result = await backendResponse.json();

    if (!backendResponse.ok) {
      return NextResponse.json(result, {
        status: backendResponse.status,
      });
    }

    const token = result?.data?.token;
    const user = result?.data?.user;

    if (typeof token !== "string" || !user) {
      return NextResponse.json(
        { success: false, message: "Invalid login response from backend" },
        { status: 502 }
      );
    }

    const response = NextResponse.json({
      success: true,
      message: result.message,
      data: { user },
    });

    response.cookies.set("access_token", token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 15 * 60,
    });

    return response;
  } catch {
    return NextResponse.json(
      { success: false, message: "Unable to reach authentication server" },
      { status: 502 }
    );
  }
}
