export * from "./AboutFields";
export * from "./OrganizationFields";
export * from "./ServicesFields";

export function parseCustomDataSafe<T extends object>(raw: string | null | undefined): T {
  if (!raw || typeof raw !== "string" || !raw.trim()) {
    return {} as T;
  }
  try {
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
      return parsed as T;
    }
    return {} as T;
  } catch {
    return {} as T;
  }
}

export function serializeCustomData(obj: object): string {
  // Filter out empty arrays or empty strings if clean serialization is desired,
  // or simply serialize JSON
  try {
    return JSON.stringify(obj, null, 2);
  } catch {
    return "";
  }
}
