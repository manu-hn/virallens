import Link from "next/link";
import { Navbar } from "@/components/Navbar";

const FEATURES = [
  {
    title: "Structured PDF Ingestion",
    description:
      "Upload PDFs up to 10 MiB. ViralLens extracts page boundaries, detects section headings, chunks content, and indexes semantic embeddings automatically.",
    badge: "PDF -> Chunks -> Vectors",
  },
  {
    title: "Verifiable Citations",
    description:
      "Every grounded answer returns exact source metadata: document filename, section heading, page number, and a verbatim excerpt from the retrieved passage.",
    badge: "Filename · Heading · Page",
  },
  {
    title: "Zero-Hallucination Guardrails",
    description:
      "When your uploaded documents lack enough evidence to answer reliably, ViralLens explicitly flags insufficient context instead of guessing.",
    badge: "Document-Only Grounding",
  },
  {
    title: "Private Cookie Sessions",
    description:
      "Authenticated workspace sessions use HttpOnly JWT cookies verified on every request against user token state—never exposed to browser storage.",
    badge: "HttpOnly Auth",
  },
];

const STEPS = [
  {
    step: "01",
    title: "Upload your PDF",
    detail:
      "Drop in research papers, technical specs, contracts, or reports. Text extraction and vector indexing run seamlessly.",
  },
  {
    step: "02",
    title: "Ask any question",
    detail:
      "Query your library in plain English. Semantic vector search retrieves the highest-signal passages across your documents.",
  },
  {
    step: "03",
    title: "Inspect cited evidence",
    detail:
      "Read concise answers backed by clickable page numbers, section headings, and verbatim source quotes.",
  },
];

export default function HomePage() {
  return (
    <div className="flex min-h-screen flex-col bg-slate-50 text-slate-900">
      <Navbar />

      <main className="flex-1">
        {/* Hero Section */}
        <section className="relative overflow-hidden border-b border-slate-200/80 bg-white">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 -top-40 -z-0 flex justify-center overflow-hidden blur-3xl"
          >
            <div className="h-72 w-[46rem] rounded-full bg-gradient-to-tr from-indigo-200/60 via-violet-200/50 to-sky-100/60 opacity-75" />
          </div>

          <div className="relative mx-auto grid max-w-6xl items-center gap-12 px-4 py-16 sm:px-6 sm:py-24 lg:grid-cols-12 lg:px-8">
            <div className="lg:col-span-6">
              <div className="inline-flex items-center gap-2 rounded-full border border-indigo-200 bg-indigo-50/80 px-3.5 py-1 text-xs font-medium text-indigo-700">
                <span className="h-1.5 w-1.5 rounded-full bg-indigo-600" />
                ViralLens RAG Workspace
              </div>

              <h1 className="mt-5 text-4xl font-bold tracking-tight text-slate-950 sm:text-5xl lg:leading-[1.1]">
                Chat With Your Documents.{" "}
                <span className="bg-gradient-to-r from-indigo-600 to-violet-600 bg-clip-text text-transparent">
                  Verify Every Claim.
                </span>
              </h1>

              <p className="mt-5 max-w-xl text-base leading-7 text-slate-600 sm:text-lg">
                Upload PDFs, ask focused questions, and get answers grounded
                strictly in your files—complete with document names, section
                headings, page numbers, and verbatim quotes.
              </p>

              <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
                <Link
                  href="/register"
                  className="inline-flex items-center justify-center rounded-xl bg-indigo-600 px-6 py-3 text-sm font-semibold text-white shadow-sm shadow-indigo-600/25 transition-all hover:bg-indigo-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2"
                >
                  Get Started Free
                </Link>
                <Link
                  href="/login"
                  className="inline-flex items-center justify-center rounded-xl border border-slate-300 bg-white px-6 py-3 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2"
                >
                  Sign In to Workspace
                </Link>
              </div>

              <dl className="mt-10 grid grid-cols-3 gap-6 border-t border-slate-100 pt-6 text-sm">
                <div>
                  <dt className="text-slate-500">Citations</dt>
                  <dd className="mt-1 font-semibold text-slate-900">
                    Page &amp; Section
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-500">Grounding</dt>
                  <dd className="mt-1 font-semibold text-slate-900">
                    Strict RAG Only
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-500">File Support</dt>
                  <dd className="mt-1 font-semibold text-slate-900">
                    PDF up to 10 MiB
                  </dd>
                </div>
              </dl>
            </div>

            {/* Interactive-style Preview Card */}
            <div className="lg:col-span-6">
              <div className="rounded-2xl border border-slate-200 bg-slate-950 p-5 text-slate-100 shadow-xl shadow-slate-900/10 sm:p-6">
                <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                  <div className="flex items-center gap-2">
                    <span className="h-2.5 w-2.5 rounded-full bg-rose-500/80" />
                    <span className="h-2.5 w-2.5 rounded-full bg-amber-400/80" />
                    <span className="h-2.5 w-2.5 rounded-full bg-emerald-400/80" />
                    <span className="ml-2 font-mono text-xs text-slate-400">
                      virallens / document-chat
                    </span>
                  </div>
                  <span className="rounded-md bg-emerald-500/10 px-2 py-0.5 font-mono text-[11px] text-emerald-300">
                    Grounded Answer
                  </span>
                </div>

                <div className="mt-5 space-y-4">
                  <div className="flex justify-end">
                    <div className="max-w-[85%] rounded-2xl rounded-tr-sm bg-indigo-600 px-4 py-2.5 text-sm text-white">
                      What is the maximum allowed PDF upload size and retention
                      requirement?
                    </div>
                  </div>

                  <div className="rounded-2xl rounded-tl-sm border border-slate-800 bg-slate-900/90 p-4 text-sm leading-relaxed text-slate-200">
                    <p>
                      Uploaded PDF documents are validated up to{" "}
                      <span className="font-semibold text-white">10 MiB</span>{" "}
                      per file, split into page-indexed chunks, and stored in
                      private user-scoped storage before vector indexing.
                    </p>

                    <div className="mt-4 rounded-xl border border-slate-800 bg-slate-950/80 p-3">
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span className="rounded-md bg-indigo-500/15 px-2 py-0.5 font-medium text-indigo-300">
                          Architecture-Spec.pdf
                        </span>
                        <span className="rounded-md bg-slate-800 px-2 py-0.5 text-slate-300">
                          2.1 Ingestion Pipeline
                        </span>
                        <span className="rounded-md bg-slate-800 px-2 py-0.5 font-mono text-slate-300">
                          Page 4
                        </span>
                      </div>
                      <p className="mt-2 border-l-2 border-indigo-500/60 pl-2.5 font-mono text-xs leading-5 text-slate-400">
                        &ldquo;Each uploaded PDF (max 10 MiB) is parsed by page
                        boundaries and indexed with section headings for
                        verifiable citation lookup.&rdquo;
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Feature Highlights */}
        <section id="features" className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <h2 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              Built for trustworthy document Q&amp;A
            </h2>
            <p className="mt-3 text-base text-slate-600">
              Every step from PDF upload to final answer is engineered around
              traceability, precision, and clear feedback.
            </p>
          </div>

          <div className="mt-10 grid gap-6 sm:grid-cols-2">
            {FEATURES.map((feature) => (
              <div
                key={feature.title}
                className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 shadow-xs transition-shadow hover:shadow-md"
              >
                <div>
                  <span className="inline-block rounded-lg bg-indigo-50 px-2.5 py-1 font-mono text-xs font-medium text-indigo-700">
                    {feature.badge}
                  </span>
                  <h3 className="mt-4 text-lg font-semibold text-slate-900">
                    {feature.title}
                  </h3>
                  <p className="mt-2 text-sm leading-6 text-slate-600">
                    {feature.description}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* How It Works */}
        <section
          id="how-it-works"
          className="border-y border-slate-200/80 bg-white py-16"
        >
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl">
              <h2 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                From raw PDF to cited insight in seconds
              </h2>
              <p className="mt-3 text-base text-slate-600">
                No complex setup. Sign in, upload a PDF, and start questioning
                your documents right away.
              </p>
            </div>

            <div className="mt-10 grid gap-6 md:grid-cols-3">
              {STEPS.map((item) => (
                <div
                  key={item.step}
                  className="rounded-2xl border border-slate-200 bg-slate-50/70 p-6"
                >
                  <span className="font-mono text-sm font-semibold text-indigo-600">
                    STEP {item.step}
                  </span>
                  <h3 className="mt-3 text-lg font-semibold text-slate-900">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-sm leading-6 text-slate-600">
                    {item.detail}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Grounding & CTA Banner */}
        <section id="trust" className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:px-8">
          <div className="flex flex-col items-start justify-between gap-8 rounded-3xl bg-slate-900 px-6 py-10 text-white sm:px-10 lg:flex-row lg:items-center">
            <div className="max-w-2xl">
              <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
                Ready to chat with your documents?
              </h2>
              <p className="mt-3 text-sm leading-6 text-slate-300 sm:text-base">
                Create an account to upload PDFs, run semantic search, and inspect
                page-level citations with built-in insufficient-context protection.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link
                href="/register"
                className="inline-flex items-center justify-center rounded-xl bg-indigo-500 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-indigo-400"
              >
                Create Account
              </Link>
              <Link
                href="/login"
                className="inline-flex items-center justify-center rounded-xl border border-slate-700 bg-slate-800 px-5 py-3 text-sm font-semibold text-slate-100 transition-colors hover:bg-slate-700"
              >
                Login
              </Link>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-200 bg-white py-8">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 text-xs text-slate-500 sm:flex-row sm:px-6 lg:px-8">
          <p>ViralLens — Document-Grounded RAG Workspace</p>
          <div className="flex items-center gap-5">
            <Link href="/login" className="hover:text-slate-900">
              Login
            </Link>
            <Link href="/register" className="hover:text-slate-900">
              Get Started
            </Link>
            <Link href="/dashboard" className="hover:text-slate-900">
              Dashboard
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
