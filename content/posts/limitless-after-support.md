---
title: "My Limitless driver has never met a Limitless pendant"
date: "2026-12-15"
description: "Limitless stopped selling its pendant on 5 December 2025. Nytka has a driver for it that only a stand-in has run against. What it does, and how to test it."
kind: build
project: "nytka"
topics: ["architecture", "self-hosting"]
searchTitle: "Limitless pendant after support ends: keep recordings"
---

What happens to a pendant when the company that made it is bought? The Limitless Pendant is the case in front of me. Limitless says it is no longer selling it as of 5 December 2025, and that existing customers keep support throughout 2026. TechCrunch reports the same sale to Meta. No date after 2026 is published, so what happens to the app and its cloud after that is unknown. Owners keep a working pendant and may lose what reads it.

[Nytka](/writing/nytka-what-it-is/) supports more than one recorder, and one of them is a driver for this pendant. It has never run on one.

## What the driver is built to do

The maker publishes no protocol. The Omi project reverse-engineered one in an MIT-licensed connector, and Nytka's driver follows it, from a pinned commit. Read from that source, the pendant sends audio as Opus at 16 kHz, so the server's audio path does not change. It stores audio in flash pages, and the connector can ask for them and then tell the pendant which it may free.

That last step decided the shape of the driver. It frees a page only up to what the server has accepted, never before, so a driver that gets something else wrong still cannot destroy the pendant's only copy. The rest is smaller: a double press mutes, there is no single press and so no bookmark from the pendant, LED brightness is settable, and microphone gain is not.

## The test that cannot catch the mistake

The driver is tested against `FakeLimitless`, a stand-in that answers the way its source reads. That is the weakness, and it is the reason for the label. The driver and the stand-in both come from the same reading of the same connector, so if I misread it, both are wrong in the same way and the tests pass. A stand-in proves the driver does what I think the pendant does. It cannot prove what the pendant does.

I had two honest options: hide the driver until someone owns a pendant, or ship it and say what it is. I shipped it. The pairing screen offers Limitless and labels it as not verified on real hardware, the recorder docs say so in their first lines, and they say not to buy a Limitless Pendant for Nytka. What pairing proves is that the Bluetooth service answers. It proves nothing about recording.

One unknown is named in the docs rather than guessed: the frame length, 10 ms or 20 ms. If it is 10, the driver joins pairs into 20 ms packets so the server needs no change.

## What a Limitless owner can do today, with no driver at all

The server imports plain audio files and SRT, VTT and TXT transcripts, one request each, so whatever you can get out of the Limitless app can be loaded into Nytka and searched, summarised and read over MCP. That path needs no pendant driver and does not depend on mine.

## What I am asking for

If you own one, you are the first tester. The roadmap's bar for calling this done is a day with the pendant working and the Limitless app uninstalled. The useful report has four lines: did it pair, did a minute of speech become a conversation, did the pendant's stored audio sync after being out of range, and did the pendant still hold it until the sync finished. Open an issue on the [Android app's repository](https://github.com/nytka-app/android/issues) and say what happened, even if it is "nothing".

What this does not tell you: whether Limitless's own app keeps working after 2026, which no one has published, and whether the driver works, which no one has shown.

## Receipts

- Sales ended 5 December 2025, support promised throughout 2026, no date after it: `nytka-app/server@9ff62fc30523:docs/research/2026-10-20-wearables.md`, read from limitless.ai and TechCrunch on 2026-10-20.
- Opus at 16 kHz, flash pages, the pendant freed up to an acknowledged index: `nytka-app/server@9ff62fc30523:docs/research/2026-10-20-wearables.md`.
- Driver not verified on real hardware, tested only against `FakeLimitless`, do not buy a pendant for it: `nytka-app/android@51249085f7bc:docs/devices.md`.
- Freed only past what the server accepted, double press, no gain, frame length unknown, 10 ms pairs joined into 20 ms: `nytka-app/android@51249085f7bc:docs/devices.md`.
- Done when a pendant runs a day with no Limitless app, and an export imports: `nytka-app/server@9ff62fc30523:ROADMAP.md`.
- The import routes: `nytka-app/server@9ff62fc30523:docs/reference/api.md`.
