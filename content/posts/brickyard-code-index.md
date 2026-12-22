---
title: "Index a repository's parts before writing another function"
date: "2026-12-22"
description: "brickyard parses a repository into a local SQLite index of its functions and types, so you or an agent can check what exists before writing new code."
kind: build
project: "brickyard"
topics: ["mcp", "architecture"]
searchTitle: "brickyard: a local code index to check what already exists"
---

Before writing a function, the useful question is whether one already does the job. In a repository you know, grep can miss it because the name is different from the word you guessed. An agent knows the repository even less and will happily add a second helper beside an existing one. I wanted a local index that takes plain words and returns definitions with their file and line, with no embeddings and no server to run.

## What the index finds

A part is one definition: a function, method, class, struct, trait, interface, type, enum or impl block. tree-sitter parses each file, and every part is stored in a local SQLite database with a full-text index over names, signatures, doc comments and paths. The index file lives outside the repository, under `XDG_STATE_HOME`. It reads six languages: Rust, Python, TypeScript, JavaScript, Go and C#.

The repository comes with an eval set of 16 labelled queries, each with the expected part. `brickyard eval` runs `find` over them and reports two numbers: whether the expected part is inside the default cut, and whether it is anywhere in the candidate list. The saved baseline gives 0.75 at the default cut and 0.8125 across the candidate list, with three misses named in the file. Those 16 cases come from the repository itself, so they show that the scoring works on this codebase, not that it will find what you want in another one.

## The shape of it

There are four MCP tools over stdio: `find`, `show`, `dups` and `refresh`. The command line has the same commands under `brickyard find`, `show`, `dups`, `index`, `stats`, `eval` and `mcp`. Every tool refreshes the index before it answers. A refresh with no changes walks file metadata; only files whose modification time or size changed are read, and a changed file is re-parsed only if its content hash changed.

`find` splits your words and identifiers into words, drops stop words, matches each word as a prefix joined with OR, and scores the hits. Without a limit, it takes the top `ceil(sqrt(parts))` candidates and cuts at the largest score drop when that drop stands out beyond the median plus the median absolute deviation of the drops. If the scores are flat or tied it keeps all candidates. `dups` cuts the same way, and `dups --all` skips the cut.

Each part carries two hashes. The content hash is of the part's text. The shape hash is the same part with identifiers and literals renamed away, so two functions that differ only in variable names or constants share one. `dups` groups parts by shape hash and lists the most duplicated lines first. That is how it finds copy-paste clones that a text search would miss.

## Decisions that cost something

**Words, not vectors.** Matching is by words in names, signatures, doc comments and paths; nothing is embedded and nothing leaves the machine. The price is that synonyms and intent do not count. If the function is called something unrelated to the words you typed, it can stay hidden, and the only lever is the words in the query, the docs and the names.

**Parse, do not build.** It reads files with tree-sitter and never compiles the project, so it is not a language server and knows definitions, not types or references. The price is questions it cannot answer: no call graph, no type lookup, no "who uses this". `show` gives the source at a location; it does not chase references.

**Cut by score, not by a fixed cap.** The project avoids fixed result limits, so the number of hits depends on how clearly one part outscores the rest. The price is that recall at the cut is a measured thing, which is why `eval` and a saved baseline exist: lowering either recall number fails the command.

**A local file, no service.** The index is one SQLite file on disk under `XDG_STATE_HOME`; nothing is uploaded. The price is one index per repository, rebuilt from source, and no release binary yet: you build from a clone with Cargo.

## What exists and what does not

Brickyard is at version 0.1.0, MIT licensed, and built from source. The commands, MCP setup and error messages are in the [brickyard docs](/projects/brickyard/docs/), and the project page is [brickyard](/projects/brickyard/). Not built: a release binary, a language server, semantic search, a cross-repository index or a hosted service. It also does not run as a background service: the same binary runs a command or an MCP server on standard input and output.

## Receipts

- 16 cases, recall 0.75 at the cut and 0.8125 across candidates, with three misses: `eval/baseline.json` of Egoushka/brickyard at commit `9e96d0a7`.
- Four MCP tools over stdio: `docs/guide/mcp.md` at the same commit.
- Six supporting languages, tree-sitter parsing and the SQLite FTS5 store: `docs/guide/index.md` and `docs/guide/how-it-works.md` at the same commit.
- Version 0.1.0: `docs/guide/reference.md` at the same commit.
