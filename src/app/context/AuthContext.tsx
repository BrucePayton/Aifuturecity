import {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  type ReactNode,
} from "react";
import { toast } from "sonner";
import {
  DEFAULT_TENANT_ID,
  DEFAULT_USER_ID,
  getAuthState,
  onUnauthorizedError,
  requestDevToken,
  setAuthState,
  subscribeAuthState,
} from "../api/client";

export interface User {
  id: string;
  displayName: string;
  email?: string;
  avatarUrl?: string;
  tenantId?: string;
  role?: string;
}

export interface AuthContextType {
  user: User | null;
  token: string | null;
  tenantId: string;
  userId: string;
  role: string;
  loading: boolean;
  authError: string | null;
  isAuthenticated: boolean;
  setUser: (user: User | null) => void;
  setTenantId: (nextTenantId: string) => Promise<void>;
  refreshDevToken: (overrides?: {
    userId?: string;
    tenantId?: string;
    role?: string;
  }) => Promise<string | null>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

interface AuthProviderProps {
  children: ReactNode;
  defaultUserId?: string;
  defaultTenantId?: string;
}

function readStoredUser(): User | null {
  if (typeof window === "undefined" || typeof localStorage === "undefined") {
    return null;
  }
  try {
    const raw = localStorage.getItem("aifc_user");
    return raw ? (JSON.parse(raw) as User) : null;
  } catch {
    return null;
  }
}

function persistStoredUser(user: User | null): void {
  if (typeof window === "undefined" || typeof localStorage === "undefined") {
    return;
  }
  try {
    if (user) {
      localStorage.setItem("aifc_user", JSON.stringify(user));
    } else {
      localStorage.removeItem("aifc_user");
    }
  } catch {
    // ignore storage errors
  }
}

export function AuthProvider({
  children,
  defaultUserId,
  defaultTenantId,
}: AuthProviderProps) {
  const initialAuth = getAuthState();
  const [token, setToken] = useState<string | null>(initialAuth.token);
  const [tenantId, setTenantIdState] = useState<string>(
    initialAuth.tenantId || defaultTenantId || DEFAULT_TENANT_ID,
  );
  const [userId, setUserIdState] = useState<string>(
    initialAuth.userId || defaultUserId || DEFAULT_USER_ID,
  );
  const [role, setRoleState] = useState<string>(initialAuth.role || "admin");
  const [user, setUserState] = useState<User | null>(() => {
    const stored = readStoredUser();
    if (stored) return stored;
    return {
      id: initialAuth.userId || defaultUserId || DEFAULT_USER_ID,
      displayName: "Dev Operator",
      tenantId: initialAuth.tenantId || defaultTenantId || DEFAULT_TENANT_ID,
      role: initialAuth.role || "admin",
    };
  });
  const [loading, setLoading] = useState<boolean>(!initialAuth.token);
  const [authError, setAuthError] = useState<string | null>(null);

  useEffect(() => {
    const unsubState = subscribeAuthState((snapshot) => {
      setToken(snapshot.token);
      setTenantIdState(snapshot.tenantId);
      setUserIdState(snapshot.userId);
      setRoleState(snapshot.role);
      setUserState((prev) => {
        const next: User = {
          id: snapshot.userId,
          displayName: prev?.displayName || "Dev Operator",
          email: prev?.email,
          avatarUrl: prev?.avatarUrl,
          tenantId: snapshot.tenantId,
          role: snapshot.role,
        };
        persistStoredUser(next);
        return next;
      });
    });

    const unsubUnauth = onUnauthorizedError((err) => {
      setAuthError(err.message);
    });

    return () => {
      unsubState();
      unsubUnauth();
    };
  }, []);

  const refreshDevToken = useCallback(
    async (overrides?: {
      userId?: string;
      tenantId?: string;
      role?: string;
    }): Promise<string | null> => {
      try {
        setAuthError(null);
        const current = getAuthState();
        const res = await requestDevToken({
          userId: overrides?.userId ?? current.userId ?? defaultUserId ?? DEFAULT_USER_ID,
          tenantId:
            overrides?.tenantId ?? current.tenantId ?? defaultTenantId ?? DEFAULT_TENANT_ID,
          role: overrides?.role ?? current.role ?? "admin",
        });
        return res.token;
      } catch (err) {
        const msg =
          err instanceof Error ? err.message : "无法从网关签发开发态访问凭证";
        setAuthError(msg);
        return null;
      }
    },
    [defaultTenantId, defaultUserId],
  );

  useEffect(() => {
    const current = getAuthState();
    const isValid =
      Boolean(current.token) &&
      (current.expiresAt == null || Date.now() + 5_000 < current.expiresAt);

    if (isValid) {
      setLoading(false);
      return;
    }

    let cancelled = false;
    setLoading(true);
    void refreshDevToken().finally(() => {
      if (!cancelled) {
        setLoading(false);
      }
    });

    return () => {
      cancelled = true;
    };
  }, [refreshDevToken]);

  const handleSetUser = useCallback((newUser: User | null) => {
    setUserState(newUser);
    persistStoredUser(newUser);
    if (newUser) {
      setAuthState({
        userId: newUser.id,
        tenantId: newUser.tenantId || getAuthState().tenantId,
        role: newUser.role || getAuthState().role,
      });
    } else {
      setAuthState({ token: null, expiresAt: null });
    }
  }, []);

  const setTenantId = useCallback(
    async (nextTenantId: string): Promise<void> => {
      const normalized = nextTenantId.trim() || DEFAULT_TENANT_ID;
      setAuthState({ tenantId: normalized });
      const minted = await refreshDevToken({ tenantId: normalized });
      if (minted) {
        toast.success(`已切换租户上下文: ${normalized}`);
      } else {
        toast.warning(
          `已更新本地 X-Tenant-Id (${normalized})，但网关未重新签发 JWT`,
        );
      }
    },
    [refreshDevToken],
  );

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        tenantId,
        userId,
        role,
        loading,
        authError,
        isAuthenticated: Boolean(token || user),
        setUser: handleSetUser,
        setTenantId,
        refreshDevToken,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextType {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}

export function useCurrentUser() {
  const { user, userId, tenantId, loading } = useAuth();
  return {
    userId: userId || DEFAULT_USER_ID,
    tenantId: tenantId || DEFAULT_TENANT_ID,
    displayName: user?.displayName || "Dev Operator",
    loading,
  };
}
