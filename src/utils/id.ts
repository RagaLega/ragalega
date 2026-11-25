export function createId(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

export function createOtp(): string {
  return Math.floor(100000 + Math.random() * 900000).toString();
}
