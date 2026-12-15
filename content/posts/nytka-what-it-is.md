---
title: "Self-hosting an Omi pendant means a Google Cloud project. Nytka is one install command."
date: "2026-12-15"
description: "Nytka keeps an Omi pendant's audio, transcripts and summaries on a server you run. What it does, who it is for, how to start, and what it has not proved yet."
kind: build
project: "nytka"
topics: ["self-hosting", "mcp", "dotnet"]
searchTitle: "Self-hosted Omi pendant server: Nytka install"
---

What does it take to keep the recordings from your Omi pendant on a machine you own? The vendor's own answer is its backend setup guide, and it asks for a Google Cloud project with Firebase, Redis, Pinecone and an OpenAI key, and ships no Compose file. The official app sends every recording to the vendor's cloud for transcription and summaries, and lets you swap only the transcription endpoint.

Nytka is the other answer. It is a server and an Android app that replace that cloud with a machine you run.

## What it does with a recording

The pendant sends audio to the Nytka app over Bluetooth. The app queues it on the phone and uploads it in chunks. The server drops the silence and sends only the speech to a transcription endpoint you choose, any one that speaks the OpenAI format. It groups the result into conversations. With a language model you choose, each closed conversation gets a title, a summary and tasks, and lasting facts about you become memories.

On top of that sit search and Ask, in Ukrainian and English, webhooks that tell your other tools about new conversations, and an MCP endpoint (Model Context Protocol, the way AI tools read data) so an assistant can read your conversations directly. It has 22 tools, 19 that read and 3 that write.

## Who it is for, and how to start

It is for someone who already wears an Omi pendant, or is ready to, and wants transcripts, search and summaries without the recordings leaving their own machine. It sets no quota. You pay your own server and whatever transcription and model providers you pick.

The start is one command on a Linux or macOS host with Docker:

```bash
curl -fsSL https://raw.githubusercontent.com/nytka-app/server/main/scripts/install.sh | bash
```

It writes a folder with a generated admin token and database password, and starts Postgres, the server, a local speech-to-text server and a local language model. That first run needs no account and no API key. The price is that local models are slower and less accurate than a hosted provider, so the install guide also covers pointing the server at one. The guide says the whole thing, including giving the phone an HTTPS address and pairing the app, takes about 15 minutes. That is the guide's claim, not a measurement: no one has yet timed a first-time install. The [quickstart](/projects/nytka/docs/quickstart/) and the [Android app page](/projects/nytka/docs/android-app/) are the how-to; this post is the why.

## The decision that shaped it

Times are capture times. A pendant stops sending when nobody is speaking, and Bluetooth drops frames, so counting samples and dividing by the sample rate gives a wrong clock. The server never does that. Audio carries the time it was captured, and conversations form by those times, not by when the audio arrived. A recording the pendant kept in its own storage while the phone was away still lands where it was spoken. The cost is that every stage downstream, from the voice detector to playback, has to carry a time with each frame instead of a simple count. How that holds up when something goes wrong is [its own post](/writing/nytka-custody/).

## What exists and what does not

The pendant that is supported is the Omi. [A Limitless pendant has a driver nobody has run on a real one](/writing/limitless-after-support/), and a phone with [no pendant at all can record](/writing/nytka-without-a-pendant/) through the app or a browser tab. There is no iOS app, no hosted version for people who do not self-host, and no OAuth sign-in for MCP clients.

It has not reached version 1.0. The milestone I have not met is a week of wear with the official app uninstalled and no lost audio, and the server has a coverage report to measure it. The second milestone is that someone other than me installs it from the docs and keeps using it. Today it has one user, and it is me.

If you try it, the thing most worth telling me is where the install guide was wrong for you.

## Receipts

- The vendor's backend needs a Google Cloud project, Firebase, Redis, Pinecone and an OpenAI key, with no Compose file: `nytka-app/server@9ff62fc30523:README.md`, the sentence "Running Omi's own backend instead takes a Google Cloud project", read 2026-12-15.
- Nytka sets no quota, and the install is one command: `nytka-app/server@9ff62fc30523:README.md`, "Quick start".
- 22 MCP tools, 19 read and 3 write: `nytka-app/server@9ff62fc30523:README.md`, the Numbers table.
- "About 15 minutes" is the guide's own wording: `nytka-app/server@9ff62fc30523:README.md`. No timed first-time install exists yet: the second-user milestone in `nytka-app/server@9ff62fc30523:ROADMAP.md`, a timed install by a stranger and a second person for a week, is still open.
- Not built: iOS app, hosted version, OAuth for MCP: `nytka-app/server@9ff62fc30523:README.md`, the line starting "Not here".
- One user, me: the Users reading on [the project page](/projects/nytka/).
