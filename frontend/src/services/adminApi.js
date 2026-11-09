const API_URL = "http://127.0.0.1:8000";

export async function adminRequest(endpoint, options = {}) {
  const token = localStorage.getItem("sgv_admin_token");

  const headers = {
    ...(options.headers || {}),
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  if (
    options.body &&
    !(options.body instanceof FormData) &&
    !headers["Content-Type"]
  ) {
    headers["Content-Type"] = "application/json";
  }

  const response = await fetch(`${API_URL}${endpoint}`, {
    ...options,
    headers,
  });

  const data = await response.json().catch(() => null);

  if (!response.ok) {
    throw new Error(
      typeof data?.detail === "string"
        ? data.detail
        : "Something went wrong. Please try again."
    );
  }

  return data;
}

export async function adminLogin(email, password) {
  const data = await adminRequest("/api/auth/login", {
    method: "POST",
    body: JSON.stringify({ email, password }),
  });

  localStorage.setItem("sgv_admin_token", data.access_token);

  return data;
}

export function adminLogout() {
  localStorage.removeItem("sgv_admin_token");
}

export async function verifyAdmin() {
  return adminRequest("/api/auth/me");
}