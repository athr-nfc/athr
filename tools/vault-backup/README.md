# Vault backups

Every vault, every night, encrypted, off the live database.

## What it does

1. `backup.mjs` reads `users/` and `admin_recovery/` from the Realtime
   Database with an admin credential.
2. It encrypts the whole snapshot with AES-256-GCM under `BACKUP_KEY` and
   writes `backups/<date>/snapshot.enc` plus a `manifest.json` that holds only
   hashed vault ids, field counts and sizes.
3. The workflow stores that folder as a build artifact for 90 days.
4. It then deletes audit days older than 180 days, and local snapshots older
   than 90.

`restore.mjs` reads one snapshot, compares one vault against the live one, and
puts back only what is gone (missing fields, and fields that are now empty).
It reports before it writes, never prints a value, and records the restore in
the audit trail.

## Why this shape

- **Off the live database.** A bad write to the database cannot reach a
  snapshot that lives in a build artifact on GitHub.
- **Encrypted before it leaves the runner.** The repository is public, and
  artifacts of a public repository can be downloaded by any signed-in GitHub
  user. The key is a repository secret that never leaves the workflow, so the
  artifact is a sealed box.
- **No paid tier.** GitHub Actions is free for public repositories and these
  runs take seconds. Firebase's own automatic backups require the Blaze plan
  (storage billed around $0.026/GB/month in `europe-west` plus egress); this
  needs no billing account at all.
- **Restorable per vault, per day.** One file per day, one vault selected by
  name, one report before any write.

## Setting it up (needs one decision and five minutes)

1. **A database credential.** Either
   - the legacy **database secret**: Firebase console -> Realtime Database ->
     the three dots next to the database name -> *Manage database secrets* (a
     long string, no billing account needed), or
   - a **service account key**: Project settings -> Service accounts ->
     *Generate new private key* (a JSON file).
2. **A key for the snapshot.** Make one and keep a copy somewhere that is not
   GitHub (a password manager). Without it a snapshot cannot be opened:

   ```
   node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
   ```

3. In the repository: Settings -> Secrets and variables -> Actions, add
   `BACKUP_KEY` and exactly one of `FIREBASE_DB_SECRET` /
   `FIREBASE_SERVICE_ACCOUNT_JSON`.
4. Optional: a repository variable `FIREBASE_DB_URL` if the database address
   ever changes.
5. Run the workflow once by hand (Actions -> vault backup -> Run workflow) and
   check that the artifact appears.

## Restoring

```
# what the snapshot has that the live vault no longer does
node tools/vault-backup/restore.mjs --vault "yossif & jody" --date 2026-12-24

# put the missing and emptied fields back
node tools/vault-backup/restore.mjs --vault "yossif & jody" --date 2026-12-24 --apply

# overwrite particular fields on purpose
node tools/vault-backup/restore.mjs --vault "yossif & jody" --date 2026-12-24 --apply --keys g,s,title
```

Needs the same environment variables as the backup, run from the folder that
holds `backups/`.

## What it does not do

- It does not restore a vault that has been deleted entirely; that is a
  separate, deliberate step (`users/<vault>` is written whole only by hand).
- It does not keep a copy longer than 90 days by itself. For longer, add a
  second destination (a private repository or a bucket) - see the note in the
  pull request.

## Tests

Both tools that can delete or overwrite something have a test, and the backup
workflow runs them before it takes a snapshot:

```
node --test tools/vault-backup/prune.test.mjs tools/vault-backup/restore.test.mjs
```

`prune.test.mjs` pins the retention rule (which audit days may be deleted).
`restore.test.mjs` runs the restore for real against a local database: it
decrypts a snapshot, restores what was lost, leaves alone a field that changed
since, proves another vault is untouched, checks the audit entry, and runs a
second time to prove there is nothing left to do. Nothing in either test
touches the live database.
