import { createServer } from "node:http";
import { medicineData, searchMedicineData } from "./src/data/medicines.js";

const HOST = "127.0.0.1";
const PORT = Number(process.env.MEDICINE_API_PORT || 8002);
const allowedOrigins = new Set([
  "http://localhost:5173",
  "http://127.0.0.1:5173",
  "http://localhost:4173",
  "http://127.0.0.1:4173",
]);

function sendJson(response, status, payload, origin) {
  response.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
    ...(allowedOrigins.has(origin) ? { "Access-Control-Allow-Origin": origin } : {}),
    "Vary": "Origin",
  });
  response.end(JSON.stringify(payload));
}

const server = createServer((request, response) => {
  const origin = request.headers.origin || "";
  if (request.method === "OPTIONS") {
    if (allowedOrigins.has(origin)) {
      response.writeHead(204, {
        "Access-Control-Allow-Origin": origin,
        "Access-Control-Allow-Methods": "GET, OPTIONS",
        "Access-Control-Allow-Headers": "Content-Type",
        "Vary": "Origin",
      });
      response.end();
    } else {
      sendJson(response, 403, { detail: "Origin is not allowed." }, origin);
    }
    return;
  }

  let url;
  try {
    url = new URL(request.url || "/", `http://${request.headers.host || `${HOST}:${PORT}`}`);
  } catch {
    sendJson(response, 400, { detail: "Invalid request URL." }, origin);
    return;
  }

  if (request.method === "GET" && url.pathname === "/api/medicine/health") {
    sendJson(response, 200, { status: "ok", medicine_count: medicineData.length }, origin);
    return;
  }

  if (request.method === "GET" && url.pathname === "/api/medicine/search") {
    const query = (url.searchParams.get("q") || "").trim();
    if (!query) {
      sendJson(response, 422, { detail: "Enter a medicine name to search." }, origin);
      return;
    }
    if (query.length > 100) {
      sendJson(response, 422, { detail: "Medicine search must be 100 characters or fewer." }, origin);
      return;
    }

    const results = searchMedicineData(query);
    sendJson(response, 200, { query, count: results.length, results: results.slice(0, 20) }, origin);
    return;
  }

  sendJson(response, 404, { detail: "Medicine API endpoint not found." }, origin);
});

server.listen(PORT, HOST, () => {
  console.log(`Medicine Assistant API listening at http://${HOST}:${PORT}`);
  console.log(`Loaded ${medicineData.length} medicine records from src/data/medicines.js`);
});

