import medicineData from "./medicines.json" with { type: "json" };

export { medicineData };

export function searchMedicineData(query) {
  const normalizedQuery = String(query || "").trim().toLowerCase();
  if (!normalizedQuery) return [];
  return medicineData.filter((medicine) =>
    medicine.name.toLowerCase().includes(normalizedQuery)
  );
}
