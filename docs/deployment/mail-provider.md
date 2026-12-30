---
name: mail-provider
description: "Account mails leave through the OVH mailbox of tabularium.fr, set in the secrets file of each server."
related:
  - server-install.md
  - preprod-install.md
  - operate.md
---

# Mail provider

Prod and preprod send through the OVH mailbox `contact@tabularium.fr`, on `ssl0.ovh.net`, with the SMTP transport of Symfony.\
They send as `contact+rubiks@tabularium.fr`, which also gets the replies and the error reports.\
Only the sender name tells them apart: `Rubiks Companion` in prod, `Rubiks Companion preprod` in preprod.\
Dev and E2E send to Mailpit.

## Set up a server

1. Add to `.env.prod.local` (`.env.preprod.local`):

   ```
   MAILER_DSN=smtps://contact%40tabularium.fr:<url-encoded password>@ssl0.ovh.net:465
   MAILER_FROM='Rubiks Companion <contact+rubiks@tabularium.fr>'
   ERROR_REPORT_TO=contact+rubiks@tabularium.fr
   ```

   `.env` holds `MAILER_DSN=change-me`: the deploy refuses to start until the secrets file sets it.
2. Nothing to add in the DNS: SPF, DKIM and DMARC of `tabularium.fr` are in place.
3. Use "Forgot password" with a real address, then check with "Show original" in Gmail that SPF, DKIM and DMARC pass.
4. Check each mail of the app in the inbox, in the four languages, on at least two mail services.

A failed send shows "Mail failures" under "To check" in the back office, with their number and the time of the last.\
The next mail sent clears it.

## Why

- A server at home: a mail sent straight from its IP would end up in spam.
- The repository is public: the password stays in the secrets files.
- `MAILER_DSN=null://null` would pass the deploy and drop every mail without an error.

## Revisit if

- The app sends more mails than the OVH mailbox allows: the sends fail and "Mail failures" shows it.
- Mails land in spam.
