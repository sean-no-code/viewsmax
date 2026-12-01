import { useState, useEffect, createContext, useContext, ReactNode } from 'react';
import { viewsMaxApi } from '@/lib/api-service';
import { disableTrackingForAdmin } from '@/lib/tracking';
import { setSentryUser } from '@/lib/sentry';
import type { AgencyInfo } from '@/lib/access';

interface CustomUser {
  id: number | string;
  name: string;
  email: string;
  created_at?: string;
  public_id?: string;
  email_verified_at?: string | null;
  onboarding_completed_at?: string | null;
  connections_count?: number;
  has_active_subscription?: boolean;
  card_required?: boolean;
  // Promotional access (see src/lib/access.ts).
  has_active_plan?: boolean;
  promo_expires_at?: string | null;
  access_expired?: boolean;
  is_admin?: boolean;
  is_promotional?: boolean;
  // Analytics starts at the Creator tier (see canUseAnalytics in src/lib/access.ts).
  can_use_analytics?: boolean;
  active_plan?: { name?: string } | null;
  // Agency workspace (see AgencyInfo in src/lib/access.ts); null outside an agency.
  agency?: AgencyInfo | null;
}

interface CustomSession {
  user: CustomUser;
  token: string;
  token_type: string;
}

interface AuthContextType {
  user: CustomUser | null;
  session: CustomSession | null;
  loading: boolean;
  signOut: () => Promise<void>;
  setAuthData: (data: { user: CustomUser; token: string; token_type: string }) => void;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  session: null,
  loading: true,
  signOut: async () => {},
  setAuthData: () => {},
  refreshUser: async () => {},
});

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

interface AuthProviderProps {
  children: ReactNode;
}

export const AuthProvider = ({ children }: AuthProviderProps) => {
  const [user, setUser] = useState<CustomUser | null>(null);
  const [session, setSession] = useState<CustomSession | null>(null);
  const [loading, setLoading] = useState(true);

  const setAuthData = (data: { user: CustomUser; token: string; token_type: string }) => {
    const authSession = {
      user: data.user,
      token: data.token,
      token_type: data.token_type,
    };
    
    setUser(data.user);
    setSession(authSession);
    
    // Set auth session in API service
    viewsMaxApi.setAuthSession({
      token: data.token,
      token_type: data.token_type
    });
    
    // Store in localStorage for persistence
    localStorage.setItem('auth_session', JSON.stringify(authSession));
  };

  const signOut = async () => {
    try {
      // Clear auth data
      setUser(null);
      setSession(null);
      localStorage.removeItem('auth_session');
      
      // Clear auth session from API service
      viewsMaxApi.setAuthSession(null);

      // Clear subscription data
      localStorage.removeItem('active_subscription');

      // Clear any other auth-related data
      Object.keys(localStorage).forEach((key) => {
        if (key.startsWith('supabase.auth.') || key.includes('sb-')) {
          localStorage.removeItem(key);
        }
      });
      
      // Use replace to avoid history entry and bypass React Router navigation
      window.location.replace('/');
    } catch (error) {
      console.error('Sign out error:', error);
      window.location.replace('/');
    }
  };


  const refreshUser = async () => {
    if (!session?.token) return;

    try {
      const response = await viewsMaxApi.getUserProfile();
      if (response.success && response.data) {
        // Create updated session with new user data but keep existing token
        const updatedUser = response.data.user;
        const updatedSession = {
          ...session,
          user: updatedUser
        };

        setUser(updatedUser);
        setSession(updatedSession);

        // Update local storage
        localStorage.setItem('auth_session', JSON.stringify(updatedSession));
      }
    } catch (error) {
      console.error('Failed to refresh user profile:', error);
    }
  };

  useEffect(() => {
    // Check for stored auth session
    const storedSession = localStorage.getItem('auth_session');
    if (storedSession) {
      try {
        const parsedSession = JSON.parse(storedSession);
        setUser(parsedSession.user);
        setSession(parsedSession);
        
        // Set auth session in API service
        viewsMaxApi.setAuthSession({
          token: parsedSession.token,
          token_type: parsedSession.token_type
        });

        // The cached user can be stale (e.g. a promotional window closed since
        // the last login), so re-read the profile once per page load. A failed
        // refresh keeps the cached copy — it never signs the user out.
        viewsMaxApi.getUserProfile().then((response) => {
          if (!response.success || !response.data) return;
          const refreshed = { ...parsedSession, user: response.data.user };
          setUser(refreshed.user);
          setSession(refreshed);
          localStorage.setItem('auth_session', JSON.stringify(refreshed));
        }).catch(() => { /* keep cached user */ });
      } catch (error) {
        console.error('Error parsing stored session:', error);
        localStorage.removeItem('auth_session');
      }
    }
    setLoading(false);
  }, []);

  // Error reports name the user by id only, so a crash can be matched to an account.
  useEffect(() => {
    setSentryUser(user?.id);
  }, [user?.id]);

  // index.html blocks trackers at page load for admins; this stops any that
  // loaded before an admin logged in mid-session (no reload needed)
  useEffect(() => {
    if (user?.is_admin) {
      disableTrackingForAdmin();
    }
  }, [user?.is_admin]);

  return (
    <AuthContext.Provider value={{ user, session, loading, signOut, setAuthData, refreshUser }}>
      {children}
    </AuthContext.Provider>
  );
};