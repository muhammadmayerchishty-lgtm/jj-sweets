export function env(name: string, fallback: string): string {
  try {
    const value: unknown = import.meta.env[name]
    return typeof value === 'string' && value.trim() ? value.trim() : fallback
  } catch {
    return fallback
  }
}
