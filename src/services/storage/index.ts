/**
 * Generic key-value storage contract for lightweight app preferences
 * (for example, study reminders or last-opened deck) in future milestones.
 */
export interface KeyValueStorage {
  getItem(key: string): Promise<string | null>;
  setItem(key: string, value: string): Promise<void>;
  removeItem(key: string): Promise<void>;
}
