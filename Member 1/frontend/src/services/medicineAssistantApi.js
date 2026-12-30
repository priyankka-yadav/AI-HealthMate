const API_BASE_URL = (
  import.meta.env.VITE_MEDICINE_API_URL ||
  (import.meta.env.DEV ? "" : window.location.origin)
).replace(/\/$/, "");

async function parseResponse(response) {
  let payload;
  try {
    payload = await response.json();
  } catch {
    throw new Error("The medicine service returned an invalid response.");
  }

  if (!response.ok) {
    throw new Error(typeof payload.detail === "string"
      ? payload.detail
      : "Medicine information could not be loaded.");
  }
  return payload;
}

export async function searchMedicines(query) {
  const params = new URLSearchParams({ q: query.trim() });
  let response;
  try {
    response = await fetch(`${API_BASE_URL}/api/medicine/search?${params}`);
  } catch {
    throw new Error("Cannot reach the local Medicine Assistant API. Start the Member 4 medicine service and try again.");
  }
  const payload = await parseResponse(response);
  if (!Array.isArray(payload.results) || !Number.isInteger(payload.count)) {
    throw new Error("The medicine service returned an invalid response.");
  }
  return payload;
}
