// In development, use Vite's same-origin /api proxy. This avoids browser CORS
// failures when Vite selects a port other than 5173. Production can set
// VITE_ACCOUNT_API_URL to an API origin, or route /api through its web server.
const API_BASE_URL = (
  import.meta.env.VITE_ACCOUNT_API_URL ||
  (import.meta.env.DEV ? "" : window.location.origin)
).replace(/\/$/, "");

const TOKEN_KEY = "healthmate_access_token";

export function getAccessToken() {
  return sessionStorage.getItem(TOKEN_KEY);
}

export function saveAccessToken(token) {
  sessionStorage.setItem(TOKEN_KEY, token);
}

export function clearAccessToken() {
  sessionStorage.removeItem(TOKEN_KEY);
}

export async function accountRequest(
  path,
  { method = "GET", body, token = getAccessToken(), responseType = "json" } = {},
) {
  const headers = { Accept: "application/json" };
  const isFormData = typeof FormData !== "undefined" && body instanceof FormData;
  if (body !== undefined && !isFormData) headers["Content-Type"] = "application/json";
  if (token) headers.Authorization = `Bearer ${token}`;

  let response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      method,
      headers,
      ...(body !== undefined ? { body: isFormData ? body : JSON.stringify(body) } : {}),
    });
  } catch {
    throw new Error("Cannot reach the account service. Check that the backend is running.");
  }

  let payload = {};
  if (response.ok && responseType === "blob") return response.blob();
  if (response.status === 204) return null;
  try {
    payload = await response.json();
  } catch {
    if (response.ok) throw new Error("The account service returned an invalid response.");
  }

  if (!response.ok) {
    if (response.status === 401 && token) {
      clearAccessToken();
      window.dispatchEvent(new Event("healthmate:unauthorized"));
    }
    const detail = typeof payload.detail === "string"
      ? payload.detail
      : Array.isArray(payload.detail)
        ? payload.detail.map((item) => item.msg).filter(Boolean).join(" ")
        : response.status >= 500
          ? "The account service encountered an error. Please try again shortly."
          : "The account request failed. Please check your details and try again.";
    const error = new Error(detail);
    error.status = response.status;
    throw error;
  }

  return payload;
}

export function signupAccount(credentials) {
  return accountRequest("/api/auth/signup", { method: "POST", body: credentials, token: null });
}

export function loginAccount(credentials) {
  return accountRequest("/api/auth/login", { method: "POST", body: credentials, token: null });
}

export function getCurrentUser(token = getAccessToken()) {
  return accountRequest("/api/auth/me", { token });
}

export function updateCurrentUser(profile) {
  return accountRequest("/api/auth/me", { method: "PATCH", body: profile });
}
