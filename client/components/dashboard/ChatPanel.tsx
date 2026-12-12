"use client";

import { useEffect, useRef, useState } from "react";
import { CitationList } from "@/components/dashboard/CitationList";
import { ApiClientError } from "@/lib/api-client";
import {
  askDocumentQuestionApi,
  MAX_CHAT_QUESTION_LENGTH,
} from "@/lib/api/chat";
import type { ChatMessage, DocumentItem } from "@/types/api";

interface ChatPanelProps {
  selectedDocuments: DocumentItem[];
  completedCount: number;
  hasProcessingDocuments?: boolean;
}

const SUGGESTED_PROMPTS = [
  "Summarize the main points of the selected document.",
  "What key findings, metrics, or deadlines are mentioned?",
  "What recommendations or conclusions does the document state?",
];

let messageSequence = 0;
function createMessageId(prefix: string): string {
  messageSequence += 1;
  return `${prefix}-${messageSequence}`;
}

export function ChatPanel({
  selectedDocuments,
  completedCount,
  hasProcessingDocuments = false,
}: ChatPanelProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [question, setQuestion] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [composerError, setComposerError] = useState<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  const hasSelectedDocuments = selectedDocuments.length > 0;
  const selectedIds = selectedDocuments.map((doc) => doc.id);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isSending]);

  async function submitQuestion(rawQuestion: string) {
    const trimmed = rawQuestion.trim();
    setComposerError(null);

    if (!hasSelectedDocuments) {
      setComposerError(
        "Select at least one completed document from your library before asking a question."
      );
      return;
    }

    if (selectedDocuments.some((doc) => doc.status !== "completed")) {
      setComposerError(
        "One or more selected documents are not ready yet. Please wait for processing to complete."
      );
      return;
    }

    if (!trimmed) {
      setComposerError("Please enter a question about your documents.");
      return;
    }

    if (trimmed.length > MAX_CHAT_QUESTION_LENGTH) {
      setComposerError(
        `Question cannot exceed ${MAX_CHAT_QUESTION_LENGTH} characters.`
      );
      return;
    }

    const userMessage: ChatMessage = {
      id: createMessageId("user"),
      role: "user",
      content: trimmed,
      createdAt: new Date().toISOString(),
    };

    setMessages((prev) => [...prev, userMessage]);
    setQuestion("");
    setIsSending(true);

    try {
      const answerData = await askDocumentQuestionApi(trimmed, selectedIds);

      const assistantMessage: ChatMessage = {
        id: createMessageId("assistant"),
        role: "assistant",
        content: answerData.answer,
        citations: answerData.citations,
        insufficientContext: answerData.insufficientContext,
        createdAt: new Date().toISOString(),
      };

      setMessages((prev) => [...prev, assistantMessage]);
    } catch (error) {
      const errorText =
        error instanceof ApiClientError
          ? error.message
          : "Unable to generate an answer right now. Please try again.";

      const errorMessage: ChatMessage = {
        id: createMessageId("error"),
        role: "assistant",
        content: errorText,
        isError: true,
        createdAt: new Date().toISOString(),
      };

      setMessages((prev) => [...prev, errorMessage]);
    } finally {
      setIsSending(false);
    }
  }

  function handleFormSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSending) return;
    void submitQuestion(question);
  }

  function handleKeyDown(event: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      if (!isSending) {
        void submitQuestion(question);
      }
    }
  }

  return (
    <section
      aria-label="Document chat workspace"
      className="flex h-full min-h-[420px] flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs lg:min-h-[540px]"
    >
      {/* Chat Header */}
      <div className="flex flex-col gap-2 border-b border-slate-200/80 px-4 py-3 sm:px-5 sm:py-3.5">
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <h1 className="text-sm font-semibold text-slate-900">
              Document Chat
            </h1>
            <p className="text-xs text-slate-500">
              Answers are grounded strictly in your selected completed PDFs.
            </p>
          </div>

          {messages.length > 0 && (
            <button
              type="button"
              onClick={() => setMessages([])}
              disabled={isSending}
              className="shrink-0 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-900 disabled:opacity-50"
            >
              Clear chat
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {hasSelectedDocuments ? (
            selectedDocuments.map((doc) => (
              <span
                key={doc.id}
                className="inline-flex max-w-full items-center gap-1 truncate rounded-md bg-indigo-50 px-2 py-0.5 text-[11px] font-medium text-indigo-700"
                title={doc.filename}
              >
                <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-indigo-500" />
                <span className="truncate">{doc.filename}</span>
              </span>
            ))
          ) : (
            <span className="inline-flex items-center rounded-md bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-800">
              {hasProcessingDocuments
                ? "Processing uploaded documents — ready to chat once complete"
                : completedCount === 0
                  ? "Upload a PDF to prepare it automatically for chat"
                  : "Select at least one completed document from the library"}
            </span>
          )}

          {hasSelectedDocuments && hasProcessingDocuments && (
            <span className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2 py-0.5 text-[11px] text-slate-600">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-indigo-500" />
              New upload processing in background
            </span>
          )}
        </div>
      </div>

      {/* Messages Area */}
      <div className="flex-1 overflow-y-auto bg-slate-50/50 px-4 py-5 sm:px-6">
        {messages.length === 0 ? (
          <div className="mx-auto flex h-full max-w-lg flex-col items-center justify-center py-8 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600">
              <svg
                className="h-6 w-6"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={2}
                aria-hidden="true"
              >
                <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
              </svg>
            </div>

            <h2 className="mt-4 text-base font-semibold text-slate-900">
              Ask a question about your documents
            </h2>
            <p className="mt-1.5 text-sm text-slate-600">
              {hasSelectedDocuments
                ? `${selectedDocuments.length} completed document${selectedDocuments.length === 1 ? "" : "s"} selected. Ask anything to receive a cited response.`
                : hasProcessingDocuments
                  ? "Your uploaded PDF is currently being extracted and indexed. It will become available for chat automatically once completed."
                  : completedCount > 0
                    ? "Select one or more completed documents from your Document Library to begin chatting."
                    : "Upload a PDF and ViralLens will automatically prepare it for RAG chat."}
            </p>

            <div className="mt-6 flex w-full flex-col gap-2">
              {SUGGESTED_PROMPTS.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  onClick={() => void submitQuestion(prompt)}
                  disabled={isSending || !hasSelectedDocuments}
                  className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-left text-xs font-medium text-slate-700 transition-all hover:border-indigo-300 hover:bg-indigo-50/40 hover:text-indigo-900 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {prompt}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            {messages.map((message) => {
              const isUser = message.role === "user";

              if (isUser) {
                return (
                  <div key={message.id} className="flex justify-end">
                    <div className="max-w-[85%] rounded-2xl rounded-tr-sm bg-indigo-600 px-4 py-3 text-sm leading-relaxed text-white shadow-xs sm:max-w-[75%]">
                      <p className="whitespace-pre-wrap break-words">
                        {message.content}
                      </p>
                    </div>
                  </div>
                );
              }

              return (
                <div key={message.id} className="flex justify-start">
                  <div
                    className={`max-w-[92%] rounded-2xl rounded-tl-sm border p-4 text-sm leading-relaxed shadow-xs sm:max-w-[82%] ${
                      message.isError
                        ? "border-rose-200 bg-rose-50 text-rose-800"
                        : message.insufficientContext
                          ? "border-amber-200 bg-amber-50/70 text-slate-800"
                          : "border-slate-200 bg-white text-slate-800"
                    }`}
                  >
                    {message.insufficientContext && (
                      <div className="mb-2 inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800">
                        <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
                        Insufficient Context
                      </div>
                    )}

                    {message.isError && (
                      <div className="mb-1.5 text-xs font-semibold text-rose-700">
                        Request Error
                      </div>
                    )}

                    <p className="whitespace-pre-wrap break-words">
                      {message.content}
                    </p>

                    {message.citations && message.citations.length > 0 && (
                      <CitationList citations={message.citations} />
                    )}
                  </div>
                </div>
              );
            })}

            {isSending && (
              <div className="flex justify-start">
                <div className="rounded-2xl rounded-tl-sm border border-slate-200 bg-white px-4 py-3 shadow-xs">
                  <div className="flex items-center gap-2 text-xs font-medium text-slate-600">
                    <span className="flex gap-1">
                      <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-indigo-500 [animation-delay:-0.3s]" />
                      <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-indigo-500 [animation-delay:-0.15s]" />
                      <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-indigo-500" />
                    </span>
                    Searching chunks &amp; generating cited answer...
                  </div>
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>
        )}
      </div>

      {/* Composer */}
      <form
        onSubmit={handleFormSubmit}
        className="border-t border-slate-200 bg-white p-3 sm:p-4"
      >
        {composerError && (
          <p role="alert" className="mb-2 text-xs text-rose-600">
            {composerError}
          </p>
        )}

        <div className="flex items-end gap-2 sm:gap-2.5">
          <div className="min-w-0 flex-1">
            <label htmlFor="chat-question-input" className="sr-only">
              Ask a question about your uploaded documents
            </label>
            <textarea
              id="chat-question-input"
              rows={2}
              value={question}
              onChange={(event) => {
                setQuestion(event.target.value);
                if (composerError) setComposerError(null);
              }}
              onKeyDown={handleKeyDown}
              maxLength={MAX_CHAT_QUESTION_LENGTH}
              disabled={isSending || !hasSelectedDocuments}
              placeholder={
                hasSelectedDocuments
                  ? "Ask a question about your selected PDFs... (Enter to send)"
                  : "Select a completed PDF from the Document Library to ask questions..."
              }
              className="block w-full resize-none rounded-xl border border-slate-300 bg-slate-50/50 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-100 disabled:cursor-not-allowed disabled:opacity-60"
            />
          </div>

          <button
            type="submit"
            disabled={
              isSending ||
              !hasSelectedDocuments ||
              question.trim().length === 0
            }
            className="inline-flex h-11 shrink-0 items-center justify-center gap-1.5 rounded-xl bg-indigo-600 px-4 text-sm font-semibold text-white shadow-sm shadow-indigo-600/20 transition-all hover:bg-indigo-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <span>Send</span>
            <svg
              className="h-4 w-4"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={2}
              aria-hidden="true"
            >
              <line x1="22" y1="2" x2="11" y2="13" />
              <polygon points="22 2 15 22 11 13 2 9 22 2" />
            </svg>
          </button>
        </div>

        <div className="mt-1.5 flex items-center justify-between gap-2 text-[11px] text-slate-400">
          <span className="min-w-0">
            Only facts found in your selected documents are returned.
          </span>
          <span className="shrink-0 font-mono">
            {question.length}/{MAX_CHAT_QUESTION_LENGTH}
          </span>
        </div>
      </form>
    </section>
  );
}
