# Reusable workflows

A workflow is a saved, named sequence of steps for one bot. All steps run in
order in one conversation, so each step sees the previous one's messages and
working folder. It is the explicit ordered chain that skills (the reusable
*instructions*) and routines (the *schedule*) do not give on their own.

Open one from **Automations → Workflows**. Creating, running and editing is
scoped to the person: another member of a Team Cloud sees their own list.

## What a step is

Each step has a title, a prompt and an optional gate.

- **Prompt.** Sent as a normal turn to the bot, in the run's own task
  conversation, with a short harness line saying which step it is. The step's
  words are the person's request; the bot does the work with its own tools.
- **Gate: wait for me.** The run parks before this step and appears in
  Recent runs with **Continue**. Nothing of that step is sent until the person
  continues it. Use it between "draft" and "send".

A gate is a sequencing control, not a second approval path. Every outward
action inside a step — a send, a purchase, a delete — still goes through the
central approval broker, the outbound hold and the spend guards, exactly as it
does in a chat turn.

## A run

`server/workflows.ts` owns the run:

| Status | Meaning |
| --- | --- |
| `queued` | Accepted; the first step is about to be sent. |
| `running` | The current step's turn is executing. |
| `waiting` | Parked on a step's gate, or the step left a card for the person. **Continue** moves on. |
| `completed` | Every step finished. |
| `failed` | A step's turn failed, could not start, or a restart cut it. The run does not rerun. |
| `cancelled` | The person stopped it; the turn is interrupted. |

Only one turn runs at a time. The next step starts when the previous turn
settles, so a workflow never races itself. A restart cannot know whether a cut
turn acted outward, so it fails the run visibly instead of risking the action
twice.

If a step's turn ends with an open approval or question card, the run parks
instead of sending the next step past a decision the person has not made. Answer
the card in the conversation, then press **Continue**.

## Why this is not a second agent runtime

The runner calls the same turn path as a message from the person, with the same
thread, model, tools, permissions and budget checks. It adds no scheduler (use
a routine to start one on a schedule), no memory store and no approval object.
Skills remain the place for reusable procedures a bot learns; a workflow is the
person's explicit sequence.

## API

| Call | Purpose |
| --- | --- |
| `GET /api/workflows` | The person's workflows. |
| `POST /api/workflows` | Create one: `{ botId, name, description?, steps: [{ title?, prompt, gate? }] }`. |
| `PATCH /api/workflows/:id` | Replace any of those fields. |
| `DELETE /api/workflows/:id` | Remove the workflow; runs already recorded stay. |
| `POST /api/workflows/:id/run` | Start a run. |
| `GET /api/workflows/runs` | The person's run history. |
| `GET /api/workflows/runs/:id` | One run. |
| `POST /api/workflows/runs/:id/continue` | Release a waiting run. |
| `POST /api/workflows/runs/:id/cancel` | Stop a run and interrupt its turn. |

Stored in `DATA_DIR/workflows.json` (mode `0600`), capped at 100 workflows and
100 recorded runs. Deleting the file resets the feature.

## Verification

```sh
pnpm exec vitest run server/workflows.test.ts server/routes/workflows.test.ts
```

The manager tests cover: steps run in order with each reply recorded; a gate
parks before its step and Continue sends it; a failed turn stops the sequence;
an open card parks the run; a restart never reruns a cut step; a dispatch that
cannot start fails the run; owner isolation. The route tests cover the wire
contract and client scope.
