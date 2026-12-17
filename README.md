# Dunder Mifflin Shipment Tracker

A shipment of paper has gone missing, suppliers are running late and customers want answers. This project tracks every paper shipment in real time, so staff and customers see the same status the moment it changes.

Built with Next.js, TypeScript and Supabase for **Exceptions 2026, Path 4: The Dunder Mifflin Supply Chain Disaster**.

## What it does

| Page | Who | What it does |
|---|---|---|
| `/` | Anyone | Look up a shipment by tracking number |
| `/track/<number>` | Anyone with the number | Live status and timeline, without the customer's name |
| `/login` | Staff | Sign in. There is no public sign-up |
| `/shipments` | Staff | Live dispatch board, with a count for each status and a Late flag |
| `/shipments/new` | Staff | Create a shipment |
| `/shipments/<id>` | Staff | Live timeline and a form to record the next status |

A shipment can be **created**, **in transit**, **delayed**, **missing**, **out for delivery** or **delivered**. Only allowed moves are offered: a missing shipment can be found again, and delivered is final. A shipment is **Late** when its promised date has passed and it is not delivered.

## Progress

**Checkpoint 1: the shipment tracker**

- [x] Database: shipments, timeline, status rules, access rules and live signals
- [x] Public tracking page that updates by itself
- [x] Staff sign-in and live dispatch board
- [x] Demo simulator
- [x] End-to-end tests (20 passing)

## How it works

1. Staff record a new status for a shipment.
2. One database function checks that the person is staff and that the move is allowed, then saves the status and a timeline event together. A row lock stops two people updating the same shipment at once.
3. A database trigger sends an empty "changed" signal over Supabase Realtime.
4. Every open screen hears the signal and fetches the latest details. It fetches again after a dropped connection, so it can never be left showing an old status.

`lib/shipments.ts` is the only module that reads or writes shipments, so pages, server actions and scripts all follow the same rules. The allowed status moves are rows in a table, so the workflow can change without rewriting the app. Timeline events are never edited or deleted, which keeps a clean history for supplier and delivery analysis in later checkpoints.

## Security

- **Access rules live in the database.** Row-level security decides who can read, and tables accept no direct writes. Skipping the website gains an attacker nothing.
- **An account is not enough.** Only an administrator can mark someone as staff, so a stray sign-up sees nothing.
- **Tracking numbers can't be guessed.** Each carries 80 random bits, and a lookup never reveals the customer's name.
- **Visitors can listen but not talk.** Live channels accept no messages from browsers, only from the database.
- **History is permanent.** Not even staff can edit or delete a timeline event.
- **Input is checked on the server.** Every page is sent with a strict Content Security Policy and other protective headers.
- **The secret key never reaches the app.** Only the seed script and the tests use it.

## Run it locally

You need Node.js 22.12 or later and a free [Supabase](https://supabase.com) project.

1. Install dependencies:
   ```
   npm install
   ```
2. In the Supabase dashboard, open the SQL Editor and run each file in [`supabase/migrations`](supabase/migrations), oldest first.
3. Copy `.env.example` to `.env.local`, then fill in your project URL, publishable key, secret key, and a staff email and password. Git ignores `.env.local`.
4. Create the staff account:
   ```
   npm run seed
   ```
5. Build and start the app, then open http://localhost:3000:
   ```
   npm run build && npm start
   ```

For a live demo, run `npm run simulate` in a second terminal while the app is open. It creates five sample shipments, prints their tracking links and moves them along every few seconds until all are delivered.

**Recommended in the dashboard:** turn off **Allow new users to sign up** under Authentication, and turn on **Leaked password protection** if your plan offers it.

## Tests

```
npm run test:e2e
```

This builds the app and runs every end-to-end test in a real browser and against Supabase's public API, the way an attacker would reach it. The tests cover sign-in, creating and moving shipments, live updates without a reload, the status rules, simultaneous updates, the access rules and the security headers. Each test removes the data it creates. The results, with screen recordings, are saved in `.e2e/`.

## Project layout

```
app/                    pages and server actions
components/             live refresh, status badges, timeline, form field
lib/shipments.ts        the only module that reads or writes shipments
lib/supabase/           Supabase clients for the browser and the server
proxy.ts                session refresh and Content Security Policy
supabase/migrations/    tables, access rules, functions and live signals
scripts/                staff account seed and demo simulator
tests/                  end-to-end tests
```

## Read more

- [Glossary](GLOSSARY.md): what each term means
- [Design decisions](docs/adr): why access rules live in the database, and why live signals carry no data
