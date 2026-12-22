---
title: "A browser an agent drives while a person takes over at the password field"
date: "2026-12-22"
description: "An agent drives a browser over MCP while a person watches live, takes over at a login or captcha, and hands back with the pages kept from the agent."
kind: build
project: "periscope"
topics: ["mcp", "docker"]
searchTitle: "periscope: a shared browser with hand-off for logins"
---

An agent with a browser is usually trusted with either everything in the tab or nothing. As long as it only reads public pages, that is fine. The moment a checkout asks for a card, or a site sends a login code, the safe place for that step is still a person's hands. Most browser tools for agents have no way to hand the tab over, so the choice is to give the agent the password or stop.

periscope makes the browser shared. The agent drives a session over MCP, and the same session is open live in a web page you watch. When the agent reaches a step it must not do, it asks you to take over. You finish the step, press hand back, and the agent continues from a fresh snapshot. Pages you touched for a sensitive step stay withheld from the agent for the rest of the session.

## The parts

A Rust control plane owns sessions, saved profiles and memory limits. It speaks MCP at `/mcp`, REST and a WebSocket to an Angular UI. Each browser engine runs in its own container behind a small supervisor, and the control plane drives it over CDP or WebDriver BiDi.

There are four engines: `chromium` and `firefox` as the full engines, `moli` and `lightpanda` as lighter ones, plus a fifth tier, `fetch`, that reads a page as text without running scripts. With `engine: auto`, an agent session tries them in the order `moli`, `lightpanda`, `chromium`, `firefox`, `fetch`; a session a person drives prefers `chromium`, `moli`, `firefox`. When a page needs more, the session can move to a heavier engine and reports `escalatedFrom`. A session with an allow or deny policy is never moved to the fetch tier, and the fetch tier has no live view.

## Handing over

A hand-off moves control of one session between the agent and a person. The agent calls `handoff` with a reason; the call blocks and the session state becomes `needs-you`. You open the session in the UI, do the step in the live view, and press hand back. The agent's call returns the new URL and a fresh snapshot. You can also take over any session you can see without being asked; your input reaches the page only while you drive it, and copy, cut and paste key chords are dropped because every session on an engine shares one clipboard.

If the agent wants the page to decide when the step is done, it passes `done_when` to `handoff`, with a URL pattern or text to look for. periscope re-checks the page while you hold the session and returns control when the condition holds. Without an answer, the agent waits 1800 seconds by default; any action from you restarts the wait, and a timeout closes the session.

The agent cannot type into a password, card or one-time-code field. Snapshots show only `[value-hidden]` or `[filled]` for those fields, `type`, `select` and `fill_form` refuse them, and a screenshot is withheld while such a field holds a value. The agent calls `handoff` instead. After a hand-off for a reason that names a card, payment, checkout, billing, bank, password, sign-in, PIN or a one-time code, the pages you used stay withheld for the rest of the session; the agent gets only their scheme, host and port. For any other hand-off you can tick the option to keep the pages you used from the agent too.

## Decisions that cost something

**An engine per container, behind a proxy.** Each engine sits alone on its own network, with a read-only root filesystem, capabilities dropped and no-new-privileges. Every TCP connection goes through an exit proxy inside the container that resolves the host, refuses non-public addresses and connects only to the address it checked. Browser contexts deny geolocation, camera, microphone, notifications, clipboard access and downloads. The price is stated plainly: UDP does not pass an HTTP proxy, so the engines are told not to use WebRTC or QUIC and blocking private UDP addresses needs host firewall rules. Firefox has no request filter, so the address check there happens at `navigate` time, and the proxy catches later lookups only for TCP.

**The fetch tier skips scripts.** That makes it cheap for reading, with a check of every resolved address and at most 10 redirects, so DNS rebinding cannot swap the target. The price is that it cannot show a live view, and a session with a policy never drops to it.

**No published port.** periscope does not publish any port; you put your own reverse proxy in front of the control plane. The price is more setup, and there is no hosted service to skip it. Profiles are encrypted files in the data directory, tokens are stored as SHA-256 only, and the data directories are mode `0700` with files `0600`.

## What exists and what does not

periscope is at version 0.1.0, MIT licensed, with images published when a `v*` tag is pushed. The guides and the contract are at [periscope docs](/projects/periscope/docs/), and the project has a [project page](/projects/periscope/). Some behaviour is covered only by tests against fake endpoints, and those places are marked as not verified: the Chromium request filter, for one, and the commands that start each engine were not run against every real binary when they were written. Not built: a hosted service, UDP filtering by destination inside Compose, and an independent verification of the Chromium filter against the real engine. The docs say the real engine run in CI is what proves that one.

## Receipts

- 1800-second default hand-off wait: `docs/guide/handoff.md` of Egoushka/periscope at commit `d6630d03`.
- 10-redirect limit for the fetch tier: `docs/guide/safety.md` at the same commit.
- Version 0.1.0, four engines and a fifth fetch tier: `docs/guide/index.md` and `docs/guide/how-it-works.md` at the same commit.
- The refusal and withholding rules above: `docs/guide/safety.md`, `docs/guide/handoff.md` and `docs/contract.md` at the same commit.
