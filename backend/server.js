import express from "express";
import { randomUUID } from "node:crypto";
import { existsSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { pickReceiver } from "./draw.js";
import { lock, unlock } from "./lock.js";

const PORT = Number(process.env.PORT) || 4000;
const DATA_FILE = fileURLToPath(new URL("./data.json", import.meta.url));
const PIN_RE = /^\d{4,6}$/;
const MAX_FAILS = 5;
const LOCKOUT_MS = 60_000;

// ---- storage (one small JSON file; every handler is synchronous, so no races) ----

function load() {
  if (!existsSync(DATA_FILE)) return { participants: [], takenIds: [] };
  return JSON.parse(readFileSync(DATA_FILE, "utf8"));
}

function save(state) {
  // Keep takenIds sorted so the file never records the order names were drawn in.
  state.takenIds.sort();
  const tmp = DATA_FILE + ".tmp";
  writeFileSync(tmp, JSON.stringify(state, null, 2));
  renameSync(tmp, DATA_FILE);
}

const hasStarted = (state) => state.participants.some((p) => p.drawn);

function publicState(state) {
  return {
    started: hasStarted(state),
    participants: state.participants.map(({ id, name, drawn }) => ({ id, name, drawn })),
  };
}

// ---- wrong-PIN lockout (in memory) ----

const fails = new Map(); // id -> { count, until }

function lockedOut(id) {
  const f = fails.get(id);
  return f && f.until > Date.now();
}

function recordFail(id) {
  const f = fails.get(id) ?? { count: 0, until: 0 };
  f.count += 1;
  if (f.count >= MAX_FAILS) {
    f.count = 0;
    f.until = Date.now() + LOCKOUT_MS;
  }
  fails.set(id, f);
}

// ---- routes ----

const app = express();
app.use(express.json());

const fail = (res, status, error) => res.status(status).json({ error });

app.get("/api/state", (_req, res) => {
  res.json(publicState(load()));
});

app.post("/api/participants", (req, res) => {
  const state = load();
  if (hasStarted(state)) return fail(res, 409, "Drawing has started; the list is locked.");

  const name = typeof req.body?.name === "string" ? req.body.name.trim() : "";
  if (!name || name.length > 40) return fail(res, 400, "Enter a name (max 40 characters).");
  if (state.participants.some((p) => p.name.toLowerCase() === name.toLowerCase())) {
    return fail(res, 409, `"${name}" is already on the list.`);
  }

  state.participants.push({ id: randomUUID(), name, drawn: false, box: null });
  save(state);
  res.status(201).json(publicState(state));
});

app.delete("/api/participants/:id", (req, res) => {
  const state = load();
  if (hasStarted(state)) return fail(res, 409, "Drawing has started; the list is locked.");

  const before = state.participants.length;
  state.participants = state.participants.filter((p) => p.id !== req.params.id);
  if (state.participants.length === before) return fail(res, 404, "Not found.");
  save(state);
  res.json(publicState(state));
});

app.post("/api/draw", (req, res) => {
  const { id, pin } = req.body ?? {};
  const state = load();
  const giver = state.participants.find((p) => p.id === id);

  if (!giver) return fail(res, 404, "Not found.");
  if (giver.drawn) return fail(res, 409, "You have already drawn. Use your PIN to check again.");
  if (typeof pin !== "string" || !PIN_RE.test(pin)) return fail(res, 400, "PIN must be 4–6 digits.");
  if (state.participants.length < 3) return fail(res, 400, "Add at least 3 people before drawing.");

  const takenIds = new Set(state.takenIds);
  const receiverId = pickReceiver(state.participants, takenIds, giver.id);
  const receiver = state.participants.find((p) => p.id === receiverId);

  giver.drawn = true;
  // Lock the receiver's id, not their name: ids all have the same length, so the
  // encrypted box can't hint at who it is through its size.
  giver.box = lock(receiver.id, pin);
  state.takenIds.push(receiverId);
  save(state);

  res.json({ receiver: receiver.name });
});

app.post("/api/reveal", (req, res) => {
  const { id, pin } = req.body ?? {};
  const state = load();
  const giver = state.participants.find((p) => p.id === id);

  if (!giver) return fail(res, 404, "Not found.");
  if (!giver.drawn) return fail(res, 409, "You haven't drawn yet.");
  if (lockedOut(id)) return fail(res, 429, "Too many wrong PINs. Wait a minute and try again.");
  if (typeof pin !== "string") return fail(res, 400, "Enter your PIN.");

  const receiverId = unlock(giver.box, pin);
  if (receiverId === null) {
    recordFail(id);
    return fail(res, 401, "Wrong PIN.");
  }
  fails.delete(id);
  res.json({ receiver: state.participants.find((p) => p.id === receiverId).name });
});

app.listen(PORT, () => {
  console.log(`Secret Santa backend on http://localhost:${PORT}`);
});
