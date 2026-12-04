export interface SignUpFieldErrors {
  name?: string;
  email?: string;
  password?: string;
  confirmPassword?: string;
}

export interface SignInFieldErrors {
  email?: string;
  password?: string;
}

export interface PasswordStrength {
  score: 0 | 1 | 2 | 3 | 4;
  label: "Too short" | "Weak" | "Fair" | "Good" | "Strong";
  checks: {
    minLength: boolean;
    hasLetter: boolean;
    hasNumber: boolean;
    hasSpecialOrUpper: boolean;
  };
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function validateName(rawName: string): string | null {
  const name = rawName.trim();
  if (!name) return "Full name is required.";
  if (name.length < 2) return "Name must be at least 2 characters.";
  if (name.length > 80) return "Name must be 80 characters or fewer.";
  return null;
}

export function validateEmail(rawEmail: string): string | null {
  const email = rawEmail.trim();
  if (!email) return "Email address is required.";
  if (email.length > 255) return "Email address is too long.";
  if (!EMAIL_REGEX.test(email)) return "Please enter a valid email address.";
  return null;
}

export function validateSignUpPassword(password: string): string | null {
  if (!password) return "Password is required.";
  if (password.length < 8) return "Password must be at least 8 characters.";
  if (password.length > 128) return "Password must be 128 characters or fewer.";
  if (!/[a-zA-Z]/.test(password)) {
    return "Password must contain at least one letter.";
  }
  if (!/[0-9]/.test(password)) {
    return "Password must contain at least one number.";
  }
  return null;
}

export function validateSignInPassword(password: string): string | null {
  if (!password) return "Password is required.";
  if (password.length < 8) return "Password must be at least 8 characters.";
  return null;
}

export function getPasswordStrength(password: string): PasswordStrength {
  const checks = {
    minLength: password.length >= 8,
    hasLetter: /[a-zA-Z]/.test(password),
    hasNumber: /[0-9]/.test(password),
    hasSpecialOrUpper: /[^a-zA-Z0-9]/.test(password) && /[A-Z]/.test(password),
  };

  if (!password || !checks.minLength) {
    return { score: password ? 1 : 0, label: "Too short", checks };
  }

  let score = 1;
  if (checks.hasLetter) score += 1;
  if (checks.hasNumber) score += 1;
  if (checks.hasSpecialOrUpper || password.length >= 12) score += 1;

  const clamped = Math.min(4, score) as 1 | 2 | 3 | 4;
  const labels: Record<1 | 2 | 3 | 4, PasswordStrength["label"]> = {
    1: "Weak",
    2: "Fair",
    3: "Good",
    4: "Strong",
  };

  return {
    score: clamped,
    label: labels[clamped],
    checks,
  };
}

export function validateSignUpInput(input: {
  name: unknown;
  email: unknown;
  password: unknown;
  confirmPassword?: unknown;
}) {
  const name = typeof input.name === "string" ? input.name.trim() : "";
  const email =
    typeof input.email === "string" ? input.email.trim().toLowerCase() : "";
  const password = typeof input.password === "string" ? input.password : "";
  const confirmPassword =
    typeof input.confirmPassword === "string" ? input.confirmPassword : undefined;

  const errors: SignUpFieldErrors = {};
  const nameErr = validateName(name);
  const emailErr = validateEmail(email);
  const passwordErr = validateSignUpPassword(password);

  if (nameErr) errors.name = nameErr;
  if (emailErr) errors.email = emailErr;
  if (passwordErr) errors.password = passwordErr;
  if (confirmPassword !== undefined && confirmPassword !== password) {
    errors.confirmPassword = "Passwords do not match.";
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    data: { name, email, password },
  };
}

export function validateSignInInput(input: {
  email: unknown;
  password: unknown;
}) {
  const email =
    typeof input.email === "string" ? input.email.trim().toLowerCase() : "";
  const password = typeof input.password === "string" ? input.password : "";

  const errors: SignInFieldErrors = {};
  const emailErr = validateEmail(email);
  const passwordErr = validateSignInPassword(password);

  if (emailErr) errors.email = emailErr;
  if (passwordErr) errors.password = passwordErr;

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    data: { email, password },
  };
}

export function sanitizeRedirectPath(
  nextPath: string | null | undefined,
  fallback = "/"
): string {
  if (!nextPath) return fallback;
  const trimmed = nextPath.trim();
  if (!trimmed.startsWith("/") || trimmed.startsWith("//")) {
    return fallback;
  }
  return trimmed;
}
