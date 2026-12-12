"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AuthFormShell } from "@/components/auth/AuthFormShell";
import { useAuth } from "@/context/AuthContext";
import { ApiClientError } from "@/lib/api-client";
import {
  evaluatePasswordRules,
  type FieldErrors,
  type RegisterFormValues,
  validateRegisterForm,
} from "@/lib/validation/auth";

export default function RegisterPage() {
  const router = useRouter();
  const {
    register,
    isAuthenticated,
    isLoading: isAuthLoading,
    hasLoggedOutInSession,
  } = useAuth();

  const [values, setValues] = useState<RegisterFormValues>({
    name: "",
    email: "",
    password: "",
    confirmPassword: "",
  });
  const [fieldErrors, setFieldErrors] = useState<
    FieldErrors<keyof RegisterFormValues>
  >({});
  const [apiError, setApiError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [showPassword, setShowPassword] = useState<boolean>(false);

  useEffect(() => {
    if (!isAuthLoading && isAuthenticated && !hasLoggedOutInSession) {
      router.replace("/dashboard");
    }
  }, [isAuthLoading, isAuthenticated, hasLoggedOutInSession, router]);

  const passwordRules = evaluatePasswordRules(values.password);

  function handleChange(field: keyof RegisterFormValues, nextValue: string) {
    setValues((prev) => ({ ...prev, [field]: nextValue }));
    if (fieldErrors[field]) {
      setFieldErrors((prev) => ({ ...prev, [field]: undefined }));
    }
    if (apiError) {
      setApiError(null);
    }
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setApiError(null);
    setSuccessMessage(null);

    const validationErrors = validateRegisterForm(values);
    if (Object.keys(validationErrors).length > 0) {
      setFieldErrors(validationErrors);
      return;
    }

    setIsSubmitting(true);
    try {
      const result = await register({
        name: values.name.trim(),
        email: values.email.trim().toLowerCase(),
        password: values.password,
      });

      if (result.autoLoggedIn) {
        setSuccessMessage(
          "Account created! Opening your document workspace..."
        );
        router.replace("/dashboard");
      } else {
        setSuccessMessage(
          "Account created successfully! Redirecting to sign in..."
        );
        router.replace("/login?registered=1");
      }
    } catch (error) {
      if (error instanceof ApiClientError) {
        if (error.details && error.details.length > 0) {
          const nextFieldErrors: FieldErrors<keyof RegisterFormValues> = {};
          for (const detail of error.details) {
            if (
              detail.field === "name" ||
              detail.field === "email" ||
              detail.field === "password"
            ) {
              nextFieldErrors[detail.field] = detail.message;
            }
          }
          setFieldErrors(nextFieldErrors);
        }
        setApiError(error.message);
      } else {
        setApiError("An unexpected error occurred during registration.");
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <AuthFormShell
      title="Create your ViralLens account"
      subtitle="Upload PDFs and start asking grounded questions with verifiable citations."
      footerPrompt="Already have an account?"
      footerLinkText="Sign In"
      footerHref="/login"
    >
      {apiError && (
        <div
          role="alert"
          className="mb-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
        >
          {apiError}
        </div>
      )}

      {successMessage && (
        <div
          role="status"
          className="mb-5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800"
        >
          {successMessage}
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <div>
          <label
            htmlFor="register-name"
            className="block text-sm font-medium text-slate-700"
          >
            Full name
          </label>
          <input
            id="register-name"
            name="name"
            type="text"
            autoComplete="name"
            value={values.name}
            onChange={(event) => handleChange("name", event.target.value)}
            aria-invalid={Boolean(fieldErrors.name)}
            aria-describedby={
              fieldErrors.name ? "register-name-error" : undefined
            }
            disabled={isSubmitting}
            placeholder="Alex Rivera"
            className={`mt-1.5 block w-full rounded-xl border bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 ${
              fieldErrors.name
                ? "border-rose-400 focus:border-rose-500 focus:ring-rose-200"
                : "border-slate-300 focus:border-indigo-500 focus:ring-indigo-100"
            }`}
          />
          {fieldErrors.name && (
            <p id="register-name-error" className="mt-1.5 text-xs text-rose-600">
              {fieldErrors.name}
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor="register-email"
            className="block text-sm font-medium text-slate-700"
          >
            Email address
          </label>
          <input
            id="register-email"
            name="email"
            type="email"
            autoComplete="email"
            value={values.email}
            onChange={(event) => handleChange("email", event.target.value)}
            aria-invalid={Boolean(fieldErrors.email)}
            aria-describedby={
              fieldErrors.email ? "register-email-error" : undefined
            }
            disabled={isSubmitting}
            placeholder="you@example.com"
            className={`mt-1.5 block w-full rounded-xl border bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 ${
              fieldErrors.email
                ? "border-rose-400 focus:border-rose-500 focus:ring-rose-200"
                : "border-slate-300 focus:border-indigo-500 focus:ring-indigo-100"
            }`}
          />
          {fieldErrors.email && (
            <p
              id="register-email-error"
              className="mt-1.5 text-xs text-rose-600"
            >
              {fieldErrors.email}
            </p>
          )}
        </div>

        <div>
          <div className="flex items-center justify-between">
            <label
              htmlFor="register-password"
              className="block text-sm font-medium text-slate-700"
            >
              Password
            </label>
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              className="text-xs font-medium text-indigo-600 hover:text-indigo-700"
            >
              {showPassword ? "Hide" : "Show"}
            </button>
          </div>
          <input
            id="register-password"
            name="password"
            type={showPassword ? "text" : "password"}
            autoComplete="new-password"
            value={values.password}
            onChange={(event) => handleChange("password", event.target.value)}
            aria-invalid={Boolean(fieldErrors.password)}
            aria-describedby="register-password-rules"
            disabled={isSubmitting}
            placeholder="Create a strong password"
            className={`mt-1.5 block w-full rounded-xl border bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 ${
              fieldErrors.password
                ? "border-rose-400 focus:border-rose-500 focus:ring-rose-200"
                : "border-slate-300 focus:border-indigo-500 focus:ring-indigo-100"
            }`}
          />
          {fieldErrors.password && (
            <p className="mt-1.5 text-xs text-rose-600">
              {fieldErrors.password}
            </p>
          )}

          <ul
            id="register-password-rules"
            className="mt-2.5 grid grid-cols-2 gap-1.5 text-xs"
          >
            {[
              { met: passwordRules.minLength, label: "8+ characters" },
              { met: passwordRules.hasUppercase, label: "Uppercase letter" },
              { met: passwordRules.hasLowercase, label: "Lowercase letter" },
              { met: passwordRules.hasNumber, label: "At least 1 number" },
            ].map((rule) => (
              <li
                key={rule.label}
                className={`flex items-center gap-1.5 ${
                  rule.met ? "text-emerald-700" : "text-slate-500"
                }`}
              >
                <span
                  aria-hidden="true"
                  className={`inline-block h-1.5 w-1.5 rounded-full ${
                    rule.met ? "bg-emerald-500" : "bg-slate-300"
                  }`}
                />
                {rule.label}
              </li>
            ))}
          </ul>
        </div>

        <div>
          <label
            htmlFor="register-confirm-password"
            className="block text-sm font-medium text-slate-700"
          >
            Confirm password
          </label>
          <input
            id="register-confirm-password"
            name="confirmPassword"
            type={showPassword ? "text" : "password"}
            autoComplete="new-password"
            value={values.confirmPassword}
            onChange={(event) =>
              handleChange("confirmPassword", event.target.value)
            }
            aria-invalid={Boolean(fieldErrors.confirmPassword)}
            aria-describedby={
              fieldErrors.confirmPassword
                ? "register-confirm-password-error"
                : undefined
            }
            disabled={isSubmitting}
            placeholder="Re-enter your password"
            className={`mt-1.5 block w-full rounded-xl border bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 ${
              fieldErrors.confirmPassword
                ? "border-rose-400 focus:border-rose-500 focus:ring-rose-200"
                : "border-slate-300 focus:border-indigo-500 focus:ring-indigo-100"
            }`}
          />
          {fieldErrors.confirmPassword && (
            <p
              id="register-confirm-password-error"
              className="mt-1.5 text-xs text-rose-600"
            >
              {fieldErrors.confirmPassword}
            </p>
          )}
        </div>

        <button
          type="submit"
          disabled={isSubmitting}
          className="mt-2 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm shadow-indigo-600/20 transition-all hover:bg-indigo-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isSubmitting && (
            <span
              aria-hidden="true"
              className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent"
            />
          )}
          {isSubmitting ? "Creating account..." : "Create Account"}
        </button>
      </form>
    </AuthFormShell>
  );
}
