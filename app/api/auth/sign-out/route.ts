import { NextResponse } from "next/server";
import { signOutCloudHike } from "@/lib/auth/cloudhike";
import { clearSessionCookie, getSessionToken } from "@/lib/auth/session";

export async function POST() {
  try {
    const token = await getSessionToken();
    if (token) {
      await signOutCloudHike(token);
    }
  } finally {
    await clearSessionCookie();
  }

  return NextResponse.json({ success: true }, { status: 200 });
}
