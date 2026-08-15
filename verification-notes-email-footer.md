# Email and footer verification

The SMTP configuration test passes for smtp.gmail.com using official.ngcoders@gmail.com and a configured app password. The email formatter test confirms the application ID, results username, mobile-number password, full answer payload, referral details, official email link, and WhatsApp link are present in the plain-text and HTML messages.

Mobile screenshots of `/`, `/apply`, `/results`, and `/login` confirm the shared footer renders with © 2026 NextGen Coders, “Designed and developed by Team NextGen Coders,” the mailto link official.ngcoders@gmail.com, and the WhatsApp link for 7993973091. The application page is currently displaying the expected closed-cycle state, so the footer was verified there in its closed-state layout.

The direct application.submit test passes with a mocked SMTP sender and confirms the outbound payload includes the applicant email, application ID, mobile-number results password, referral person, and question-text-labeled answers. The footer-content test passes for the requested mailto, WhatsApp URL, copyright, and attribution constants. Desktop screenshots of /admin, /founder, /FPTM, /FPTM-RamyaSree, /FPTM-Akash, and /review/30001 show the footer on internal routes; the review route was loading its application data but still rendered the shared footer.

The mocked Nodemailer transport test passes and verifies smtp.gmail.com, port 465, secure TLS transport, official.ngcoders@gmail.com authentication, and the expected applicant confirmation payload.
