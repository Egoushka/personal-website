---
title: "A cooking journal that a phone and an assistant can both edit"
date: "2026-12-22"
description: "recipes is one ASP.NET Core process and one SQLite file: versioned entries, text and meaning search, five MCP tools and signed phone-shell actions."
kind: build
project: "recipes"
topics: ["dotnet", "aspnet", "mcp", "self-hosting"]
searchTitle: "recipes: a self-hosted cooking journal with MCP and versions"
---

Most recipe apps want to be a social network. I wanted a place for recipes, techniques, things I made up, and numbers for a tool such as a gas oven dial, reachable from an AI assistant and from a phone shell, with no import from a link and no account to create. recipes is one ASP.NET Core process on .NET 10 with one SQLite file. It serves one owner behind one bearer token.

## An entry and its versions

An entry has a kind (`recipe`, `technique`, `creation` or `config`), a title, a Markdown body, tags, optional JSON data and an optional source URL. Every save adds a version, and old versions stay readable through `entry_get`. A save with no id creates version 1. A save with an id must pass the version it was based on; if the entry moved on in between, the save is refused with a conflict message that names both versions, so two devices do not silently overwrite each other.

The seeded entry is `e_oven-dial`. It maps marks 1 to 9 on a gas oven dial to degrees Celsius, flagged `measured: false` because it is the generic scale and not measured on my oven. `dial_convert` finds the two marks whose temperatures surround your number and interpolates between them, returning a decimal position and the nearest whole mark. Outside the marked range it returns an error. The docs note that gas ovens run 10 to 20 degrees off the printed scale, which is why a dial is a versioned entry with a `measured` flag rather than a constant.

## Search that degrades

Text search is SQLite full-text search. Meaning search sends the query and each entry's first 6,000 characters of text to an OpenAI-compatible embeddings endpoint you configure, then compares vectors. Hybrid search takes the best 50 from each list and merges them with reciprocal rank fusion. The default result limit is 10, clamped to 1 to 50.

The interesting case is a service that is down. An entry saved while the embedding endpoint is unreachable is stored without a vector. On the next start the service embeds what is missing and stops that round when a pass makes no progress, so an endpoint that stays down is not hammered. A hybrid query falls back to text and reports `mode_used` as `text`; asking for meaning search directly returns an error that says meaning search is unavailable. Search never blocks a save.

## Two front doors, one path

The MCP endpoint speaks HTTP at `/mcp` in stateless mode, with five tools: `entry_search`, `entry_get`, `entry_save`, `dial_convert` and `journal_stats`. The phone side is the approvals app: recipes describes a manifest with four screens (`home`, `entry`, `entry-new`, `oven`) and three actions, and the shell renders them. Screens carry an `ETag` and answer `304` to a matching `If-None-Match`. Shell actions are signed with an HMAC key shared with the shell and must be fresh; a signed time more than 10 minutes from the server clock is refused. The MCP tools and the shell endpoints call the same journal code, so a save from either side follows the same validation and version rules.

Both sit behind `Switchknife.McpGuard`. A bearer token is required, and a request with any `Origin` header is refused with 403, which keeps a web page open in a browser away from the local service. `/healthz` is open and reveals only the entry count.

## The 14-day test

The service reports whether the journal is being used. The window starts when the first real entry is saved — the seeded oven dial does not count — and lasts 14 days. It passes when at least 10 entries are saved in the window and at least 2 lookups hit an entry that was at least 24 hours old at the time. A lookup is an `entry_get` call or opening an entry screen. The README calls both thresholds starting values to calibrate. `GET /stats` and `journal_stats` return `not_started`, `running`, `passed` or `failed`, with the counts beside it.

## What it does not do

It is not a recipe importer: no import from a link, no photos or voice, no cook log with ratings. It is not multi-user. Meaning search needs an embeddings endpoint you provide, and without one it answers by text and says so. It is not Native AOT, and the repository has no NuGet package or binary download: you build from a clone or build the container image. The release workflow publishes `ghcr.io/egoushka/recipes` on version tags for `linux/amd64` and `linux/arm64`, though the quickstart says whether that package is public is not verified. The container runs as non-root uid 1654 and the database lives at `/data/recipes.db`, so mount a volume that uid can write. Settings, endpoints, tools and error messages are in the [recipes docs](/projects/recipes/docs/), with the project at [recipes](/projects/recipes/).
