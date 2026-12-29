/** Requisitos y estimación de fortaleza (orientativa: el servidor aplica la política real). */
export const MIN_PASSWORD = 10;
export const MAX_PASSWORD = 128;

export interface PasswordCheck {
  readonly length: boolean;
  readonly notEmail: boolean;
  readonly variety: boolean;
}

export function checkPassword(password: string, email: string): PasswordCheck {
  const lower = password.toLowerCase();
  const mail = email.trim().toLowerCase();
  const local = mail.split('@')[0] ?? '';
  return {
    length: password.length >= MIN_PASSWORD && password.length <= MAX_PASSWORD,
    notEmail: !mail || (lower !== mail && lower !== local),
    variety: new Set(password).size >= 4,
  };
}

export const passwordValid = (c: PasswordCheck) => c.length && c.notEmail && c.variety;

/** 0 (muy débil) a 4 (muy fuerte): largo, variedad de tipos de carácter y patrones repetidos. */
export function passwordScore(password: string): 0 | 1 | 2 | 3 | 4 {
  if (!password) return 0;
  let score = 0;
  if (password.length >= MIN_PASSWORD) score += 1;
  if (password.length >= 14) score += 1;
  if (password.length >= 20) score += 1;
  const classes = [/[a-z]/, /[A-Z]/, /\d/, /[^A-Za-z0-9]/].filter((r) => r.test(password)).length;
  if (classes >= 3) score += 1;
  if (/(.)\1{2,}/.test(password) || /^(?:123|abc|qwe|pass|contra)/i.test(password)) score -= 1;
  if (password.length < MIN_PASSWORD) score = Math.min(score, 1);
  return Math.max(0, Math.min(4, score)) as 0 | 1 | 2 | 3 | 4;
}
