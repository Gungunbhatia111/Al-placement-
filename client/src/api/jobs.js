const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

async function handleResponse(res) {
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.message || "Something went wrong. Please try again.");
  }
  return data;
}

export async function getJobs({ q, type, workMode } = {}) {
  const params = new URLSearchParams();
  if (q) params.set("q", q);
  if (type && type !== "All") params.set("type", type);
  if (workMode && workMode !== "All") params.set("workMode", workMode);
  const queryStr = params.toString() ? `?${params.toString()}` : "";

  const res = await fetch(`${API_BASE}/jobs${queryStr}`);
  return handleResponse(res);
}

export async function createJob(token, jobData) {
  const res = await fetch(`${API_BASE}/jobs`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(jobData),
  });
  return handleResponse(res);
}
