# Three-tier context and maintenance (development)

Deployment and acceptance evidence is recorded separately. Server installation does not establish live host event compatibility.

## Layers and accounting

- `chat.history` is the original transcript, unchanged by compaction.
- `chat.working_context` is a real host-authored summary plus retained raw messages. It exposes an immutable one-hour snapshot, exact coverage/evidence boundaries, a forward cursor, and paged JSON-byte budgets (default 60,000). Default recent-page reads disclose `first_cursor` for the full middle. Large source messages use explicit UTF-16 ranges, never silently sliced excerpts; original attachments are not implicitly read.
- `chat.context` and incoming notifications carry at most ten recent message records and a working-context reference. Both the complete event and the direct context response are bounded; preferred context 200,000 UTF-8 bytes is now strict, complete event maximum remains 262,144 bytes. Oversized content is an exact attachment or explicit original-text reference.

The capacity condition is **total working-context reference tokens > 400,000 after adding each new user or assistant message**. The summary and retained raw records both count. Exactly 400,000 does not trigger. System maintenance rows are not dialogue and do not count.

Reference counting is versioned: js-tiktoken 1.0.21, cl100k_base, independent JSON sections split into at-most-256-UTF-16-unit blocks without splitting surrogate pairs. Token blocks are cached in a bounded map. These explicit block boundaries bound pathological unbroken-word BPE cost; counts are deterministic for this format and are **not** claimed equal to any host model's actual prompt token count. JSON message source identity/role/attachment references count; binary attachment size is not guessed as tokens. Updating the counter format invalidates stored indexes.

## Triggers and host contract

The same durable request is triggered by either capacity or ten minutes of chat inactivity with unexamined input. Capacity takes priority. An idle check may update, prune, clear, or retain its summary. `unchanged` records a checkpoint but cannot resolve a capacity overflow. No 300k pre-trigger is added.

`chat.summary_due` is a separately subscribed MCP event. It is not a forged human message, a `chat.message` wake, or proof that a host read anything. It has its own callback, signing credentials, expiry, queue and generation. It does not overwrite the normal message subscription. No subscription means waiting, not execution. Subscribe from the authorized host and verify actual delivery before claiming autonomous idle maintenance works.

The host calls `chat.maintenance`:

1. `read` for current request/generation.
2. `claim` with stable request key and generation, binding the current summary revision and message snapshot with a 30-minute lease.
3. Read sources in pages; the host can perform bounded iterative summarization, but intermediate drafts do not advance formal coverage.
4. `complete` with real summary, exact contiguous `covered_through`, `evidence_through`, message citations and expected revision; or `unchanged` / `defer`.

Coverage and evidence differ: pruning an old completed topic based on a new message must not mark every intervening message summarized. Empty summaries are allowed through maintenance, and newer summary evidence is excluded from older historical snapshots. Writes remain source-validated, credential-filtered and CAS-protected. New arrivals remain raw. Old versions/history survive failure. Capacity submissions must reduce their claimed context, and fresh total is rechecked afterwards.

Delivery uses transactional attempt leases/tokens. New messages and claim/defer while a callback is in flight cannot be overwritten by the late result. Transport retries are bounded; explicit rejection is not retried as permission bypass. Successful webhook acceptance is not model execution. The old reply-time ten-message sampling hook is disabled; old continuation verification remains for already-issued tickets.

## Timeline status

`maintenance_statuses` in get/history/sync contains stable `cmN` IDs, an anchor message sequence, timestamps, state and display text. These rows scroll with conversation history and update in place. They are not pinned banners or fake mN messages. Waiting, running, complete and failed are distinguished. Idle requests now also create a timeline row. Missing/expired maintenance subscriptions remain visibly waiting; claiming shows inspection in progress, unchanged explicitly says no summary modification was needed, and new conversation activity records that the pending idle inspection was deferred. These rows do not increment message counts. TUI and web rendering merge them independently from dialogue, preserving quote/pending-input semantics.

## Verification and rollout

Run `npm run check` and `npm run build` in `gateway` to check and build the public source.

The Python TUI suite adds palette-wide badges, device-display names, quotation contrast, full-width statusbar titles, grapheme-safe cross-line navigation and selected-text copy dispatch. Actual POSIX PTY runs cover mouse-selection and forwarded copy-key sequences. This is not physical macOS/Windows clipboard validation. Apple Terminal may consume Command-C before the PTY; no global keyboard hooks or automatic clipboard replacement on selection were added.

Rollout remains gated on explicit publication/deployment approval, actual host event subscription, and target-terminal acceptance. Keep a backup of persisted state and the previous executable release. Rollback stops the new maintenance path without deleting original messages, summaries, or normal chat subscriptions. Do not claim completion while native copy or event integration is unverified.

## Snapshot scale and fixed summary reads

Snapshot and maintenance source fingerprints are stored in chunks of at most 100 messages and scanned in pages of 100. Claims scan retained raw history, preserve old summary citations, and may explicitly pin up to 100 additional historical citations. They do not rescan all compacted history. Chunk records are cleaned up on snapshot expiry, request completion/defer/lease expiry, and conversation deletion. Earlier inline records remain readable during upgrade.

When a summary does not fit a context page, its reference points to `chat.working_context` with `section=summary`, `snapshot_id`, and `offset`. Concatenate the returned JSON text parts in exact source-range order before parsing; their revision remains fixed even if a new summary is saved. Each complete serialized response follows the same requested byte budget.

## Installing from an active Bridge session

The macOS installer drains active Bridge operations before switching releases. When starting it through computer.exec, launch it detached with stdin closed and output redirected to a dedicated log, then let the initiating operation finish. Waiting for the installer in that same foreground operation makes it wait for itself. Check the receipt, active release, fresh connection, and protected settings before validating the installed package; recover an uncertain operation rather than launching a second installer. Keep the user’s existing chat window running.
