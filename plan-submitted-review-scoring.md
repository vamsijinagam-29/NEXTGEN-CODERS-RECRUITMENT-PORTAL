# Plan: Submitted Application Review and Scoring

## Goal

Make submitted applications reviewable and scoreable from the authenticated Founder, FPTM-RamyaSree, FPTM-Akash, and Super Admin workspaces. An evaluator should be able to open a submitted application, see the candidate profile and all submitted answers paired with their question labels and sections, enter per-question scores and remarks, save a draft evaluation, and submit a locked evaluation. The existing equal 25% evaluator weighting must remain intact.

## Findings from the current project

The current evaluator queue renders an `Open review` button without a navigation action, so evaluators cannot reach a detail screen. The current evaluator `getApplication` procedure returns only the raw application row and evaluation rows; it does not include candidate identity, question metadata, or section names needed to interpret JSON answers. The database already stores candidate records, application answers, question metadata, evaluation scores, evaluator roles, and submission locks, so the core schema can support the workflow without a new migration if the response is assembled correctly.

The existing `saveEvaluation` procedure already scopes evaluations by the authenticated evaluator, prevents edits after that evaluator submits, and stores scores plus remarks. The implementation should retain this isolation and extend validation so the review UI can submit normalized per-question scores and a total score without exposing another evaluator’s unsubmitted score prematurely.

## Implementation phases

### 1. Build a review-ready backend payload

Extend database helpers to retrieve a complete application review bundle by application ID. The bundle will include the application record, candidate profile, cycle metadata, submitted answers, relevant published question metadata, section names/order, the current evaluator’s own evaluation, and only the safe evaluation visibility allowed before the current evaluator submits. Submitted applications should be explicitly required for evaluator review, while drafts should return a clear not-ready error or read-only state.

Add or refine protected evaluator procedures for fetching the review bundle and for saving/submitting an evaluation. The procedure will validate that the caller is one of the four evaluator roles, identify the caller’s evaluator record, preserve per-evaluator locking, normalize scores to the configured maximum, and calculate the evaluator total consistently. The combined score procedure will remain available to authorized reviewers and will continue using four equal 25% weights, but the UI will clearly distinguish the current evaluator’s score from other evaluators’ scores until isolation rules allow disclosure.

### 2. Add the application review route and screen

Create a protected evaluator review route, such as `/review/:id`, and register it in the router. The screen will use the existing `DashboardLayout` and the established blue/orange visual system. It will provide a back link to the evaluator queue, loading/error/not-found states, a submitted/locked status banner, candidate profile information, and a structured answer list grouped by application section.

Every answer row will display the question text, question type, the candidate’s submitted answer, marks/rubric context where available, and a score input. Missing answers, long text, multiple values, and empty optional responses will be rendered safely. The screen will also provide evaluator remarks, a live total score, save-draft behavior, and a clear final-submit action with a confirmation step explaining that submission locks the evaluator’s review.

### 3. Connect queue actions and status behavior

Change the existing `Open review` button into a real link/action that navigates to the review route with the application ID. The queue will visually distinguish submitted applications from drafts, disable review scoring for drafts, and show the current evaluation state for the signed-in evaluator. After save or submit, the review screen and queue will invalidate the relevant tRPC queries so scores and lock state update immediately.

For Super Admin, preserve existing candidate status controls and allow review of submitted applications through the same protected review experience. For Founder and FPTM roles, maintain strict route and procedure authorization so a URL cannot grant access by itself.

### 4. Test the workflow

Add Vitest coverage for the review-ready data shape, submitted-only access, evaluator-specific evaluation isolation, save-before-submit behavior, submit locking, score normalization/total calculation, and rejection of unauthorized roles. Add UI-level or route-level verification for the queue-to-review navigation and the review screen’s save/submit states where the project’s test setup permits.

Run the TypeScript checker and full Vitest suite. Verify the evaluator queue, review page, and Super Admin review path in the browser at desktop and mobile widths. Confirm that a submitted application’s answers are visible, scores can be entered, saved, submitted, and then locked, while another evaluator’s unfinished score is not exposed.

## Acceptance criteria

| Area | Acceptance condition |
|---|---|
| Queue navigation | Clicking `Open review` opens a protected review page for the selected application. |
| Submitted application | Candidate identity, submitted answers, question labels, and sections are visible. |
| Scoring | Evaluator can enter per-question scores, see a calculated total, add remarks, and save a draft. |
| Submission lock | Final evaluator submission succeeds once and prevents later edits by that evaluator. |
| Isolation | Evaluators cannot access or modify another evaluator’s private draft score before submitting their own review. |
| Weighted review | Combined scoring continues to use Founder, RamyaSree, Akash, and Super Admin at 25% each. |
| Authorization | Only authenticated evaluator roles can access the review data and mutations. |
| Resilience | Loading, empty, draft, missing-answer, error, and not-found states are handled clearly. |

## Assumptions and open risks

The existing JSON answer format will be retained, with question IDs used as answer keys. No schema migration is expected unless inspection reveals that current stored answers are not consistently keyed by question ID. The current evaluator score model stores a score map and total score; the plan assumes this is sufficient for per-question scoring and will avoid destructive data changes.

A major open risk is the current database state: if no recruitment cycle, published questions, or submitted application exists in the environment, browser verification can validate the UI and protected procedures but cannot complete a real end-to-end score submission without seed/test data. If required, a non-production test fixture or a controlled test application will be used without altering real candidate records.

The official logo asset remains unavailable in the attached project; this work will preserve the current restrained wordmark fallback and focus only on the review/scoring defect.
