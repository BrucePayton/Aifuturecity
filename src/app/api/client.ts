/**
 * Unified HTTP Client & Auth/Tenant Token Store
 *
 * All gateway `/api/*` requests must flow through `apiFetch` so that:
 * 1. `Authorization: Bearer <token>` and `X-Tenant-Id: <tenantId>` are attached consistently.
 * 2. `401 UNAUTHORIZED` triggers a single `POST /api/auth/dev-token` refresh attempt (in dev/acceptance)
 *    or surfaces a clear error & toast without ever swallowing errors.
 * 3. Gateway error payloads (`{ error: { code, message } }` or `{ error: "..." }`) are normalized into `ApiError`.
 */

import { toast } from "sonner";

const envHttp = import.meta.env.VITE_GATEWAY_HTTP_URL as string | undefined;
const envWs = import.meta.env.VITE_GATEWAY_WS_URL as string | undefined;

export const GATEWAY_HTTP_URL =
  envHttp === "" ? "" : (envHttp || "http://localhost:3001");

export const GATEWAY_WS_URL =
  envWs === ""
    ? typeof location !== "undefined"
      ? `${location.protocol === "https:" ? "wss:" : "ws:"}//${location.host}/ws`
      : "ws://localhost:3001/ws"
    : (envWs || "ws://localhost:3001/ws").replace(/^http/, "ws");

export const DEFAULT_TENANT_ID =
  (import.meta.env.VITE_DEFAULT_TENANT_ID as string | undefined)?.trim() ||
  "a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11";

export const DEFAULT_USER_ID =
  (import.meta.env.VITE_DEFAULT_USER_ID as string | undefined)?.trim() ||
  "dev-user-001";

const STORAGE_KEYS = {
  token: "aifc_auth_token",
  tenantId: "aifc_tenant_id",
  userId: "aifc_user_id",
  role: "aifc_user_role",
  expiresAt: "aifc_auth_expires_at",
} as const;

export interface AuthStateSnapshot {
  token: string | null;
  tenantId: string;
  userId: string;
  role: string;
  expiresAt: number | null;
}

export interface DevTokenResponse {
  ok: boolean;
  token: string;
  sub?: string;
  userId: string;
  role?: string;
  tenantId: string;
  expiresAt: number;
}

export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly details?: unknown;

  constructor(status: number, code: string, message: string, details?: unknown) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

function readStorage(key: string): string | null {
  if (typeof window === "undefined" || typeof localStorage === "undefined") {
    return null;
  }
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function writeStorage(key: string, value: string | null): void {
  if (typeof window === "undefined" || typeof localStorage === "undefined") {
    return;
  }
  try {
    if (value === null || value === "") {
      localStorage.removeItem(key);
    } else {
      localStorage.setItem(key, value);
    }
  } catch {
    // ignore storage quota errors
  }
}

function loadInitialAuthState(): AuthStateSnapshot {
  const storedToken = readStorage(STORAGE_KEYS.token);
  const storedTenantId = readStorage(STORAGE_KEYS.tenantId)?.trim() || DEFAULT_TENANT_ID;
  const storedUserId = readStorage(STORAGE_KEYS.userId)?.trim() || DEFAULT_USER_ID;
  const storedRole = readStorage(STORAGE_KEYS.role)?.trim() || "admin";
  const rawExpires = readStorage(STORAGE_KEYS.expiresAt);
  const expiresAt = rawExpires ? Number(rawExpires) : null;

  const isExpired =
    typeof expiresAt === "number" &&
    Number.isFinite(expiresAt) &&
    Date.now() + 5_000 >= expiresAt;

  return {
    token: !isExpired && storedToken ? storedToken : null,
    tenantId: storedTenantId,
    userId: storedUserId,
    role: storedRole,
    expiresAt: !isExpired && Number.isFinite(expiresAt) ? expiresAt : null,
  };
}

let currentAuthState: AuthStateSnapshot = loadInitialAuthState();
const authListeners = new Set<(state: AuthStateSnapshot) => void>();
const unauthorizedListeners = new Set<(error: ApiError) => void>();

let inFlightDevTokenPromise: Promise<DevTokenResponse> | null = null;
// Only explicitly established development sessions may refresh as dev.
let devRefreshEnabled = false;
export function enableDevRefresh(enabled: boolean) {
  devRefreshEnabled = enabled;
}

export function getAuthState(): AuthStateSnapshot {
  return currentAuthState;
}

export function setAuthState(partial: Partial<AuthStateSnapshot>): AuthStateSnapshot {
  currentAuthState = {
    ...currentAuthState,
    ...partial,
    tenantId: (partial.tenantId ?? currentAuthState.tenantId).trim() || DEFAULT_TENANT_ID,
    userId: (partial.userId ?? currentAuthState.userId).trim() || DEFAULT_USER_ID,
    role: (partial.role ?? currentAuthState.role).trim() || "admin",
  };

  writeStorage(STORAGE_KEYS.token, currentAuthState.token);
  writeStorage(STORAGE_KEYS.tenantId, currentAuthState.tenantId);
  writeStorage(STORAGE_KEYS.userId, currentAuthState.userId);
  writeStorage(STORAGE_KEYS.role, currentAuthState.role);
  writeStorage(
    STORAGE_KEYS.expiresAt,
    currentAuthState.expiresAt != null ? String(currentAuthState.expiresAt) : null,
  );

  for (const listener of authListeners) {
    listener(currentAuthState);
  }
  return currentAuthState;
}

export function subscribeAuthState(
  listener: (state: AuthStateSnapshot) => void,
): () => void {
  authListeners.add(listener);
  return () => {
    authListeners.delete(listener);
  };
}

export function onUnauthorizedError(
  listener: (error: ApiError) => void,
): () => void {
  unauthorizedListeners.add(listener);
  return () => {
    unauthorizedListeners.delete(listener);
  };
}

function parseErrorPayload(
  status: number,
  payload: unknown,
  fallbackText?: string,
): { code: string; message: string } {
  if (payload && typeof payload === "object") {
    const record = payload as Record<string, unknown>;
    const rawErr = record.error;
    if (typeof rawErr === "string" && rawErr.trim()) {
      const code =
        typeof record.code === "string" && record.code.trim()
          ? record.code.trim()
          : `HTTP_${status}`;
      return { code, message: rawErr.trim() };
    }
    if (rawErr && typeof rawErr === "object") {
      const errObj = rawErr as Record<string, unknown>;
      const code =
        typeof errObj.code === "string" && errObj.code.trim()
          ? errObj.code.trim()
          : `HTTP_${status}`;
      const message =
        typeof errObj.message === "string" && errObj.message.trim()
          ? errObj.message.trim()
          : `HTTP ${status}`;
      return { code, message };
    }
    if (typeof record.message === "string" && record.message.trim()) {
      const code =
        typeof record.code === "string" && record.code.trim()
          ? record.code.trim()
          : `HTTP_${status}`;
      return { code, message: record.message.trim() };
    }
  }
  if (fallbackText && fallbackText.trim()) {
    return { code: `HTTP_${status}`, message: fallbackText.trim() };
  }
  return { code: `HTTP_${status}`, message: `Gateway HTTP ${status}` };
}

/**
 * Mints a development / acceptance HS256 JWT via `POST /api/auth/dev-token`
 * and updates the persisted auth & tenant context.
 */
export async function requestDevToken(params?: {
  userId?: string;
  tenantId?: string;
  role?: string;
}): Promise<DevTokenResponse> {
  const targetUserId = (params?.userId ?? currentAuthState.userId).trim() || DEFAULT_USER_ID;
  const targetTenantId =
    (params?.tenantId ?? currentAuthState.tenantId).trim() || DEFAULT_TENANT_ID;
  const targetRole = (params?.role ?? currentAuthState.role).trim() || "admin";

  const hasExplicitOverrides =
    targetRole !== currentAuthState.role ||
    Boolean(params?.tenantId && params.tenantId !== currentAuthState.tenantId) ||
    Boolean(params?.userId && params.userId !== currentAuthState.userId);

  if (inFlightDevTokenPromise && !hasExplicitOverrides) {
    return inFlightDevTokenPromise;
  }

  const previous = currentAuthState;
  const run = (async (): Promise<DevTokenResponse> => {
    const res = await fetch(`${GATEWAY_HTTP_URL}/api/auth/dev-token`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        userId: targetUserId,
        tenantId: targetTenantId,
        role: targetRole,
      }),
    });

    const rawText = await res.text();
    let parsed: unknown = null;
    if (rawText.trim()) {
      try {
        parsed = JSON.parse(rawText);
      } catch {
        parsed = null;
      }
    }

    if (!res.ok) {
      const { code, message } = parseErrorPayload(res.status, parsed, rawText);
      throw new ApiError(res.status, code, message, parsed);
    }

    const data = parsed as DevTokenResponse | null;
    if (!data || !data.ok || typeof data.token !== "string" || !data.token) {
      throw new ApiError(
        500,
        "INVALID_DEV_TOKEN_RESPONSE",
        "网关 /api/auth/dev-token 未返回有效 JWT",
        parsed,
      );
    }

    if (currentAuthState !== previous) throw new Error("登录会话已变更");
    setAuthState({
      token: data.token,
      userId: data.userId || targetUserId,
      tenantId: data.tenantId || targetTenantId,
      role: data.role || targetRole,
      expiresAt: typeof data.expiresAt === "number" ? data.expiresAt : Date.now() + 86_400_000,
    });

    return data;
  })();

  inFlightDevTokenPromise = run;
  try {
    return await run;
  } finally {
    if (inFlightDevTokenPromise === run) {
      inFlightDevTokenPromise = null;
    }
  }
}

export interface ApiFetchOptions extends RequestInit {
  /** Skip attaching Authorization & X-Tenant-Id headers (e.g. `/healthz`). */
  skipAuth?: boolean;
  /** Disable automatic one-shot dev-token refresh upon HTTP 401. */
  skipAuthRefresh?: boolean;
  /** Override `X-Tenant-Id` header for this specific request. */
  tenantId?: string;
  /** Suppress automatic 401 toast notification when caller handles it directly. */
  silentUnauthorizedToast?: boolean;
}

function resolveRequestUrl(pathOrUrl: string): { url: string; pathname: string } {
  if (pathOrUrl.startsWith("http://") || pathOrUrl.startsWith("https://")) {
    try {
      const parsed = new URL(pathOrUrl);
      return { url: pathOrUrl, pathname: parsed.pathname };
    } catch {
      return { url: pathOrUrl, pathname: pathOrUrl };
    }
  }
  const normalizedPath = pathOrUrl.startsWith("/") ? pathOrUrl : `/${pathOrUrl}`;
  const pathname = normalizedPath.split("?")[0] || "/";
  return {
    url: `${GATEWAY_HTTP_URL}${normalizedPath}`,
    pathname,
  };
}

function isTokenCurrentlyValid(state: AuthStateSnapshot): boolean {
  if (!state.token) return false;
  if (state.expiresAt != null && Date.now() + 5_000 >= state.expiresAt) {
    return false;
  }
  return true;
}

/**
 * Returns the active non-expired JWT (checking in-memory AuthState first,
 * falling back to `localStorage` if updated externally).
 */
export function getValidAuthToken(): string | null {
  if (isTokenCurrentlyValid(currentAuthState)) {
    return currentAuthState.token;
  }
  const storedToken = readStorage(STORAGE_KEYS.token)?.trim() || null;
  if (!storedToken) {
    return null;
  }
  const rawExpires = readStorage(STORAGE_KEYS.expiresAt);
  const expiresAt = rawExpires ? Number(rawExpires) : null;
  if (
    expiresAt != null &&
    Number.isFinite(expiresAt) &&
    Date.now() + 5_000 >= expiresAt
  ) {
    return null;
  }
  return storedToken;
}

/**
 * Ensures initial dev-token bootstrap has completed (if no valid token is cached yet)
 * and resolves with the current valid JWT or `null`.
 */
export async function ensureAuthToken(): Promise<string | null> {
  const existing = getValidAuthToken();
  if (existing) {
    return existing;
  }
  if (inFlightDevTokenPromise) {
    await inFlightDevTokenPromise.catch(() => null);
  } else if (devRefreshEnabled && currentAuthState.token) {
    await requestDevToken().catch(() => null);
  }
  return getValidAuthToken();
}

/**
 * Unified HTTP request wrapper for all gateway endpoints.
 * Never swallows errors: non-2xx responses always throw `ApiError`.
 */
export async function apiFetch<T = unknown>(
  pathOrUrl: string,
  options: ApiFetchOptions = {},
): Promise<T> {
  const {
    skipAuth = false,
    skipAuthRefresh = false,
    tenantId: tenantOverride,
    silentUnauthorizedToast = false,
    ...fetchInit
  } = options;

  const { url, pathname } = resolveRequestUrl(pathOrUrl);
  const isWhitelisted =
    pathname === "/healthz" || pathname === "/api/auth/dev-token";

  if (!skipAuth && !isWhitelisted) {
    await ensureAuthToken();
  }

  const state = getAuthState();
  const effectiveTenantId = (tenantOverride ?? state.tenantId).trim() || DEFAULT_TENANT_ID;
  const headers = new Headers(fetchInit.headers ?? undefined);

  if (
    fetchInit.body !== undefined &&
    typeof fetchInit.body === "string" &&
    !headers.has("Content-Type")
  ) {
    headers.set("Content-Type", "application/json");
  }

  if (!skipAuth && !isWhitelisted) {
    if (state.token && !headers.has("Authorization")) {
      headers.set("Authorization", `Bearer ${state.token}`);
    }
    if (effectiveTenantId && !headers.has("X-Tenant-Id")) {
      headers.set("X-Tenant-Id", effectiveTenantId);
    }
  }

  const res = await fetch(url, {
    ...fetchInit,
    headers,
  });

  if (res.status === 401 && state === currentAuthState && devRefreshEnabled && !skipAuth && !isWhitelisted && !skipAuthRefresh) {
    try {
      await requestDevToken({
        userId: state.userId,
        tenantId: effectiveTenantId,
        role: state.role,
      });
      // Preserve the retried response (including Bot Home CAS 409) outside the refresh catch.
      return apiFetch<T>(pathOrUrl, {
        ...options,
        skipAuthRefresh: true,
      });
    } catch {
      // Fall through to report real 401 error below
    }
  }

  const rawText = await res.text();
  let parsed: unknown = undefined;
  if (rawText.trim()) {
    try {
      parsed = JSON.parse(rawText);
    } catch {
      parsed = rawText;
    }
  }

  if (!res.ok) {
    const { code, message } = parseErrorPayload(res.status, parsed, rawText);
    const apiError = new ApiError(res.status, code, message, parsed);

    if (res.status === 401 && !skipAuth && state === currentAuthState) {
      for (const listener of unauthorizedListeners) {
        listener(apiError);
      }
      if (!silentUnauthorizedToast) {
        toast.error(`网关鉴权失败 (401): ${message}`);
      }
    }

    throw apiError;
  }

  return parsed as T;
}
