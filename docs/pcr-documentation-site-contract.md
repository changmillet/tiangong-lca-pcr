---
lastReviewedAt: 2026-12-31
lastReviewedNote: "Synced documentation-site worker/batch/heap ceilings (1..12 workers; self-hosted PCR_DOCS_GENERATE_WORKERS=8 with 512 MB child heap ceiling, PCR_SOURCE_VERIFY_WORKERS=5 with 512 MB child heap ceiling, PCR_NEXT_CPUS=4), LAN handoff GET telemetry fields (sha256/run_id/run_attempt), and verified 6 GB RSS guard unchanged."
lastReviewedCommit: c9d91159dd27c65ac6730baf8308099ab471f284
title: Generated PCR Documentation Site Contract
docType: contract
scope: repo
status: draft
authoritative: true
owner: tiangong-lca-pcr
language: en
whenToUse:
  - when implementing the generated public PCR documentation site
  - when changing document export, language inclusion, source coverage or SEO
whenToUpdate:
  - when source-to-page, download, language or publication boundaries change
checkPaths:
  - packages/pcr-docs/**
  - packages/pcr-core/src/languages.ts
  - packages/pcr-core/src/index.ts
  - edgeone.json
  - middleware.ts
related:
  - architecture.md
  - pcr-library-release-policy.md
---

# Generated PCR Documentation Site

The 0.4.16 writer repair preserves the original 0.4.15 site/candidate artifacts and
all 108 PCR identities. Makers' synthetic Node Request URL is transport metadata,
not the public-host authorization boundary. Fixed protected GitHub OIDC claims
authorize the same-host publisher independently of that URL and untrusted
forwarding headers. Native Request transfer provides a single bounded raw body
stream despite the bridge's legacy parsed body getter. The exact closed recovery,
new schema 2 signature, immutable predecessor seal/table checks and mandatory live
OIDC full-object verification are governed by
[offline distribution](offline-distribution.md#node-bridge-authorization-and-the-0416-recovery).
This changes neither v4 navigation, raw originals nor the user-accepted sole CPC
HEAD-coding policy; it does not authorize manual stable-channel promotion.

This contract implements the accepted Plan v2 in PCR #12. The site is a read-only,
reproducible view of a pinned repository snapshot. Website production deployment
does not promote candidate PCR methodology or certify a translation.

## Ownership and data flow

`packages/pcr-core/` owns consistent current PCR/module reads and verified artifacts.
Historical bundles reuse the Builder release-chain verifier through
`builder/lib/pcr-document-history.ts`, returning complete parsed models and
byte-exact artifacts without exposing internal revision bodies.
`packages/pcr-docs/scripts/` owns source inventory, Markdown rendering, metadata,
search and download generation. Fumadocs owns the public document layout,
navigation controls, typography and interaction primitives. The site uses the
TianGong documentation design system and Next.js static export on EdgeOne.

Canonical Markdown is parsed as ordinary CommonMark with GFM support. Content is
pre-rendered as semantic HTML; it is never evaluated as user-authored JSX or ESM.
The Fumadocs content source contains small page metadata and artifact references,
not one client-side object holding the entire library.

The generator selects methodology records through the core catalog. It does not
glob arbitrary `pcr.*.md` files: fixtures, authoring journals and internal plans
are not publication sources. Classification coverage remains a separate read
model, and retired IDs remain terminal coverage locators.

## Required and optional languages

English `en-US` is canonical and Chinese `zh-CN` is required. Both source files
must be complete for a PCR selected for publication by the site. Optional BCP 47
languages require explicit declarations, safe canonical language codes, titles,
source files and translation states. An undeclared optional language never blocks the required
pair; a declared missing file is an error. An absent or stale optional translation is unavailable, never an English
fallback masquerading as translated content.

Manifest translation state is authoritative. Candidate translations awaiting
review retain a visible warning and an explicit indexing decision. File presence
does not prove alignment or review. Formal PCR publication keeps its required
Chinese review gate and validates every included optional translation.

Existing v1 bilingual release bytes and fixed hash fields remain verifiable.
V2 multilingual manifests and releases use `markdown_sha256`, keyed by exactly
the declared source languages, plus the structured hash; release records also
bind the manifest snapshot. Generic release-history entries continue to bind the
exact release metadata bytes. Old snapshots are never rewritten by migration.

## Losslessness and generated artifacts

The core document bundle contains the complete manifest, verified structured
projection, declared languages and original artifact buffers. Downloads preserve those buffers byte for byte. Exact-byte download hashes are distinct from the
existing normalized-text projection fingerprint.

New exports store every original source download as a physical file under
`/generated/raw/<sourcePath>`, including candidate manifests and required-language
Markdown. One source path owns one exact byte sequence and original filename;
reading pages, split chapters and source-relative links reuse that URL with a
native `download` attribute. Physical responses retain attachment/noindex headers.
The exporter compares every download against its pinned Git source and checks the
rendered anchors. No source file is removed or shortened to reduce storage.

Immutable product exports through 0.4.8 may contain bounded native
`data:application/octet-stream;base64,` downloads. Their original decoder and
receipt fields remain available for verification; they are not rewritten. Current
sealed-site qualification always checks all three representative filenames
(`manifest.yaml`, `pcr.en-US.md`, `pcr.zh-CN.md`) without JavaScript in Chromium,
Firefox and WebKit, with observed native filenames and exact downloaded bytes.
An empty inline set cannot silently remove those nine download checks.

Intentional JavaScript disablement can reject Chromium script preloads. The native
probe distinguishes only source-bound declared script assets under the strict
[engineering classification](typescript-engineering.md), with no document CSP
header/meta or explicit policy error. It retains the original failures and still
requires exact native downloads. This does not waive normal JavaScript-enabled
script, policy, navigation, search or asset failures.

### Exact Next navigation aliases

After Next export, a measured preparation stage validates every emitted
`__next._full.txt` against its regular same-directory `index.txt`. Only complete,
byte-identical pairs may share physical storage. Preparation validates all pairs
before removing any duplicate file from the new owned export; it publishes a
source-bound `generated/static-route-aliases.json` with each original URL, retained
target, byte count and SHA-256. Verification requires the complete current route
inventory and exact target bytes. Missing, malformed, foreign-source or unequal
pairs fail the build. The bounded transport below covers Next tree payloads and,
when required by the file limit, a subset of primary-language document page
prefetches. The remaining navigation payloads are physical.

EdgeOne internal rewrites retain HTTP 200 access to `/__next._full.txt` and every
nested `/*/__next._full.txt`, serving `/index.txt` and `/:splat/index.txt`
respectively, following the provider's [URL path matching contract](https://pages.edgeone.ai/document/edgeone-json).
These are internal rewrites rather than browser redirects. The
sealed local server honors only verified declared aliases. Product 0.4.9 and
later require the alias profile; older immutable products remain readable without
it. Live acceptance binds the alias manifest and root/English/Chinese catalog
representatives, checks both original and target URLs with and without queries,
and requires exact decoded bytes, MIME, revalidation and nosniff behavior. Existing
HTML, raw-download, search and browser-navigation checks remain required. Static
configuration alone does not establish actual provider rewrite behavior.

### Bounded Next navigation transport

The owner-authorized PR34 storage exception packs only `__next._tree.txt` files.
It preserves every original URL and byte, without redirecting the request or changing
HTML, source downloads, page payloads or the full/index alias contract. Preparation
compares every original before mutation and independently derives complete route
coverage from physical `index.txt` files. A changed original fails the handoff.
The strict fewer-than-20,000 physical-file limit remains unchanged.

The first hexadecimal SHA-256 digit of the canonical encoded URL selects one of at
most 16 packs. Each pack is bounded to 512 rows and 1,000,000 bytes; the manifest is
bounded to 16,384 bytes and the compilation binding to 4,096 bytes. Content-addressed
filenames, exact lengths, source identity, body hashes, canonical base64, route
uniqueness and the complete namespace are verified before acceptance. No undeclared
pack, missing route or physical tree shadow is eligible for sealing or import.

Provider profile 2 binds the runtime source closure and the final non-null
`generated/navigation-binding.json`. The provider entry imports that literal JSON
from the verified owned export at compilation; it never fetches a mutable latest
binding. Next also compiles this entry before producing its static export, so the
Next stage may create an owned temporary `null` compilation slot when none exists.
Static export does not execute this middleware. Cleanup removes only that unchanged
owned slot; final export, product sealing and provider import reject an unbound
profile. The final provider compilation uses the verified non-null binding, and
Next's intermediate middleware bundle is not a deployed artifact. Existing profile
1 artifacts retain their original verification path.

The shared runtime serves GET and HEAD at the original tree URL, preserves query
semantics, and returns exact decoded bytes with text/plain, nosniff, revalidation
and a content hash ETag. Unknown routes and other methods retain normal routing;
invalid or unavailable authenticated data returns a non-cacheable 503. Each fetch
has a ten-second deadline and a decoded-byte bound, including compressed responses.
Each of at most two cached origins shares one manifest request, at most one pending
request per bucket and two decoded cached packs. The sealed local server executes
this same source-owned handler and forwards its Response. Product probes bind the
whole transport plus root/English/Chinese original URL responses; these checks do
not replace the complete browser suite or establish live provider deployment.

[Fork PR #38](https://github.com/Candywangx/tiangong-lca-pcr/pull/38) extends the transport only when tree packing and full/index aliases would
still exceed the file budget after reserving the sealed routing configuration.
The additional eligible files have the exact Next page-prefetch basename
`__next.$d$lang.docs.$oc$slug.__PAGE__.txt` under `/en/docs/` or `/zh/docs/`.
The exporter chooses up to 600 of the smallest eligible responses that fit
the existing 1,000,000-byte and 512-row pack limits, using 54 separately identified
buckets selected by the first four hexadecimal SHA-256 digits modulo 54.
Schema 2 keeps the 16,384-byte manifest and 4,096-byte binding bounds. The
binding holds sorted 24-bit path-hash prefixes so physical prefetches normally
bypass pack fetching. On a prefix collision, an exact canonical path lookup
still decides whether to serve a packed or physical response. Schema 1 products
retain the tree-only behavior.

Preparation checks all original page prefetches against the physical route
indexes before mutation and compares each packed response with its original
bytes. Sealing and import require exactly one physical or packed prefetch per
eligible route, verify all pack bytes and the binding's membership, and reject
physical shadows. The original literal-dollar and percent-encoded URLs return
the same bytes and revalidation headers. Sealed qualification exercises packed
English and Chinese representative responses and the complete browser suite.

An independently collected source inventory accounts for every rendered block,
rule identifier, table value, link and code block. Rendering may add navigation,
context and disclosure controls, but must preserve original content and order.
Every source block is mapped to a page/anchor or explicit source appendix.
Unsupported source constructs, missing required files and stale projections
cannot become empty successful output.

Generation parses each source document once. A private per-call preparation step
finishes the complete value-only source inventory before the renderer modifies
its syntax tree. No syntax-tree references or caches are exposed through the
public inventory API. The complete export verifier independently reads original
source and compares the rendered blocks, tables, links, rules and ordering.
The default two-worker PCR generator groups at most 128 records into each
owned synchronous source-read session; pools of six or more workers group at most 96,
and other parallel pool sizes retain 64.
The same complete pre/post source checks, per-worker heaps, canonical result
order and 6 GB build gate remain mandatory. Batch sizing does not authorize
cached qualification or partial source/history evidence.

Generated metadata lives in `.generated/site.json`; page HTML and complete
structured data are separate artifacts read only at build time. Physical downloads
and search shards live under `public/generated/`. These directories are derived
and excluded from manual authoring and Git. Generation stages a complete artifact
set and never overwrites canonical PCR sources.

PCR page metadata, including historical pages and continuations, does not repeat
the record's download list. The owning current or historical record retains the
complete list and renders the same native download anchors on each reading page.
Module and guide page metadata keeps its existing download fields. This removes
redundant worker input without changing source bytes, reading routes or downloads.

After a complete v15 export, run
`node packages/pcr-docs/scripts/search-demand-browser.ts <export> <reference-root> <new-report.json>`.
Generation retains gzip-compressed original logical wires under
`.generated/search-reference/` for independent full-record and ordered-result
comparisons. Generation and final export verification both compare **every** term,
logical bucket, score-slot/posting ID order and complete record with these original
wires; missing, extra, reordered or changed content fails the full CI web build even
when all derived hashes have been recomputed. Final verification requires a matching
source/language reference and fails if it is absent. These audit inputs are never public assets and a relocated build may
discard them with its scratch checkout. The audit exercises actual emitted Workers
in Chromium, Firefox and WebKit, including cold/warm byte counts and elapsed times.
`search-demand-baseline.ts <reference-root> <export> <new-output-root>` runs the
retained old planner on those exact same wires for comparison. Baseline evidence is
diagnostic and does not qualify an over-budget legacy transport. The historical
`search-v5-corpus-audit.ts [assets-root]` continues to audit captured v5–12 artifacts;
it is not the v15 audit entry point. No historical audit qualifies a new source.
`node packages/pcr-docs/scripts/search-release-browser.ts <export> <report.json>`
also exercises the actual built dialog/client and emitted Worker in all three
browsers: keep the page open, switch synthetic search releases, remove old shards,
and require recovery without navigation or reload. CI regression tests use fresh
Worker realms and the emitted modules for stalled headers/bodies, concurrent
release recovery, bounded retry and legacy directory compatibility.

### Page summaries

`meta[name="description"]`, the Open Graph description and the search-record description are one
bounded projection of text that already exists in the rendered source, produced by
`packages/pcr-docs/scripts/summaries.ts`:

- the page's own title, followed by up to two paragraphs from that page's own source scope;
- for a chapter, only nodes inside that chapter's `sourceNodeIds`, so a record and each of its
  chapters publish different summaries instead of the document opening repeated on every page;
- only a document's first page may fall back to the document opening, so a chapter never borrows
  another chapter's text;
- for a domain or subdomain catalog page, its actual category title, its position in the tree and
  the real record count;
- bounded to 170 Unicode code points, cut on a source sentence or word boundary, and never inside a
  surrogate pair. `packages/pcr-docs/scripts/verify.ts` fails a page that exceeds the bound.

A page whose retained summary is the title alone publishes no reader-facing context. That residual is
counted in `.generated/report.json` under `summaries.title_only` and printed by the generation stage.
`summaries.context_dropped` breaks out the subset where an available paragraph was removed by the
bound — a title long enough to leave no usable room — while a chapter whose own scope carries only
headings and structured rule tables is counted in `title_only` without `context_dropped`. Both flags
and `summaries.clipped` are derived from the retained output, never from the intent to include
context: a summary is never credited with context the reader cannot see, and a title that had to be
cut is a clipped summary. Nothing is padded with generated prose: a title-only summary is honest, an
invented sentence is not.

The projection is presentation only. It changes no canonical Markdown, YAML or JSON byte, no
rendered block order, no download hash, no lifecycle or translation state, and no indexing policy;
descriptions are not evidence about methodology quality or coverage.

## Routes and indexing

The complete default Chinese home is `/`. Localized homes and document routes use
the registry's URL aliases, initially `/zh/`, `/en/` and `/{locale}/docs/**`.
`/zh` and `/zh/` carry that same Chinese home: they are generated, canonicalized
to `/` and kept out of the sitemap. The provider preserves these explicit language
URLs at HTTP 200; live release acceptance compares both Chinese aliases with
the sealed Chinese-home bytes and also verifies the neutral and English homes.
A provider redirect is not accepted as language-home evidence. `/en/` is a real
localized home, and the document routes keep their locale segment.
In a JavaScript-enabled browser, only `/` negotiates a reading language: a valid
manual `pcr-docs-language` localStorage value wins, then the browser's language
list is checked in preference order against emitted route/code identities and
regional aliases, with English as the final fallback. Static Chinese HTML and
its SEO identity remain unchanged. Explicit localized URLs override detection
and saved preferences. Only a language-selector click writes the preference;
automatic navigation and ordinary localized links never write it. Storage denial
does not stop reading or switching. A manual Chinese home switch uses `/zh/`,
including when persistence is unavailable. All language navigation preserves the
current query string and fragment; a document switch prefers a verified counterpart.
Manual language changes load that exported HTML document through native browser
navigation. This establishes the target's HTML language directly without an
intermediate client-router RSC transition. Ordinary same-language links and neutral
entry detection retain their existing behavior.
PCR document slugs retain semantic domain/subdomain/record identity under
`docs/pcr/`. Exceptionally long documents may have stable subpages with a complete
chapter inventory. All normative content remains in the HTML of those pages.

An explicitly reviewed restoration of an existing PCR ID may move a candidate's
document root. Provider proof version 2 binds a bounded, one-to-one `identityMoves`
list inside the same source-owned `published-chapters.json` import closure. Each
move is an exact same-language PCR document-root pair; only its root and immediate
chapter URLs may target the declared restored root or its immediate chapters.
Root routes are mandatory. Foreign roots, language changes, duplicate targets,
chains, cycles and nested arbitrary paths fail qualification. The existing route,
file-size and full-site budgets are unchanged. Version 1 sealed products retain
their original same-record chapter contract.

The original-ID review in `docs/reviews/pcr149-original-ids-20261127/` binds the
139 source methods to their restored identities and preserves 278 bilingual
document URLs plus all prior chapter aliases and their anchor requirements.
The exporter and sealer check actual destination HTML, not merely route metadata;
browser qualification checks query/fragment and navigation behavior. These are
website compatibility routes, not accepted classification edges or PCR aliases.
Current raw downloads expose the restored source files; historical draft bytes
remain reconstructible from the review's pinned Git source and four-file hashes.

Each real document has its own canonical URL. Hreflang lists only verified,
existing counterparts at the same version. Current complete public candidates
may be indexed with their status visible. Scaffolds, unavailable translations,
internal revisions, search/filter permutations and raw downloads are not normal
indexing targets. Physical raw download responses carry attachment and noindex headers.
Distinct historical versions are not blindly canonicalized to different text.

## Reader navigation and presentation

The Agent onboarding entry `/getting-started.md` is authored in
`packages/pcr-docs/public/getting-started.md` and exported byte-for-byte. It is a
single English operational guide, available without JavaScript or authentication,
with installation, bundled Skill discovery, immutable task preparation, the three
consumption routes and explicit offline use. It links to the consumer contracts
and never supplies canonical methodology or changes the language requirements for
PCR records. The hosting contract serves it inline as UTF-8 Markdown with cache
revalidation. Export verification checks its bytes and required header policy;
actual availability follows the normal qualified website publication.

The authored English source and its complete Chinese counterpart
`packages/pcr-docs/public/getting-started.zh-CN.md` render as the normal
indexable pages `/en/docs/getting-started/` and `/zh/docs/getting-started/`.
Each page uses its own pinned Markdown source, block inventory, table of
contents, sitemap and language search index. The Chinese raw entry
`/getting-started.zh-CN.md` is also exported byte-for-byte with the same inline
Markdown headers. Only actual authored counterparts appear in hreflang and the
language selector; switching keeps the guide and preserves query/fragment.
Homepage entries follow the reading language. Documentation navigation keeps
one sidebar list for Getting started, the PCR library and classification
coverage; the shell retains the related-sites menu without repeating that list.
The prompt copy action reads the displayed first code block and gives localized
success or manual-copy feedback. Each page links to its corresponding raw guide.
The generator binds every translation to the pinned Git source, and export
verification checks source fidelity, discovery links and unique sidebar entries.
Sealed desktop/mobile browser qualification covers both languages, counterpart
switching, unique navigation, search and accepted/denied clipboard writes.
Clipboard transport is mocked for deterministic cross-browser checks; actual
host permission remains a browser concern. Website guide translations do not
change the English-only npm methodology package or the methodology catalog.


The library index keeps every record link in static HTML behind native subdomain
disclosures. Domain catalog pages group the same exact record set by subdomain,
offer links to each subdomain directory, and expose those headings in the on-page
contents. Subdomain pages show their complete scoped record list. The export
verifier checks each directory's record URL set and every contents anchor.
Record pages retain a small nearby-record sidebar and explicit chapter inventory
on split documents. That inventory has a visible current state and previous/next
chapter actions. Fumadocs' automatic page footer and breadcrumb are disabled:
its flat page-tree order can duplicate or misidentify chapter neighbours, while
the site's scoped directories and source-aware chapter links own those routes.

Generated bounded descriptions serve metadata, Open Graph and search. They
begin with the page title, so the UI does not repeat them below the visible H1;
record source text, catalog counts and the coverage explanation remain in the
article. Very long titles remain complete in the H1 with a smaller responsive
type scale. The four record status facts use two balanced columns in narrow
containers and four when space allows. Source tables keep readable cell widths
and scroll within their own box instead of widening the page. Coverage pages
show one localized summary and one download action; raw classification keys are
not passed off as reader-facing translations. Record breadcrumb structured data
uses the same translated category titles as the catalog.

## Validation and production

Automated build verification compares source inventory with exported HTML without
executing JavaScript, including original downloads, block order, tables, list
hierarchy, code and links. It checks document and home canonicals/hreflang, complete
404 HTML, source modification dates, sitemap and the static hosting configuration.
Browser acceptance separately checks keyboard access, themes, responsive layouts,
search and disclosures. Live production acceptance verifies actual HTTP status,
headers, HTTPS and redirects on EdgeOne; static configuration checks cannot prove
that the provider applied its rules.

Measure the real full corpus and largest records. Enforce provider limits on
individual files, total file count and build resources, and partition search and
source-map artifacts. Production uses the existing `pcr.tiangong.earth` project
and the `release/production` deployment pointer; `main` remains the sole code trunk.
Unified tag qualification builds and seals the complete web export. The provider runs
`product-web-materialize.ts` to verify and atomically import that exact artifact; it
does not rebuild it. Preview auto deployment remains disabled. Failed import or
builds leave the previous verified deployment intact. The product identity endpoint
and per-route hashes bind live acceptance to the two paired npm artifacts; see
[the unified release contract](offline-distribution.md#npm-release-automation).

Provider execution uses the preinstalled Node 24.18.0 selected by `edgeone.json`.
Development, CI and artifact construction retain `.nvmrc` / product Node 24.19.0;
provider imports do not construct artifacts. The separate provider-importer CI lane
qualifies this runtime boundary. Real provider logs must additionally establish
runtime selection and importer entry; local configuration assertions cannot prove
the service's `nodeVersion` versus `.nvmrc` precedence. A bounded manual preview
may verify that boundary without enabling preview auto deployment or moving the
production pointer. Its incomplete/missing release must still fail source guards.

### Measured output and build resources

The first real-corpus export showed that a full-library sidebar on every page
produced almost 5 GB. The library index alone serializes the complete expandable
domain, subdomain and record tree. Domain and subdomain catalog pages include
their own leaves; ordinary record pages include a small window of nearby sibling
leaves, a link to the complete subdomain catalog and the open PCR's chapters.
Other domains remain directory entry points, so the complete tree is not
repeated on every record page. The library index also keeps every record link
in static HTML inside native disclosures, available without JavaScript.
The narrow PCR page table of contents shows H2 sections, or H3 processes on
continuation pages with no H2. Machine identifiers are omitted from these H3
navigation labels; full source headings and stable anchors remain in the article.
The earlier compact export measured about 1.44 GB across 12,758 files with semantic chapters and
server-rendered structured rule views; the scoped navigation must pass the same
full-corpus export gate.
Next.js retains both initial HTML and static navigation payloads; these are part
of its supported export and are not deleted after building.

The export has no project-owned total-byte cap. The former 1.5 GB budget was a
local retention allowance and was removed by the owner's decision in PCR #61.
The output-size stage reports logical file bytes, file count, largest file and
artifact-category totals. It emits an `export-size` console event and writes
`.generated/export-size.json` before provider file checks so an oversized artifact
remains diagnosable. Successful `.generated/verification.json` also includes those
measurements. Size statistics measure disk artifacts before
HTTP transfer compression and do not grant methodology or deployment approval.

The export still requires fewer than 20,000 files and less than 25 MB per file.
The provider's [current free-edition limits](https://pages.edgeone.ai/document/limits-and-quotas)
state 5 GB combined storage across all projects under a site. Actual account
capacity and retained deployments must be checked before deployment; the builder
cannot infer remaining remote storage from the size of one export. Corpus growth
is assessed from measured composition and useful rendering behavior rather than
an arbitrary aggregate-size rejection. Supported Next navigation payloads and
complete source artifacts remain subject to the existing fidelity contract.

The complete export runs locally or in GitHub qualification and has no project-owned
elapsed-time acceptance budget. CI gives the instrumented `web-build` job and the
separate `documentation` product-sealing job 120 minutes each; stage and total
durations remain reported. The first freezes every successful exported byte in a
complete tree hash and source/run/attempt/qualification-bound archive, with its
full build log. The second verifies and safely materializes that exact artifact,
runs vendored SEO and seals the same web bytes. Its authenticated build-evidence
handoff rejects explicit final or stage failures, nonzero exits, unmeasured or
over-budget stage RSS, and missing or inconsistent stage/total durations; those
checks retain the exact archive and source/run/attempt-bound log proof. All HTML,
Next navigation payloads, raw downloads, languages, search and inspector files
remain intact. Artifact transfer and extraction count against those job limits,
increased from the previous 60 minutes. A verified
routing-only `edgeone.json` is the sole post-verification addition; it is included
in the transported tree. Final audit files bind that tree and the complete build
and SEO evidence to the product artifact. The old 18-minute full-build
cap incorrectly applied the provider deadline to this offline work. EdgeOne runs
only the sealed-product importer, whose separate 15-minute download/materialization
deadline, cleanup and atomic handoff remain enforced. The export defaults to two Next.js static workers on hosted runs (`PCR_NEXT_CPUS=2`) and
four static workers on self-hosted runs (`PCR_NEXT_CPUS=4`, clamped to `1` through `4` in
`packages/pcr-docs/next.config.ts`), with at most one static page render in flight per
worker (`staticGenerationMaxConcurrency: 1`). Its 4 GB Node heap ceiling per process and
6 GB process-tree memory guard remain unchanged; a heap ceiling is not proof of total
resident memory.

The hosted web build sets `PCR_DOCS_GENERATE_WORKERS=2` (self-hosted sets `8`; supported values `1`
through `12`) for independent PCR entry rendering (maintaining RSS headroom under the 6 GB guard) and
uses a 2-worker pool (`search-layout-pool.ts` / `search-layout-worker.ts`, `--max-old-space-size=768`)
after generation workers exit for parallel per-language FlexSearch/Brotli search-pack planning, applying
bounded per-worker heap limits (`--max-old-space-size=512` for 8 or more generation workers, `640` for
6–7, `768` for 4–5, `1024` for 3, `1536` for 2) while preserving byte-for-byte identical outputs to serial mode. It
also sets `PCR_SOURCE_VERIFY_WORKERS=4` on hosted (`5` on self-hosted; supported values `1` through `12`; keeping RSS
headroom under the 6 GB guard on 2,877+ PCRs) for verification of independent source documents and,
after source-worker shutdown, per-page exported HTML verification (`verify-page-pool.ts` /
`verify-page-worker.ts`, bounded at `--max-old-space-size=512` for 5 or more workers and `1024` for
3–4 workers, matching `verify-source-pool.ts`), alongside `PCR_NEXT_CPUS=4` on self-hosted (`2` on hosted). Each admitted document and exported
page still undergoes the complete Markdown inventory, rendered-block, link, source-marker, structured-rule,
and ordering checks. Worker Node child processes inherit the build environment and the existing 6 GB
process-tree RSS check includes the parent and all active children. Both verifiers wait for all assigned
work and child shutdown before continuing and report validation errors deterministically in source/page
order. An unset value or `1` runs the serial paths. Makers Blob CAS staging in `builder/scripts/product-raw-blob.ts`
supports bounded concurrency via `PCR_RAW_BLOB_CONCURRENCY` (`1` through `32`, default `16`).

Isolated LAN buildcache handoff (`scripts/engineering/ci-lan-handoff.ts`) preserves its
existing `GITHUB_OUTPUT` step outputs (`put` writes `<output-name>` and `bytes`; `get`
writes `hit`, `transport`, and `bytes`) and emits a single JSON diagnostic line on
`stdout`. For `get`, that `stdout` JSON object contains `{hit, transport, bytes, sha256,
run_id, run_attempt}` where `sha256` echoes the requested 64-hex digest even on a cache
miss (`hit: false`, `bytes: 0`); downstream telemetry consumers must require `hit === true`
and verified payload bytes before accepting a transfer as a LAN cache hit.

Each attempted stage emits `build-stage` diagnostics with its command, duration,
sampled peak process-tree RSS, measurement availability, child exit code and
passed/failed status. A zero-exit child that exceeds the RSS guard is a failed
stage. The final `build-result` diagnostic reports failure even when cleanup or
handoff fails after all stages. Failed runs write
`.generated/build-failure-metrics.json` after cleanup returns, separately from
the last successful `.generated/build-metrics.json`; neither failure receipt
claims a successful export or relaxes the atomic output handoff.

### Build machine selection

The root `edgeone.json` selects `buildMachine: enhanced`, following the
[provider configuration contract](https://pages.edgeone.ai/document/edgeone-json).
The provider documents this machine as eight cores and 14 GB for the Pro plan.
Deployment acceptance still measures the final output filesystem and requires
the complete verified export plus the existing reserve to fit. The machine
selection alone does not prove sufficient destination capacity. The provider's
plan entitlement and the actual selected machine must be verified for the
deployment. The sealed importer records its native process-available CPU estimate,
constrained/available memory and both guard-measured destination-capacity snapshots.
The records identify raw host values separately. A machine selection or raw host
CPU count alone cannot establish the effective allocation or final output space.

### Build workspace storage

The sealed-product importer reads the checkout's actual filesystem facts directly
before scratch selection. Its integration tests exercise the shared selector and
atomic handoff on both native and explicitly forced memory-backed origins. A
memory-backed origin automatically uses hardlinked provider assets even under
forced relocation; only an ordinary disk checkout needs the explicit opt-in flag.


The provider's temporary build filesystem is separate from its deployed-asset
allowance. The first EdgeOne production build at source `9fe6486d` generated every
page but failed with `ENOSPC` while Next copied `.next` pages into `out` under
`/dev/shm/repo`. Final artifact size alone does not bound intermediate storage.

When a provider checkout uses that constrained shared-memory filesystem, the build
adapter must use a unique disk-backed scratch workspace, preserve the exact Git
source identity and pinned dependencies, and run the same generation, Next export
and verification stages there. Check storage capacity before work and before
artifact handoff. Destination staging accounts for each file rounded up to the
actual destination filesystem block size, plus the existing 512 MiB reserve;
logical bytes alone do not prove that many small files fit. An unavailable or unsuitable scratch filesystem is a build
failure with diagnostics, not permission to trim source text or remove supported
Next navigation payloads. Publish output only after all existing fidelity, SEO,
size, memory and time checks pass, and preserve a previous output on failure.
Temporary cleanup is confined to directories created by the current build.

After the scratch copy passes byte-fidelity checks, a relative worktree/submodule
gitfile is rebound to its resolved Git directory. Scratch commands explicitly
select the copied working tree and a private index, so clean-source checks inspect
the copied files without refreshing the original index or changing repository
configuration. Both source and scratch HEAD are still resolved and rechecked by Git.

Relocation retains `out/` as the standalone export and writes small build metrics in the original
checkout. Its original `.generated/` is not the relocated generation metadata;
use the complete build command rather than standalone `verify` there. Relocation
probes `/tmp`, `/var/tmp`, and the OS default in order, deduplicates their real paths,
and skips constrained, insufficient or unwritable parents. EdgeOne's effective OS
default remained `/dev/shm/tmp` even after a project-level `TMPDIR=/tmp` setting,
so the selector does not rely on that reserved/default variable. Set the explicit
`PCR_BUILD_SCRATCH_DIR` override to choose one parent without silent fallback;
`PCR_BUILD_RELOCATE=1` exercises relocation on an ordinary local/CI checkout.
Candidate errors report storage facts, and selection reports marker presence
without logging environment values. Interrupted `out.stage-*` and `out.prev-*`
directories are excluded from the source copy, but are not automatically removed
by later runs; inspect ownership before cleaning them when destination space is low.

The EdgeOne packager copies ordinary configured output into `.edgeone/assets`
after the build command. On the observed 3.4 GB shared-memory filesystem, a second
1.45 GB allocation fails even when generation and verification succeeded on disk.
For that constrained origin, prepare the documented Build Output API assets as
ordinary hard-linked files from the verified output stage. Both trees share file
bytes on the same filesystem; this is not a symlinked export or content reduction.
The platform then consumes the prepared assets instead of making another copy.
`PCR_EDGEONE_PREBUILT_ASSETS=1` exercises the same handoff in relocated CI builds.

Stage provider assets before the final resource gate and retain the old output
until both handoffs succeed. An existing unowned provider assets target is refused;
failed preparation or final handoff removes only this run's stages and restores
previous output. Provider output is excluded from source copying and Git. The
actual provider still owns packaging, configured routing/headers and final publish;
live checks are required after its processing.

Search is loaded only on reader intent, in a dedicated Worker. New generation uses
**query-scoped manifest v15**, described below. Historical v1–12 readers and their
whole-language budgets remain available for compatibility tests and captured
artifacts; they are no longer selected by production generation. Version 15 is a
separate contract, not a larger allowance for the old all-at-once loader.

### Targeted candidate-page evidence

`site-browser.ts --pcr-paths <domain/subdomain/slug,...>` adds exact bilingual PCR leaves to the ordinary exported-site qualification. Every requested EN/ZH page must exist; missing pages fail instead of substituting a sample. Each engine checks the requested pages on both viewports, desktop TOC navigation, exact-target search navigation and all three original-file downloads from each locale. Each page case uses a fresh browser context so bilingual pages sharing original source URLs independently prove cold HTTP 200 and exact source bytes; the language-preference journeys retain their deliberate shared-session checks. Receipts bind the exported source and file tree, screenshots and downloaded bytes. This evidence does not promote candidate methodology or replace scientific review.

The same-source optional `config/site-browser-targets.json` array supplies additional semantic paths to sealed CI qualification. It adds checks to the ordinary sample set, never replaces them. The browser receipt records its SHA-256 and required download count; the sealer verifies that count.

### Query-scoped inverted shards (v15)

The generator retains `searchTerms`, NFKC normalization, Han word/single-character/
bigram tokens, complete machine identifiers, strict FlexSearch nine-slot scores,
2 MB source-text logical buckets, thirty candidates per logical bucket, original
bucket order, first-record URL deduplication, title ranking and final thirty hits.
The dialog still displays twenty-four results. Classification is never a routing
filter: a term locates postings across every logical bucket.

Lexicographically ordered term ranges point to content-addressed gzip `.bin`
files. Ranges may share a boundary when a frequent term spans files; the planner
selects **all** matching ranges. Complete posting vectors retain their logical
bucket and numeric IDs. Only queried terms are imported into a fresh engine for
each relevant bucket. Unrelated terms cannot affect strict query scores. Native
export shapes other than the reviewed `1.reg`/`1.map` pair fail generation.
`1.reg` is mutation bookkeeping; query imports require only the original map.
Records are separately partitioned by `(logical bucket, ID)`, preserving all fields.
All candidate records needed for the existing deduplication/ranking are retrieved
before final ranking; no posting, description or result is silently truncated.

The source-owned `search-roots.mjs` binds each language's exact manifest SHA-256,
byte length and source commit. The manifest binds both compressed and expanded
lengths and SHA-256 for every shard. Filenames are compressed SHA-256 addresses
under the exact language namespace. The Worker checks the compressed bytes before
streaming gzip decompression, bounds each decompressed chunk stream before JSON
parsing, then verifies the expanded hash and shape before caching/import. Export
verification independently uses Node gzip decoding and checks posting ownership,
record references, complete record counts, roots, source/report identities and
actual static byte totals. A mixed release fails closed and remains retryable.
A directory/root mismatch has a distinct version-conflict code. The client replaces
the Worker (including its module cache) and retries each active query at most once.
Concurrent callers share the replacement; canceled queries do not retry. A removed
content-addressed shard (404/410) triggers a fresh directory check before classifying
a release conflict. Ordinary network, query-budget and shard-integrity errors do
not bypass validation or cause unbounded retries.

`lib/search-budget.ts` is shared with `scripts/resource-budget.ts` and defines:

| Metric | Limit |
| --- | ---: |
| Initial language directory, raw / level-9 gzip | 512,000 / 96,000 B |
| One gzip shard / expanded JSON | 192,000 / 768,000 B |
| One query, unique data files | 128 |
| One query, gzip shard bytes / expanded JSON | 4,000,000 / 20,000,000 B |
| Query input / distinct token count | 1,024 UTF-16 units / 48 |
| Session LRU, retained expanded JSON bytes | 24,000,000 B |

The query budget counts both posting and result-record files, even on cache hits.
The initial directory and small executable modules are reported separately.
Gzip is an explicit file representation, so the query-byte bound does not depend
on provider HTTP compression. The browser fetches the gzip bytes without an HTTP
`Content-Encoding` contract, then decompresses explicitly. Fetches are bounded in
time: the shared directory request has its own 15-second deadline through response
body consumption, independent of individual query cancellation. A rejected shared
load clears itself so subsequent queries can retry. Before format identification,
reads retain the legacy 20 MB raw ceiling; v15 directories then enforce their
512 KB raw limit before root validation, while legacy v1–12 retain their existing
format-specific budgets (including the v5 global dictionary). Queries are serialized in each language session and cancellation stops
queued/active query work. A broad/long query exceeding a bound returns an explicit
localized refinement prompt, never a partial success. Frequent terms are retained,
not stop-word filtered; ordinary common-term queries must pass the corpus probes.

`rawBytes`/`gzipBytes` in generation reports remain complete static-asset accounting
(including the manifest; gzipBytes means HTTP level-9 gzip of each artifact, including
already compressed blobs). They are monitored independently of the query contract.
The site-wide physical file, total export and build-memory gates remain unchanged.
There is no all-language or per-language 4 MB total ceiling for v15. Additional
methodologies can add cold shards without increasing an unrelated query's downloads.
A single indivisible posting or record exceeding the safe file bound fails the
build rather than losing scientific context.

Pagefind was considered because it provides static on-demand indexing. Its
[language segmentation](https://pagefind.app/docs/multilingual/) and
[ranking](https://pagefind.app/docs/ranking/) are different contracts; adopting it
would require a separate retrieval-quality migration. This change retains the
existing tokenizer and engine to permit exact old/new query comparisons, and uses
ordinary gzip plus native browser decompression without another WASM dependency.
Old codecs remain for compatibility; the v15 query path does not fetch their
Brotli WASM assets. No backend, provider mutation or production publication is added.

The following sections describe **historical whole-language transports**. The
upstream v1–12 readers and planner retain their existing limits; those limits do
not apply to v15 generation.

Search manifest version 2 uses `schemaVersion: 2`: each shard's `entries` object stores
the pinned FlexSearch export as native JSON arrays. Generation requires every
export value to parse as an array and stringify back to the exact original engine
string. The Worker stringifies those arrays before engine import and also accepts
version 1 manifests with their original string entries. Unsupported manifest
versions and entry types inconsistent with the declared version fail initialization;
failed loads remain retryable. This representation preserves export key order,
terms, postings, IDs and complete records. The 2 MB text buckets, tokenization,
30-candidate limit per shard, global ranking and browser size budgets are unchanged.

Search manifest version 3 retains native export arrays and complete result records,
but marks supported FlexSearch map keys in each shard's `sparseMaps` list. Each
marked term stores its original score-vector length and ordered non-null slot
positions with unchanged posting lists. The Worker restores every null slot and
stringifies the exact original engine export before import. The pinned nine-slot
bound prevents malformed sparse lengths from allocating unbounded arrays. Dense
or unsupported map shapes stay native; compression is used only when smaller.
Version 1 string entries and version 2 native arrays remain readable and reject
version 3 sparse metadata. Missing, duplicate, foreign or malformed sparse metadata
fails initialization and remains retryable. Export key order, terms, posting IDs,
slot positions, complete records, tokenization, text buckets, ranking and both
browser budgets remain unchanged. The shared codec is an emitted TypeScript
browser module with the same executable MIME/noindex checks as the Worker.

Search manifest version 4 adds bounded score-slot masks, reversible numeric posting
ID deltas and optional columnar maps. The generator selects supported encodings
only when smaller and verifies exact restoration of every original engine export.
The Worker retains version 1, 2 and 3 readers, validates version-specific metadata
and rejects malformed masks, columns or posting deltas before import; failed loads
remain retryable. Complete result records, export and posting order, tokenization,
ranking, text buckets and the 20 MB raw / 4 MB gzip per-language budgets remain
unchanged. Build diagnostics report actual raw/gzip bytes, shards and records.

Search manifest version 5 packs at most sixteen consecutive **logical v4 shards**
into one physical file. The manifest binds the source commit and language, a unique
URL and actual UTF-8 byte length / SHA-256 / gzip length for each physical file,
and the contiguous logical range with every original v4 wire length, SHA-256 and
record count. Each physical envelope uses `schemaVersion: 1` and
`encoding: "v4-columnar-term-dictionary-delta"`; its source commit, language and
first logical position must match the manifest. Its first-appearance dictionary
replaces only explicitly marked columnar term strings with signed dictionary-ID
deltas, reset to zero for each map. Unsupported/native map entries and all record
fields remain unchanged. Dictionaries use explicit arrays and maps, including for
Unicode and strings resembling object property names.

Generation and export verification restore each original v4 JSON string exactly.
The Worker verifies actual decoded response bytes with WebCrypto SHA-256, validates
bounded dictionary references and restored lengths before expansion, then verifies
each restored logical hash and record count before engine import. Physical files
and their manifest count once toward the unchanged 20 MB raw / 4 MB gzip language
budgets; declared logical wire sizes are verification evidence, not additional
assets. Physical and total restored wire bytes per pack are bounded by 20 MB, and
the existing 25 MB hosting file limit remains in force. Gzip accounting uses level
9. Build diagnostics distinguish logical shard count from physical file count.

Each logical shard still owns an independent engine and record map, even when IDs
repeat in different shards. Original logical order, the strict 2 MB source-text
bucket boundary, per-logical-shard thirty-hit cutoff, first-record URL deduplication
before global title ranking, final thirty-result limit and dialog's twenty-four
visible results remain unchanged. Initialization publishes no partial indexes;
failed fetches, physical identities, late logical members or imports discard the
private load and permit a fresh retry. Concurrent requests share one successful
initialization and fetch each physical file once. The Worker retains literal v1–4
readers; older Workers reject the new manifest version. The shared codec is emitted
with the pinned compiler alongside the existing Worker modules. Synthetic and
captured-input checks do not replace complete final-source and sealed-web browser
qualification.

The Worker also retains the legacy fork v5 `shards` manifest and its optional
global term dictionary. Physical `files` manifests and legacy `shards` manifests
are distinct formats; mixed manifests fail closed.

Search manifest version 6 retains these logical v4 shards and physical receipts,
and uses envelope `schemaVersion: 2` with
`encoding: "v4-columnar-term-dictionary-vlq"`. Supported numeric columns are
encoded as three base64 VLQ strings: signed zigzag dictionary deltas, unsigned
headers, and signed zigzag posting deltas with explicit sequence lengths.
The encoder selects this representation only when smaller; string IDs, large
integers, unsupported shapes and columns exceeding the shared numeric expansion
budget retain native arrays. The decoder requires
shortest-form bounded integers, consumes every string exactly, and checks counts
before allocation against remaining encoded characters and a shared 20 MB numeric
expansion budget per pack. Logical byte lengths and hashes are then rechecked
before import. Complete records and search behavior remain unchanged; v1–5
readers remain available. The unchanged raw/gzip budgets include the full manifest.
Corpus auditing compares v6 with repacked v5 over the exact same logical wires,
source commit, language and pack membership, including both manifests.

Search manifest version 7 uses envelope `schemaVersion: 3` and
`encoding: "v4-columnar-channels-score-posting-vlq"`. Supported numeric maps
reference one row of four shared channels: term deltas, score headers, posting
lengths, and posting values. Grouping each channel across the same physical pack
improves gzip locality. The first value of each posting list is predicted from
the previous nonempty list in the same one of nine score slots; subsequent values
retain their original deltas. Predictors reset for each map. This transport never
reorders terms, postings, engine exports, logical shards or result records.

The decoder authenticates physical bytes and checks unique, complete channel
ownership before numeric expansion. Shortest-form VLQs, encoded counts, score
masks, posting-length sums, predictor arithmetic and the shared 20 MB numeric
expansion budget are checked before logical hashes and engine import. Unsupported
shapes, large deltas or ineligible expansion retain native columns. Readers for
versions 1–6 remain available. The 16-member pack limit, 2 MB source-text buckets,
complete record fields, query cutoff/ranking and 20 MB raw / 4 MB gzip limits,
including the manifest, remain unchanged.

`node packages/pcr-docs/scripts/search-capacity-audit.ts <search-root> <new-output-root>`
compares captured physical assets with repacked v7 files over the exact same
logical wires, source identity, language and pack membership. It retains physical,
logical, native-export and complete-record hashes and both full manifest costs.
A baseline may be over budget; that diagnostic does not qualify it for browser
use. Generation measures every language before failing a search-budget violation,
retains `search-budget-diagnostics.json` in its unpromoted stage, and preserves the
previous generated artifact set. Final combined-source generation, complete
export/browser verification and product resource gates remain mandatory.

### Historical bounded native downloads

Older retained artifacts may contain inline originals under the former
`candidate/authored_methodology` eligibility policy: no release history, up to
80 KiB per required-language Markdown file and a separate 16 KiB manifest limit.
The eligibility encoder and bounded decoder remain compatibility/verification
helpers. Those thresholds describe retained historical transport, not current
export eligibility. Versions before 0.4.15 retain physical originals. Current
Blob generation preserves the same `/generated/raw/<sourcePath>` URL contract
through the authenticated route described below. Inline eligibility is not a
current file-capacity control. The unchanged file-count, per-file, memory/build
and browser gates still apply.

The internal `.generated/site.json` format retains the versioned
`downloadTransport` table for compatibility with metadata containing repeated
inline URLs. Only download `url` values use bounded integer references;
`parseSiteManifest` restores complete URLs before validating the unchanged site
DTO. Current native-URL exports leave the table's `urls` array empty. Legacy
uncompressed metadata remains readable. Duplicate/invalid tables, out-of-range
references and conflicting transport fields fail closed. This compatibility
preserves original bytes, native filenames, complete page content and required
context; it does not enable inline emission in current generation.

### Inspector data transport

The exporter can serve a record's inspector from its authenticated manifest and structured YAML originals, including Blob-backed same-origin downloads. It chooses this transport only after verifying both exact source URLs, byte lengths and SHA-256 values and proving that the strict YAML parser restores the complete generated JSON in the original field order. Current records bind their own manifest. Historical records bind their versioned manifest snapshot. Both bind structured.yaml in the same directory. Fully matching records require no duplicate public inspector JSON file.

The inspector loads those two files on demand and checks their bounds and hashes before displaying either result. The source parser follows the existing core types, aliases and nesting limits. The combined raw size and restored record must each fit the existing 25 MB bound. The export verifier independently reconstructs each selected record from the exact repository originals and complete manifest; archive/browser qualification repeats the same byte-bound read path. Records without a matching pair use the existing keyed pack formats, which remain supported alongside legacy single-record payloads.

The field inspector groups complete generated records into versioned JSON packs,
using positional entries `[key, manifest, structured]`. Each record carries its
exact transport key; current records and historical releases have distinct keys.
Packs target at most 1,000,000 bytes and 32 records. A single larger record stays
whole and must satisfy the unchanged 25 MB file limit. No PCR field, scalar type,
array position, object-key order or empty value is removed. Generation requires
each decoded record to serialize exactly as its original generated data; export
verification repeats that comparison against the shipped pack for every record.
The reader retains support for older unkeyed single-record payloads, rejects
unknown versions, duplicate or missing keys and malformed records, and preserves
the inspector's visible retry behavior. Browser qualification exercises the actual
inspector in both languages and for available historical releases.

Inspector packs may use `schemaVersion: 2` dictionary transport when the complete
encoded UTF-8 payload is smaller than the legacy positional pack. Repeated keys
and string values share a deterministic dictionary; explicit tokens preserve
numbers, strings, arrays, objects, property order and empty values. Unprofitable
or more deeply nested data retains the legacy format, and the reader continues
to accept version 1 and unkeyed originals. Before materializing any selected
record, the dictionary reader validates every record, dictionary reference,
duplicate key, token and nesting depth. It charges all restored JSON occurrences,
including escapes, against the existing 25,000,000-byte ceiling; packs at or above
that restored size are split or rejected. The 1,000,000-byte physical target,
32-record limit and existing single-file budget remain unchanged. Generation and
export verification retain exact per-record restoration checks; canonical source,
server-side records, original downloads and reading content are unaffected.

This is lossless file packing to reduce the number of exported transport files.
Server-side record data, byte-exact raw downloads and complete static HTML remain
intact. Inspector packing itself requires no rewrite; the separate exact Next
navigation alias profile above preserves every supported navigation URL and byte.

Large documents split preferentially before semantic H2/H3 boundaries; bounded
continuations retain their chapter context. The existing renderer uses a 180,000-byte
soft target, prefers chapter boundaries after 65% of that target, and allows up to
three times that target when retaining complete source units. Indivisible oversized
units remain whole. These target and ceiling values are unchanged.

A final fragment below the same 65% target may be appended to its predecessor only
when their complete serialized nodes fit the existing three-times ceiling. Tail
packing runs before deriving part metadata and preserves the predecessor's start
context. Every original node remains once and in source order, including tables,
headings, footnotes and code whitespace; no canonical source or native download is
changed. All heading anchors, source ownership, ToCs and internal fragment links
are rebuilt against the resulting parts. An old-to-new part and anchor routing
audit makes affected documents reviewable.

With a source-verified v4 provider profile, current English and Chinese PCR
reading pages also coalesce adjacent complete post-tail groups when their combined
serialized UTF-8 HTML fits the same 540,000-byte ceiling. Historical releases,
optional languages and other document kinds retain their existing partitioning.
Both serial and worker generation receive the same verified route inventory.
Ordered source nodes are checked before deriving physical ownership.

Search retains the original post-tail logical parts, including complete record
fields, IDs, titles, summaries, source-text scope, order and URLs. Physical reading
pagination does not merge search units or change ranking inputs. Client search
navigation resolves retained logical URLs to their physical owners before requesting
RSC assets. Exact middleware aliases retain direct old document requests, queries
and fragments. This layout policy does not itself introduce a provider profile or
import-closure file.

`published-chapters.json` contains both prior published routes and retained logical
reading routes. Its source-bound runtime proof authenticates the complete list.
Existing targets are flattened to final owners, with every previous source URL,
default anchor and historical anchor requirement retained. The current-layout
review in `docs/reviews/pcr168-page-layout-20261129/` pins the uncoalesced source
commit, affected canonical source hashes and complete logical anchor inventories;
new draft logical URLs do not claim prior publication. Generation rejects a removed
logical route unless its default and every original anchor belong to its exact
same-language, same-record physical destination. Export, sealing and import retain
the existing source, route, anchor, body and resource checks. Full fresh generation,
logical search-wire equivalence, native downloads, actual physical export counts
and browser/provider gates remain required; projected savings do not qualify a
product.

Chapter URLs use source heading identities, with content-derived continuation
suffixes. Tables remain whole, and
ragged GFM tables preserve source cells beyond the header width by adding empty
header cells. Source spelling, including a literal `undefined` cell, is retained.

On the initial corpus, five Chinese records remain pending translation review and
are readable with noindex. Two conflicting frontmatter states were aligned to the
existing authoritative manifest (cotton sewing thread and television cameras),
without changing body text or upgrading review status. Future state conflicts fail
generation. Optional bare `en` and `zh` use distinct URL aliases so they cannot
collide with the required `en-US`/`zh-CN` routes.

The generator accepts explicit `--source-root` / `--output-root` pairs for isolated
verification fixtures. A custom source requires a separate output root; source and
output paths are canonicalized, and output inside canonical data or Git directories
is rejected. End-to-end generator tests cover a three-language immutable release,
private open revisions, exact downloads, deterministic repeated output and failed
required-language generation preserving the previous verified artifact set.

Common structured rules and process/flow counts are rendered as semantic tables in
native disclosures in initial HTML. Their identifiers and text are verified against
the complete structured projection; the on-demand field tree remains available for
all remaining metadata. Canonical English rule text is labelled as such on Chinese
pages instead of being passed off as translated methodology.

Historical navigation uses each record's exact emitted chapter URLs, never a shared
PCR-ID-only page set. Current and historical sidebars use distinct cache identities,
and every historical record links the complete immutable version list. Home-page
language alternatives point to canonical homes; the default Chinese alternative
and x-default both use `/`, while `/zh/` remains an explicit Chinese reader URL.

Production resource checks fail when memory measurement is unavailable or empty.
POSIX builds inspect process-tree RSS; Windows uses its native CIM working-set
statistics. No unmeasured zero is accepted as evidence that a production build fits
within the memory budget. Browser chrome, including the visible brand lockup, is
localized consistently in English and Chinese;
optional reading-language pages currently use English controls unless additional
UI translations are registered. Their actual document bodies are never substituted.

Per-file modification dates require complete Git ancestry. A shallow hosting clone
fetches origin history without advancing its pinned HEAD before collecting dates;
if ancestry cannot be obtained, generation fails. Local full clones and the
full-history CI checkout require no additional fetch.

All declared original language files remain downloadable, including optional files
that are unavailable as current translated HTML. Their manifest state and original
bytes are preserved, and raw responses remain noindex attachments. The Fumadocs
content registry follows all emitted languages, including languages found only in
historical versions; it is separate from the English/Chinese UI translation set.
An optional translation removed in a new release leaves the current workspace in
the declared file state while its immutable older release stays downloadable.

For an authorized Search Console URL-prefix property, production may set the public
`PCR_GOOGLE_SITE_VERIFICATION` build variable. When configured, the Metadata API
emits the corresponding verification tag and the output gate checks it. An unset
variable emits no ownership marker. Changing this binding and verifying ownership
is a separate authorized operation from deploying the documentation code.

Baidu ownership uses the independently configured public
`PCR_BAIDU_SITE_VERIFICATION` build variable. It emits a
`baidu-site-verification` meta tag; the output gate requires an exact match on
every locale home. Surrounding whitespace is trimmed; an unset or whitespace-only
value requires no marker. Relocated
builds preserve both providers' variables and log presence only. These public
ownership markers are not submission API credentials. Keep the configured marker
after verification; registration and actual crawl/index processing are separate
provider operations.

The `documentation` CI job validates the authenticated existing export with the generated
shared checker snapshot in `scripts/vendor/workspace-seo/` after the `web-build`
job's full fidelity build, without rebuilding the library. The producer checks
that snapshot against its `manifest.json`; the consumer binds the same exact source
before running it, so the pipeline fetches no private-repository
action and needs no token. PCR supplies hreflang in HTML; the sitemap need not
duplicate that supported representation. The shared check validates those actual
language links, canonical URLs, index policy, structured metadata and local
targets. Its JSON report is retained independently of CI success. This is
additional regression protection, not a replacement for the complete
canonical-content verifier or post-deployment header/redirect checks.

A language retained only by historical releases keeps its immutable document URLs,
search entries and version navigation. Its empty current catalog and locale home
are noindex, and the home is omitted from sitemap and home hreflang. Home examples
are selected only from current records available in the requested language.

## Generated shared SEO checker

The workspace source repository is private. Public CI runs the generated
`scripts/vendor/workspace-seo/check.py` snapshot locally, verifies its SHA-256
against `manifest.json`, and retains the JSON report. It does not fetch a private
GitHub Action or require a PAT. The snapshot is maintained only in workspace
source; do not edit its generated bytes in this repository. Its files use LF
checkout rules so the receipt is portable. Python 3.10 or later is sufficient.

From an authorized workspace checkout, update or verify this consumer with
`python3 scripts/seo/export.py --commit <reviewed-full-sha> --target <child-root>`
(add `--check` for read-only exact-source verification). The public CI hash
check proves local integrity, not the private source identity; workspace
integration additionally compares the selected Git blob.

The PCR adapter preserves the checker's complete artifact traversal for Blob-backed
raw URLs. It creates a disposable view outside the real export, reuses every static
file unchanged and supplies only raw paths declared by the canonical authenticated
manifest. Each original is checked against the repository source and served through
the same raw handler for byte, MIME, length, noindex, attachment and revalidation
checks before entering that view. Unknown paths remain missing. The original
checker still evaluates every sitemap page, link, canonical and SEO rule. The
report binds the manifest, original counts, real export digest and fixture cleanup;
the real export is rehashed after the audit. No raw file is copied into a deployment
or sealed archive. Historical physical-raw artifacts keep the original checker path.

The offline consumption package described in [offline distribution](offline-distribution.md)
contains English bodies only. This does not change the site exporter: repository mode
continues to export and verify every declared language through complete core bundles.
The offline storage context is scoped to explicit consumer calls and is never enabled
by the documentation build.

Projection v2 adds source units and ancestor context to exact structured downloads and complete record JSON. Canonical language bodies remain the displayed methodological source; flat structured summaries do not independently establish applicability. Historical projection v1 remains readable and is not rewritten by export. The [semantic projection contract](semantic-projection-contract.md) governs these fields; publication and translation approval remain separate.

English catalog presentation labels preserve the exact titles of all 10 sections
and 71 divisions in the pinned CPC 3.0 classification source, including punctuation,
capitalization and titles whose retained directory keys are truncated and hash-suffixed.
Chinese project translations cover that same complete category set, including all
CPC section 9 divisions before their first material promotion. Source-backed tests
compare every English label with the classification hierarchy and reject missing
Chinese labels; the Chinese labels do not claim to be an official Chinese edition.
The material-corpus check also retains Chinese coverage for non-CPC grouping
directories. This presentation dictionary never rewrites canonical titles, IDs or
source files, and other semantic grouping slugs retain their existing fallback.

The child build environment preserves existing Node runtime/instrumentation
options and appends the required 4096 MiB heap setting last. The same rule applies
to ordinary and relocated builds. A real subprocess test proves both preload
execution and the effective heap bound; environment diagnostics still log presence
only. Coverage never substitutes for the actual build time/RSS/provider gates.

## Published chapter compatibility

Reviewed published continuation URLs remain accessible through exact GET/HEAD middleware rewrites. `middleware.ts` and the source-owned chapter mapping preserve original query strings; an existing fragment remains browser-owned. The complete target body is served under the old URL. JavaScript uses supported native history to normalize to the target and preserve an explicit fragment or select the published first anchor. Without JavaScript, explicit source fragments remain usable; fragment-free requests do not claim automatic chapter scrolling. Unknown routes, other methods and RSC assets retain their existing routing.

`generated/provider-runtime.json` seals the exact middleware/import closure and routes to the product source. Export verification requires real target/default anchors, and the separate published-source anchor ledger requires every retained historical content anchor. Anchor checks use a dependency-free scanner for generated HTML below 25,000,000 UTF-8 bytes and at most 1,000 open elements: only first id attributes in the ordinary document tree count, with emitted character references decoded once. Quoted attribute text, comments, raw-text payloads, inert template content and foreign SVG/MathML descendants cannot supply chapter anchors. Unsupported malformed structure, declarative shadow templates or ambiguous character references fail closed; this scanner does not claim general browser error-recovery compatibility. The product archive and probe bind the proof. Provider import compares the actual regular source bytes before handoff and again before the atomic swap; a missing/substituted runtime fails. Historical immutable artifacts without this profile remain readable. Raw TypeScript export remains prohibited. New root middleware belongs to strict TypeScript and measured coverage inventories.

Provider runtime profile version 3 binds identity restorations and packed navigation in the same source closure. It requires both `identityMoves` and `navigationBinding`, the original middleware files and both navigation runtime files. Readers retain version 1 and each historical version 2 profile. Capability checks use the declared fields, so an identity-only version 2 profile does not require packed navigation. Source verification normalizes only the export-bound navigation receipt, while retaining every identity move.

Profile version 4 adds the source-owned inline runtime and a required `navigationInline`
descriptor for `generated/navigation-inline.json`. Its source commit, original binding
bytes/hash and whole companion bytes/hash are positively bound. The exporter retains
the original binding, manifest and packs, verifies every original row, and encodes a
digest-sorted index with independently authenticated delta blocks of at most 32 rows.
Each block bounds its combined decoded canonical paths and bodies to 1,000,000 bytes.
The complete companion uses canonical UTF-8 JSON followed by one newline.

The sealer and importer independently reconstruct every companion row and compare
the complete inventory, body bytes, hashes, buckets and index slots to the original
verified transport. Archive capture and live probes include the companion descriptor.
Missing, changed, noncanonical or undeclared v4 data fails qualification. Native and
sealed serving use the same v4 factory, authenticate its whole-file capability and
serve selected authenticated blocks from compiled literal data. Historical profile
and v1/v2 packed-prefetch readers retain their explicit compatibility paths.

The companion contributes one physical export file and is counted in navigation
planning before capacity selection. Qualification applies the existing 20,000-file
site limit and ordinary static-file bound. The original 4,096-byte binding,
16,384-byte manifest, 1,000,000-byte pack and 512-row pack limits govern the retained
source transport. Official provider compilation measures the complete function,
including inline data and wrapper code, against its 5 MB code-package limit.

Next compilation owns temporary literal slots for the binding, profile and companion.
Cleanup compares each owned file identity and its null contents and preserves final
replacements. V4 serving requires its positive capability and qualified companion.

Raw-file storage is independent of the shipped v4 navigation profile. Version
0.4.15 uses real Makers Blob for repository originals, so the complete static
export contains no files below `generated/raw/` and does not require the
unpublished v5 PAGE transport or platform-adapter experiment. Original download
URLs remain `/generated/raw/<sourcePath>`; source paths, byte lengths, SHA-256,
HTTP media types and attachment/noindex/nosniff behavior remain bound.

`generated/raw-manifest.json` is canonical UTF-8 JSON with one trailing newline:
`{schemaVersion:1,identity,files:[[path,bytes,sha256,mediaType],...]}`. Identity is
exactly the product schema/version/tag/sourceCommit/sourceFingerprint. Full paths
are strictly sorted and unique, under the safe canonical public-source prefix.
Only tracked regular repository originals are eligible; aliases, traversal,
unknown fields, duplicate rows and noncanonical encodings fail closed. The
ordinary 25 MB file/manifest bounds remain unchanged. Row allocation follows the
manifest byte bound, without inventing a provider raw-file quota.

The generator independently collects every original download, verifies the full
inventory and each repository byte, then emits the manifest and derives
`.generated/raw-binding.json` from those exact bytes. This private compilation
binding carries schemaVersion, sourceCommit, version, manifest SHA-256 and length;
it is not another website asset. A private source-authenticated raw HTTP index
retains legacy validators, byte lengths, media types and immutable release time
for provider HEAD compatibility. Neither derived metadata file contains raw
payloads. A missing or mismatched binding/index/manifest fails materialization.

Real Blob objects use `objects/sha256/<hex>` and an immutable manifest selected by
its verified digest. The separately source-bound Cloud route serves only declared
paths after authenticating the deployment manifest and original object bytes.
YAML retains `application/octet-stream`, Markdown
`text/markdown;charset=utf-8` and JSON `application/json`. GET/HEAD, validators,
ranges and conditional responses retain their verified HTTP behavior. Mutable
latest downloads and undeclared Blob objects cannot substitute for source-bound
release evidence. Existing immutable products remain readable and are never
rewritten; rollback reuses retained manifests and objects.

Content-preserving CI compares complete source-specific generation downloads,
repository originals, archives and the offline library. Local browser/consumer
qualification uses an explicitly supplied external in-memory store through the
same production handler, never raw copies in the export or a fake production
backend. Actual Makers Blob uploads/readbacks, current-source Preview and complete
browser qualification remain required before publication. Offline CLI/library
content and all scientific/translation states are unchanged.

### Single-host last-mile representation kernel

`lib/raw-last-mile.ts` is an optional framework-free native HTTP kernel for exactly
`https://pcr.tiangong.earth/generated/raw/classifications/indexes/cpc-3.0-coverage.json`.
It is source-controlled but does not install a route, change DNS, move the stable
pointer, replace the Makers Cloud handler, or require a second public hostname.
The existing v4 navigation and all other website/download paths remain separate.

The optional [Worker preparation runbook](raw-last-mile-worker.md) describes the
closed bundle, explicit proxy approval, exact route, TLS constraints and rollback.
At most current/candidate pins are permitted during preparing cutover; a final
candidate-only Worker must be requalified before stable promotion.

The caller supplies a trusted release-derived binding with the source commit,
exact original length/SHA-256, original MD5 HTTP ETag and canonical Last-Modified.
For a CAS release the selected immutable manifest digest is retained as provenance;
its exact source row must have been authenticated before producing this binding.
A manifest hash, validator or length claimed by an unverified origin response or
client is not a trusted binding. No original bytes, derivative bytes or credentials
are embedded in the kernel or its binding.

Every matching GET and HEAD performs a complete identity GET of that same canonical
URL through an explicitly supplied, request-captured native **origin-pull** transport.
Client query, Authorization, Cookie, Range and conditional headers are not forwarded.
Only HTTP 200 with the expected JSON media type, no nonidentity Content-Encoding,
bounded exact bytes and the bound SHA-256 can supply a representation. Redirects,
auth failures, truncated/oversized data, unavailable origins and changed content
fail closed with 503/no-store; even a matching If-None-Match cannot bypass this read.
The internal origin-hop marker grants no authorization and stops mistaken
application re-dispatch rather than allowing an unbounded recursive request chain.

The kernel serves identity data, including when an ordinary browser advertises
Brotli/Gzip. If identity is explicitly forbidden it returns 406. Complete and
single-range responses use the actual verified bytes, never zero-filled bodies or
compressed placeholders. Logical HEAD carries the same real full representation
internally; native HTTP egress must send zero body bytes with correct representation
length and validators. HEAD ignores Range. GET retains four-byte/suffix/unsatisfiable
ranges, If-Range and ETag/modified-since precedence. Unsupported multipart ranges
retain the existing full-body behavior. Output metadata retains application/json,
attachment, noindex/nosniff, original validators, freshness and no-transform.
Programmatic/sealed raw-download HEAD contracts are not changed.

`raw-last-mile-edgeone.ts` is solely for a **zone-level** EdgeOne Function whose
native same-host fetch is documented to reach node cache/origin.
`raw-last-mile-cloudflare.ts` is solely for a Worker **Route** in front of the
existing DNS-defined Makers origin; it uses fixed bytes and manual response encoding.
Neither wrapper permits an implicit global/default fetch. Makers middleware hooks,
Worker Custom Domain self-fetch and an assumed Makers Cloud Function re-entry are
not interchangeable transports. The no-recursion guarantee depends on selecting
and proving the documented origin-pull execution context; the hop marker makes a
wrong context fail closed rather than prove that context correct.

Cold behavior is deliberate: there is no kernel body cache, and HEAD/304 still
retrieve and hash the complete approximately 3 MB original. Local same-socket TLS
proofs on the actual 0.4.14 and current source originals verify full nonplaceholder
HEAD internals, zero HEAD wire bytes, exact following GET, four-byte ranges and
failures. They do not establish provider routing, CPU limits or downstream header
behavior. Before stable promotion the exact compiled target, cold origin behavior,
normal Accept-Encoding, GET/HEAD/range/conditional/auth negatives and same-socket
framing must pass on the authorized production path. Provider permission failures
and unsupported compression controls remain negative evidence, never a waiver.

Rollback removes only the reviewed exact-path trigger/route and restores its
recorded prior state. If proxy/TLS settings were separately authorized, their
original state requires its own verified restoration. Removing the kernel does
not authorize a broader exception to the publication contract. The former
unconditional equality hold is superseded only by the exact user-authorized
direct-EdgeOne case below; every other mismatch remains a failure. These source modules perform no provider
configuration or rollback mutations themselves.

For current direct-EdgeOne publication, the user explicitly changed the original
strict equality principle on 2026-11-30. Only the exact canonical CPC JSON URL
`https://pcr.tiangong.earth/generated/raw/classifications/indexes/cpc-3.0-coverage.json`
may have a bodyless, successful HEAD declare negotiated br/gzip while the following
same-connection GET is identity with exact source size and SHA. The original type,
MD5 ETag, download/security/cache headers, exact identity HEAD length, real encoded
GET decoding/hash and identity Range remain required. A coded HEAD may omit its
length; any declared length is its own bounded representation metadata, not an
identity-body measurement. Publication records this accepted difference explicitly.
The exception never applies to another path, origin, unnegotiated coding, other
GET coding mismatch or navigation. The owning executable boundary and full scope
are in [offline distribution](offline-distribution.md). Cloudflare proxying is
rejected; neither proxy approval nor vendor repair blocks this accepted case.

Navigation subrequests use serialized same-origin URLs and request identity encoding. The bounded reader accepts provider string, ArrayBuffer and ArrayBufferView chunks, counts UTF-8 bytes, preserves a split high surrogate across string chunks, and respects binary view offsets. Empty chunks retain pending text state. Unknown chunk types, byte-budget overflow, truncation and source/hash mismatches fail the request. Production acceptance verifies the original navigation URLs against the sealed response bytes.

Middleware snapshots the active native fetch binding synchronously at request entry and supplies it to every subrequest for that invocation. Cached transports retain authenticated data and pending work. The request-lifetime regression invokes the real lazy-binding entry with distinct native fetch bindings, forced await interleaving and coalesced pending work.

The native HTTP adapter uses the GET representation for a navigation HEAD lookup and preserves the original request context for fallback. Platform egress sends a bodyless HEAD with the representation length and cache validators. Programmatic and sealed-server callers use a bodyless HEAD Response. The wire regression checks HEAD metadata, conditional ETag handling and a byte-exact following GET on the same connection.

Provider CLI discovery/compilation and sealed-browser simulation are evidence for their respective scopes. They do not assert live production adoption; deployment and live acceptance still require the existing release authority.

When an authorized product release invokes live acceptance for a sealed provider-runtime profile,
it verifies the served profile digest and bilingual representative old/target responses with and
without queries, including the actual default chapter anchor. This stays within the existing
live-request deadline and size bounds. A compile-only or locally emulated result cannot replace
that future live acceptance.

## Scoped upstream intake: search transports v8 through v12

Search manifest version 8 uses envelope `schemaVersion: 4` and
`encoding: "v4-columnar-new-reuse-ranked-split-vlq"`. It retains the original
first-appearance term dictionary and every ordered logical v4 wire. Its five
numeric channels contain term commands, ranked score headers, posting lengths,
signed predicted first values and unsigned remaining posting deltas. A map with
negative remaining deltas, unsupported shapes, oversized integers or insufficient
shared expansion budget retains its original native numeric columns.

Term command zero introduces the next dictionary ID. A positive command is one
plus the zigzag delta from the previous reused ID in that map; new terms do not
change that predictor. Reuse state resets per map, while the next new ID advances
through every map in original shard/key order, including native fallbacks. Reuse
cannot name an unintroduced term, native columns cannot skip a new ID, and all
dictionary entries must be introduced. The restored original term-ID deltas,
not the command stream, enter the existing logical-wire checks.

The 1,023 legal score headers have a fixed corpus-independent rank: headers whose
declared length equals the mask's bit length come first, then mask popcount and
the original numeric header break ties. This bijection preserves trailing empty
slots. Nonempty postings retain v7's previous-first-value predictor independently
for each of the nine score slots; first and remaining values occupy separate
channels without reordering the restored postings. Empty lists consume neither.

V8 retains complete unique channel ownership, canonical bounded VLQs, header and
posting-count checks, finite predictor arithmetic and the same shared 20 MB numeric
expansion budget. The budget accounts for the original term/header digit lengths,
slot vectors, posting arrays and restored first values as well as decoded channels;
short term commands and small header ranks cannot conceal larger restoration.
Physical bytes, summed restored-wire bytes, final logical hashes and record counts
remain independently checked. Readers and canonical writer bytes for v1-7 remain
compatible; older Workers reject the v8 manifest. A new transport does not alter
source text, independent logical indexes, engine exports, record fields or ranking.

Search manifest version 9 uses envelope `schemaVersion: 5` and
`encoding: "v4-columnar-arithmetic-channels"`. It preserves the complete v8
term dictionary, shards and five ordered numeric channels. Only the ASCII VLQ
channel strings are transported with an adaptive binary arithmetic code; original
string lengths, valid bit count and canonical base64 bytes are explicit. Each
six-bit alphabet symbol uses the preceding symbol and current binary prefix as
context; the initial predecessor is 64 at each original string boundary. Counts
start at one and rescale by rounded-up halving at a combined count of 256.
The 32-bit interval uses exact integer-valued arithmetic and canonical final bits.

Before arithmetic expansion, the reader verifies complete, unique map-to-channel
ownership and equal channel counts. All five channels share a separate 20 MB
restored-ASCII/count budget, charged before allocation. Noncanonical base64,
padding, termination, truncated streams and unbounded lengths are rejected;
re-encoding checks the canonical bitstream. Restored strings then pass every
existing v8 VLQ, predictor, numeric-expansion, dictionary, logical-wire hash and
record-count check. The original numeric expansion budget is not replaced or
increased. The emitted Worker includes the compiled arithmetic module explicitly;
older Workers fail closed on v9. No original record, token, posting, score slot,
logical shard order, query cutoff or ranking is changed. V1–8 readers and V5–8
writer behavior remain available. An unavailable arithmetic candidate cannot
suppress an eligible earlier transport.

Search manifest version 10 adds a lossless Brotli envelope around a selected
v7, v8 or v9 physical pack. The envelope binds its original transport version,
exact inner UTF-8 length and SHA-256, source commit, language and first logical
shard. Its canonical base64 holds Brotli quality-11 bytes with a 22-bit window.
Selection compares the complete manifest and actual level-9 gzip file sizes; the
older layout remains available when the envelope does not improve transfer size.
The sixteen-member limit, 20 MB physical and restored-byte bounds, 4 MB language
transfer limit, logical identities and all inner decoder checks remain unchanged.

The Worker lazily loads the pinned `brotli-dec-wasm` decoder and its WASM only
when a v10 pack is requested. The emitter copies these locked dependency bytes
and the MIT license; it does not rely on a CDN or native browser Brotli support.
Decompression runs in the existing Worker, uses at most 64 KiB per output step,
requires exact input consumption and the authenticated inner output length, and
frees streaming allocations on success or failure. Truncated, oversized and
trailing-byte streams fail without publishing partial indexes. Node verification
uses its independently implemented bounded Brotli decoder. Both paths authenticate
the outer bytes, then the restored inner bytes and every logical wire before
import. Old transport readers, full records, tokenization, query limits, ranking
and retry behavior remain available. The additional decoder assets are included
in the static export and resource counts; measured transfer savings must be
reported alongside their download cost.

If the earlier transports exceed a language budget, the generator also measures
manifest version 11 over consecutive groups of at most sixteen logical shards.
Its Brotli envelope (schema 7, `v8-context-brotli-base64`) binds the coded byte
length and the exact canonical v8 inner length and hash. Within the v8 numeric
columns, term commands and score ranks use two-symbol context, posting lengths
and first values use the v9 one-symbol model, and posting remainders retain
their VLQ strings. The two-symbol model blends the observed bit counts for the
previous two symbols and current bit prefix with six observations from the
one-symbol prior. At 255 observations both pair counts are halved, rounding
down. Both predecessors reset at each string boundary.

The reader checks map ownership, channel counts and the exact expanded UTF-8
length before arithmetic decoding. It authenticates the reconstructed v8 bytes
and then every logical wire. The existing Worker Brotli decoder handles both
envelopes. Full manifests and physical files count toward the same budgets.

When v11 still exceeds either per-language budget, v12 measures a bounded
set of wider physical groups. Their dictionaries use a space-delimited string
when every term is nonempty and contains no space. The original dictionary order
and values are restored exactly. A dictionary that contains a literal space uses
the array representation. The reader charges the recovered array framing against
the authenticated inner length before splitting the string.

V12 uses at most 56 consecutive logical shards per physical group and retains
the existing 20 MB bound on the physical file, decoded bytes and summed logical
bytes of a group. Existing formats retain their 16-member cap. The 20 MB raw and
4 MB gzip per-language budgets still include the manifest. The larger physical
groups share a dictionary across more original shards. Logical boundaries,
record fields, native exports, search cutoffs and ranking remain unchanged.
The worker uses its existing Brotli decoder and verifies the restored v8 pack
and each logical wire before importing the index.

The generator retains the original sixteen-member greedy layout as a candidate
and compares v7, v8 and v9 over a bounded set of consecutive pack boundaries near balanced cuts.
At each cut position it retains at most sixteen paths. Physical dictionary strings
may use equivalent lowercase JSON Unicode escapes when that pack's actual level-9
gzip is smaller; dictionary values and first-appearance order remain exact. The
complete manifest and physical files determine the selected gzip cost within the
unchanged raw budget. Candidates must also retain the existing per-pack physical
and summed restored-wire byte limits before selection. This does not change
logical text buckets, engine exports,
record fields, logical order, ranking, decoder versions or any size/expansion guard.

Corpus auditing accepts only the exact canonical physical pack spelling or its
exact dictionary-only Unicode-escape variant for v7/v8/v9. It still verifies physical hashes,
every restored logical wire, native engine exports, complete records, ordered
query results and the full existing raw/gzip budgets. This compatibility does not
permit arbitrary JSON rewrites or changes to non-dictionary fields.

`node packages/pcr-docs/scripts/search-capacity-audit.ts <search-root> <new-output-root>`
compares captured physical assets with repacked v8 files over the exact same
logical wires, source identity, language and pack membership. It retains physical,
logical, native-export and complete-record hashes and both full manifest costs.
A baseline may be over budget; that diagnostic does not qualify it for browser
use. Generation measures every language before failing a search-budget violation,
retains `search-budget-diagnostics.json` in its unpromoted stage, and preserves the
previous generated artifact set. The v10 corpus audit additionally verifies the canonical Brotli envelope and its
exact inner v7/v8/v9 bytes before the same export and query comparisons.
Final combined-source generation, complete
export/browser verification and product resource gates remain mandatory.

## Search qualification failure diagnostics (#238)

A search timeout remains a failed browser case even if optional diagnostic work
fails, times out or reports no completed resources. The source-side qualifier
preserves its original failure and bounded console evidence before inspecting the
actual dialog and dedicated Workers. The fixed two-second diagnostic bound is
post-failure observation, not extra time to satisfy the unchanged 45-second search
acceptance. Request errors and genuine script/HTTP failures keep the existing
fatal policy; successful result, emitted Worker, keyboard and navigation assertions
remain mandatory. Production search code, corpus, budgets and runtime versions are
not changed by these observations. Fresh sealed-source qualification is separate
from any successful replay of old artifacts on another host architecture.

## Ninety-one upstream-based original-ID restorations

The user-directed PR56 port preserves current upstream PCR methods and restores 91 original identities. It retains all 819 existing routes and complete historical anchor requirements, adds 182 former roots and 52 mirrored logical chapters, producing 460 identity moves and 1053 routes. The explicit identity capacity becomes 600. The 2,000-route, one-megabyte source closure and other build/search limits remain unchanged. Upstream transport/navigation logic remain current; removed packed-source evidence is not restored. See [the identity decision](adr/pcr91-upstream-restore-original-ids-20261210.md). This relocation does not authorize publication, deployment or methodology approval.
