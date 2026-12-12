import Link from "next/link";
import { BrandLogo } from "@/components/BrandLogo";

interface AuthFormShellProps {
  title: string;
  subtitle: string;
  footerPrompt: string;
  footerLinkText: string;
  footerHref: string;
  children: React.ReactNode;
}

export function AuthFormShell({
  title,
  subtitle,
  footerPrompt,
  footerLinkText,
  footerHref,
  children,
}: AuthFormShellProps) {
  return (
    <div className="flex min-h-screen flex-col justify-center bg-slate-50 px-4 py-12 sm:px-6 lg:px-8">
      <div className="mx-auto w-full max-w-md">
        <div className="flex justify-center">
          <BrandLogo />
        </div>

        <div className="mt-8 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
          <div className="mb-6">
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              {title}
            </h1>
            <p className="mt-1.5 text-sm text-slate-600">{subtitle}</p>
          </div>

          {children}
        </div>

        <p className="mt-6 text-center text-sm text-slate-600">
          {footerPrompt}{" "}
          <Link
            href={footerHref}
            className="font-semibold text-indigo-600 hover:text-indigo-700 focus-visible:outline-none focus-visible:underline"
          >
            {footerLinkText}
          </Link>
        </p>
      </div>
    </div>
  );
}
