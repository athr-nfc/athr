# The `/chat` contract (for whoever wires the launcher)

`POST https://athr-companion.<you>.workers.dev/chat`

Headers: `Origin` (the site), `Authorization: Bearer <firebase idToken>`,
`content-type: application/json`.

```json
{
  "messages": [{"role": "user", "content": "إزاي أعمل ذكرى جديدة؟"}],
  "name": "روح",
  "knowledge": [{"id": "memories.create", "text": "..."}]
}
```

- `messages`: `user` and `assistant` only, newest last, max 8, each ≤ 1200 chars.
  A `system` message is dropped.
- `name`: her name, once the couple has given her one. Omit it before that.
- `knowledge`: only the sections that match the question, at most 4, 2400 chars
  each. The Worker ignores it when the question is not about the site.

The page gets her Firebase ID token with `firebase.auth().currentUser.getIdToken()`.

Success (`200`):

```json
{
  "ok": true,
  "reply": "…",
  "intent": "athr_help",
  "cap": {"reached": false, "account_left": 742, "global_left": 6100, "reset_at": "2026-12-27T00:00:00.000Z"},
  "usage": {"input_tokens": 2690, "output_tokens": 140, "neurons": 29}
}
```

Out of budget (`429`) — **switch to the no-model path, this is not an error**:

```json
{"ok": false, "error": "budget", "fallback": "no-model",
 "cap": {"reached": true, "scope": "account", "reset_at": "…"}}
```

Also `x-athr-cap: reached|ok` on every answer, `x-athr-intent`, and
`x-athr-budget-mode` (`durable-object` in production, `memory` locally).

Model failed (`502`) — same `fallback: "no-model"`, and the turn is not charged.

Other: `401` bad or missing token, `403` wrong origin or an anonymous account,
`413` body or conversation too large, `400` bad JSON.

`GET /health` needs no token and returns the day's budget.
