const API_BASE_URL = (
  import.meta.env.VITE_REPORT_API_URL ||
  (import.meta.env.DEV ? "" : window.location.origin)
).replace(/\/$/, "");

async function parseResponse(response) {
  let payload;
  try {
    payload = await response.json();
  } catch {
    throw new Error("The report analysis service returned an invalid response.");
  }

  if (!response.ok) {
    const detail = typeof payload.detail === "string"
      ? payload.detail
      : "The report could not be analyzed.";
    throw new Error(detail);
  }

  return payload;
}

async function post(path, body, headers) {
  let response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      method: "POST",
      body,
      headers,
    });
  } catch {
    throw new Error(
      "Cannot reach the local report analyzer. Start the Member 3 report API and try again."
    );
  }
  return parseResponse(response);
}

export function analyzeReportFile(file, language) {
  const formData = new FormData();
  formData.append("file", file);
  formData.append("language", language);
  return post("/api/report/analyze", formData);
}

export function analyzeReportText(text, language) {
  return post(
    "/api/report/analyze-text",
    JSON.stringify({ text, language }),
    { "Content-Type": "application/json" }
  );
}
