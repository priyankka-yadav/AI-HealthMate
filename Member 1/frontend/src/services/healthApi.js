import { accountRequest } from "./accountApi.js";

export function getHealthRecord() {
  return accountRequest("/api/patient/profile");
}

export function saveHealthRecord(record) {
  return accountRequest("/api/patient/profile", { method: "PUT", body: record });
}

export function getDashboardData() {
  return accountRequest("/api/dashboard");
}

export function listVaultDocuments() {
  return accountRequest("/api/vault/documents");
}

export function uploadVaultDocument(file, category) {
  const form = new FormData();
  form.append("file", file);
  form.append("category", category);
  return accountRequest("/api/vault/documents", { method: "POST", body: form });
}

export function downloadVaultDocument(id) {
  return accountRequest(`/api/vault/documents/${id}/download`, { responseType: "blob" });
}

export function deleteVaultDocument(id) {
  return accountRequest(`/api/vault/documents/${id}`, { method: "DELETE" });
}
