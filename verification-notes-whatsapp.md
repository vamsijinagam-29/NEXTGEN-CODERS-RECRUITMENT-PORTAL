# WhatsApp approval handoff verification

Application submission no longer sends an email automatically. It locks the application and tells the applicant that a Super Admin will share the Results credentials through WhatsApp after approval.

The Super Admin Results card now exposes the applicant name and submitted mobile number after approval, then presents a WhatsApp click-to-send action. The link targets the applicant’s normalized Indian mobile number and pre-fills the shared message: “These are the credentials of your Results login,” followed by the application ID username and mobile-number password. The admin reviews the prefilled message and taps Send from the admin’s WhatsApp account using 7993973091.

The mobile /admin screenshot was verified after the change. The Results area remains readable and the shared footer remains visible. The current database preview has no submitted applications, so the candidate-specific WhatsApp button is not shown in the empty-state capture; helper and routing tests cover the candidate link and message construction.

The populated admin Results regression now returns candidatePhone for an approved-result card, so the WhatsApp destination is available to the UI. The full type check and Vitest suite pass with 46 tests. The UI explicitly explains that the link opens the currently active WhatsApp account and cannot force sender 7993973091 without a WhatsApp Business API integration.
