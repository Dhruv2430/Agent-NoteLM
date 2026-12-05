import crypto from "crypto";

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

const SESSION_CACHE_TTL_MS = 60_000;
const SESSION_CACHE_MAX_ENTRIES = 500;
const DEFAULT_FETCH_TIMEOUT_MS = 15_000;

const globalForSessionCache = globalThis as unknown as {
  cloudhikeSessionCache:
    | Map<string, { payload: CloudHikeSessionPayload; cachedUntil: number }>
    | undefined;
};

function getSessionCache() {
  if (!globalForSessionCache.cloudhikeSessionCache) {
    globalForSessionCache.cloudhikeSessionCache = new Map();
  }
  return globalForSessionCache.cloudhikeSessionCache;
}

function hashSessionToken(token: string): string {
  return crypto.createHash("sha256").update(token).digest("hex");
}

function isTimeoutOrNetworkError(error: unknown): boolean {
  if (!(error instanceof Error)) return false;
  return (
    error.name === "TimeoutError" ||
    error.name === "AbortError" ||
    error.name === "TypeError"
  );
}

async function cloudhikeFetch<T>(
  path: string,
  options: {
    method?: "GET" | "POST";
    body?: Record<string, unknown>;
    token?: string;
    timeoutMs?: number;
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
    signal: AbortSignal.timeout(options.timeoutMs ?? DEFAULT_FETCH_TIMEOUT_MS),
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

  const cache = getSessionCache();
  const tokenHash = hashSessionToken(token);
  const now = Date.now();
  const cached = cache.get(tokenHash);
  if (cached) {
    const expiresAtMs = new Date(cached.payload.session.expiresAt).getTime();
    if (
      cached.cachedUntil > now &&
      (Number.isNaN(expiresAtMs) || expiresAtMs > now)
    ) {
      return cached.payload;
    }
    cache.delete(tokenHash);
  }

  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      const data = await cloudhikeFetch<CloudHikeSessionPayload | null>(
        "/get-session",
        {
          method: "GET",
          token,
          timeoutMs: DEFAULT_FETCH_TIMEOUT_MS,
        }
      );
      if (!data || !data.session || !data.user) {
        return null;
      }

      if (cache.size >= SESSION_CACHE_MAX_ENTRIES) {
        const oldestKey = cache.keys().next().value;
        if (oldestKey) cache.delete(oldestKey);
      }
      cache.set(tokenHash, {
        payload: data,
        cachedUntil: Date.now() + SESSION_CACHE_TTL_MS,
      });

      return data;
    } catch (error) {
      if (
        error instanceof CloudHikeAuthError &&
        (error.status === 401 || error.status === 403 || error.status === 404)
      ) {
        return null;
      }
      if (attempt === 0 && isTimeoutOrNetworkError(error)) {
        continue;
      }
      const message = error instanceof Error ? error.message : String(error);
      console.warn(`CloudHike session verification skipped: ${message}`);
      return null;
    }
  }

  return null;
}

export async function signOutCloudHike(token: string): Promise<void> {
  if (!token) return;
  getSessionCache().delete(hashSessionToken(token));
  try {
    await cloudhikeFetch<unknown>("/sign-out", {
      method: "POST",
      body: {},
      token,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.warn(`CloudHike sign-out warning: ${message}`);
  }
}

export function buildGoogleOAuthUrl(redirectTo: string): string {
  const { authUrl } = getAuthConfig();
  return `${authUrl}/social/google?to=${encodeURIComponent(redirectTo)}`;
}
