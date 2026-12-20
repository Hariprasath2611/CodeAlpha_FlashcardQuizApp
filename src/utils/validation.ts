export interface ValidationIssue {
  readonly field: string;
  readonly message: string;
}

export function isBlank(value: string): boolean {
  return value.trim().length === 0;
}

export function normalizeOptionalText(value?: string): string | undefined {
  if (value === undefined) {
    return undefined;
  }

  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : undefined;
}
