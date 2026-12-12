export interface LoginFormValues {
  email: string;
  password: string;
}

export interface RegisterFormValues {
  name: string;
  email: string;
  password: string;
  confirmPassword: string;
}

export type FieldErrors<T extends string> = Partial<Record<T, string>>;

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export interface PasswordRuleStatus {
  minLength: boolean;
  hasLowercase: boolean;
  hasUppercase: boolean;
  hasNumber: boolean;
}

export function evaluatePasswordRules(password: string): PasswordRuleStatus {
  return {
    minLength: password.length >= 8 && password.length <= 128,
    hasLowercase: /[a-z]/.test(password),
    hasUppercase: /[A-Z]/.test(password),
    hasNumber: /[0-9]/.test(password),
  };
}

export function validateLoginForm(
  values: LoginFormValues
): FieldErrors<keyof LoginFormValues> {
  const errors: FieldErrors<keyof LoginFormValues> = {};
  const trimmedEmail = values.email.trim();

  if (!trimmedEmail) {
    errors.email = "Email address is required";
  } else if (trimmedEmail.length > 255) {
    errors.email = "Email must be at most 255 characters long";
  } else if (!EMAIL_REGEX.test(trimmedEmail)) {
    errors.email = "Please provide a valid email address";
  }

  if (!values.password) {
    errors.password = "Password is required";
  } else if (values.password.length > 128) {
    errors.password = "Password must be at most 128 characters long";
  }

  return errors;
}

export function validateRegisterForm(
  values: RegisterFormValues
): FieldErrors<keyof RegisterFormValues> {
  const errors: FieldErrors<keyof RegisterFormValues> = {};
  const trimmedName = values.name.trim();
  const trimmedEmail = values.email.trim();

  if (!trimmedName) {
    errors.name = "Full name is required";
  } else if (trimmedName.length > 100) {
    errors.name = "Name must be at most 100 characters long";
  }

  if (!trimmedEmail) {
    errors.email = "Email address is required";
  } else if (trimmedEmail.length > 255) {
    errors.email = "Email must be at most 255 characters long";
  } else if (!EMAIL_REGEX.test(trimmedEmail)) {
    errors.email = "Please provide a valid email address";
  }

  const rules = evaluatePasswordRules(values.password);
  if (!values.password) {
    errors.password = "Password is required";
  } else if (values.password.length < 8) {
    errors.password = "Password must be at least 8 characters long";
  } else if (values.password.length > 128) {
    errors.password = "Password must be at most 128 characters long";
  } else if (!rules.hasLowercase) {
    errors.password = "Password must contain at least one lowercase letter";
  } else if (!rules.hasUppercase) {
    errors.password = "Password must contain at least one uppercase letter";
  } else if (!rules.hasNumber) {
    errors.password = "Password must contain at least one number";
  }

  if (!values.confirmPassword) {
    errors.confirmPassword = "Please confirm your password";
  } else if (values.confirmPassword !== values.password) {
    errors.confirmPassword = "Passwords do not match";
  }

  return errors;
}
