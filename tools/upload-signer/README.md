# The upload signer

Cloudinary's preset `zekra_vault_media` is signed-only, so every upload on the
site asks this function for a signature first. It lives here as source because
the running copy was uploaded straight to Cloudflare with no Git connection, and
when the studio broke on 29 Dec there was nothing to read or fix.

Where it runs today: a Cloudflare **Pages** project called `athr-upload-signer`
(`https://athr-upload-signer.pages.dev/sign`), direct upload, no Git connection.
A Worker of the same name also exists on the account and is still the default
Hello World template; it is not this function.

`worker.js` here is the replacement: it verifies the caller's Firebase ID token
against Google's public keys, accepts anonymous sessions on purpose (the studio
is used before a customer has an account), limits each uid per hour, and signs
only the presets it knows.

Secrets, set in the Worker settings and never in this file:

- `CLOUDINARY_API_KEY`
- `CLOUDINARY_API_SECRET`

Optional: bind a KV namespace as `RATE` for a durable per-uid limit. Without it
the limit is per-isolate and approximate.

## Moving to it

1. Paste `worker.js` into the Worker editor and Deploy.
2. Add the two secrets above in the Worker's settings.
3. Check it: a POST to `/sign` with an anonymous Firebase token must return a
   signature, and with no token must return 401.
4. Point `ZK_SIGNER` in `index-5.js`, `vault.html`, `demo.html` and `demo-11.js`
   at the new `/sign` URL in one commit, and bump the offline version.
5. Retire the Pages project so there is one signer, not two.
