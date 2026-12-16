"use client";

import { useLocale, useTranslations } from "next-intl";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { Icon } from "@/components/ui/icon";
import { MAX_QUESTION_LENGTH } from "@/domain/assistant";
import { Link, usePathname } from "@/i18n/navigation";
import { useGuest } from "./guest-context";

export interface Message {
  role: "user" | "assistant";
  content: string;
}

type Status = "idle" | "loading" | "unavailable" | "error";

/** Any component can open the assistant with `openAssistant()`. */
const OPEN_EVENT = "guest:open-assistant";
export function openAssistant() {
  window.dispatchEvent(new Event(OPEN_EVENT));
}

function openDialog(dialog: HTMLDialogElement | null, input: HTMLInputElement | null) {
  if (!dialog || dialog.open) return;
  dialog.showModal();
  input?.focus();
}

/** Pages with their own sticky action bar at the bottom: the floating button would cover it. */
const PAGES_WITH_ACTION_BAR = [/\/extras\/(?!orders)[^/]+$/, /\/cart$/];

/** "Une question ?": floating button on every tab, opens the guidebook assistant. */
export function AskButton({ history }: { history: Message[] }) {
  const t = useTranslations("guest.assistant");
  const locale = useLocale();
  const pathname = usePathname();
  const { token, basePath } = useGuest();
  const dialog = useRef<HTMLDialogElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const thread = useRef<HTMLDivElement>(null);
  const [messages, setMessages] = useState<Message[]>(history);
  const [status, setStatus] = useState<Status>("idle");
  const [draft, setDraft] = useState("");
  const hideButton = PAGES_WITH_ACTION_BAR.some((pattern) => pattern.test(pathname));

  const open = () => openDialog(dialog.current, input.current);
  const close = () => dialog.current?.close();

  useEffect(() => {
    const onOpen = () => openDialog(dialog.current, input.current);
    window.addEventListener(OPEN_EVENT, onOpen);
    return () => window.removeEventListener(OPEN_EVENT, onOpen);
  }, []);

  // A link inside the dialog (or the browser's back button) changes the page: do not leave the dialog over it.
  useEffect(() => dialog.current?.close(), [pathname]);

  // Keep the latest message in view.
  useEffect(() => {
    thread.current?.scrollTo({ top: thread.current.scrollHeight, behavior: "smooth" });
  }, [messages, status]);

  async function send(question: string) {
    const next: Message[] = [...messages, { role: "user", content: question }];
    setMessages(next);
    setDraft("");
    setStatus("loading");
    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ token, locale, question }),
      });
      if (response.status === 503) return setStatus("unavailable");
      if (!response.ok) return setStatus("error");
      const { answer } = (await response.json()) as { answer: string };
      setMessages([...next, { role: "assistant", content: answer }]);
      setStatus("idle");
    } catch {
      setStatus("error");
    }
  }

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    if (draft.trim() && status !== "loading") void send(draft.trim());
  }

  const suggestions = [t("suggestions.wifi"), t("suggestions.parking"), t("suggestions.checkout")];

  return (
    <>
      {!hideButton && (
        <button
          type="button"
          style={{ viewTransitionName: "guest-ask" }}
          className="btn btn-neutral fixed right-4 bottom-24 z-30 rounded-full shadow-soft lg:bottom-6"
          onClick={open}
        >
          <Icon name="chat" />
          {t("open")}
        </button>
      )}

      <dialog ref={dialog} className="modal modal-bottom sm:modal-middle" aria-labelledby="assistant-title">
        <div className="modal-box flex max-h-[85dvh] flex-col gap-0 p-0">
          <header className="flex items-center gap-3 border-b border-base-300 px-4 py-3">
            <span className="grid size-10 place-items-center rounded-full bg-primary/5 text-primary">
              <Icon name="sparkle" />
            </span>
            <div className="flex-1">
              <h2 id="assistant-title" className="font-semibold">
                {t("title")}
              </h2>
              <p className="text-xs text-muted">{t("subtitle")}</p>
            </div>
            <button type="button" className="btn btn-square btn-ghost" aria-label={t("close")} onClick={close}>
              <Icon name="close" />
            </button>
          </header>

          <div ref={thread} className="flex min-h-40 flex-1 flex-col gap-3 overflow-y-auto p-4" aria-live="polite">
            {messages.length === 0 && <p className="text-sm text-muted">{t("empty")}</p>}
            {messages.map((message, index) => (
              <p
                key={index}
                className={
                  message.role === "user"
                    ? "ml-auto max-w-[80%] rounded-2xl rounded-br-sm bg-primary px-4 py-2 text-sm text-primary-content"
                    : "mr-auto max-w-[88%] rounded-2xl rounded-bl-sm bg-base-200 px-4 py-2 text-sm"
                }
              >
                {message.content}
              </p>
            ))}
            {status === "loading" && (
              <p className="mr-auto flex items-center gap-2 rounded-2xl rounded-bl-sm bg-base-200 px-4 py-2 text-sm text-muted">
                <span className="loading loading-dots loading-xs" aria-hidden="true" />
                {t("thinking")}
              </p>
            )}
            {status === "unavailable" && (
              <div role="alert" className="alert">
                <span>
                  {t("unavailable")}{" "}
                  <Link href={`${basePath}/contacts`} className="link" onClick={close}>
                    {t("contactConcierge")}
                  </Link>
                </span>
              </div>
            )}
            {status === "error" && (
              <div role="alert" className="alert alert-error alert-soft">
                <span>{t("error")}</span>
              </div>
            )}
          </div>

          {messages.length === 0 && (
            <div className="flex flex-wrap gap-2 px-4 pb-4">
              {suggestions.map((suggestion) => (
                <button
                  key={suggestion}
                  type="button"
                  className="btn btn-sm rounded-full"
                  onClick={() => send(suggestion)}
                >
                  {suggestion}
                </button>
              ))}
            </div>
          )}

          <form onSubmit={onSubmit} className="flex flex-wrap gap-2 border-t border-base-300 p-4">
            <label className="input flex-1">
              <span className="sr-only">{t("inputLabel")}</span>
              <input
                ref={input}
                value={draft}
                onChange={(event) => setDraft(event.target.value)}
                placeholder={t("placeholder")}
                maxLength={MAX_QUESTION_LENGTH}
                enterKeyHint="send"
              />
            </label>
            <button
              className="btn btn-square btn-primary"
              disabled={!draft.trim() || status === "loading"}
              aria-label={t("send")}
            >
              <Icon name="send" />
            </button>
            <p className="w-full text-xs text-muted">{t("privacy")}</p>
          </form>
        </div>
        <form method="dialog" className="modal-backdrop">
          <button tabIndex={-1}>{t("close")}</button>
        </form>
      </dialog>
    </>
  );
}
