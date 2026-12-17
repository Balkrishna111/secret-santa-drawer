# 🎅 Secret Santa Drawer: a Secret Santa Generator Where the Organizer Can Play Too

**A free, open-source Secret Santa name drawer for offices, families and friends.** Everyone draws their Secret Santa from a virtual hat on **one shared device**, on any day and in any order. Results are **encrypted with each player's own PIN**, so **nobody can see who got whom. That includes the organizer**, which means the person running the game can join in like everyone else.

No sign-ups, no emails, no accounts, no ads, no tracking. Clone it, run it, pass the laptop around. 🎁

![Node.js](https://img.shields.io/badge/Node.js-%3E%3D20.9-339933?logo=node.js&logoColor=white)
![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)
![Next.js](https://img.shields.io/badge/Next.js-16-000000?logo=next.js&logoColor=white)
![Express](https://img.shields.io/badge/Express-5-000000?logo=express&logoColor=white)
![Encryption](https://img.shields.io/badge/Encryption-AES--256--GCM-success)

---

## Table of contents

- [Why this Secret Santa generator?](#why-this-secret-santa-generator)
- [Quick start: clone and play in 2 minutes](#quick-start-clone-and-play-in-2-minutes)
- [How to play Secret Santa with this app](#how-to-play-secret-santa-with-this-app)
- [How the draw works](#how-the-draw-works)
- [How secure is it?](#how-secure-is-it)
- [FAQ](#faq)
- [Project structure](#project-structure)
- [Running the tests](#running-the-tests)
- [Starting over and cleaning up](#starting-over-and-cleaning-up)

---

## Why this Secret Santa generator?

Most online Secret Santa generators have the same two problems:

1. **The organizer sees everything.** Whoever enters the names, or whoever owns the spreadsheet or the website account, can usually peek at the pairs. So the organizer often doesn't get to play.
2. **Everyone must be present, or everyone needs an email.** Paper hats need everyone in one room at once. Websites want everyone's email address.

This app fixes both:

|                                                           |  Paper hat   | Typical website | **Secret Santa Drawer** |
| --------------------------------------------------------- | :----------: | :-------------: | :---------------------: |
| Organizer can play without knowing the pairs              |      ✅      |       ❌        |           ✅            |
| People can draw on different days                         |      ❌      |       ✅        |           ✅            |
| No emails or accounts needed                              |      ✅      |       ❌        |           ✅            |
| Nobody ever draws themselves                              | ❌ (redraw!) |       ✅        |           ✅            |
| Forgot who you got? Check again privately                 |      ❌      |       ✅        |   ✅ (with your PIN)    |
| Runs entirely on your own computer, nothing sent anywhere |      ✅      |       ❌        |           ✅            |

**Ideal for:** office Secret Santa, team gift exchanges, family Christmas draws, Kris Kringle, Wichteln, Amigo Secreto, Pollyanna, White Elephant planning and any **anonymous gift exchange** where people share one computer.

---

## Quick start: clone and play in 2 minutes

### What you need

- [Node.js](https://nodejs.org/) **20.9 or newer**
- [pnpm](https://pnpm.io/installation). If you don't have it: `npm install -g pnpm`
- [Git](https://git-scm.com/)

### 1. Clone the repository

```bash
git clone https://github.com/Balkrishna111/secret-santa-drawer.git
cd secret-santa-drawer
```

### 2. Start the backend (terminal 1)

```bash
cd backend
pnpm install
pnpm start
```

You should see `Secret Santa backend on http://localhost:4000`.

### 3. Start the frontend (terminal 2)

```bash
cd frontend
pnpm install
pnpm dev
```

### 4. Open the app

Go to **http://localhost:3000** in your browser. That's it, you're ready to draw. 🎄

> **Tip:** leave both terminals running for as long as the game lasts, even across several days. If you close them, just start them again: everything is saved in `backend/data.json`, so no draws are lost.

---

## How to play Secret Santa with this app

### Step 1: The organizer adds everyone's names

Type in the name of **every** player, **including people who are absent today**. They can draw when they're back.

- At least **3 players** are needed.
- Duplicate names are rejected, so use "Sam K." and "Sam P." if you have two Sams.
- You can fix typos and remove names **until the first person draws**. After that, the list is locked to keep the game fair.

Press **Start drawing** when the list is complete.

### Step 2: Players draw from the hat, one at a time

Each player, whenever they're at the device:

1. **Taps their own name** on the screen.
2. **Chooses a secret 4–6 digit PIN** and types it twice. _Don't let anyone watch!_
3. Presses **🎩 Draw from the hat**.
4. Sees their giftee full-screen: _"Alice, you are the Secret Santa for 🎁 Bob."_
5. Presses **Got it, hide** (or waits 20 seconds) and **passes the device on**.

Names that have drawn show **✓ Drawn**. Names still waiting show **Not drawn yet**.

### Step 3: Absent? Draw tomorrow

There's no deadline and no fixed order. People who are out today simply draw when they come back. Their name stays in the hat for others the whole time.

### Step 4: Forgot who you got? Check again

Tap your name, enter **your PIN** and your giftee appears again, visible only to you.

### Step 5: Everyone has drawn 🎄

When the last person draws, the screen shows **"Everyone has drawn 🎄 Happy gifting!"**. Now go shopping. 🛍️

### Organizer checklist

- ✅ Add all names before anyone draws, absent people too
- ✅ Tell everyone to **tap only their own name**: a draw can't be undone
- ✅ Tell everyone to **remember their PIN**: it's the only way to re-check
- ✅ Keep the two terminals running (or restart them) until everyone has drawn
- ✅ Play yourself! You can't see anyone else's result either

---

## How the draw works

The app works like a real hat of names, with one rule added so nobody gets stuck.

1. **Pick from the hat.** When you draw, the server picks a **cryptographically random** name (`crypto.randomInt`) from the names nobody has drawn yet, **never your own**.
2. **The last-two rule.** With a paper hat, the last person sometimes finds only their own name left and everybody has to redraw. This app prevents that: if only **one other person** still has to draw and **their name is still in the hat**, you get them. Everyone else gets a normal random pick. Nobody is ever left with themselves, and the game never needs a redraw.
3. **Lock it with your PIN.** Your result is encrypted with your PIN **before it is saved**. The server keeps no readable copy.

The result: everyone gives exactly one gift and receives exactly one gift, and nobody draws themselves. The test suite checks this over **26,000 simulated games** with 3 to 15 players drawing in random order.

---

## How secure is it?

### The short version

> 🔐 **Every result is locked with its owner's PIN using AES-256-GCM encryption.** The organizer, the person whose laptop it is and anyone who opens the data file see only scrambled text. **No screen and no API ever shows the list of who got whom.** That's why the organizer can play too.

### What's protected

| Threat                                                | Protected? | How                                                                                                                                           |
| ----------------------------------------------------- | :--------: | --------------------------------------------------------------------------------------------------------------------------------------------- |
| The organizer peeking at the pairs                    |     ✅     | Results are encrypted with each player's PIN. The organizer never knows anyone's PIN.                                                         |
| Someone opening `backend/data.json`                   |     ✅     | It contains names, ✓ drawn flags and encrypted blobs. No readable pairs.                                                                      |
| Guessing a giftee from the size of the encrypted data |     ✅     | The app encrypts a fixed-length ID, not the name, so every encrypted result is exactly the same size. "Bob" and "Bartholomew" look identical. |
| Working out pairs from the order people drew in       |     ✅     | Drawn names are stored **sorted**, not in draw order.                                                                                         |
| Someone tapping your name to see your result          |     ✅     | They need your PIN.                                                                                                                           |
| Guessing your PIN on the screen                       |     ✅     | After 5 wrong PINs, that name is locked for 1 minute.                                                                                         |
| Data leaking to the internet                          |     ✅     | Everything runs on your own machine. No emails, no analytics, no third-party services.                                                        |
| A result lingering on screen                          |     ✅     | The reveal hides itself after 20 seconds, and nothing is saved in the browser.                                                                |

### Under the hood

- **Key derivation:** each PIN goes through **scrypt** with a random 16-byte salt to create a 256-bit key. Every player gets a different salt.
- **Encryption:** **AES-256-GCM** with a random 12-byte nonce. GCM is _authenticated_ encryption, so a wrong PIN simply fails to decrypt. The PIN itself, or even a hash of it, is never stored.
- **Storage:** only encrypted results are written to disk. The server never saves a readable "Alice gave to Bob" record.
- **Crypto library:** Node.js's built-in `node:crypto`. No third-party crypto code.

You can read the whole security-relevant code in two small files: [`backend/lock.js`](backend/lock.js) (encryption) and [`backend/draw.js`](backend/draw.js) (the hat).

### Honest limits

This app is built to stop **curious coworkers and organizers from peeking**, which is the real risk at a Secret Santa. It is **not** designed to stop a determined attacker. Specifically:

- **Short PINs can be brute-forced offline.** A 4–6 digit PIN has at most a million combinations. Someone who copies `data.json` and writes a script could eventually crack it. scrypt makes each guess slow, but not impossible.
- **The server must know which names are taken**, so it never hands out the same name twice. Someone who deliberately copies `data.json` before and after a specific person draws could compare the two and see which name was taken.
- **Whoever runs the server could change its code** to log results before they're encrypted. If you need to rule that out, have someone who isn't playing run it.
- **The app trusts people to tap their own name.** A player who draws as someone else uses up that person's turn, and draws can't be undone.

For an office or family gift exchange, these are the same trust assumptions as a paper hat, with far better privacy for the organizer.

---

## FAQ

### Can the organizer play Secret Santa too?

**Yes. That's the whole point.** The organizer only types in names. Each result is encrypted with its owner's PIN, so the organizer can't see anyone's result and draws from the hat like everyone else.

### Do we need email addresses or accounts?

No. Players only need their name and a PIN they choose on the spot.

### What if someone is absent on the day of the draw?

Add their name anyway. They draw whenever they're back, and their name stays in the hat for others the whole time.

### Can someone draw their own name?

Never. The draw always excludes you, and the last-two rule makes sure nobody is left with only their own name.

### I forgot who I got. What now?

Tap your name and enter your PIN to see your giftee again.

### I forgot my PIN!

There's no recovery. That's what keeps it secret. Your options are to ask the group to start over (see [below](#starting-over-and-cleaning-up)), or to quietly figure it out by elimination at the party. 🙂

### Someone tapped the wrong name and drew for another person. Can we undo it?

Not without starting over. An undo would need someone to see the result. This is why the app asks _"Are you {name}?"_ before every draw.

### Can someone join after drawing has started?

No. The list locks at the first draw, so adding someone would mean starting over. Add everyone, absent people included, before anyone draws.

### Does it work on a phone or tablet?

The interface works on phones and tablets, but this repo is set up to run on one computer at `localhost`. The intended setup is one shared laptop.

### Is there a budget, wishlist or email feature?

No, on purpose. This is a simple, private, one-device name drawer. Agree on a budget in person!

### Does it need a database like Postgres?

No. A single small JSON file (`backend/data.json`) is all it needs.

---

## Project structure

```
secret-santa-drawer/
├── backend/                  # Node.js + Express API (port 4000)
│   ├── server.js             # Routes, storage, PIN lockout
│   ├── draw.js               # Hat draw + last-two rule
│   ├── lock.js               # scrypt + AES-256-GCM encryption
│   ├── draw.test.js          # Tests (node:test)
│   └── data.json             # Game state, created on first use (git-ignored)
└── frontend/                 # Next.js + React UI (port 3000)
    ├── app/page.tsx
    ├── components/secret-santa.tsx   # The whole UI
    └── next.config.ts        # Proxies /api/* to the backend
```

### API reference

| Method   | Endpoint                | What it does                                                 |
| -------- | ----------------------- | ------------------------------------------------------------ |
| `GET`    | `/api/state`            | List of names and who has drawn. **Never the pairs.**        |
| `POST`   | `/api/participants`     | Add a name (`{ name }`). Only before drawing starts.         |
| `DELETE` | `/api/participants/:id` | Remove a name. Only before drawing starts.                   |
| `POST`   | `/api/draw`             | Draw from the hat (`{ id, pin }`). Returns your giftee once. |
| `POST`   | `/api/reveal`           | Check your giftee again (`{ id, pin }`).                     |

### Configuration

| Variable      | Where    | Default                 | Purpose                                  |
| ------------- | -------- | ----------------------- | ---------------------------------------- |
| `PORT`        | backend  | `4000`                  | Port the API listens on                  |
| `BACKEND_URL` | frontend | `http://localhost:4000` | Where the frontend sends `/api` requests |

---

## Running the tests

```bash
cd backend
pnpm test
```

The tests check that:

- in 26,000 simulated games (3–15 players, random draw order), nobody draws themselves and everyone gives and receives exactly once
- the last-two rule picks the only safe name
- encryption works with the right PIN, fails with a wrong one and never stores the name in readable form

---

## Starting over and cleaning up

- **New game / start over:** stop the backend, delete `backend/data.json`, then start the backend again.
- **After the holidays:** delete the folder. Nothing is stored anywhere else.

---

### Keywords

Secret Santa generator · Secret Santa name drawer · Secret Santa picker · online Secret Santa draw · office Secret Santa app · anonymous gift exchange · Kris Kringle generator · Christmas name draw · gift exchange randomizer · encrypted Secret Santa · Secret Santa where the organizer can play · open-source Secret Santa · self-hosted Secret Santa · Node.js · React · Next.js · Express

**Happy gifting! 🎄🎁**
