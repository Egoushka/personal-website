# Page purposes

Every page on the site has a job, a reader and a next step. This file is the record, and `npm run validate` fails when a route in `app/` has no row here or a row names a route that is gone (ADR 0015). Add the row in the same pull request that adds the page. The row is a sentence per cell, not a design document: a page that cannot fill the "Job" cell has no reason to exist yet.

"Evidence" is what tells us the page does its job. `none yet` is an honest answer and marks a page to instrument or cut.

| Route | Job | Reader | Next step | Evidence |
|---|---|---|---|---|
| `/` | Say what I build and show the newest work | First visit, from a link or a search | Open a project or a reading path | none yet |
| `/about` | Say who writes this and what work I take | Someone deciding whether to talk to me | Read the CV or get in touch | none yet |
| `/cv` | Give the CV in one printable page | Recruiter or hiring manager | Download or print it | none yet |
| `/journey` | Show every role and the stack it used on a time axis | Someone judging how my experience was gained | Read a project that used the same stack | none yet |
| `/now` | List what shipped in the last thirty days, from public sources | Returning reader | Open the pull request or release behind a row | Each row links to its source |
| `/lab` | Show what my own server measures about itself | Reader who wants proof the homelab runs | Read the homelab post | Figures come from the health checks |
| `/skills` | Show what I work with and what my editor measured | Someone matching a stack to a job | Open a project that uses the skill | Figures come from the editor's own log |
| `/stats` | Count views, clones, stars and downloads of every public repository | Me, and a reader who wants numbers | Open a repository | Daily snapshots in the repository |
| `/radar` | State what I adopt, trial, assess or hold, with reasons | Engineer choosing a tool | Open the method or post behind an entry | Each entry carries its trial result |
| `/writing` | Let a reader start from a question, or scan every post | Reader who arrived from a link or a feed | Open a reading path or a post | Subscribe form submissions |
| `/writing/[slug]` | Tell one story with its evidence | Reader from a search or a shared link | Read the next post on the path, try the project | Subscribe form submissions |
| `/collections/[slug]` | Answer one reader question with an ordered set of posts and the methods that hold the current advice | Reader with a problem to solve | Read the first post, then follow the path | none yet |
| `/notes` | List the short single-finding posts | Reader who wants a fast read | Open a note | none yet |
| `/topics/[topic]` | Gather everything on one subject: posts, projects, roles | Reader browsing by subject | Open a post or project | none yet |
| `/methods` | List the rules I follow in two or more projects | Engineer who wants ideas for their own setup | Open a method | none yet |
| `/methods/[slug]` | State one rule with where it came from, what it costs and what changed and why | Engineer adopting or disputing the rule | Propose a change by issue | Issues opened from the page's link |
| `/projects` | List every project with its status | Reader who wants to use or judge the work | Open a project | Repository views on `/stats/` |
| `/projects/[slug]` | Say what a project does, who it is for and how to start | Possible user or contributor | Install it or open the repository | Repository clones, stars and releases |
| `/projects/[slug]/docs/[[...page]]` | Hold the project's guides at a pinned commit | User of the project | Finish the task the guide describes | none yet |
| `/docs` | List the guides for every project | User who knows the tool's name | Open a project's guide | none yet |
| `/changelog` | List every release of every public product | User deciding whether to upgrade | Open the release notes | none yet |
| `/changelog/[slug]` | Show one product's releases | User of that product | Upgrade or read the notes | none yet |
| `/partner` | State the terms for building with me | Founder or maintainer of an agent tool | Open an issue with the integration | none yet |
| `/shop` | List the paid and free tools with prices stated first | Buyer | Open a product page | none yet |
| `/review` | Sell a written review of a .NET application's SQL Server use | Team with a slow database | Order the review | none yet |
| `/mira` | Introduce the persona that shares small automations | Non-developer who wants an automation | Open the starter pack | none yet |
| `/mira/pack` | Sell the starter pack | Buyer from the Mira page | Buy the pack | Paddle orders |
| `/mira/privacy` | State the privacy notice for Mira sales | Buyer, and the payment processor's review | none | Required by the payment processor |
| `/mira/terms` | State the terms of sale for Mira | Buyer, and the payment processor's review | none | Required by the payment processor |
| `/oura` | Take waitlist signups for owning your Oura data | Oura user who wants a database of their own | Join the waitlist | Waitlist rows |
| `/postbox` | Take waitlist signups for Postbox | Possible user | Join the waitlist | Waitlist rows |
| `/cooking-journal` | Take waitlist signups for the cooking journal | Possible user | Join the waitlist | Waitlist rows |
| `/privacy` | State what the analytics record and the one optional cookie | Visitor who asks | Remove the cookie | Required by the cookie rule in ADR 0013 |
| `/legal/million-dollar-mistakes/privacy` | State the privacy policy for the publishing tool | Reviewer of the YouTube API client | none | Required by the API's review |
| `/legal/million-dollar-mistakes/terms` | State the terms for the publishing tool | Reviewer of the YouTube API client | none | Required by the API's review |
