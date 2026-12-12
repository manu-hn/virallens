
import { NextRequest, NextResponse } from "next/server";

const BACKEND_URL = process.env.BACKEND_API_BASE_URL;

export async function POST(request: NextRequest) {
  const token = request.cookies.get("access_token")?.value;

  // Clear the frontend authentication cookie.
  const response = NextResponse.json({
    success: true,
    message: "Logged out successfully",
  });

  response.cookies.set("access_token", "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 0,
    expires: new Date(0),
  });

  // Best-effort backend logout. Cookie removal above must happen
  // even if the backend is unavailable.
  if (token && BACKEND_URL) {
    try {
      await fetch(`${BACKEND_URL}/api/auth/logout`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
        },
        cache: "no-store",
      });
    } catch {
      
    }
  }

  return response;
}
