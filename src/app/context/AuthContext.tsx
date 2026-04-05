import { createContext, useContext, useState, useEffect, ReactNode } from "react";

interface User {
  id: string;
  displayName: string;
  email?: string;
  avatarUrl?: string;
  tenantId?: string;
}

interface AuthContextType {
  user: User | null;
  loading: boolean;
  setUser: (user: User | null) => void;
  isAuthenticated: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

interface AuthProviderProps {
  children: ReactNode;
  defaultUserId?: string;
  defaultTenantId?: string;
}

export function AuthProvider({ children, defaultUserId, defaultTenantId }: AuthProviderProps) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // 尝试从 localStorage 加载用户信息
    const storedUser = localStorage.getItem("aifc_user");
    if (storedUser) {
      try {
        setUser(JSON.parse(storedUser));
      } catch {
        // ignore parse errors
      }
    } else if (defaultUserId) {
      // 使用默认用户（开发环境）
      setUser({
        id: defaultUserId,
        displayName: "Default User",
        email: "default@example.com",
        tenantId: defaultTenantId || "a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11",
      });
    }
    setLoading(false);
  }, [defaultUserId, defaultTenantId]);

  const handleSetUser = (newUser: User | null) => {
    setUser(newUser);
    if (newUser) {
      localStorage.setItem("aifc_user", JSON.stringify(newUser));
    } else {
      localStorage.removeItem("aifc_user");
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        setUser: handleSetUser,
        isAuthenticated: !!user,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}

export function useCurrentUser() {
  const { user, loading } = useAuth();
  return {
    userId: user?.id || import.meta.env.VITE_DEFAULT_USER_ID || "user-001",
    tenantId: user?.tenantId || import.meta.env.VITE_DEFAULT_TENANT_ID || "a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11",
    displayName: user?.displayName || "User",
    loading,
  };
}