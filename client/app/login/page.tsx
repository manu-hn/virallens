"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { AuthFormShell } from "@/components/auth/AuthFormShell";
import { useAuth } from "@/context/AuthContext";
import { ApiClientError } from "@/lib/api-client";
import {
  type FieldErrors,
  type LoginFormValues,
  validateLoginForm,
} from "@/lib/validation/auth";

function getSafeRedirectPath(redirectParam: string | null): string {
  if (!redirectParam || !redirectParam.startsWith("/")) {
    return "/dashboard";
  }
  if (redirectParam.startsWith("//")) {
    return "/dashboard";
  }
  return redirectParam;
}

function LoginFormContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { login, isAuthenticated, isLoading: isAuthLoading, hasLoggedOutInSession } =
    useAuth();

  const expired = searchParams.get("expired") === "1";
  const loggedOut = searchParams.get("loggedOut") === "1";
  const registered = searchParams.get("registered") === "1";
  const redirectPath = getSafeRedirectPath(searchParams.get("redirect"));

  const [values, setValues] = useState<LoginFormValues>({
    email: "",
    password: "",
  });
  const [fieldErrors, setFieldErrors] = useState<
    FieldErrors<keyof LoginFormValues>
  >({});
  const [apiError, setApiError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [showPassword, setShowPassword] = useState<boolean>(false);


  useEffect(() => {
  if (loggedOut) {
    setSuccessMessage(null);
    setApiError(null);
    setIsSubmitting(false);
  }
}, [loggedOut]);
  useEffect(() => {
    if (
      !isAuthLoading &&
      isAuthenticated &&
      !hasLoggedOutInSession &&
      !loggedOut &&
      !expired
    ) {
      router.replace(redirectPath);
    }
  }, [
    isAuthLoading,
    isAuthenticated,
    hasLoggedOutInSession,
    loggedOut,
    expired,
    redirectPath,
    router,
  ]);

  function handleChange(field: keyof LoginFormValues, nextValue: string) {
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

    const validationErrors = validateLoginForm(values);
    if (Object.keys(validationErrors).length > 0) {
      setFieldErrors(validationErrors);
      return;
    }

    setIsSubmitting(true);
    try {
      await login({
        email: values.email.trim().toLowerCase(),
        password: values.password,
      });
      setSuccessMessage("Signed in successfully. Redirecting to workspace...");
      router.replace(redirectPath);
    } catch (error) {
      if (error instanceof ApiClientError) {
        if (error.details && error.details.length > 0) {
          const nextFieldErrors: FieldErrors<keyof LoginFormValues> = {};
          for (const detail of error.details) {
            if (detail.field === "email" || detail.field === "password") {
              nextFieldErrors[detail.field] = detail.message;
            }
          }
          setFieldErrors(nextFieldErrors);
        }
        setApiError(error.message);
      } else {
        setApiError("An unexpected error occurred while signing in.");
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <AuthFormShell
      title="Welcome back"
      subtitle="Sign in to access your uploaded documents and RAG chat workspace."
      footerPrompt="Don't have an account?"
      footerLinkText="Get Started"
      footerHref="/register"
    >
      {expired && !apiError && !successMessage && (
        <div
          role="alert"
          className="mb-5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800"
        >
          Your session has expired or is no longer valid. Please sign in again.
        </div>
      )}

      {loggedOut && !apiError && !successMessage && (
        <div
          role="status"
          className="mb-5 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-700"
        >
          You have been signed out of the workspace.
        </div>
      )}

      {registered && !apiError && !successMessage && (
        <div
          role="status"
          className="mb-5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800"
        >
          Account created successfully. Please sign in with your credentials.
        </div>
      )}

      {apiError && (
        <div
          role="alert"
          className="mb-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
        >
          {apiError}
        </div>
      )}

      {successMessage && !loggedOut && (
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
            htmlFor="login-email"
            className="block text-sm font-medium text-slate-700"
          >
            Email address
          </label>
          <input
            id="login-email"
            name="email"
            type="email"
            autoComplete="email"
            value={values.email}
            onChange={(event) => handleChange("email", event.target.value)}
            aria-invalid={Boolean(fieldErrors.email)}
            aria-describedby={fieldErrors.email ? "login-email-error" : undefined}
            disabled={isSubmitting}
            placeholder="you@example.com"
            className={`mt-1.5 block w-full rounded-xl border bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 ${
              fieldErrors.email
                ? "border-rose-400 focus:border-rose-500 focus:ring-rose-200"
                : "border-slate-300 focus:border-indigo-500 focus:ring-indigo-100"
            }`}
          />
          {fieldErrors.email && (
            <p id="login-email-error" className="mt-1.5 text-xs text-rose-600">
              {fieldErrors.email}
            </p>
          )}
        </div>

        <div>
          <div className="flex items-center justify-between">
            <label
              htmlFor="login-password"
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
            id="login-password"
            name="password"
            type={showPassword ? "text" : "password"}
            autoComplete="current-password"
            value={values.password}
            onChange={(event) => handleChange("password", event.target.value)}
            aria-invalid={Boolean(fieldErrors.password)}
            aria-describedby={
              fieldErrors.password ? "login-password-error" : undefined
            }
            disabled={isSubmitting}
            placeholder="Enter your password"
            className={`mt-1.5 block w-full rounded-xl border bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 ${
              fieldErrors.password
                ? "border-rose-400 focus:border-rose-500 focus:ring-rose-200"
                : "border-slate-300 focus:border-indigo-500 focus:ring-indigo-100"
            }`}
          />
          {fieldErrors.password && (
            <p
              id="login-password-error"
              className="mt-1.5 text-xs text-rose-600"
            >
              {fieldErrors.password}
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
          {isSubmitting ? "Signing in..." : "Sign In"}
        </button>
      </form>
    </AuthFormShell>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-slate-50">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-indigo-600 border-t-transparent" />
        </div>
      }
    >
      <LoginFormContent />
    </Suspense>
  );
}
