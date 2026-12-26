
const API = (
  import.meta.env.VITE_API_URL ||
  (import.meta.env.PROD ? "/api" : "http://localhost:5002/api")
).replace(/\/$/, "");

export const WS_BASE = (
  import.meta.env.VITE_WS_URL ||
  (import.meta.env.PROD
    ? `${window.location.protocol === "https:" ? "wss:" : "ws:"}//${window.location.host}`
    : "ws://localhost:5002")
).replace(/\/$/, "");

export const token = () => localStorage.getItem("krikbuzz_token");

export async function api(path, options = {}) {
  const headers = {
    ...(options.body ? { "Content-Type": "application/json" } : {}),
    ...(options.headers || {})
  };

  if (token()) {
    headers.Authorization = `Bearer ${token()}`;
  }

  let response;

  try {
    response = await fetch(
      `${API}${path.startsWith("/") ? path : `/${path}`}`,
      { ...options, headers }
    );
  } catch (error) {
    throw new Error(
      `Cannot reach the Krikbuzz API at ${API}. Check the backend deployment.`
    );
  }

  const contentType = response.headers.get("content-type") || "";

  const data = contentType.includes("application/json")
    ? await response.json().catch(() => ({}))
    : {};

  if (!response.ok) {
    throw new Error(data.error || `Request failed (${response.status})`);
  }

  return data;
}
