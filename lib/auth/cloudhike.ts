export interface CloudHikeUser {
  id: string;
  name: string;
  email: string;
  emailVerified: boolean;
  image: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CloudHikeSession {
  id: string;
  userId: string;
  token: string;
  expiresAt: string;
  createdAt: string;
  updatedAt: string;
  ipAddress?: string | null;
  userAgent?: string | null;
}

export interface AuthSuccessResponse {
  token: string;
  user: CloudHikeUser;
}

export interface CloudHikeSessionPayload {
  session: CloudHikeSession;
  user: CloudHikeUser;
}

export class CloudHikeAuthError extends Error {
  readonly status: number;
  readonly code?: string;

  constructor(message: string, status: number, code?: string) {
    super(message);
    this.name = "CloudHikeAuthError";
    this.status = status;
    this.code = code;
  }
}

function getAuthConfig() {
  const authUrl = process.env.AUTH_URL?.replace(/\/+$/, "");
  const publishableKey = process.env.AUTH_PUBLISHABLE_KEY;

  if (!authUrl) {
    throw new CloudHikeAuthError(
      "Authentication service URL is not configured.",
      500
    );
  }
  if (!publishableKey) {
    throw new CloudHikeAuthError(
      "Authentication publishable key is not configured.",
      500
    );
  }

  return { authUrl, publishableKey };
}

async function cloudhikeFetch<T>(
  path: string,
  options: {
    method?: "GET" | "POST";
    body?: Record<string, unknown>;
    token?: string;
  } = {}
): Promise<T> {
  const { authUrl, publishableKey } = getAuthConfig();
  const headers: Record<string, string> = {
    "x-api-key": publishableKey,
  };

  if (options.method === "POST") {
    headers["content-type"] = "application/json";
  }
  if (options.token) {
    headers["authorization"] = `Bearer ${options.token}`;
  }

  const response = await fetch(`${authUrl}${path}`, {
    method: options.method ?? "GET",
    headers,
    body: options.method === "POST" ? JSON.stringify(options.body ?? {}) : undefined,
    cache: "no-store",
    signal: AbortSignal.timeout(10000),
  });

  const text = await response.text();
  let parsed: Record<string, unknown> | null = null;
  if (text) {
    try {
      parsed = JSON.parse(text) as Record<string, unknown>;
    } catch {
      parsed = null;
    }
  }

  if (!response.ok) {
    const message =
      (parsed && typeof parsed.message === "string" && parsed.message) ||
      "Authentication request failed.";
    const code =
      parsed && typeof parsed.code === "string" ? parsed.code : undefined;
    throw new CloudHikeAuthError(message, response.status, code);
  }

  return parsed as T;
}

export async function signUpWithEmail(params: {
  name: string;
  email: string;
  password: string;
}): Promise<AuthSuccessResponse> {
  return cloudhikeFetch<AuthSuccessResponse>("/sign-up/email", {
    method: "POST",
    body: {
      name: params.name,
      email: params.email,
      password: params.password,
    },
  });
}

export async function signInWithEmail(params: {
  email: string;
  password: string;
}): Promise<AuthSuccessResponse> {
  return cloudhikeFetch<AuthSuccessResponse>("/sign-in/email", {
    method: "POST",
    body: {
      email: params.email,
      password: params.password,
    },
  });
}

export async function getCloudHikeSession(
  token: string
): Promise<CloudHikeSessionPayload | null> {
  if (!token) return null;

  try {
    const data = await cloudhikeFetch<CloudHikeSessionPayload | null>(
      "/get-session",
      {
        method: "GET",
        token,
      }
    );
    if (!data || !data.session || !data.user) {
      return null;
    }
    return data;
  } catch (error) {
    if (
      error instanceof CloudHikeAuthError &&
      (error.status === 401 || error.status === 403 || error.status === 404)
    ) {
      return null;
    }
    console.error("Failed to verify CloudHike session:", error);
    return null;
  }
}

export async function signOutCloudHike(token: string): Promise<void> {
  if (!token) return;
  try {
    await cloudhikeFetch<unknown>("/sign-out", {
      method: "POST",
      body: {},
      token,
    });
  } catch (error) {
    console.error("CloudHike sign-out warning:", error);
  }
}

export function buildGoogleOAuthUrl(redirectTo: string): string {
  const { authUrl } = getAuthConfig();
  return `${authUrl}/social/google?to=${encodeURIComponent(redirectTo)}`;
}
