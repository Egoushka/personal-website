---
title: "A small front door for hundreds of MCP tools, with a tap before every write"
date: "2026-12-22"
description: "switchboard shows an agent four small tools instead of hundreds, trims results before they reach the model, and holds every write for a Telegram tap."
kind: build
project: "switchboard"
topics: ["mcp", "self-hosting"]
searchTitle: "switchboard: an MCP front door with approval for writes"
---

An agent connected straight to my MCP gateway reads the definition of every tool behind that route before it starts on the task. Most of those tools will not be called in that session, and all of those definitions take up room in the context window. I wanted one small front door in front of the gateway: the agent asks for the tool it needs, gets a shorter answer back, and cannot change anything without a tap on my phone.

## What the saving looked like on paper

I measured what the front door could save on my own work. Ten chains of read-only MCP calls came from my Claude Code session transcripts, with the real arguments and recorded results. Each chain was replayed two ways. One arm made every call directly, so each tool call and its full result entered the context. The other ran a code-mode script over the same calls, so only the script and its final value entered. Across the 10 tasks, context fell from 78,848 tokens to 13,456, 82.9% less. I set a stop rule for the measurement: a saving under 30% meant archiving the project. The rule did not fire.

The number comes with limits, and they are in the docs. The scripts replay recorded results, token counts are characters divided by four, and schema discovery is left out of both arms. It says what code mode saved on ten tasks from one setup, not what every agent will save. `switchboard measure` prints a different number: the cost of a client's tool definitions before the first call.

## The shape of it

A scope in the config is one MCP endpoint at `/mcp/<scope>`, with one long-lived session to a gateway route whose tools the gateway has already merged. A scope with `writes: off` lists four tools: `search`, `describe`, `read` and `more`. Adding `writes: approve` adds `write`; turning on code mode adds `run`.

`search` ranks tools by words over the server name, its about line, the tool name and the description. `describe` returns the input schema with fields a model does not need stripped out. `read` runs a tool the config marks as read. `read` and `write` put the result through the same trimmer: drop empty values, apply an optional JMESPath `query`, write the JSON compactly, and cut the first page at 6,000 characters by default. The rest stays behind `more`, for 600 seconds by default. Past 5,000,000 characters, JSON is refused and the agent is asked to narrow the result.

The config decides which tools may write. A tool is read only when a `read:` regex on its server matches its name, or when the config trusts that server's annotations and the tool marks itself read-only. A server with no entry is all write, a `write:` regex beats a `read:` regex, and a tool with a destructive hint is always write.

## The tap

Every write stops at a Telegram bot. The message names the scope and the client, the tool, the agent's reason (up to 500 characters) and the arguments as JSON. Each string value is cut at 200 characters and shows the count it dropped, so a long first value cannot push a later argument out of sight. Zero-width and bidirectional control characters print as escapes. If the message would still take more than 2,500 characters, switchboard refuses the write and sends nothing.

Only a tap from one numeric Telegram user id counts. A second tap, a tap from another account or a tap after the deadline gets "expired or unknown" and changes nothing. The default wait is 50 seconds. On Approve the tool runs once with the arguments the message showed; after approval it is never retried on a new upstream session, and it runs to the end even if the client disconnects, for at most 300 seconds. If the upstream fails or stays silent, the result is unknown: the write may or may not have happened. The audit log writes a line before the call and a closing line with the outcome, and records a hash of the arguments rather than the arguments.

## Decisions that cost something

**The gateway keeps the keys.** switchboard accepts one bearer, the one the gateway sends; per-client keys and allow-lists stay in agentgateway. The price is that switchboard cannot be the only thing in front of the servers, does not merge servers itself, and serves MCP over Streamable HTTP only, with no stdio transport.

**The config overrules the tool's own label.** A tool cannot talk its way into `read` by setting `readOnlyHint`, and a destructive hint always puts it in `write`. The price is maintenance: every new read tool stays a write until a regex or a trusted annotation names it.

**One Telegram bot and one approver per process.** One tap covers one call; there is no standing approval for a tool or a client. Pending approvals live in memory, so a restart expires them, and an unreachable Telegram fails the write closed. The price is a phone and a bot in the loop for every change.

**State lives in memory.** Paged results are cached for 600 seconds and the oldest go first past the cache limit. The config is read once at start, so a change needs a restart. Nothing survives a restart except the logs and metrics.

## What exists and what does not

Version 1.2.0 is published as a container image and documented at [switchboard docs](/projects/switchboard/docs/), with the deploy config, approval setup, audit fields and every error message. The repository has 111 offline tests and a smoke test that runs the image behind a real agentgateway with a fake Telegram bot. The full guide is also linked from the [switchboard project page](/projects/switchboard/).

Not built, and not on the repository's roadmap: a stdio transport, config reload without a restart, approvals or paged results that survive a restart, a second approver or another approval channel, and a PyPI package. The name `switchboard` on PyPI belongs to another project. The repo publishes only the image.

## Receipts

- 10 tasks, from 78,848 to 13,456 tokens, 82.9% less, and the stop rule under 30%: `docs/guide/measurement.md` of Egoushka/switchboard at commit `590fd4dd`.
- First page 6,000 characters, result ceiling 5,000,000 characters, 600-second page cache, 300-second upstream and write waits: `docs/guide/how-it-works.md` at the same commit.
- 50-second approval timeout, 500-character reason, 200-character value cap, 2,500-character refusal, single-use approver: `docs/guide/approvals.md` at the same commit.
- Version 1.2.0 and 111 offline tests: `docs/guide/index.md` at the same commit.
