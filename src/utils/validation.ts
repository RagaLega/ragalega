const PHONE_REGEX = /^[0-9]{10,15}$/;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PASSWORD_REGEX = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{8,}$/;

export function isPhone(value: string): boolean {
  return PHONE_REGEX.test(value.trim());
}

export function isEmail(value: string): boolean {
  return EMAIL_REGEX.test(value.trim());
}

export function isStrongPassword(value: string): boolean {
  return PASSWORD_REGEX.test(value);
}

export function passwordError(value: string): string | undefined {
  if (!value) {
    return 'Kata sandi wajib diisi.';
  }
  if (!isStrongPassword(value)) {
    return 'Minimal 8 karakter, mengandung huruf besar, huruf kecil, angka, dan simbol.';
  }
  return undefined;
}

export function required(value: string, label: string): string | undefined {
  return value.trim() ? undefined : `${label} wajib diisi.`;
}

export function positiveNumber(value: string, label: string): string | undefined {
  const amount = Number(value.replace(/\D/g, ''));
  if (!Number.isFinite(amount) || amount <= 0) {
    return `${label} harus lebih dari nol.`;
  }
  return undefined;
}
