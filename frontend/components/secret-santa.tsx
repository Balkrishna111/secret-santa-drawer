"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";

type Participant = { id: string; name: string; drawn: boolean };
type State = { started: boolean; participants: Participant[] };

const HIDE_AFTER_SECONDS = 20;

async function api<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(path, {
    ...init,
    headers: { "Content-Type": "application/json" },
    cache: "no-store",
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(body.error ?? `Request failed (${res.status})`);
  return body as T;
}

const inputClass =
  "h-11 w-full rounded-lg border border-border bg-background px-3 text-base outline-none focus-visible:ring-3 focus-visible:ring-ring/50";

export function SecretSanta() {
  const [state, setState] = useState<State | null>(null);
  const [loadError, setLoadError] = useState("");
  const [editing, setEditing] = useState(true);
  const [selected, setSelected] = useState<Participant | null>(null);
  const [result, setResult] = useState<{ giver: string; receiver: string } | null>(null);

  const refresh = useCallback(() => {
    api<State>("/api/state").then(
      (s) => {
        setState(s);
        setLoadError("");
      },
      (e: Error) => setLoadError(e.message + " Is the backend running?"),
    );
  }, []);

  useEffect(refresh, [refresh]);

  if (result) {
    return (
      <Reveal
        {...result}
        onHide={() => {
          setResult(null);
          refresh();
        }}
      />
    );
  }

  if (!state) {
    return <Shell>{loadError ? <ErrorText text={loadError} /> : <p>Loading…</p>}</Shell>;
  }

  const showEditor = !state.started && editing;
  const allDrawn = state.participants.length > 0 && state.participants.every((p) => p.drawn);

  return (
    <Shell>
      {showEditor ? (
        <Editor
          participants={state.participants}
          onChange={setState}
          onDone={() => setEditing(false)}
        />
      ) : selected ? (
        <PinForm
          person={selected}
          onCancel={() => setSelected(null)}
          onResult={(receiver) => {
            setResult({ giver: selected.name, receiver });
            setSelected(null);
          }}
        />
      ) : (
        <>
          {allDrawn ? (
            <p className="rounded-lg bg-green-100 p-3 text-center font-medium text-green-900">
              Everyone has drawn 🎄 Happy gifting!
            </p>
          ) : (
            <p className="text-center text-muted-foreground">
              Tap <strong>your own</strong> name. Drawn already? Tap it again and enter your PIN to
              check.
            </p>
          )}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {state.participants.map((p) => (
              <button
                key={p.id}
                onClick={() => setSelected(p)}
                className={
                  "rounded-xl border-2 p-4 text-left transition-colors " +
                  (p.drawn
                    ? "border-green-600/30 bg-green-50 hover:bg-green-100"
                    : "border-red-600/30 bg-white hover:bg-red-50")
                }
              >
                <div className="truncate text-lg font-semibold">{p.name}</div>
                <div className="text-sm text-muted-foreground">
                  {p.drawn ? "✓ Drawn" : "Not drawn yet"}
                </div>
              </button>
            ))}
          </div>
          {!state.started && (
            <Button variant="ghost" onClick={() => setEditing(true)}>
              Edit names
            </Button>
          )}
        </>
      )}
    </Shell>
  );
}

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-6 px-4 py-10">
      <h1 className="text-center text-4xl font-bold tracking-tight">🎅 Secret Santa</h1>
      {children}
    </main>
  );
}

function ErrorText({ text }: { text: string }) {
  return text ? <p className="text-sm font-medium text-destructive">{text}</p> : null;
}

function Editor({
  participants,
  onChange,
  onDone,
}: {
  participants: Participant[];
  onChange: (s: State) => void;
  onDone: () => void;
}) {
  const [name, setName] = useState("");
  const [error, setError] = useState("");

  async function add(e: FormEvent) {
    e.preventDefault();
    try {
      onChange(await api<State>("/api/participants", { method: "POST", body: JSON.stringify({ name }) }));
      setName("");
      setError("");
    } catch (err) {
      setError((err as Error).message);
    }
  }

  async function remove(id: string) {
    try {
      onChange(await api<State>(`/api/participants/${id}`, { method: "DELETE" }));
    } catch (err) {
      setError((err as Error).message);
    }
  }

  return (
    <section className="flex flex-col gap-4">
      <p className="text-muted-foreground">
        Add <strong>everyone</strong> playing, including people who are absent today. The list locks
        when the first person draws.
      </p>
      <form onSubmit={add} className="flex gap-2">
        <input
          className={inputClass}
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Name"
          maxLength={40}
          autoFocus
        />
        <Button type="submit" size="lg" className="h-11 px-5">
          Add
        </Button>
      </form>
      <ErrorText text={error} />
      <ul className="divide-y rounded-lg border">
        {participants.length === 0 && <li className="p-3 text-muted-foreground">No names yet.</li>}
        {participants.map((p) => (
          <li key={p.id} className="flex items-center justify-between p-3">
            <span>{p.name}</span>
            <Button variant="ghost" size="sm" onClick={() => remove(p.id)}>
              Remove
            </Button>
          </li>
        ))}
      </ul>
      <Button size="lg" className="h-12 text-base" disabled={participants.length < 3} onClick={onDone}>
        {participants.length < 3 ? "Add at least 3 people" : `Start drawing (${participants.length} people)`}
      </Button>
    </section>
  );
}

function PinForm({
  person,
  onCancel,
  onResult,
}: {
  person: Participant;
  onCancel: () => void;
  onResult: (receiver: string) => void;
}) {
  const [pin, setPin] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const isNew = !person.drawn;

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!/^\d{4,6}$/.test(pin)) return setError("PIN must be 4–6 digits.");
    if (isNew && pin !== confirm) return setError("The PINs don't match.");
    setBusy(true);
    try {
      const { receiver } = await api<{ receiver: string }>(isNew ? "/api/draw" : "/api/reveal", {
        method: "POST",
        body: JSON.stringify({ id: person.id, pin }),
      });
      onResult(receiver);
    } catch (err) {
      setError((err as Error).message);
      setPin("");
      setConfirm("");
    } finally {
      setBusy(false);
    }
  }

  const pinProps = {
    className: inputClass + " text-center text-2xl tracking-[0.5em]",
    type: "password",
    inputMode: "numeric" as const,
    autoComplete: "off",
    maxLength: 6,
  };

  return (
    <form onSubmit={submit} className="mx-auto flex w-full max-w-sm flex-col gap-4">
      <h2 className="text-center text-2xl font-semibold">Are you {person.name}?</h2>
      {isNew ? (
        <p className="text-center text-sm text-muted-foreground">
          Choose a secret 4–6 digit PIN. You&apos;ll need it to check your person again later. Drawing
          can&apos;t be undone, so only continue if this is your name.
        </p>
      ) : (
        <p className="text-center text-sm text-muted-foreground">Enter your PIN to see your person again.</p>
      )}
      <input {...pinProps} value={pin} onChange={(e) => setPin(e.target.value)} placeholder="PIN" autoFocus />
      {isNew && (
        <input
          {...pinProps}
          value={confirm}
          onChange={(e) => setConfirm(e.target.value)}
          placeholder="Repeat PIN"
        />
      )}
      <ErrorText text={error} />
      <Button type="submit" size="lg" className="h-12 text-base" disabled={busy}>
        {isNew ? "🎩 Draw from the hat" : "Show my person"}
      </Button>
      <Button type="button" variant="ghost" onClick={onCancel}>
        Cancel, that&apos;s not me
      </Button>
    </form>
  );
}

function Reveal({ giver, receiver, onHide }: { giver: string; receiver: string; onHide: () => void }) {
  const [left, setLeft] = useState(HIDE_AFTER_SECONDS);

  useEffect(() => {
    if (left <= 0) {
      onHide();
      return;
    }
    const t = setTimeout(() => setLeft((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [left, onHide]);

  return (
    <div className="fixed inset-0 z-50 flex flex-col items-center justify-center gap-6 bg-red-700 p-6 text-center text-white">
      <p className="text-xl">{giver}, you are the Secret Santa for</p>
      <p className="text-6xl font-bold break-words">🎁 {receiver}</p>
      <p className="max-w-sm text-white/80">Remember it, keep it secret, then hide this before passing the device on.</p>
      <Button size="lg" variant="secondary" className="h-14 px-8 text-lg" onClick={onHide}>
        Got it, hide ({left}s)
      </Button>
    </div>
  );
}
