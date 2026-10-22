import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import {
  clearAccessToken,
  getAccessToken,
  getCurrentUser,
  loginAccount,
  saveAccessToken,
  signupAccount,
  updateCurrentUser,
} from "../services/accountApi.js";

const AuthContext = createContext(null);
const LEGACY_ACCOUNT_PREFIX = "healthmate_account_";

function removeLegacyPlaintextPasswords() {
  const accountKeys = Object.keys(localStorage).filter((key) =>
    key.startsWith(LEGACY_ACCOUNT_PREFIX)
  );

  accountKeys.forEach((key) => {
    try {
      const legacyAccount = JSON.parse(localStorage.getItem(key));
      if (legacyAccount && Object.hasOwn(legacyAccount, "password")) {
        delete legacyAccount.password;
        localStorage.setItem(key, JSON.stringify(legacyAccount));
      }
    } catch {
      // Preserve unreadable legacy data; it is never used for authentication.
    }
  });

  // The old local-only session is not proof of backend authentication.
  localStorage.removeItem("healthmate_user");
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(() => Boolean(getAccessToken()));
  const [authError, setAuthError] = useState("");

  const clearSession = useCallback(() => {
    clearAccessToken();
    setUser(null);
  }, []);

  useEffect(() => {
    removeLegacyPlaintextPasswords();

    const handleUnauthorized = () => {
      clearSession();
      setAuthError("Your session expired. Please sign in again.");
    };
    window.addEventListener("healthmate:unauthorized", handleUnauthorized);

    const token = getAccessToken();
    if (!token) {
      return () => window.removeEventListener("healthmate:unauthorized", handleUnauthorized);
    }

    let active = true;
    getCurrentUser(token)
      .then((currentUser) => {
        if (active) {
          setUser(currentUser);
          setAuthError("");
        }
      })
      .catch((error) => {
        if (!active) return;
        if (error.status === 401) {
          clearSession();
          return;
        }
        // Keep the token on transient network/server errors so the user can retry.
        setAuthError(error.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
      window.removeEventListener("healthmate:unauthorized", handleUnauthorized);
    };
  }, [clearSession]);

  const establishSession = (authResult) => {
    if (!authResult?.access_token || !authResult?.user) {
      throw new Error("The account service returned an incomplete login response.");
    }
    saveAccessToken(authResult.access_token);
    setUser(authResult.user);
    setAuthError("");
  };

  const signup = async (credentials) => {
    const result = await signupAccount(credentials);
    establishSession(result);
    return result;
  };

  const signin = async (credentials) => {
    const result = await loginAccount(credentials);
    establishSession(result);
    return result;
  };

  const updateProfile = async (profile) => {
    try {
      const updatedUser = await updateCurrentUser(profile);
      setUser(updatedUser);
      setAuthError("");
      return updatedUser;
    } catch (error) {
      if (error.status === 401) clearSession();
      throw error;
    }
  };

  const syncUserFields = (fields) => {
    setUser((currentUser) => currentUser ? {
      ...currentUser,
      name: fields.name ?? currentUser.name,
      email: fields.email ?? currentUser.email,
      phone: fields.phone ?? currentUser.phone,
      date_of_birth: fields.date_of_birth ?? currentUser.date_of_birth,
      gender: fields.gender ?? currentUser.gender,
      blood_group: fields.blood_group ?? currentUser.blood_group,
    } : currentUser);
  };

  const logout = () => {
    clearSession();
    setAuthError("");
  };

  const value = {
    user,
    loading,
    authError,
    isAuthenticated: Boolean(user),
    signup,
    signin,
    updateProfile,
    syncUserFields,
    logout,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  return useContext(AuthContext);
}
