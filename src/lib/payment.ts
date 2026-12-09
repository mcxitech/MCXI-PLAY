export interface PaymentInfo {
  bank: string
  clabe: string
  beneficiary: string
  contact: string
}

// Payment details are deployment configuration, never hard-coded customer data.
// Keep the empty state explicit so the order page cannot suggest a usable method
// before the owner has configured it.
export const PAYMENT_INFO: PaymentInfo = {
  bank: import.meta.env.VITE_PAYMENT_BANK?.trim() ?? '',
  clabe: import.meta.env.VITE_PAYMENT_CLABE?.trim() ?? '',
  beneficiary: import.meta.env.VITE_PAYMENT_BENEFICIARY?.trim() ?? '',
  contact: import.meta.env.VITE_PAYMENT_CONTACT?.trim() ?? '',
}

export const paymentConfigured = Object.values(PAYMENT_INFO).every(Boolean)
export const stripeEnabled = import.meta.env.VITE_STRIPE_ENABLED === 'true'
