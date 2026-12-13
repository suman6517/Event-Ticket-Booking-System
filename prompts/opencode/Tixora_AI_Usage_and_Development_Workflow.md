Tixora

Event Ticket Booking System

────────────────────────────

How I used AI tools during development

AI-assisted development workflow documentation
ChatGPT  ·  OpenCode  ·  Agent Skills  ·  Test-Driven Development

AI helped me move faster, but understanding the problem and
making the right decisions remained my responsibility.

# Contents

1. Introduction — My Approach to AI-Assisted Development

2. How I Used ChatGPT

3. How I Used OpenCode

4. How I Designed My Prompts

5. My TDD Workflow With OpenCode

6. Agent Skills — What I Actually Used and What I Planned

7. My Own Thinking and Contribution

8. Real Development Challenges and How AI Helped

9. How I Verified AI-Generated Work

10. How I Would Improve My AI Workflow in Future Projects

11. Final Reflection

A note on honesty in this document: everything below describes what I actually did during this project. Where something was only planned (for example, some Agent Skills), I say so clearly. I did not write every line of code by hand, and I do not claim that I did. What I did do was decide what to build, review what was produced, run the tests, and approve each stage before moving on.

# 1. Introduction — My Approach to AI-Assisted Development

When I started Tixora, I knew I could not simply paste the whole assignment into an AI tool and ask it to build everything. That would have produced code I could not explain, debug, or defend. Instead, I treated the project the way I would any real piece of work: I broke it into small features, understood each requirement before coding, and used AI tools at specific stages where they were genuinely useful.

I mainly used two AI tools, and they had different jobs in my workflow:

| Tool | How I mainly used it |
| --- | --- |
| ChatGPT | Understanding requirements and concepts, planning the order of work, debugging guidance, preparing prompts and documentation, and learning unfamiliar ideas in simple language. |
| OpenCode | Working directly inside the repository: inspecting the existing code, writing tests first, implementing features, refactoring, and running verification (tests and builds). |
| My own judgment | Deciding what to build and in which order, reviewing every proposal, approving contracts and database decisions, testing manually, and controlling all Git operations. |

> **My rule of thumb: AI could suggest and draft, but nothing was considered done until I had reviewed it, the tests passed, and I understood why it worked.**

# 2. How I Used ChatGPT

## A. Understanding requirements

The assignment PDF describes a full system: authentication, events, booking, cancellation, an admin side, and a frontend — plus process rules like TDD and commit history. My first step was to read it carefully and turn it into a work plan. I used ChatGPT to break the document into smaller tasks and to work out the order that made sense: database configuration and user accounts first, then authentication middleware, then events, then booking (which depends on events), search and add-seats, and only later the frontend. I also asked about dependencies between features — for example, that booking history and cancellation only make sense once bookings exist, and that the frontend should come after the API contracts were stable.

## B. Learning unfamiliar concepts

Several ideas in this project were new to me, and ChatGPT was useful as a patient explainer. I asked for beginner-friendly explanations with small examples, then checked those explanations against the actual code OpenCode produced. Topics I worked through this way included:

- Express middleware — functions that run before route handlers, and why authentication must run before authorization and validation.

- Repository and service layers — why database queries belong in repositories, business rules in services, and HTTP details in controllers.

- Database migrations — versioned schema changes tracked in a table, and why sync({ force: true }) is dangerous in production.

- MySQL foreign keys — RESTRICT vs CASCADE, and why booking history should be protected from parent deletions.

- Transactions and concurrency — what a race condition looks like when two people book the last seats at the same time, and how SELECT … FOR UPDATE prevents overselling.

- React Context API — holding login state in one provider instead of prop-drilling it through components.

- Axios interceptors — attaching the JWT to every request in one place, and handling 401 responses without redirect loops.

- Agent Skills and MCP — the idea that repeated instructions to an agent can be saved as reusable, version-controlled guidance instead of re-typed in every prompt.

## C. Debugging and problem-solving

ChatGPT was also where I went when something confused me, usually before changing any code. Real examples from this project:

- CORS: the frontend on http://localhost:5173 failed in the browser while the same requests worked in Postman. I used ChatGPT to understand that browsers enforce CORS preflight rules that non-browser tools ignore — which pointed at the missing CORS middleware as the real cause.

- Database connections: understanding why the app needs a running MySQL, what host/port/database errors mean, and why the app user needs specific privileges (CREATE, INDEX, ALTER, REFERENCES, DROP) to create foreign keys.

- Test/production database separation: why tests must never run against the production database, and how a tiny guard (requiring a _test suffix) prevents expensive mistakes.

- JWT flow: tracing how a token moves from the login response into localStorage, onto every Authorization header, and back out through expiry/401 handling.

In each case ChatGPT helped me form a hypothesis, but I verified it against the repository and the test results before acting on it.

## D. Planning and documentation

Much of my ChatGPT use was preparation rather than coding. I used it to draft structured prompts for OpenCode (see Section 4), to plan each RED → GREEN → REFACTOR stage and what “done” should look like, to prepare Postman collections and manual test steps for the API, to understand request/response shapes before writing frontend calls, and to plan this document and the project README. ChatGPT acted as a learning companion: I asked “why” a lot, and I tried not to move on until I could explain the answer in my own words.

# 3. How I Used OpenCode

OpenCode was my hands-on development tool. I interacted with it through written prompts, one feature (or stage) at a time. My usual process for a feature looked like this:

1. I explained the feature and pointed OpenCode at the existing project, asking it to inspect the structure and read AGENTS.md first.

1. I defined exactly what should be implemented — and just as importantly, what must not be changed (backend code during frontend work, production database during tests, existing tests, and so on).

1. For backend features I asked for tests first (RED), reviewed the failing tests and the proposed contract, and only then approved implementation (GREEN).

1. After GREEN, OpenCode refactored while keeping the suite green.

1. I reviewed the final report, ran/checked the test and build results, and decided whether to approve, commit, or ask for changes.

In practice OpenCode helped with almost every implementation stage of Tixora: the layered Express backend (routes, controllers, services, repositories), JWT authentication and role authorization middleware, the Sequelize models and the custom migration runner, booking transactions with row locks, the booking-safe event deletion (409) handling, CORS configuration, all 299 backend tests, and then the full React frontend — routing, the Axios instance and interceptors, AuthContext session handling, event discovery/search, booking and confirmation, both dashboards, and the admin CRUD dialogs. It also helped prepare documentation, including this document's evidence base: the OpenCode session export that now lives in prompts/ in this repository.

Two habits mattered most. First, I asked OpenCode to explain important decisions (for example why availability must be re-read after taking a row lock) instead of only producing code. Second, I never let a stage jump ahead: RED reports were reviewed before GREEN was approved, and GREEN was verified before refactoring or the next feature began.

# 4. How I Designed My Prompts

I learned quickly that prompt quality decided output quality. A vague prompt like “add booking” produced vague, risky results; a structured prompt produced work I could review. Over the project I settled into a consistent structure:

| Section | Purpose |
| --- | --- |
| Context | Explain what already exists (completed features, current architecture, relevant files) so the AI does not rebuild or duplicate them. |
| Objective | State precisely what this task must achieve, in one or two sentences. |
| Requirements | List the expected behaviour, edge cases, and business rules. |
| Architecture | Name the existing layers/components to reuse (e.g. “extend event.routes/service/repository; do not create a second service”). |
| Testing | Define the expected test coverage up front — ideally tests first (RED). |
| Safety | Say what must not be modified: production database, existing tests, migrations, credentials. |
| Constraints | Boundaries: no new dependencies, no unrelated features, no scope creep. |
| Verification | Specify exactly which suites/builds to run and report. |
| Report | Ask for a structured completion report (files changed, results, limitations). |
| Approval | End with a hard stop: do not commit; wait for my review before the next stage. |

A representative specification (condensed, in the style I actually used) looked like this:

```
FEATURE: Handle event deletion when bookings exist.

Context: migrations added bookings FKs with ON DELETE RESTRICT.
Deleting an event with bookings currently returns HTTP 500.

Objective: return HTTP 409 with the exact message:
  "Cannot delete this event because existing bookings are
   associated with it."

Requirements:
- Catch ONLY SequelizeForeignKeyConstraintError; rethrow others.
- Event and bookings must remain unchanged after a 409.
- Preserve existing 404 (missing) and 200 (no bookings) behaviour.

Architecture: modify only event.service.js deleteEvent().
Testing: RED first — confirmed + cancelled bookings, auth cases,
         regression cases. Do not modify existing tests.
Safety: event_booking_test only; never drop/truncate; no force sync.
Verification: new tests, full backend suite, build (frontend).
Report: files changed, exact error handling, test results, risks.
STOP after RED and wait for my approval. Do not commit.
```

Instructions I repeated deliberately, because they prevented real mistakes:

- “Inspect the existing implementation first” — stopped the AI inventing parallel structures.

- “Follow AGENTS.md” — kept the layered architecture, TDD, and Git rules consistent across sessions.

- “Reuse existing layers; do not duplicate services/controllers/clients” — prevented second Axios instances and duplicate booking logic.

- “Do not weaken existing tests” — tests are the contract; changing them to pass is cheating.

- “Do not touch the production database during tests” — test work stays in event_booking_test.

- “Never run sync({ force: true }) / drop / truncate” — schema changes belong in migrations.

- “Do not git add/commit/push” — I keep full control of version history and review every diff first.

- “Stop and wait for approval” — stage gates between RED and GREEN, and between features, were where most of my review happened.

Not every prompt used this exact template word-for-word, and early prompts were shorter as I was still learning the workflow. But the structure above is genuinely how the later, larger features were specified, and the consistency made each stage predictable to review.

# 5. My TDD Workflow With OpenCode

For backend features I insisted on Red-Green-Refactor, and I stored the workflow itself as a reusable skill (see Section 6). A typical cycle went like this:

## RED — tests first, failing for the right reason

I asked OpenCode to inspect the current code and write integration tests for the agreed behaviour, without touching production code. I reviewed the RED report: the new tests had to fail, and fail because the feature did not exist yet (for example, deletion with bookings returning 500 instead of 409, or a missing Booking model module) — not because the tests were broken. This step mattered because the tests became the specification: status codes, exact messages, seat counts, and security behaviour were all pinned down before any implementation existed to argue about.

## GREEN — minimum implementation

Only after approving the RED tests did I approve implementation. OpenCode then wrote the smallest change that made the tests pass, inside the existing layers. If a test exposed a real race condition (for example concurrent bookings overselling seats), the fix went into the implementation — the assertion was never weakened to make the suite green.

## REFACTOR — clean up, stay green

With tests passing, I asked for a focused refactor pass: remove duplication (for example extracting the shared public-event mapper instead of copying it), keep transaction boundaries clear, and check error handling — all while re-running the relevant suites. Then I reviewed the diff, ran the full backend suite, and only then committed with a conventional commit message (suggested by the AI, executed by me).

## Examples from this project

- Registration, login, JWT authentication middleware, and role authorization middleware — each built test-first against the exact API contracts in the assessment.

- Event CRUD — create/read/update/delete with unique event codes, validation, and the 404/409 behaviours all specified by tests before the controllers existed.

- Ticket booking — tests covered validation, sold-out and insufficient-seat cases, past events, price snapshots, and a two-requests-three-seats concurrency race that a naive implementation would fail.

- Booking history — isolation tests (another user’s bookings, forged user ids in body/query/headers) defined before the endpoint existed, so the implementation had to read identity only from the verified token.

- Cancellation — owner-only 403, double-cancel 400, event-started 400, seat restoration, and a concurrent-cancel race, all red before the service code.

- Add seats — ADMIN-only, positive-integer validation, and a concurrent add-seats test proving no lost updates.

- Event search — every filter and invalid-range case (bad dates, negative prices, start after end) as tests first.

- Booking-safe deletion — after migrations added RESTRICT foreign keys, tests pinned the exact 409 message and “nothing changes” behaviour before the service learned to catch the FK error.

- CORS — focused tests for allowed origins, rejected origins, and preflight, written alongside the configuration change and verified live with curl.

Frontend stages followed the same spirit with the tooling available (production builds plus API-level workflow checks against the test backend, and my own manual testing in Postman and the browser), because there is no frontend test runner in this project — a gap I note honestly in Section 10.

# 6. Agent Skills — What I Actually Used and What I Planned

Midway through the project I noticed I was typing the same instructions into almost every prompt: inspect first, follow the architecture, tests before code, protect the production database, run regressions, report clearly, and stop for approval. Repeating myself was also a risk — if I forgot a instruction once, the output could go off-rails. That is what pushed me toward Agent Skills: small, version-controlled instruction files that an agent loads whenever a matching task starts, so the rules live in the repository instead of in my memory.

To be precise about what exists today versus what is only planned:

| Skill / config | Status | What it does |
| --- | --- | --- |
| tdd-workflow (SKILL.md) | Created and used | The Red-Green-Refactor process itself: understand, write failing tests, implement minimally, refactor, verify, suggest commits, never execute Git operations, wait for approval. Stored at .opencode/skills/tdd-workflow/SKILL.md and followed throughout the later stages. |
| backend-reviewer (agent) | Created in repo | A read-only reviewer configuration (.opencode/agents/) for checking quality, security, TDD compliance, and assignment coverage without editing code. |
| suggest-commit (command) | Created in repo | A stored command template (.opencode/commands/) for producing conventional commit messages with AI co-author attribution, for me to execute myself. |
| Backend TDD skill (expanded) | Planned, not created | Would extend tdd-workflow with backend-specific steps: repository inspection checklist, requirement analysis, RED approval gate, database-safety rules (test DB only, no force sync), and regression reporting. |
| API development skill | Planned, not created | Would standardise where new endpoints go: routes + Joi schemas, controller response shaping, service business rules, repository queries, AppError handling, auth/role middleware order. |
| Frontend development skill | Planned, not created | Would guide React work: reuse the Axios instance and AuthContext, components per feature folder, loading/empty/error states, responsive checks, and npm run build as the gate. |
| Code review skill | Planned, not created | Would checklist security (no leaked errors/ids/passwords), duplication, test coverage of new behaviour, and unnecessary diffs before I commit. |

I want to be careful here: only the `tdd-workflow` skill (plus the reviewer agent and commit command) actually exist as files in this repository. The other four are skills I designed on paper during development — sensible, and I still intend to create them — but describing them as “used” would be inventing history. Even as plans, writing them down changed how I prompted: I started phrasing tasks as “follow the backend rules” and checking outputs against those future checklists.

> **Why bother with skills at all? Consistency. When the rules live in the repo, every session starts from the same baseline, I repeat myself less, and it is harder for a single forgotten instruction to cause a bad change. The tdd-workflow skill alone prevented several near-misses, like implementing before tests existed.**

# 7. My Own Thinking and Contribution

AI wrote a large amount of the code in this project, and I will not pretend otherwise. But writing code is not the same as deciding what the system should do, and those decisions were mine. Concretely, I:

- Read the assessment and decided the build order: foundations and auth first, then events, then booking (the riskiest feature), then search/add-seats, migrations, and only then the frontend in stages.

- Reviewed every RED test report and approved (or amended) the proposed behaviour before any implementation — including status codes and exact error messages like the deletion 409 text.

- Chose the database-safety rules: a dedicated test database with a guard that refuses non-_test names, scoped cleanup instead of truncation, and migrations instead of sync({ force: true }).

- Decided the foreign-key policy after reviewing deletion behaviour: ON DELETE RESTRICT, because booking history is a record that must survive — and insisted that policy change be reported, not silently introduced.

- Approved the transaction/locking approach for booking and cancellation after understanding why availability must be checked after taking the row lock, not before.

- Caught contract questions early — for example, that the user id for booking/history/cancellation must come only from the verified JWT (req.user.id), never from the request body, query, headers, or URL. The history tests deliberately send forged ids to prove this.

- Tested APIs manually in Postman (register/login flows, admin operations) and used the running frontend throughout the frontend stages, reporting back what worked and what did not.

- Reviewed every diff before committing, kept all Git operations in my own hands, and used the AI only to suggest commit messages with co-author attribution.

A concrete example of the kind of understanding I had to own: when the booking implementation was proposed, I needed to understand why reading seats first and updating them afterwards would oversell under concurrency, and why the fix was a transaction holding a SELECT … FOR UPDATE lock while re-checking availability. The code was AI-written; deciding that this behaviour was required, and verifying it with a concurrency test, was my responsibility. The same applied throughout: AI proposed, I disposed — and if I could not explain a change back, it was not done yet.

# 8. Real Development Challenges and How AI Helped

## Authentication and JWT

Getting users logged in securely, with tokens that expire and cannot be forged, was the first real hurdle. I discussed the flow with ChatGPT (hashing, token payload, expiry), then had OpenCode build it test-first: register → bcrypt hash → login → signed JWT → middleware that verifies it. My decision: generic login errors so attackers cannot enumerate accounts. What I learned: verification must happen on every request, server-side — the frontend only carries the token.

## Role-based authorization

USER vs ADMIN sounds simple until endpoints multiply. I separated authentication (who) from authorization (what role) into two middlewares, and confirmed with tests that USERs get 403 on admin operations while guests get 401. Lesson: checking roles in the frontend is cosmetics; the backend check is the security boundary.

## Database configuration and test isolation

Early on, all environments (dev, test, production) could easily be confused. I adopted a dedicated test database guarded by a helper that refuses any name not ending in _test, plus scoped cleanup instead of truncation. OpenCode implemented it; I verified by checking which database the tests actually connected to before and after runs.

## Foreign keys and the REFERENCES privilege

The first attempt to let Sequelize create booking foreign keys failed: the application MySQL user lacked the REFERENCES privilege on the test database. ChatGPT helped me understand MySQL privileges; the fix was granting exactly the needed privileges on the test database only (production already had full privileges via Compose), then letting the migrations — not sync — become the schema source of truth.

## Booking concurrency and overselling

The scariest bug class in this project: two buyers racing for the last seats. A naive read-then-update passes every sequential test and still oversells. I had OpenCode write a concurrency test first (two simultaneous bookings of 2 tickets against 3 seats — exactly one may succeed), then implement a transaction that locks the event row and only then reads availability. Lesson: if a race matters, test the race.

## Cancellation correctness

Cancellation touches two writes (booking status + seat restore) that must succeed or fail together, must not double-restore seats, and must respect ownership and event start time. Tests pinned all of it, including concurrent double-cancel. The service locks the booking row first, then the event row — the ordering I approved after discussing deadlock risk.

## CORS: works in Postman, fails in the browser

The classic confusion: Postman bypasses browser security rules, so it worked there while login failed in the browser. Diagnosis (with ChatGPT's help) found the real cause: the cors package was installed but never actually mounted in app.js. Fix: allowlist middleware before the routes, env-configurable origins, focused tests for preflight and rejected origins — verified live with curl.

## Frontend/backend connectivity and session restoration

Connecting React to Express raised several practical questions: base URL from Vite env vars, attaching the token without stale closures, restoring a session after refresh (verify with /auth/me, clear only on 401), and avoiding redirect loops when login itself returns 401. OpenCode built the Axios interceptors and AuthContext to my specification; I verified the flows through the running app and API checks, and kept backend authorization as the real enforcement point.

## Small but real: timestamp precision

Booking history tests failed by milliseconds: MySQL DATETIME truncates by default, so stored bookedAt differed from the in-memory value. The fix was DATETIME(3) in the model/migration so the database preserves the milliseconds the API returns. A tiny bug, but a good reminder that “same value” depends on the storage layer too.

# 9. How I Verified AI-Generated Work

I treated every AI change as untrusted until verified. My checks, in roughly the order I applied them:

- Read the diff — what files changed, and does the change do only what I asked? (git status / git diff before every commit; I performed all Git operations myself.)

- Targeted tests first (the new RED/GREEN suite for the feature), then the full backend regression suite — 299 tests across 23 suites, verified passing at the final audit.

- Frontend production builds (npm run build) after every frontend stage.

- Database isolation checks — confirming tests ran against event_booking_test, row counts returned to zero, and production was untouched.

- API behaviour verified directly (Postman during development; scripted end-to-end checks against the test backend at audits) — status codes, messages, and payload shapes, not just “it returned something”.

- Security probes I asked for explicitly: forged user ids in booking history, role injection at registration, other-user cancellation, invalid/expired tokens, unapproved CORS origins.

- Concurrency tests repeated multiple times, because a race that passes once can still be luck.

I also separate two kinds of verification honestly. Automated verification (test suites, builds, API checks) is strong and repeatable. Visual verification — actually clicking through the running frontend — was done by me manually during development stages where possible, but the headless AI sessions could not do it, and I do not claim otherwise. Where a stage report says “API verified, visual pending”, that distinction was deliberate.

> **The habit that mattered most: never weakening a test to make it pass. If a test failed, either the implementation was wrong (fix it) or my understanding was wrong (discuss and change the contract consciously) — never quietly edit the assertion.**

# 10. How I Would Improve My AI Workflow in Future Projects

- Actually create the remaining Agent Skills (expanded backend TDD, API development, frontend development, code review) instead of leaving them as plans — the tdd-workflow skill proved the value of encoding repeat instructions once.

- Write prompts even more precisely up front: expected payloads, exact error messages, and edge cases in the first message, so fewer correction rounds are needed.

- Add automated frontend tests (e.g. Vitest/Playwright) — this project verified the frontend with builds and API checks, but component-level tests would close the visual-verification gap inside the loop.

- Ask “explain this decision” more often during implementation, not just at report time — especially for security-sensitive code (auth, ownership checks, transactions).

- Keep a running decision log (why RESTRICT, why price snapshots, why these status codes) alongside the code, so the reasoning survives even if a session ends.

- Preserve the full AI conversation history from the start (exports into prompts/), and keep session exports backed up — reconstructed context is weaker than recorded context.

- Automate the repetitive verification (test + build + diff review) into one command I run before every approval, so “did I verify?” stops depending on memory.

- Keep the collaborator mindset: use AI to draft, test, and explain — but keep requirements, architecture choices, and final approval with me. The goal is to understand the system better, not to outsource understanding.

# 11. Final Reflection

Using ChatGPT and OpenCode made building Tixora faster and let me work on parts of the stack I was still learning — database transactions, concurrency, migrations, React state — without getting stuck for days on first-principles questions. I explored more, tested more, and finished a genuinely complete system: authenticated users, searchable events, safe booking and cancellation, and a full admin dashboard.

But the AI did not remove the need to think. I still had to understand the requirements, decide what the correct behaviour should be, spot the edge cases that matter (races, ownership, deletion policy, database safety), review every change, and verify the result with tests I trusted. When I did not understand something, the right move was always to ask why — of ChatGPT, of OpenCode’s reports, and of the code itself — before approving it.

AI helped me move faster, but understanding the problem and making the right decisions remained my responsibility.

That sentence is, honestly, the summary of this whole project. The tools amplified the work I put into planning, testing, and review — they did not replace it. And the system that resulted is one I can explain end to end, which was the real goal from the first prompt.
