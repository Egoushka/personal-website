---
title: "An agent's hands on a phone, behind a policy and a tap"
date: "2026-12-22"
description: "tin turns Android AppFunctions and Mac App Intents into MCP tools, with a deny-by-default policy, a tap for every write and money functions refused."
kind: build
project: "tin"
topics: ["mcp", "self-hosting"]
searchTitle: "tin: MCP phone tools behind a policy and a tap"
---

An agent that controls a phone usually does it the way a person with a screenshot would: look at the screen, guess a coordinate, tap. That is brittle when a dialog moves and impossible to audit. Android 16 gives apps a better surface: AppFunctions, typed functions with metadata and a JSON Schema. macOS has App Intents for the same idea. tin lists what a phone or a Mac offers and serves each function as an MCP tool, so an assistant can ask for "create an alarm" directly instead of tapping a clock icon.

tin is one Rust binary. On Android it runs as the shell user through Shizuku, serves MCP over HTTP on an abstract Unix socket named `@tin`, and the computer reaches it with `adb forward`. On a Mac it can serve over stdio. The call arguments never pass through a shell.

## Nothing runs unless the policy names it

The policy is one TOML file. Without it tin prints `no policy at <path>; every function is denied` and serves nothing. An `[[allow]]` rule names a package and a function, or `*` for every function of that package. `read_only = true` runs an app function at once and is only valid for functions that change nothing; an `[[approval]]` rule always holds the call.

System tools are different: tin knows which of its own verbs change state, so writes always wait for a tap, and putting `read_only` on a system rule is an error. `tin list --all` prints every tool with its verdict: `allow`, `approval`, `refuse` or `deny`. The policy parser rejects unknown keys.

Money has a hard floor under every rule. tin never runs a function that can move money, whatever the policy says: banking packages and any function id containing `topup`, `pay`, `transfer`, `purchase`, `buy`, `send_money` or `sendmoney` are refused. A false positive costs one unavailable tool; the other direction costs money. The same boundary repeats in the read tools: notifications leave banking apps out and count them, one-time codes print as `[code]` unless the package is named in `show_codes`, `screen_text` and `screen_marks` refuse while a banking app is in front, and `launch` refuses banking packages.

## The tap

A held call goes to the separate approvals server, where the owner taps Run in a phone app. The `[approvals]` table holds the server URL, a source name, and paths to a token file and an HMAC key file; the secrets stay out of the policy file. Without an `[approvals]` table, every call that needs approval is refused.

The default wait is 50 seconds. A call still waiting gets a ticket, and the `approval__wait` tool keeps waiting with that ticket and returns the result once the call ran. The optional callback listener serves only `POST /approvals/decision`. tin has no TLS and the approvals URL is `http://`, so this belongs on a private network, not the open internet.

## What the agent can reach

The Android read verbs are `notifications`, `usage`, `foreground_app`, `screen_text`, `screen_marks` (a screenshot with numbered boxes over tappable things), `battery` and `connectivity`. The write verbs are `tap`, `tap_mark`, `swipe`, `type_text`, `key`, `launch` and `settings_put`. On the Mac the read side covers memory, processes, stale build processes and launch agents; the writes are `kill`, `quit_app` and `unload_agent`. `kill` checks the process start time so a reused pid is never hit by mistake, and `unload_agent` refuses Apple agents. Speech tools are off by default; when enabled, `speech__transcribe` records until the speaker stops or a limit of 1 to 60 seconds passes, default 8, and returns the text.

The endpoint is `POST /mcp`; `GET /health` answers `{"ok":true}`. A request whose `Origin` or `Host` is not loopback gets 403, so a web page cannot drive the phone. Telemetry is off unless an OTLP/HTTP endpoint is configured; spans carry no arguments and no results, and an invalid endpoint logs that telemetry is off and keeps serving.

## Where it stops

It has no TLS, does not serve other users or work profiles, does not run on iOS, and does not pass App Intent parameters on the Mac yet. The licence is MIT except two Android folders under GPL-3.0. The commands, every policy key, the tool list and the error strings are in the [tin docs](/projects/tin/docs/), with the project at [tin](/projects/tin/).
