---
title: "A browser tab can be a Nytka recorder, and I have not seen it run on a phone"
date: "2026-12-15"
description: "Nytka can record from a phone's microphone or any browser at /record/, with no pendant. How it keeps speech only, what it costs in security, what is untested."
kind: build
project: "nytka"
topics: ["self-hosting", "architecture"]
searchTitle: "Record from a browser to a self-hosted server"
---

Does a recorder have to be something you wear? For Nytka it no longer does. There are two ways in with no pendant: a switch in the Android app that records the phone's microphone, and a page the server serves at `/record/` that turns any browser into a recorder, on an iPhone, a laptop or a Chromebook.

Both send audio to the same route the pendant's audio takes, so everything after that is unchanged: silence dropped, transcription, conversations, summaries, search. This post is about the browser page.

## What the page does

It asks for the microphone once. A worklet cuts the sound into 20 ms frames at 16 kHz mono. A voice gate in the browser decides which frames sound like speech, keeping a little before it and a little after, and only those are encoded as Opus and sent. If the browser cannot encode Opus, as with an older Safari, it sends WAV files to the import route instead. The server drops silence again on its side, so the gate in the browser is a first pass, not the only one.

Every chunk is written to the browser's own database before it is sent, and removed only after the server answers that it has it. A dropped network or a down server leaves the chunk where it is, and retries back off. Each frame keeps the browser's clock from when it was captured, so a chunk that waited in the queue still lands in the conversation at the time it was spoken. The page installs to the home screen and the queue works offline.

## The decisions that cost something

**Audio, through the existing route.** The page posts to `POST /api/v1/chunks`, the route the Android app uses, so nothing new runs on the server: the page is part of the server image, and the same silence handling, transcription choice, time rules and search apply. The server also accepts text a phone has already transcribed, but no client sends it yet, so the price of this choice today is that the server does all the transcribing.

**The voice gate is a guess.** It is an energy gate: a frame is speech when it is a set multiple above the running noise floor. The docs call the numbers starting values, not measured ones. Echo cancellation and noise suppression are the browser's defaults, and they change what the gate hears.

**A full-access token.** The route the page posts to needs the admin scope, so the browser holds a token that can do everything. The docs say to use a device you trust, make a named token so it can be revoked alone, and revoke it when the device is gone. A scope that can only record is planned and needs a migration, so it is its own change. That is the largest price of the page.

**HTTPS or nothing.** A browser gives the microphone to a page only over HTTPS or on localhost. On plain HTTP the page says so and does not start.

## What is not known

The page has not been run on a real phone, or in every browser. What exists is tests: the encoder, the resampler, the gate and the queue run under Node, the page's headers run against a test host, and a chunk written by the page's own encoder becomes a conversation in the server's tests. That is a stand-in again, and I would not read it as "works on an iPhone".

The platform limit is known and it is a real one: a browser suspends a page that is not on screen. The page asks to keep the screen awake where the browser allows it, but a recording that must survive a locked phone needs the app or a pendant. The phone-microphone switch in the app has no battery measurement either.

If you try it, the report I would most like is what your browser did when the screen locked.

Setup is in [the server's page on recording from a browser](https://github.com/nytka-app/server/blob/main/docs/how-to/web-recorder.md); installing the server is in the [quickstart](/projects/nytka/docs/quickstart/), and the [first post in this series](/writing/nytka-what-it-is/) says what Nytka is.

## Receipts

- Frames, gate, Opus encode, WAV fallback, queue, capture times: `nytka-app/server@9ff62fc30523:docs/how-to/web-recorder.md`.
- HTTPS only, admin-scope token, planned recording-only scope: `nytka-app/server@9ff62fc30523:docs/how-to/web-recorder.md`.
- Not verified on real devices, background tabs suspended, gate values not measured: `nytka-app/server@9ff62fc30523:docs/how-to/web-recorder.md`.
- The phone microphone works with no pendant, battery not measured: `nytka-app/android@51249085f7bc:docs/devices.md`.
