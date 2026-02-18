export const AUTH_SYNC_EVENT_KEY = "shiori_auth_sync_v1";

export type AuthSyncReason = "SIGNED_OUT" | "SESSION_INVALIDATED";

type AuthSyncPayload = {
  reason: AuthSyncReason;
  timestamp: number;
  nonce: string;
};

export function emitAuthSyncEvent(reason: AuthSyncReason) {
  if (typeof window === "undefined") {
    return;
  }

  const payload: AuthSyncPayload = {
    reason,
    timestamp: Date.now(),
    nonce: Math.random().toString(36).slice(2),
  };

  window.localStorage.setItem(AUTH_SYNC_EVENT_KEY, JSON.stringify(payload));
}

export function parseAuthSyncEvent(rawValue: string) {
  try {
    const parsed = JSON.parse(rawValue) as unknown;
    if (!isRecord(parsed)) {
      return null;
    }

    const reason = getReason(parsed.reason);
    if (!reason) {
      return null;
    }

    return { reason };
  } catch {
    return null;
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object";
}

function getReason(value: unknown): AuthSyncReason | null {
  return value === "SIGNED_OUT" || value === "SESSION_INVALIDATED"
    ? value
    : null;
}
