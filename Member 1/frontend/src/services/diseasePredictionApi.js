const API_BASE_URL = (
  import.meta.env.VITE_DISEASE_API_URL ||
  (import.meta.env.DEV ? "" : window.location.origin)
).replace(/\/$/, "");

async function request(path, options) {
  let response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, options);
  } catch {
    throw new Error(
      "Cannot reach the project backend. Start the Minor_Project backend and try again."
    );
  }

  let payload;
  try {
    payload = await response.json();
  } catch {
    throw new Error("The disease prediction service returned an invalid response.");
  }

  if (!response.ok) {
    const detail = typeof payload.detail === "string"
      ? payload.detail
      : "The disease prediction request failed.";
    throw new Error(detail);
  }

  return payload;
}

export async function fetchDiseaseSymptoms(mode = "detailed") {
  const payload = await request(`/api/disease/symptoms?mode=${encodeURIComponent(mode)}`);
  if (!Array.isArray(payload.symptoms)) {
    throw new Error("The service did not provide a valid symptom vocabulary.");
  }
  return payload.symptoms;
}

export function predictDisease(symptoms, mode = "detailed") {
  return request("/api/disease/predict", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ symptoms, mode }),
  });
}
