import { useEffect, useRef, useState, type FormEvent } from "react";
import { apiTokenSchema, type SaveApiTokenResult } from "@core/token-settings";

export function TokenSettings() {
  const [opened, setOpened] = useState(false);
  const [hasToken, setHasToken] = useState<boolean>();
  const [storage, setStorage] = useState<SaveApiTokenResult>();
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!opened) return;
    let active = true;
    window.thoughtzip.hasApiToken().then(
      (present) => {
        if (active) setHasToken(present);
      },
      () => {
        if (active) setError("Couldn’t check the saved token.");
      },
    );
    return () => {
      active = false;
    };
  }, [opened]);

  async function saveToken(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const field = input.current;
    const token = apiTokenSchema.safeParse(field?.value);
    if (!token.success || !field) {
      setError("Enter an API token.");
      return;
    }

    field.value = "";
    setSaving(true);
    setError("");
    try {
      setStorage(await window.thoughtzip.saveApiToken(token.data));
      setHasToken(true);
    } catch {
      setError("Couldn’t save the token. Enter it again to retry.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <details
      className="mt-5 rounded-2xl border border-[var(--line)] bg-white/85"
      onToggle={(event) => {
        if (event.currentTarget.open) setOpened(true);
        else if (input.current) input.current.value = "";
      }}
    >
      <summary className="cursor-pointer rounded-2xl px-5 py-3 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-[var(--focus)]">
        AI token settings
      </summary>
      <form
        className="space-y-3 border-t border-[var(--line)] px-5 py-4"
        onSubmit={saveToken}
      >
        <p id="token-help" className="text-sm text-[var(--muted)]">
          Thoughtzip stores one token on this device. If secure storage is
          unavailable, the token lasts until you quit. Saving makes no API
          calls.
        </p>
        <div className="flex max-w-xl flex-col gap-2 sm:flex-row">
          <label className="sr-only" htmlFor="api-token">
            AI API token
          </label>
          <input
            id="api-token"
            ref={input}
            type="password"
            autoComplete="off"
            maxLength={4096}
            required
            disabled={saving || (hasToken === undefined && !error)}
            aria-describedby="token-help"
            className="min-w-0 flex-1 rounded-lg border border-[var(--line)] bg-white px-3 py-2 text-sm focus-visible:outline-2 focus-visible:outline-[var(--focus)]"
          />
          <button
            type="submit"
            disabled={saving || (hasToken === undefined && !error)}
            className="rounded-lg bg-[var(--green)] px-4 py-2 text-sm font-semibold text-white hover:bg-[var(--green-dark)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus)] disabled:opacity-60"
          >
            {saving ? "Saving…" : hasToken ? "Replace token" : "Save token"}
          </button>
        </div>
        {error && (
          <p role="alert" className="text-sm text-red-800">
            {error}
          </p>
        )}
        {hasToken !== undefined && (
          <p
            role="status"
            className={
              storage === "session"
                ? "text-sm text-amber-900"
                : "text-sm text-[var(--muted)]"
            }
          >
            {storage === "session"
              ? "Secure storage is unavailable. The token will be cleared when you quit Thoughtzip."
              : storage === "encrypted"
                ? "An encrypted token is saved."
                : hasToken
                  ? "An API token is set."
                  : "No token is set."}
          </p>
        )}
      </form>
    </details>
  );
}
