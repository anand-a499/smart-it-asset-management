const BASE = process.env.REACT_APP_API_URL || "http://localhost:5000";

async function request(path, { method = "GET", body } = {}) {
  let res;
  try {
    res = await fetch(BASE + path, {
      method,
      headers: { "Content-Type": "application/json" },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new Error("Cannot reach the server. Is the backend running?");
  }

  let json = null;
  try {
    json = await res.json();
  } catch {
    /* response was not JSON */
  }
  if (!res.ok || !json || json.success === false) {
    throw new Error((json && json.message) || `Request failed (${res.status})`);
  }
  return json; // { success, message, data }
}

export const api = {
  get: (path) => request(path),
  post: (path, body = {}) => request(path, { method: "POST", body }),
  patch: (path, body) => request(path, { method: "PATCH", body }),
};

// Turns { a: "x", b: "" } into "?a=x" (skips empty values)
export function toQuery(params) {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== "" && v !== null && v !== undefined) q.set(k, v);
  });
  const s = q.toString();
  return s ? `?${s}` : "";
}

// Indian Rupee formatting, e.g. ₹1,20,000.00
export const formatINR = (n) =>
  new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" }).format(Number(n || 0));

// "2026-12-15" -> "15 Dec 2026"
export const formatDate = (d) =>
  d
    ? new Date(d + "T00:00:00").toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      })
    : "-";