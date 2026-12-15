---
title: "Nytka lets a recorder forget audio only after the server has it"
date: "2026-12-15"
description: "One rule at every hop: delete a copy only after the next one answers. How Nytka applies it to a pendant, a phone and a browser, and what it cannot see."
kind: build
project: "nytka"
topics: ["architecture", "self-hosting"]
searchTitle: "Never lose wearable audio: Nytka sync and coverage"
---

A pendant records all day and a phone is not always in range. Where should the one copy of a conversation live while the phone is away, and when may anything delete it? Nytka's answer is one rule, applied at every hop: a copy is deleted only after the next hop has answered that it has it.

## The rule, three times

**On the pendant.** An Omi stores audio while the phone is away, and Nytka reads it back when the phone returns. The pendant's copy is freed only up to the position the server accepted. The recorder's storage interface has a command to free positions below a given one, and a driver never sends a command that erases audio the server has not accepted.

**On the phone.** A stored chunk is never deleted until the server answers `200` or `202`. A timeout or a dead network leaves it in the queue, and a refusal parks it, still counted, so the pendant's copy is not freed past it. The exception is stated in the app's own notes: this covers stored chunks only. A live chunk has no second copy, so a refusal that can never succeed, such as a bad request, drops it.

**In the browser.** The [recorder page](/writing/nytka-without-a-pendant/) writes every chunk to the browser's own database before sending it and removes it only after the server answers `202` or `200`.

On the server, each processing run commits in one transaction, so a crash repeats work and never loses or duplicates it.

## Why the live chunk forced a second rule

The live chunk is where the rule runs out. If the server refuses a live chunk with a `400`, the app has nothing left to retry from. So a server must never refuse a chunk the app could not have known it would refuse. That mattered the moment a second audio codec arrived. A server that did not understand a codec would answer `400` to audio that was perfectly good, and the app would delete it.

The fix is that the server lists the codecs it decodes in `/api/v1/info`, and the app checks a recorder's codec against that list before it captures, and refuses the connection with a fixed sentence when it is missing. The refusal moves from after the audio exists to before. A server without the field is read as Opus only, so older servers keep working.

## Measuring what was lost

A rule cannot prove nothing was lost, so the server has a report: `GET /api/v1/coverage`. It reads diagnostics the app sends and answers how much of the audio the phone counted arrived, and lists the stretches that did not. It separates losses (a Bluetooth link loss, a ring buffer overrun, a missing chunk, audio that never arrived) from time that is not a loss (you muted the pendant, or you were away from it). Time with no diagnostics is reported as unobserved, which is unknown, not clean, and a week with hours of it counts as unmeasured.

The design starts from a problem: the pendant stops sending in silence, so the gap between two chunks cannot tell silence from a loss. That is why the app sends its own counters, and why the report has a section on what it cannot see.

## What it does not tell you

A clean report is not proof. It sees audio the phone counted. Audio the pendant never captured, because the battery died or the pendant was in a drawer, is invisible to it by construction.

The test I set myself has not been run: a week of wear with the official app uninstalled and no lost audio. Until it is, the rule is a design with unit tests behind it and a report that has not been through a week. The coverage report's phone-counter paths also assume 20 ms frames, so they do not yet read a recorder that sends 10 ms ones. Everything above is the plan for keeping audio. The result is the week, and it is not in.

## Receipts

- A pendant's copy is freed only past what the server accepted, and a driver never sends a command that erases unaccepted audio: `nytka-app/android@51249085f7bc:docs/devices.md`.
- A stored chunk is deleted only on `200` or `202`; a live chunk has no second copy: `nytka-app/android@51249085f7bc:CLAUDE.md`.
- The browser's queue removes a chunk only after `202` or `200`: `nytka-app/server@9ff62fc30523:docs/how-to/web-recorder.md`.
- One transaction per processing run: `nytka-app/server@9ff62fc30523:README.md`.
- A refused codec is lost audio unless the app knows before it captures; `codecs` in `/api/v1/info`, a missing field read as Opus only: `nytka-app/server@9ff62fc30523:docs/specs/multi-device.md`.
- The coverage report, its gap kinds, unobserved time, and the wear test: `nytka-app/server@9ff62fc30523:docs/how-to/operations.md`.
- Silence versus loss: `nytka-app/server@9ff62fc30523:docs/specs/coverage.md`.
- 20 ms frame assumption in phone-counter paths: `nytka-app/server@9ff62fc30523:docs/specs/multi-device.md`.
