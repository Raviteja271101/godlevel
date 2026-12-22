/**
 * Registration details and their checks. Shared by the form (which checks each
 * step as you go) and by /api/levels/register (which checks everything again,
 * since anything the browser sends can be forged).
 */

export const DISCIPLINES = ["Breaking", "Running", "Calisthenics", "Creator", "Something else"] as const;

export const STATES = [
  "Andaman and Nicobar Islands",
  "Andhra Pradesh",
  "Arunachal Pradesh",
  "Assam",
  "Bihar",
  "Chandigarh",
  "Chhattisgarh",
  "Dadra and Nagar Haveli and Daman and Diu",
  "Delhi",
  "Goa",
  "Gujarat",
  "Haryana",
  "Himachal Pradesh",
  "Jammu and Kashmir",
  "Jharkhand",
  "Karnataka",
  "Kerala",
  "Ladakh",
  "Lakshadweep",
  "Madhya Pradesh",
  "Maharashtra",
  "Manipur",
  "Meghalaya",
  "Mizoram",
  "Nagaland",
  "Odisha",
  "Puducherry",
  "Punjab",
  "Rajasthan",
  "Sikkim",
  "Tamil Nadu",
  "Telangana",
  "Tripura",
  "Uttar Pradesh",
  "Uttarakhand",
  "West Bengal",
] as const;

export type Registration = {
  name: string;
  email: string;
  phone: string;
  line1: string;
  line2: string;
  city: string;
  state: string;
  pin: string;
  discipline: string;
  showOnBoard: boolean;
};

export type FieldErrors = Partial<Record<keyof Registration, string>>;

export const emptyRegistration: Registration = {
  name: "",
  email: "",
  phone: "",
  line1: "",
  line2: "",
  city: "",
  state: "",
  pin: "",
  discipline: "",
  showOnBoard: false,
};

/** Which step each field is on, in the order the form shows them. */
export const STEP_FIELDS = {
  1: ["name", "email", "phone"],
  2: ["line1", "line2", "city", "state", "pin", "discipline"],
} as const satisfies Record<number, readonly (keyof Registration)[]>;

/** A 10-digit Indian mobile number, whether typed as 98.., +91 98.. or 098... */
export const normalisePhone = (raw: string) => {
  let digits = raw.replace(/\D/g, "");
  if (digits.length === 12 && digits.startsWith("91")) digits = digits.slice(2);
  else if (digits.length === 11 && digits.startsWith("0")) digits = digits.slice(1);
  return digits;
};

const squash = (s: string) => s.trim().replace(/\s+/g, " ");

/** Trimmed, with the phone number reduced to its 10 digits when it is one. */
export const clean = (r: Registration): Registration => ({
  ...r,
  name: squash(r.name),
  email: r.email.trim(),
  phone: normalisePhone(r.phone),
  line1: squash(r.line1),
  line2: squash(r.line2),
  city: squash(r.city),
  pin: r.pin.replace(/\s/g, ""),
});

/** Whatever JSON arrived, as a Registration (wrong types become empty). */
export const coerce = (input: unknown): Registration => {
  const o = typeof input === "object" && input !== null ? (input as Record<string, unknown>) : {};
  const str = (k: string) => (typeof o[k] === "string" ? (o[k] as string) : "");
  return clean({
    name: str("name"),
    email: str("email"),
    phone: str("phone"),
    line1: str("line1"),
    line2: str("line2"),
    city: str("city"),
    state: str("state"),
    pin: str("pin"),
    discipline: str("discipline"),
    showOnBoard: o.showOnBoard === true,
  });
};

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE = /^[6-9]\d{9}$/;
const PIN = /^[1-9]\d{5}$/;

export function validateYou(r: Registration): FieldErrors {
  const c = clean(r);
  const e: FieldErrors = {};
  if (c.name.length < 2 || !/\p{L}/u.test(c.name)) e.name = "Enter your full name.";
  else if (c.name.length > 80) e.name = "That name is too long.";
  if (!EMAIL.test(c.email) || c.email.length > 254) e.email = "Enter a valid email address.";
  if (!PHONE.test(c.phone)) e.phone = "Enter a 10-digit Indian mobile number.";
  return e;
}

export function validateAddress(r: Registration): FieldErrors {
  const c = clean(r);
  const e: FieldErrors = {};
  if (c.line1.length < 3) e.line1 = "Enter your address.";
  else if (c.line1.length > 120) e.line1 = "That line is too long.";
  if (c.line2.length > 120) e.line2 = "That line is too long.";
  if (c.city.length < 2) e.city = "Enter your city.";
  else if (c.city.length > 60) e.city = "That city name is too long.";
  if (!(STATES as readonly string[]).includes(c.state)) e.state = "Choose your state.";
  if (!PIN.test(c.pin)) e.pin = "Enter a 6-digit PIN code.";
  if (c.discipline && !(DISCIPLINES as readonly string[]).includes(c.discipline)) e.discipline = "Choose from the list.";
  return e;
}

export const validateAll = (r: Registration): FieldErrors => ({ ...validateYou(r), ...validateAddress(r) });

export const hasErrors = (e: FieldErrors) => Object.keys(e).length > 0;
