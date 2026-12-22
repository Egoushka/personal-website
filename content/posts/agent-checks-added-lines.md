---
title: "A check that reads only the lines an agent added, and says how to fix them"
date: "2026-12-22"
description: "agent-checks runs in the edit loop, at commit or in CI, looks only at added lines, and fails with a fix written for the coding agent that wrote them."
kind: build
project: "agent-checks"
topics: ["python", "ci-cd"]
searchTitle: "agent-checks: fail on added lines, tell the agent how"
---

Coding agents repeat a small set of mistakes. A test left skipped or focused, an assertion that can never fail, a fixed sleep in a test, an empty catch, a warning silenced instead of fixed, a deleted test, a leftover note with no issue, a private key or a `.env` file staged by accident. Running a general linter over the repository catches some of these and buries them under old debt the agent did not write. The agent learns to ignore the output.

agent-checks starts from the change, not the repository. It looks only at lines the change adds: the staged changes, a branch against its base, one commit, or one file just written. Old code never blocks new work. It is a Python command, 3.11 or newer, with the standard library at runtime, so the loop stays quick.

Three passes run in parallel: regular-expression rules on the added lines, structural rules run by `ast-grep`, and the linters `typos`, `ruff` and `shellcheck`, filtered to the added lines. It covers C#, Kotlin, Java, Python, TypeScript or JavaScript, Go, shell and Docker Compose. It is not a formatter and not a full linter; `--all` audits every tracked line as a report, not a gate. It does not run builds or tests, except `diffcover`, which reads a Cobertura file the tests already wrote and fails when too little of the changed code ran. The fail-under default is 80 percent, and `--report-only` fits a first week of baseline without blocking.

In a sample file with a skipped pytest case, `assert True`, an unused variable and an empty `except`, the check prints four problems and names each rule: `skip-test`, `tautology`, `ruff` and `empty-catch`. Exit codes are 0 for clean, 1 for findings and 3 for a usage or git error.

## Four places, one message

The same check runs after an edit, before a commit, on a pull request, or from a script.

As a Claude Code `PostToolUse` hook on `Edit|Write|MultiEdit`, it prints the problem to stderr and exits 2, which puts the message in front of the agent before it moves on. It is opt-in per repository: without `.agent-checks.toml` the hook does nothing, and an empty file turns it on. `agent-checks install --files-only` writes the files without touching git hooks.

Through lefthook on `git commit`, `install` writes both `lefthook.yml` and `.agent-checks.toml`, and detects the stacks in the repository. `--dry-run` shows the plan first. The GitHub Action annotates each finding on its line; the workflow needs `fetch-depth: 2` because the check needs the base commit. From a script or an orchestrator, `agent-checks check --base <ref>` does the same comparison, and `--base auto` resolves the base in a fixed order: the pull request merge commit's first parent, `origin/$GITHUB_BASE_REF`, the remote default branch, then `HEAD~1`.

## A reason or a wider scope

A rule is sometimes right about the line and wrong about the code. Code can say so on the flagged line or the line above: `agent-checks: allow <rule> -- <why>`. The reason after `--` must be five characters or more, and a marker without one fails as `allow-without-reason`. Five rules do not accept a marker at all, including `focused-test`, `tautology`, `merge-conflict`, `private-key` and `plaintext-env`.

Rules that look at the whole change have no line to annotate. `AGENT_CHECKS_ALLOW` takes `<rule>: <reason>` pairs separated by semicolons for one run. An orchestrator can also pin the files a task may touch with `AGENT_CHECKS_SCOPE` or `.git/agent-checks-scope`: any changed file outside the globs fails as `out-of-scope`, and the message says to revert it or widen the scope and explain. Disabling a rule in `.agent-checks.toml` turns it off for every author; the guide prefers a marker with a reason for one exception. `max_file_kb` defaults to 512.

## A pull request body as a record

`agent-checks change-record` checks six labelled lines in a pull request body: `Spec`, `Claim`, `Checks`, `Scope`, `Risk` and `Agent`. `Spec` is a path under `docs/specs/` or an `https` URL, `Claim` is `owner/repo#n`, `Checks` lists `<test id> pass run <id>` lines, `Scope` is globs, `Risk` is one or more of `none`, `migration`, `secrets`, `deploy` and `public-api`, and `Agent` is `<run id>, <model>, <cost>` or `none` for hand-written work. The command fails a body with a missing field or a changed file outside `Scope`. The JSON form is an in-toto statement, and `verify-record` exits 0 when valid, 1 when invalid or when a recorded check did not pass, and 3 when the file cannot be read.

## Where it stands

Version 0.1.6 installs from a git tag with `uv tool install git+https://github.com/Egoushka/agent-checks@v0.1.6`. It is not on PyPI or the GitHub Marketplace yet, and the change-record format is still a draft at v0.1. `doctor` reports which engines are present; `shellcheck` is optional and skips the shell pass, but a missing `git`, `ast-grep` or `typos` stops the check from running. The full rule list, commands and configuration keys are in the [agent-checks docs](/projects/agent-checks/docs/), with the project at [agent-checks](/projects/agent-checks/).
