/**
 * Centralized bakery contact configuration.
 * Keep placeholders until the bakery owner provides actual details.
 */
export interface BakeryContactConfig {
  bakeryName: string;
  email: string;
  phone: string;
  address: string;
  hours: string;
}

export const PLACEHOLDER_CONTACT = "[TO BE PROVIDED]";

export const bakeryContact: BakeryContactConfig = {
  bakeryName: "SweetSpot",
  email: PLACEHOLDER_CONTACT,
  phone: PLACEHOLDER_CONTACT,
  address: PLACEHOLDER_CONTACT,
  hours: "Tuesday – Sunday · 10:00 AM – 8:00 PM",
};

export function isContactConfigured(value: string): boolean {
  return Boolean(value && value !== PLACEHOLDER_CONTACT);
}
