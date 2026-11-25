import env, { localDemoEnabled } from '../config/env';
import type { OtpVerification } from '../types/auth';

export const isWhatsappOtpConfigured = Boolean(env.whatsappOtpEndpoint);
export const demoOtpAllowed = localDemoEnabled && !isWhatsappOtpConfigured;

interface OtpEntry {
  code: string;
  expiresAt: number;
}

const otpStore: Record<string, OtpEntry> = {};

export async function sendOtp(phone: string): Promise<string | null> {
  if (isWhatsappOtpConfigured) {
    const response = await fetch(env.whatsappOtpEndpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ phone, purpose: 'verification' }),
    });
    if (!response.ok) {
      throw new Error('Gagal mengirim OTP. Silakan coba lagi.');
    }
    return null;
  }
  if (!localDemoEnabled) {
    throw new Error('Gateway WhatsApp OTP belum dikonfigurasi.');
  }
  const code = Math.floor(100000 + Math.random() * 900000).toString();
  otpStore[phone.trim()] = {
    code,
    expiresAt: Date.now() + 5 * 60 * 1000,
  };
  return code;
}

export async function verifyOtp(phone: string, code: string): Promise<boolean> {
  const result = await verifyOtpWithProof(phone, code);
  return result.verified;
}

export async function verifyOtpWithProof(phone: string, code: string): Promise<OtpVerification> {
  if (isWhatsappOtpConfigured) {
    const response = await fetch(env.whatsappOtpEndpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ phone, code, purpose: 'verify' }),
    });
    if (!response.ok) {
      throw new Error('Gagal memverifikasi OTP.');
    }
    const result = (await response.json()) as { verified?: boolean; proof?: string; token?: string };
    return {
      verified: Boolean(result.verified),
      proof: result.proof ?? result.token,
    };
  }
  if (!localDemoEnabled) {
    throw new Error('Gateway WhatsApp OTP belum dikonfigurasi.');
  }
  const entry = otpStore[phone.trim()];
  if (!entry || Date.now() > entry.expiresAt) {
    return { verified: false };
  }
  if (entry.code !== code.trim()) {
    return { verified: false };
  }
  delete otpStore[phone.trim()];
  return { verified: true };
}
