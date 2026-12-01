# Proof Positive (IM2026) – deployment guide

Proof Positive is a static site (GitHub Pages) plus one Cloudflare Worker.
There is no build step: plain HTML and vanilla JavaScript ES modules.

## The two deployment surfaces

| Surface | What lives there | How to deploy |
|---|---|---|
| GitHub Pages | Every file in the repo (master branch, repo root publishes) | `git push` |
| Cloudflare Worker `im2026-proof-positive` | API proxy: holds the Claude API key, rate limits, the retrieval index and the Style Manual page text | `npx wrangler deploy` from `im2026/worker/` |

The site works without the worker: rule-based tools (document check, citation
form) keep working; AI features show as unavailable.

## Worker setup (one-off)

1. Install wrangler and log in: `npx wrangler login`
2. Create the rate-limit KV namespace and paste its id into `wrangler.toml`:
   `npx wrangler kv namespace create RATE_KV`
3. Set the API key as a secret (never a var, never in the repo):
   `npx wrangler secret put ANTHROPIC_API_KEY`
4. Set the salt that turns a visitor's address into a one-way daily code for
   the rate limiter (any long random string):
   `npx wrangler secret put IP_HASH_SALT`
5. Switch on Analytics Engine for the account, once, in the Cloudflare
   dashboard under Workers -> Analytics Engine. Until it is on, `wrangler
   dev` and `wrangler deploy` both fail with `code: 10089` and the message
   'You need to enable Analytics Engine'. It is an account toggle, not a paid
   plan: the free tier allows 100,000 writes a day against a busiest day so
   far of 165 AI calls.
6. Deploy: `npx wrangler deploy`

## Configuration (wrangler.toml `[vars]`)

- `ALLOWED_ORIGINS` – locked to the GitHub Pages origin. Browser calls from
  any other site are refused. Set to `""` temporarily for local testing, then
  re-lock and redeploy.
- `MODEL` / `STRONG_MODEL` – the Claude model. All endpoints run Sonnet
  (`claude-sonnet-5`) as of 26 July 2026; `STRONG_MODEL` / `ASK_MODEL` are kept
  equal to `MODEL` for the `spec.strong` code path but no longer select a
  different model. To change the model, edit the var and redeploy the worker.
- `IP_DAILY_LIMIT` – AI requests per IP per day; **400** as of 22 August 2026
  (was 150). An office NAT shares one IP across everyone in the building, so
  this is not really ‘per person’ – that, not any single heavy user, is what
  the number has to cover.
- `GLOBAL_DAILY_LIMIT` – shared daily cap across all users; the cost
  safety-net, and the one that actually matters. Raised to 1000 for the IM2026
  judging window (July 2026) – consider dropping back afterwards. At the
  measured ~1.9c a call that caps a day at roughly $19; the busiest day so far
  was 165 calls ($3.10, 17 August 2026), and a whole month runs about $10.
- `RATE_KEY_PREFIX` – leave EMPTY in production. It marks the whole session as
  a TEST session and does two things: it prefixes every rate-counter key, so a
  test session keeps its own counters (see ‘Testing without spending the users’
  budget’ below), and from 1 September 2026 it also tags every analytics row
  `zz-`, so measurement traffic stays out of the usage figures.

### Reading the counters

Refusals are counted as well as requests, because a user who runs out sees
‘try AI again tomorrow’ and usually just closes the tab – nothing that looks
like a bug to report. So ‘nobody has reported hitting the cap’ is not evidence
that nobody has. Check it:

```
npx wrangler kv key get --namespace-id 3cace9b99cdd430ba1a873add185c670 --remote "g:$(date -u +%F)"
npx wrangler kv key get --namespace-id 3cace9b99cdd430ba1a873add185c670 --remote "blocked:ip:$(date -u +%F)"
npx wrangler kv key get --namespace-id 3cace9b99cdd430ba1a873add185c670 --remote "blocked:global:$(date -u +%F)"
```

Request counters expire after 25 hours; the `blocked:` counters are kept for
30 days so a fortnightly look back still finds them. A missing key means zero.

The per-IP key holds a one-way daily code, not an address (22 August 2026).
`dailyId()` in `worker.js` hashes the address with the `IP_HASH_SALT` secret and
the date, so the limiter still recognises a caller within a day but nothing that
identifies anyone is ever written. Before that change the key was
`ip:<the actual address>:<day>`, which meant a list of the day's visitors sat in
KV for 25 hours. If `IP_HASH_SALT` is unset every caller shares one bucket, so a
missing secret throttles hard rather than failing open.

### Reading the usage data

The counters above say how much. Analytics Engine says who, roughly: which
feature, which country and state, and the NAME OF THE NETWORK the request came
from, which is the only thing that distinguishes one agency from another when
everyone in a building shares an address. Page loads are counted too - Check a
document runs entirely in the browser, so without the beacon the main feature
would not appear in any figure. Written by `record()` in `worker.js`; nothing
but the counts listed on the About page is recorded.

The outcome of an AI call is `ok`, `blocked-ip`, `blocked-global`, or - from
1 October 2026 - an error that names its cause: `error-network` (the Worker
could not reach the AI service), `error-429` / `error-529` (the service refused
or was overloaded), any other `error-<http status>`, `error-empty` (no text in
the answer) or `error-shape` (the answer could not be parsed). Before October
every failure was a bare `error`; September 2026 had 25 of them on Make it plain
with no way to tell a network fault from a rate limit, which is why the cause is
now recorded. The reading scripts group on the string as is.

Two outcomes are successes with a note attached, so anything that groups on
`ok*` counts them as successes: `ok-retried` (the first attempt failed and the
retry worked) and, from 28 October 2026, `ok-truncated` (an answer came back
but stopped at the `max_tokens` ceiling, so the reader saw it cut off). Any
`ok-truncated` row means a ceiling needs raising. Sonnet 5 thinks by default and
its thinking counts against that ceiling, which is why Ask answers were being cut
off at the old 1,024 default.

```
node read_analytics.mjs
node read_analytics.mjs --days 7
node read_analytics.mjs --month 2026-08
```

```
node build_dashboard.mjs
node build_dashboard.mjs --days 7
node build_dashboard.mjs --month 2026-08
```

`build_dashboard.mjs` runs the same queries and writes a self-contained HTML
page to `analytics/dashboard-<period>.html` - charts, tables and the caveats,
no server and no login. Gitignored for the same reason as the reader: the
output carries agency network names. A saved dashboard also outlives the
three-month retention window, so keep the ones that matter.

**Checks on Check a document** (2 December 2026). A page view cannot tell ten
checks from none, so Check a document also sends one count per check through the
same beacon (`/api/beacon?e=<name>`). The Worker records it as kind `check`
(blob1) and accepts only five names: `check-docx`, `check-paste`,
`check-sample`, `check-example` and `download`. Anything else is dropped, so the
parameter cannot carry free text. Nothing about the document is sent. Checks
are kept OUT of page views and out of the Networks and States sections
(`REQUESTS` in both readers), so those stay comparable with earlier months.
**Deploy the Worker before the site**: an old Worker ignores `e` and records the
request as an extra page view.

Your own bookmark skews the page figures. Open the page as
`index.html?nocount=1` and that load is recorded as `zz-index`, which every
reader already excludes. It tags that page load only, stores nothing, and needs
no worker deploy - `src/beacon.js` alone.

Both readers have a **What people ask about** section (14 October 2026). It counts the
Style Manual page that ANSWERED each Ask question - the page the answer already shows
the asker - never the question text, which is not recorded anywhere. `(no match)` counts
questions the saved pages could not answer, and is the row worth watching. The About
page says so in the same words; if this changes, that paragraph (ABT-27) changes with it.

`read_analytics.mjs` lives at the repo root and is **gitignored, permanently**:
its output carries agency network names and this repo is public. It needs a
`.env` beside it holding `CF_ACCOUNT_ID` and a `CF_ANALYTICS_TOKEN` with the
`Account | Account Analytics | Read` permission. Without the script:

```
curl -X POST "https://api.cloudflare.com/client/v4/accounts/<account-id>/analytics_engine/sql" \
  -H "Authorization: Bearer <token>" \
  -d "SELECT blob3 AS network, SUM(double1) AS requests FROM pp_usage
      WHERE timestamp > NOW() - INTERVAL '30' DAY GROUP BY network ORDER BY requests DESC"
```

**The counts are estimates, and you must count with `SUM(_sample_interval)`.**
Analytics Engine SAMPLES per index, keeping a fraction of rows and giving each
survivor a weight in `_sample_interval`. `COUNT()` and `SUM(double1)` both ignore
that weight and undercount badly. Measured 22 August 2026: 20 beacons sent to the
deployed Worker came back as 10 raw rows whose `_sample_interval` summed to 22 -
so the corrected figure was right to within about 10%, and the naive one was half.
`read_analytics.mjs` uses the corrected form everywhere. Two consequences:
`COUNT(DISTINCT blob6)` for 'people' CANNOT be sample-corrected and reads low, and
no figure here is exact. That is fine for the question being asked - reach, and
which networks - but do not quote these as precise counts.

**Test traffic is excluded by name.** Both scripts share a `REAL` filter with two
parts. Anything named `zz…` is test traffic: from 1 September 2026 a session run
with `RATE_KEY_PREFIX` set tags itself that way automatically, so measurement
rounds no longer land in the real figures. Second, a LEGACY list (`losstest`,
`warmup`, `t01`–`t20`) covers the 22 August 2026 rounds that ran before that
tagging existed; Analytics Engine is append-only so those rows cannot be deleted,
and the clause can go once they age out of the window in late November 2026.
The filter is DUPLICATED in `read_analytics.mjs` and `build_dashboard.mjs` –
change one and you must change the other, or the summary and the dashboard will
disagree. Note this only ever cleaned the page beacons: the AI calls from the
22 August round were recorded as plain `list-format`, indistinguishable from real
use, which is why August's AI totals read high. See `analytics/2026-08.md`.

**Analytics Engine keeps three months.** That is why there is a monthly summary
task; without it the record simply falls off the back. The dataset has to be
switched on for the account before any of this works - the Worker degrades to
writing nothing at all if it is not, silently and by design, because a usage
counter must never break a request.

Two numbers worth remembering when quoting any of this. Everyone behind an
agency gateway shares one address, so the 'people' column is a floor and the
network breakdown is the trustworthy figure. And a page count is not a person:
somebody who opens four tools counts four times.


### Testing without spending the users’ budget

`wrangler dev --remote` uses the REAL KV, so an ordinary test round eats the
same daily budget as the users – which is how the cap was exhausted twice.
Namespace the counters away instead, and lift your own limit while you are
there:

```
npx wrangler dev --remote --var RATE_KEY_PREFIX:dev- --var IP_DAILY_LIMIT:100000
```

Both are command-line overrides; neither touches the deployed Worker.
- `PAGES_BASE_URL` – removed 17 August 2026. The page text is bundled into the
  Worker; there is nothing to fetch.

## Refreshing the Ask source pages

The Style Manual page text lives INSIDE the Worker, not on the public site.
Two generated files, both bundled by `npx wrangler deploy`:

- `im2026/worker/pages-content.js` - the page markdown, keyed by slug.
- `im2026/worker/pages-index.js` - the retrieval index over SECTIONS of it.

**Both are gitignored and must stay that way.** They hold Style Manual content
(the index carries every section heading), and the manual is Crown copyright
with no open licence. They go from your machine to Cloudflare via
`wrangler deploy` without passing through the repository. A fresh clone will
not have them: run the two scripts below before deploying. `npm test` skips the
retrieval tests when they are absent rather than failing.

Both come from one script in one pass, which is what keeps them consistent:
the index stores a chunk NUMBER and the worker re-derives chunks from the text,
so a mismatch would silently serve the wrong text under the right heading.
Never regenerate one without the other.

```
python scrape_stylemanual.py    # stylemanual.gov.au -> scraped_pages/ (gitignored)
python build_pages_index.py     # scraped_pages/ -> both worker files
node tests/retrieval.mjs        # checks they agree, and the known questions
cd im2026/worker && npx wrangler deploy
```

`scrape_stylemanual.py` reads `style_manual_urls.txt` (plus every URL already
in `scraped_pages/`) and writes complete markdown - `*italics*`, `**bold**`,
tables, and the Example / Correct / Incorrect cards with their labels. Both
scripts are at the repo root and are gitignored, like the other build scripts.

**Usually you won't need the full scrape.** `watch_stylemanual.py` (repo root,
gitignored) runs weekly as a local scheduled task. It compares the site's
`sitemap.xml` `lastmod` dates and blog listings with `scraped_pages/`, fetches
only the pages that changed, and writes a report to `site_watch/`. To refresh
from what it found, without fetching anything again:

```
python watch_stylemanual.py --apply     # staged pages -> scraped_pages/
python build_pages_index.py
node tests/retrieval.mjs
cd im2026/worker && npx wrangler deploy
```

The site sits behind bot protection that silently drops some User-Agents.
Both scripts use the same one, which is known to work. Keep it that way.

This is a Worker-only change now: no `git push` needed for a source refresh,
and no deploy-order trap, because the index and the text it numbers ship
together.

### Why the pages are not published

Until 17 August 2026 the page text was served as static files from
`im2026/pages/` and fetched by the Worker over HTTP. That made this public
repository a browsable copy of the Style Manual.

The Style Manual carries no open licence. Its disclaimer and copyright page
asserts Crown copyright and has said nothing about Creative Commons since the
site went live in 2020. The APSC's CC BY 4.0 grant is worded to cover material
on `apsc.gov.au`, a different site. An earlier version of this file, and the
site footer, claimed the content was used under CC BY 4.0. That was wrong and
has been corrected.

The content is © Commonwealth of Australia, Australian Government Style Manual,
published by the Australian Public Service Commission. Used with permission:
the Style Manual team granted it in September 2026, and the site has said
'Used with permission' since 1 October 2026. It is used to produce an
answer and is not republished. Every answer links back to the source page.

## The sample briefing

`im2026/assets/sample-briefing.docx` (the fictional Department of Unicorn
Management) is generated by `build_sample_briefing.py` at the repo root
(local-only, gitignored). The planted style issues are deliberate – if you
edit the wording, keep the issues, and keep the disclaimer paragraph
style-clean.

## Shared rule engine – blast radius

`src/rules.js`, `src/list-analysis.js` and `src/spellings.js` at the repo
root are the canonical rules, shared by four tools: the Word add-in, the
browser checker, Format-a-list, and the verification step applied to every
AI answer. Any rule change needs regression testing across all four, and
extra care with rules that carry an `autoFix` – every AI-output verifier
applies those automatically (Make-it-plain, Ask, Format-a-list items and
Check-a-document rewrites), so a wrong `autoFix` silently corrupts text.
Create-a-citation is the one exemption: it preserves source wording verbatim.

### The cumulative workbook

```
python update_workbook.py --month 2026-08
python update_workbook.py --month 2026-08 --note "why a figure is odd"
```

Upserts one month into `analytics/PP_usage.xlsx` – one row per month per thing,
across `Monthly`, `Networks`, `Pages`, `Features`, `Referrers`, `Regions`,
`Daily`, `Refusals` and `Notes`, behind a `Read me first` sheet carrying the
caveats. Gitignored like everything else here.

It does **not** query the API. It shells out to `node read_analytics.mjs --month
YYYY-MM --json`, so the queries and the test-traffic filter live in one place;
`--json` also adds a month-wide `totals` section, because summing the daily
`people` column double-counts a returning visitor and taking its max understates.

Re-running a month **replaces** that month rather than appending a second copy,
so a backfill or a re-run after a failure is always safe. Since Analytics Engine
keeps only three months, this workbook is eventually the only surviving record of
an old month – it is the one file here worth backing up.
