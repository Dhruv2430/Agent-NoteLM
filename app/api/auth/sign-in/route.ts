import { NextResponse } from "next/server";
import { CloudHikeAuthError, signInWithEmail } from "@/lib/auth/cloudhike";
import { setSessionCookie } from "@/lib/auth/session";
import { syncUserToDatabase } from "@/lib/auth/sync-user";
import { validateSignInInput } from "@/lib/auth/validation";

export async function POST(request: Request) {
  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json(
      { error: "Invalid request payload." },
      { status: 400 }
    );
  }

  const validation = validateSignInInput({
    email: body.email,
    password: body.password,
  });

  if (!validation.valid) {
    return NextResponse.json(
      {
        error: "Please enter a valid email and password.",
        fieldErrors: validation.errors,
      },
      { status: 400 }
    );
  }

  try {
    const authResult = await signInWithEmail(validation.data);
    const savedUser = await syncUserToDatabase(authResult.user);

    if (authResult.token) {
      await setSessionCookie(authResult.token);
    }

    return NextResponse.json({ user: savedUser }, { status: 200 });
  } catch (error) {
    if (error instanceof CloudHikeAuthError) {
      const status =
        error.status >= 400 && error.status < 600 ? error.status : 401;
      return NextResponse.json(
        { error: error.message, code: error.code },
        { status }
      );
    }

    console.error("Sign-in error:", error);
    return NextResponse.json(
      { error: "Unable to sign in right now. Please try again." },
      { status: 500 }
    );
  }
}
