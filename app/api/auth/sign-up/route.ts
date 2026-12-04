import { NextResponse } from "next/server";
import { CloudHikeAuthError, signUpWithEmail } from "@/lib/auth/cloudhike";
import { setSessionCookie } from "@/lib/auth/session";
import { syncUserToDatabase } from "@/lib/auth/sync-user";
import { validateSignUpInput } from "@/lib/auth/validation";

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

  const validation = validateSignUpInput({
    name: body.name,
    email: body.email,
    password: body.password,
    confirmPassword: body.confirmPassword,
  });

  if (!validation.valid) {
    return NextResponse.json(
      {
        error: "Please review the highlighted fields.",
        fieldErrors: validation.errors,
      },
      { status: 400 }
    );
  }

  try {
    const authResult = await signUpWithEmail(validation.data);
    const savedUser = await syncUserToDatabase(authResult.user);

    if (authResult.token) {
      await setSessionCookie(authResult.token);
      return NextResponse.json(
        { user: savedUser, requiresEmailVerification: false },
        { status: 201 }
      );
    }

    return NextResponse.json(
      {
        user: savedUser,
        requiresEmailVerification: true,
        message:
          "Account created. Please verify your email address before signing in.",
      },
      { status: 201 }
    );
  } catch (error) {
    if (error instanceof CloudHikeAuthError) {
      const status =
        error.status >= 400 && error.status < 600 ? error.status : 400;
      return NextResponse.json(
        { error: error.message, code: error.code },
        { status }
      );
    }

    console.error("Sign-up error:", error);
    return NextResponse.json(
      { error: "Unable to create your account right now. Please try again." },
      { status: 500 }
    );
  }
}
