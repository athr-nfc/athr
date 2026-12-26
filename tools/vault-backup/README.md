# Vault backups

Every vault, every night, encrypted, off the live database.

## What it does

1. `backup.mjs` reads `users/` and `admin_recovery/` from the Realtime
   Database with an admin credential, plus the four private plant nodes that
   live outside `users/`: `knowme/` (Know Me answers), `dq/` (Question of the
   Day), `plant_meta/` (the plant's per-person flags) and `together/` (the
   Together block). Those four are the only place a couple writes something the
   room itself does not hold, so a vault restored from `users/` alone would come
   back with every private answer missing.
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

For the private nodes the rule is stricter, because they hold words a person
wrote about themselves:

- A **whole node that has disappeared** comes back (`knowme/<vault>/<side>/answers`,
  one `dq/<vault>/<day>/<side>` answer, `together/<vault>/custom`).
- **One answer missing from a node that is otherwise there is reported and left
  alone.** A single missing answer is far more likely to be something someone
  deleted on purpose than a bug, and a backup must never put words back in a
  person's mouth.
- **`plant_meta/` is snapshotted and never written back.** It is a live flag
  (the "ready to talk" signal and today's suggestion id), not content: restoring
  a three-day-old `ready` would tell a couple they had agreed to talk when they
  had not.
- The plant's own working record (`counts`, `memory`, `wall`, `conflict`, the
  Together day/deck/points/history/rounds) is snapshotted for reference and
  never restored; the room rebuilds it.

The report prints the private half as counts and paths only, never a value:
`private : 3 whole node(s) gone, 1 partial gap(s)`, then one line per node.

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

## How big the snapshot is

The snapshot holds text only: photos, voice notes and the song are Cloudinary
links, not bytes, so no media ever enters the artifact. `knowme/` is bounded by
the database rules (answers are capped at 400 characters, 50 questions, two
people: about 40 KB per vault at most). `dq/` and `together/` are not capped by
any rule today, so they grow with use - a few hundred bytes per vault per day at
most. The manifest now records the size of every root, so each night's log says
exactly what the snapshot weighs and which root grew:

```
[vault-backup] by root: users …B | admin_recovery …B | knowme …B | dq …B | plant_meta …B | together …B
```

## Tests

Both tools that can delete or overwrite something have a test, and the backup
workflow runs them before it takes a snapshot:

```
node --test tools/vault-backup/prune.test.mjs tools/vault-backup/restore.test.mjs tools/vault-backup/private-nodes.test.mjs
```

`prune.test.mjs` pins the retention rule (which audit days may be deleted).
`restore.test.mjs` runs the restore for real against a local database: it
decrypts a snapshot, restores what was lost, leaves alone a field that changed
since, proves another vault is untouched, checks the audit entry, and runs a
second time to prove there is nothing left to do. Nothing in either test
touches the live database.

`private-nodes.test.mjs` does the same for the nodes this backup grew: it takes
a real snapshot of a copy, decrypts it and checks every private node is inside,
checks the manifest carries no vault name and no answer, then damages the copy
the way a bad write would - one whole node gone, one single answer gone, a day's
answer gone, the Together questions gone, a plant flag gone - and proves what
comes back and what deliberately does not. It also runs a snapshot from before
this change (version 1, no private nodes) through restore, because that is the
file that would be used on the day this ships.
