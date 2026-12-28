import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { signInWithPopup, signOut as firebaseSignOut } from 'firebase/auth';
import { TOKEN_STORAGE_KEY } from '../services/api';
import {
  adminLoginRequest,
  fetchMeRequest,
  firebaseGoogleLoginRequest,
  firebasePhoneLoginRequest,
  loginRequest,
  logoutRequest,
  registerRequest,
  verifyEmailRequest,
} from '../services/auth.service';
import {
  getFirebaseClientAuth,
  googleProvider,
  isFirebaseConfigured,
} from '../config/firebase';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const persistSession = useCallback((token, nextUser) => {
    if (token) {
      localStorage.setItem(TOKEN_STORAGE_KEY, token);
    }
    setUser(nextUser || null);
  }, []);

  const clearSession = useCallback(() => {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
    setUser(null);
  }, []);

  const refreshUser = useCallback(async () => {
    try {
      const res = await fetchMeRequest();
      setUser(res.data.user);
      return res.data.user;
    } catch {
      clearSession();
      return null;
    }
  }, [clearSession]);

  useEffect(() => {
    const init = async () => {
      const token = localStorage.getItem(TOKEN_STORAGE_KEY);
      if (!token) {
        setLoading(false);
        return;
      }
      await refreshUser();
      setLoading(false);
    };
    init();
  }, [refreshUser]);

  const register = useCallback(
    async (payload) => {
      const res = await registerRequest(payload);
      persistSession(res.data.token, res.data.user);
      return res;
    },
    [persistSession]
  );

  const login = useCallback(
    async (payload) => {
      const res = await loginRequest(payload);
      persistSession(res.data.token, res.data.user);
      return res;
    },
    [persistSession]
  );

  const adminLogin = useCallback(
    async (payload) => {
      const res = await adminLoginRequest(payload);
      persistSession(res.data.token, res.data.user);
      return res;
    },
    [persistSession]
  );

  const loginWithGoogle = useCallback(
    async (participationRole) => {
      if (!isFirebaseConfigured) {
        throw new Error(
          'Firebase is not yet configured. Add VITE_FIREBASE_* keys to client/.env to enable Google login.'
        );
      }
      const auth = getFirebaseClientAuth();
      const credential = await signInWithPopup(auth, googleProvider);
      const idToken = await credential.user.getIdToken();
      const res = await firebaseGoogleLoginRequest({ idToken, participationRole });
      persistSession(res.data.token, res.data.user);
      return res;
    },
    [persistSession]
  );

  const loginWithFirebasePhoneToken = useCallback(
    async (payload) => {
      const res = await firebasePhoneLoginRequest(payload);
      persistSession(res.data.token, res.data.user);
      return res;
    },
    [persistSession]
  );

  const verifyEmail = useCallback(
    async (token) => {
      const res = await verifyEmailRequest(token);
      persistSession(res.data.token, res.data.user);
      return res;
    },
    [persistSession]
  );

  const logout = useCallback(async () => {
    try {
      await logoutRequest();
    } catch {
      // Ignore network errors on logout
    }
    try {
      const auth = getFirebaseClientAuth();
      if (auth?.currentUser) await firebaseSignOut(auth);
    } catch {
      // Ignore Firebase signOut errors
    }
    clearSession();
  }, [clearSession]);

  const value = useMemo(
    () => ({
      user,
      loading,
      isAuthenticated: Boolean(user),
      isAdmin: user?.role === 'admin',
      isEmailVerified: Boolean(user?.isEmailVerified),
      register,
      login,
      adminLogin,
      loginWithGoogle,
      loginWithFirebasePhoneToken,
      verifyEmail,
      logout,
      refreshUser,
      setUser,
    }),
    [
      user,
      loading,
      register,
      login,
      adminLogin,
      loginWithGoogle,
      loginWithFirebasePhoneToken,
      verifyEmail,
      logout,
      refreshUser,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside an AuthProvider');
  }
  return ctx;
};
