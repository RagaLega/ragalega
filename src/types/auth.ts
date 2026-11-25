import type { PartnerVerificationStatus } from './common';

export interface RegisterCustomerInput {
  name: string;
  phone: string;
  password: string;
}

export interface RegisterPartnerInput extends RegisterCustomerInput {
  email?: string;
  address: string;
  businessName: string;
  businessCategory: string;
  businessAddress: string;
  partnerId: string;
  verificationStatus: PartnerVerificationStatus;
  rejectionReason?: string;
}

export interface OtpVerification {
  verified: boolean;
  proof?: string;
}
