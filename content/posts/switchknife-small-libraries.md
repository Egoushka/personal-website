---
title: "Small .NET libraries for a service nobody is watching"
date: "2026-12-22"
description: "switchknife is a family of small .NET 10 packages: bi-temporal facts, a durable step journal, polling, migrations, an MCP guard, safe fetch and test helpers."
kind: build
project: "switchknife"
topics: ["dotnet", "postgres"]
searchTitle: "switchknife: small AOT .NET pieces for unattended services"
---

A service that runs without a person watching it needs a few unglamorous things. It has to know what was true yesterday and what the database believed yesterday. It has to record a side effect before running it, so a restart mid-step can finish or clean up. It has to keep polling after one failure, apply SQL scripts once, and keep a web page from calling its MCP endpoint. switchknife is a family of small .NET 10 libraries, MIT licensed in one repository, where each package does one of those jobs. The packages are built for Native AOT, do not depend on each other unless the page says so, and are released on their own tags. It is not a framework: no shared host, container or configuration system to adopt.

## The pieces

**Facts** stores bi-temporal facts in PostgreSQL. Rows are never edited: a new value retires the old one, so the database can answer both what was true at a time and what it knew at a time. `AsOfAsync`, `CurrentAsync` and `HistoryAsync` read it; `RetractAsync`, `RestoreAsync` and `SupersedeAsync` close values; `PurgeSourceAsync` deletes a source by replaying what remains. It needs the `btree_gist` extension, and it never calls a model or stores your source text.

**Journal** records a step's intent before the side effect and its result after, on SQLite. A completed key never runs again and returns its recorded result. A key whose attempt recorded intent but no outcome runs again with `Resumed = true`. Every commit is synced to disk with WAL, one process owns the file, and it is not a workflow engine: no timers, scheduling or distribution.

**Hosting** has `PollingService`. Since .NET 6 an exception leaving `ExecuteAsync` stops the whole host by default, so the base class catches what a poll throws, logs it, calls a failure hook, backs off by doubling the wait per consecutive failure up to a cap of 5 minutes by default, and resets on success. It polls once on start with no jitter, and every wait uses the `TimeProvider` you pass, so a fake clock drives tests.

**Migrations** applies embedded SQL scripts to PostgreSQL through DbUp, once each in name order, journalled in `schemaversions`. It creates a missing database, runs each script in its own transaction and has no down migrations and no lock between processes.

**McpGuard** guards an endpoint with three checks: any `Origin` header gets 403, a bearer token that is not an exact `Bearer {token}` gets 401, and an `AllowHosts` list checks the `Host` header. A null or empty token refuses every request, so a missing setting closes the endpoint. The token comparison is fixed-time for equal lengths only.

**SafeFetch** fetches a URL that untrusted input named without letting it reach the host's own network. It checks the URL and every redirect: `http` or `https` only, ports 80 or 443, no credentials, no private address literal, at most three redirects, never `https` to `http`. A guarded connector resolves the name once, refuses the connection if any answer is not a global unicast address, and connects to the address it checked. Page bodies cap at 1 MB, feeds at 5 MB, a host gap is 1 second and a timeout is 10 seconds. It has no robots.txt and no JavaScript rendering.

**Pace** paces one AI subscription's weekly allowance shared by several programs, with no I/O: you feed it readings and usage and ask whether a program may start. In `Observe` mode it always allows and reports what enforcement would have answered. **Knowledge** is retrieval over Facts plus an ideas chain whose statuses move from seed to testing, validated and earning; promotion needs a value hypothesis and a cheapest test. It never calls a model or the network.

**Testing.Http** is a stub `HttpMessageHandler` that records requests. **Testing.Postgres** starts one PostgreSQL container per test run with Testcontainers, migrates it, and truncates every table between tests while keeping `schemaversions`. Outside CI, a missing Docker engine sets `Unavailable` instead of throwing; in CI it fails.

## What it costs

Versions are early, so an API may change between minor releases. Journal.Postgres, Knowledge, Pace and SafeFetch were not on nuget.org when the guide was written and are built from a clone; the rest install from the package feed. Every package except Testing.Postgres is built with `IsAotCompatible`, takes no reflection-based JSON, and has a case in the AOT smoke sample; Testing.Postgres depends on Testcontainers, which has no AOT support. There is no hosted service and no shared host. The package pages, build rules and error messages are in the [switchknife docs](/projects/switchknife/docs/), with the project at [switchknife](/projects/switchknife/).
