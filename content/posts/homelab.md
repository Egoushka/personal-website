---
title: "Running a homelab on one box"
date: "2026-06-06"
description: "Tailscale, Traefik, Vaultwarden and GitOps on a single box — how my homelab is wired together."
kind: build
project: "homelab-gitops"
topics: ["infrastructure", "self-hosting"]
searchTitle: "Homelab on one box: Headscale, Traefik, SOPS and GitOps"
---

My homelab is one dedicated server in Warsaw (it started as a Hetzner VPS in Nuremberg and moved in late 2026). No rack, no Raspberry Pi cluster — just a single Ubuntu box I run like a tiny production environment. The goal was never to save money. It was to learn infrastructure the way you only learn it when you're the one who gets paged.

## The constraints I gave myself

- **Private by default.** Nothing internal is exposed to the public internet — admin surfaces live behind a VPN.
- **Reproducible.** Config is version-controlled and encrypted, so I can rebuild from git rather than from memory.
- **Real HTTPS everywhere**, including internal-only services.

## The networking layer

Connectivity runs over **Tailscale**, but with a **self-hosted Headscale** control plane instead of the SaaS. That gives me a private mesh between my devices and the box, with `MagicDNS` and a stable internal address space. DNS on the tailnet is handled by **AdGuard Home**, which also filters ads and trackers network-wide.

## The edge

**Traefik** is the public edge. It terminates TLS, holds the certificates and decides what the internet is allowed to reach; anything internal is simply a route it does not publish, bound to the tailnet address and nothing else.

Caddy is still here, one layer in, serving this site as plain files behind Traefik. When I first wrote this page one Caddy did both jobs. Splitting the edge from the origin is what let the tailnet-only services stop having a public hostname at all — and the separate Caddy machine that used to hold the other half no longer exists.

```diagram
{
  "title": "Who reaches what",
  "direction": "right",
  "nodes": [
    { "id": "visitor", "label": "Visitor", "kind": "user" },
    { "id": "traefik", "label": "Traefik", "kind": "service" },
    { "id": "caddy", "label": "Caddy", "kind": "service" },
    { "id": "site", "label": "This site's files", "kind": "store" },
    { "id": "device", "label": "Tailnet device", "kind": "user" },
    { "id": "internal", "label": "Internal services", "kind": "service" }
  ],
  "edges": [
    { "from": "visitor", "to": "traefik", "label": "HTTPS" },
    { "from": "traefik", "to": "caddy" },
    { "from": "caddy", "to": "site", "label": "plain files" },
    { "from": "device", "to": "internal", "label": "tailnet address" }
  ],
  "caption": "Traefik publishes only what the internet may reach. Internal services are bound to the tailnet address and have no public route."
}
```

## Secrets & config

Application secrets live in **Vaultwarden** — a lightweight, Bitwarden-compatible vault I host myself. Infrastructure config is a **GitOps** repo encrypted with **SOPS + age**, so the repository can be public-shaped without leaking anything. The one rule I had to learn the hard way: *back up the age key offline*, or an encrypted repo becomes an encrypted brick.

## What it taught me

The lab keeps giving me problems that a managed platform would have hidden: a DNS outage when I toggled the VPN off on the wrong machine, a container that needed a full recreate to re-map ports, certs that didn't trust until I fixed the system keychain, and [a deploy pipeline that reported success while shipping nothing for fifty-one days](/writing/silent-deploys/). None of it was glamorous. All of it made me better at the part of the job that happens after the demo.
