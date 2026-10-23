================================================================================
MULTI-CAMPAIGN BULK EMAIL SENDER & GMAIL DRAFTS STUDIO (HG, BC, SUP, CHURCH)
================================================================================

A customizable Node.js + Express + Vanilla HTML/CSS/JS web application built to
automate bulk email preparation and sending from Excel/CSV files across 4
campaigns and 3 Gmail / Google Workspace accounts.


--------------------------------------------------------------------------------
1. KEY FEATURES
--------------------------------------------------------------------------------
- 4 Built-in Campaign Types:
  1. HG (HealthGrades Review Management) — Groups multiple review rows per
     doctor/practice into a single email with a numbered list of formatted
     Google reviews.
  2. BC (Blue Collar Marketing Review Management) — Groups multiple review rows
     per business into a single email with a numbered list of Google reviews.
  3. SUP (Sports Up Marketing - NIL / Scholarships) — Single-row contact mapping
     with toggleable Full Name or First Name greetings.
  4. CHURCH (Blue Collar Church Outreach) — Single-row church outreach mapping.

- 3 Sender Gmail Accounts + Embedded Two-Column Image Signatures:
  - Dedicated slots for HG, BC/Church (shared), and SUP accounts.
  - Upload circular/company logos (PNG/JPG) with adjustable pixel width and live
    2-column signature layout (Logo | Vertical Divider | Contact Details).
  - Automatically converts base64 signature images into inline MIME attachments
    (cid:) so Gmail displays logos cleanly without breaking.

- Two Dispatch Modes (100% Free Mailsuite Support + Direct SMTP):
  1. Push to Gmail Drafts for Mailsuite (IMAP):
     Pushes prepared emails directly into your Gmail "[Gmail]/Drafts" folder
     using your Gmail App Password. Open Gmail -> Drafts in Chrome (with the
     Mailsuite extension active) and click Send so Mailsuite tracks opens (✓✓)
     at $0 extra cost (no Zapier fees).
  2. Send Directly via SMTP:
     Sends emails immediately in the background through smtp.gmail.com with
     configurable delay/throttling between emails.

- Visual Rich-Text & Highlight Editor:
  - Highlight text in yellow (or custom colors), bold/italicize, edit hyperlinks
    (e.g. Demo Vault URLs), or use [hl]...[/hl] tags.
  - Override Excel column letters directly from the UI if a spreadsheet layout
    changes.


--------------------------------------------------------------------------------
2. INSTALLATION & STARTUP
--------------------------------------------------------------------------------
Prerequisites:
- Node.js (v18 or v20+ recommended)
- npm

Steps:
1. Install dependencies:
   npm install

2. Start the server:
   npm start

3. Open in your browser:
   http://localhost:3000


--------------------------------------------------------------------------------
3. HOW TO GET A GMAIL APP PASSWORD (16 CHARACTERS)
--------------------------------------------------------------------------------
1. Log into your Gmail / Google Workspace account.
2. Enable 2-Step Verification at:
   https://myaccount.google.com/security
3. Open App Passwords at:
   https://myaccount.google.com/apppasswords
4. Create a new app password (e.g., "Bulk Email Sender") and copy the 16-letter
   code into Tab 3 ("3. Gmail Accounts & Signatures") in the web UI.


--------------------------------------------------------------------------------
4. WORKFLOW GUIDE
--------------------------------------------------------------------------------
Step 1: Open Tab 3 ("Gmail Accounts & Signatures")
  - Enter your Sender Name, Gmail address, and 16-character App Password.
  - Upload your signature logo image (optional) and click "Save All Accounts &
    Signatures".
  - Click "Test Gmail SMTP Login" to verify credentials.

Step 2: Open Tab 2 ("Customize Templates & Highlights") (Optional)
  - Customize subject lines, highlighted phrases, Demo Vault links, or HTML
    formatting for HG, BC, SUP, or Church, then click "Save Template Changes".

Step 3: Open Tab 1 ("Run Campaign & Excel Rows")
  - Select the Campaign Type (HG, BC, SUP, or Church).
  - Upload your .xlsx / .xls / .csv file and choose the Worksheet Tab.
  - Enter the exact Excel start and end row numbers (e.g., From Row 2 To Row 50)
    or custom ranges (e.g., 2-11, 22-31).
  - Click "Prepare & Preview Emails from Selected Rows".
  - Inspect or edit any individual email via the "Preview / Edit" button.
  - Click either:
    * "Push to Gmail Drafts for Mailsuite" (to save into Gmail Drafts), OR
    * "Send Directly via SMTP" (to send immediately with throttling).


--------------------------------------------------------------------------------
5. SECURITY & GIT NOTES
--------------------------------------------------------------------------------
- Your saved credentials, app passwords, and custom logos are stored locally in
  `data/config.json`, which is excluded via `.gitignore` so your secrets are
  never pushed to GitHub.
