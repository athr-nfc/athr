# Making the companion live: what to click, what it costs

This is the model layer only: one Cloudflare Worker that sits between the Athr
page and Workers AI. Nothing is deployed. No Cloudflare account exists yet, so
everything here was built and tested locally against a stub.

## What it is

`POST /chat` takes the conversation from the page and returns her reply.

- The Workers AI binding lives in the Worker. **No key is ever in the page.**
- The page sends the person's Firebase ID token. The Worker asks Google what
  that token is (`identitytoolkit`, using the public web API key already in
  `firebase-config.js`) and takes the identity from Google's answer. Anything
  the request says about who it is gets ignored.
- Anonymous accounts are refused. The order flow signs in anonymously, so
  without this rule anyone could spend the day's allowance from the shop page.
- Two caps, both under the free allowance: **7,000 neurons a day for the whole
  account** and **800 neurons a day per person**.
- When a cap is hit the Worker answers `429` with `cap.reached: true` and
  `fallback: "no-model"`, so the page switches to the no-model path instead of
  showing an error.
- No conversation is stored. The only thing kept is two integers per day.

## What it costs

Cloudflare's free plan gives **10,000 neurons a day**, resetting at 00:00 UTC
(2am in Cairo). Workers AI is included in the free plan; no card is needed.

| | |
| --- | --- |
| A turn, as this Worker is configured | ~32 neurons |
| The whole account per day (free) | ~215 turns |
| One person per day | ~25 turns |
| Paid plan, if it ever gets there | $0.011 per 1,000 neurons, so 1,000 turns ≈ **$0.35** |

Output tokens cost about three times input tokens, so the reply length matters
more than the question. `max_output_tokens` is 260; raising it spends faster.

## The clicks

You need a free Cloudflare account and Node on the laptop. From the repo:

```bash
cd worker
npx wrangler@latest login      # opens the browser, press Allow
npx wrangler@latest deploy     # prints https://athr-companion.<your>.workers.dev
```

Then:

1. Open `https://athr-companion.<your>.workers.dev/health` in a browser. It
   should say `ok: true`, the model name, and the day's budget.
2. Cloudflare dashboard → Workers & Pages → `athr-companion` → Settings →
   Variables. `FIREBASE_API_KEY`, `ALLOWED_ORIGINS`, `DAILY_NEURONS_GLOBAL`,
   `DAILY_NEURONS_PER_ACCOUNT` and `MODEL_ID` are already set from
   `wrangler.toml`. Change them here if you ever need to, not in the page.
3. Dashboard → Workers & Pages → Workers AI shows the day's neuron use.
4. The page needs that URL. Whoever wires the launcher sets it once; the origin
   `https://athr-nfc.github.io` is already allowed. A custom domain later is one
   more entry in `ALLOWED_ORIGINS`.

To undo everything: `npx wrangler@latest delete` (or delete the Worker in the
dashboard). The site falls back to the no-model path and nothing else breaks.

## Rules that are code, not prompt

These cannot be talked out of, by a person or by a prompt injection in the
knowledge file:

- who you are (Google's answer about the token, not the request body)
- anonymous accounts refused
- the model, the temperature, the token ceiling, the message count and length
- how much of the day's budget one person gets
- the page cannot send a `system` message; it is dropped
- knowledge text is capped and fenced as data
- nothing about the conversation is written down

## Running it without an account

```bash
node --test worker/tests/worker.test.mjs     # 24 checks, no network
node worker/harness/run.mjs                  # the ten Egyptian exchanges
```
