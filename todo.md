# Project TODO

- [ ] Establish NextGen Coders brand theme, typography, logo asset usage, responsive layout, and shared navigation. Typography and responsive layout are verified; official logo remains.
- [x] Build the public landing page sections: About, Core Team Recruitment, Application CTA, Rate Our Vision, and Contact.
- [ ] Implement the recruitment cycle state machine with CLOSED, PREVIEW, OPEN, PAUSED, and ARCHIVED states and public messaging.
- [ ] Model database entities for candidates, applications, sections, questions, answers, evaluators, evaluations, AI signals, status history, audit logs, and generated reports.
- [ ] Implement database-backed dynamic application questions using the exact ten required section names.
- [ ] Implement candidate draft saving, final submission locking, and NGC-CORE-YYYY-### application IDs.
- [x] Implement candidate status pipeline using the exact requested labels.
- [ ] Implement role-aware authentication and authorization for Super Admin, Founder, FPTM-RamyaSree, and FPTM-Akash.
- [ ] Build the Super Admin dashboard for recruitment control, question management, evaluator management, candidate workflow, exports, PDFs, and audit logs.
- [ ] Build the Founder evaluator dashboard with independent scoring and remarks.
- [ ] Build the FPTM-RamyaSree evaluator dashboard with independent scoring and remarks.
- [ ] Build the FPTM-Akash evaluator dashboard with independent scoring and remarks.
- [ ] Enforce evaluator isolation so evaluators cannot modify one another’s evaluations.
- [ ] Implement four-way weighted combined scoring at 25% per evaluator.
- [ ] Implement optional interview, project/task, and final-selection workflow controls.
- [ ] Implement assistive AI analysis signals with an always-visible disclaimer and no automated decisions.
- [ ] Implement server-side candidate summary and evaluation report PDF generation.
- [x] Implement exportable candidate/evaluation data and audit logging with Super Admin download controls and audit-log access.
- [ ] Add Vitest coverage for recruitment state, submission locking, role authorization, evaluator isolation, scoring, and application ID generation.
- [x] Run type checks, tests, and visual verification across desktop and mobile layouts, including /apply and /admin desktop renders.
- [ ] Save the final project checkpoint and deliver the project version to the user.

## Follow-up gaps identified during verification

- [ ] Replace the NGC text mark with the official uploaded logo asset; production typography setup is complete.
- [ ] Complete distinct public messaging and PREVIEW access rules for all recruitment cycle states. Distinct shared copy is implemented; PREVIEW access behavior remains.
- [x] Add a generated reports entity and server-side PDF/report workflow.
- [ ] Make Candidate Info fully database-driven and replace count-based application IDs with a collision-resistant sequence strategy.
- [x] Enforce strict Founder, FPTM-RamyaSree, and FPTM-Akash route authorization.
- [ ] Build real question manager, evaluator scoring/remarks, combined score, interview/project/final-selection, export, and audit views. Export and audit controls are implemented; question/evaluation/workflow views remain.
- [ ] Add dedicated Vitest coverage for recruitment state, submission locking, role authorization, evaluator isolation, scoring, and application ID generation.

- [x] Fix candidate application empty-cycle rendering so CLOSED/no-cycle states never read publicMessage from null.
