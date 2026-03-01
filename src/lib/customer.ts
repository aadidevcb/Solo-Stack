const STORAGE_KEY = "solostack_customer_id";

/** Save customer_id to localStorage */
export function setCustomerId(id: string): void {
  if (typeof window !== "undefined") {
    localStorage.setItem(STORAGE_KEY, id);
  }
}

/** Read customer_id from localStorage */
export function getStoredCustomerId(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem(STORAGE_KEY);
}

/** Clear stored customer_id (for logout) */
export function clearCustomerId(): void {
  if (typeof window !== "undefined") {
    localStorage.removeItem(STORAGE_KEY);
  }
}
