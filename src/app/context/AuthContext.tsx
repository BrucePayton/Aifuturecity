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
  ApiError,
  DEFAULT_TENANT_ID,
  DEFAULT_USER_ID,
  enableDevRefresh,
  getAuthState,
  getValidAuthToken,
  onUnauthorizedError,
  requestDevToken,
  setAuthState,
  subscribeAuthState,
} from "../api/client";
import {
  exchangeSsoLogin,
  fetchAuthMe,
  fetchAuthProviders,
  getPermissionsForRole,
  normalizeEnterpriseRole,
  type AuthMeUser,
  type EnterprisePermission,
  type EnterpriseRole,
  type ListAuthProvidersResponse,
  type SsoExchangeRequest,
} from "../api/enterprise";

export interface User {
  id: string;
  displayName: string;
  email?: string;
  avatarUrl?: string;
  tenantId?: string;
  role?: string;
}
type Overrides = { userId?: string; tenantId?: string; role?: string };
export interface AuthContextType {
  user: User | null;
  token: string | null;
  tenantId: string;
  userId: string;
  role: string;
  loading: boolean;
  authError: string | null;
  isAuthenticated: boolean;
  normalizedRole: EnterpriseRole;
  permissions: readonly EnterprisePermission[];
  hasPermission: (perm: string) => boolean;
  providers?: ListAuthProvidersResponse;
  devEnabled: boolean;
  loginWithSso: (payload: SsoExchangeRequest) => Promise<void>;
  switchRole: (role: EnterpriseRole) => Promise<boolean>;
  logout: () => void;
  setUser: (user: User | null) => void;
  setTenantId: (tenantId: string) => Promise<void>;
  refreshDevToken: (overrides?: Overrides) => Promise<string | null>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);
const sessionKey = "aifc_login_method";
export function AuthProvider({
  children,
  defaultUserId,
  defaultTenantId,
}: {
  children: ReactNode;
  defaultUserId?: string;
  defaultTenantId?: string;
}) {
  const [state, setState] = useState(getAuthState);
  const [verified, setVerified] = useState(false);
  const [profile, setProfile] = useState<AuthMeUser>();
  const [providers, setProviders] = useState<ListAuthProvidersResponse>();
  const [loading, setLoading] = useState(true);
  const [authError, setError] = useState<string | null>(null);
  const devEnabled =
    providers?.nodeEnv !== "production" &&
    !!providers?.providers.some((p) => p.id === "dev_token" && p.enabled);
  const logout = useCallback(() => {
    enableDevRefresh(false);
    setVerified(false);
    localStorage.setItem(sessionKey, "signed_out");
    localStorage.removeItem("aifc_user");
    setProfile(undefined);
    setAuthState({
      token: null,
      expiresAt: null,
      userId: DEFAULT_USER_ID,
      tenantId: DEFAULT_TENANT_ID,
      role: "developer",
    });
    setError(null);
  }, []);
  const refreshDevToken = useCallback(
    async (overrides?: Overrides) => {
      try {
        setError(null);
        const result = await requestDevToken(overrides);
        localStorage.setItem(sessionKey, "dev_token");
        enableDevRefresh(true);
        setVerified(true);
        setProfile(undefined);
        return result.token;
      } catch (err) {
        if (
          err instanceof ApiError &&
          err.status === 403 &&
          err.code === "DEV_TOKEN_DISABLED_IN_PRODUCTION"
        ) {
          enableDevRefresh(false);
          setProviders((prev) => prev && { ...prev, nodeEnv: "production" });
          if (!getValidAuthToken()) logout();
        }
        setError(err instanceof Error ? err.message : "无法签发开发凭证");
        return null;
      }
    },
    [logout],
  );

  useEffect(() => {
    const unsub = subscribeAuthState(setState);
    const off = onUnauthorizedError((err) => {
      logout();
      setError(err.message);
    });
    let live = true;
    async function init() {
      const config = await fetchAuthProviders();
      if (!live) return;
      setProviders(config);
      const dev =
        config.nodeEnv !== "production" &&
        config.providers.some((p) => p.id === "dev_token" && p.enabled);
      const method = localStorage.getItem(sessionKey);
      if (getValidAuthToken()) {
        const me = await fetchAuthMe();
        if (!live) return;
        if (!me.authenticated) {
          logout();
          return;
        }
        setVerified(true);
        setProfile(me.user);
        setAuthState({
          role: me.user.role,
          userId: me.user.userId,
          tenantId: me.user.tenantId,
        });
        enableDevRefresh(
          dev && (me.user.ssoProvider ?? method) === "dev_token",
        );
      } else if (
        dev &&
        location.pathname !== "/login" &&
        (!method || method === "dev_token")
      ) {
        await refreshDevToken({
          userId: defaultUserId,
          tenantId: defaultTenantId,
        });
      }
    }
    void init()
      .catch((err) => {
        if (live) setError(err.message);
      })
      .finally(() => {
        if (live) setLoading(false);
      });
    return () => {
      live = false;
      unsub();
      off();
    };
  }, [defaultUserId, defaultTenantId, logout, refreshDevToken]);

  async function loginWithSso(payload: SsoExchangeRequest) {
    const { token, expiresAt, user } = await exchangeSsoLogin(payload);
    enableDevRefresh(false);
    localStorage.setItem(sessionKey, payload.provider);
    setVerified(true);
    setProfile(user);
    setAuthState({
      token,
      expiresAt,
      userId: user.userId,
      tenantId: user.tenantId,
      role: user.role,
    });
    setError(null);
  }
  const normalizedRole =
    profile?.normalizedRole ?? normalizeEnterpriseRole(state.role);
  const isAuthenticated = verified && !!state.token;
  const permissions = isAuthenticated
    ? (profile?.permissions ?? getPermissionsForRole(normalizedRole))
    : [];
  const user = isAuthenticated
    ? {
        id: state.userId,
        displayName: profile?.displayName || state.userId,
        email: profile?.email,
        tenantId: state.tenantId,
        role: state.role,
      }
    : null;
  return (
    <AuthContext.Provider
      value={{
        ...state,
        user,
        loading,
        authError,
        isAuthenticated,
        providers,
        devEnabled,
        normalizedRole,
        permissions,
        hasPermission: (perm) => permissions.some((p) => p === perm),
        loginWithSso,
        logout,
        refreshDevToken,
        switchRole: async (role) =>
          devEnabled &&
          !!(await refreshDevToken({ role, userId: DEFAULT_USER_ID })),
        setUser: (next) => {
          if (!next) logout();
          else if (profile)
            setProfile({
              ...profile,
              displayName: next.displayName,
              email: next.email,
            });
        },
        setTenantId: async (tenantId) => {
          if (
            devEnabled &&
            (await refreshDevToken({
              tenantId: tenantId.trim() || DEFAULT_TENANT_ID,
            }))
          )
            toast.success("已切换租户");
        },
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used within an AuthProvider");
  return context;
}
export function useCurrentUser() {
  const { user, userId, tenantId, loading } = useAuth();
  return {
    userId,
    tenantId,
    displayName: user?.displayName || userId,
    loading,
  };
}
