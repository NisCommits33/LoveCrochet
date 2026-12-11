# Email setup for sign-up confirmation and password reset

Supabase sends the confirmation and reset emails. Its built-in sender is only for testing: it is limited to a few emails an hour and may only reach your own team. To send real emails for free, use a Gmail account as the SMTP server. This is configured in the Supabase dashboard, not in the code.

## 1. Prepare the Gmail account
1. Use a Gmail account that represents the shop, for example a new address such as `lovecrochet.shop@gmail.com`. Avoid your personal inbox.
2. Turn on 2-Step Verification: Google Account → Security → 2-Step Verification.
3. Create an app password: Google Account → Security → App passwords (search for "App passwords" if it is not listed). Name it "Supabase" and copy the 16-character password. Google shows it once.

## 2. Add it to Supabase
Supabase dashboard → Authentication → Emails → SMTP Settings → turn on **Enable custom SMTP**.

| Field | Value |
| --- | --- |
| Sender email | the Gmail address (must be the same account) |
| Sender name | loveCrochet |
| Host | `smtp.gmail.com` |
| Port | `465` (or `587`) |
| Username | the full Gmail address |
| Password | the 16-character app password, without spaces |

Save, then raise **Rate limits** (Authentication → Rate Limits) to match your Gmail allowance below.

## 3. Redirect URLs
Authentication → URL configuration. Set the Site URL to the live address and add these redirect URLs so confirmation and reset links return to the shop:
- `https://<your-domain>/auth/callback`
- `http://localhost:3000/auth/callback`
- `http://192.168.100.164:3000/auth/callback` (the local network address used for phone testing)

## 4. Email templates
Authentication → Emails → Templates. Keep the default `{{ .ConfirmationURL }}` link in each. Suggested wording:
- **Confirm sign up** – subject "Confirm your loveCrochet account"; body "Thanks for joining loveCrochet. Confirm your email to enjoy your member benefits: {{ .ConfirmationURL }}".
- **Reset password** – subject "Reset your loveCrochet password"; body "Choose a new password using this link. It works once and expires soon: {{ .ConfirmationURL }}. If you did not ask for this, ignore this email."

### Make links work on any device (recommended)
By default the link only works in the same browser that asked for it, so a reset requested on a laptop and opened on a phone fails. To fix that, change the link in the two templates:
- **Reset password:** `<a href="{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=recovery">Choose a new password</a>`
- **Confirm sign up:** `<a href="{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=signup&next=/account">Confirm your email</a>`

The Site URL (step 3) must be the address the shopper uses, for example `https://your-domain.com`. For local testing set it to `http://localhost:3000`.

## 5. Test
1. Create an account with a second email address you own. The confirmation email should arrive within a minute.
2. On the sign-in page choose "Forgot your password?", enter the address, open the link and set a new password.
3. If nothing arrives, check spam, the Supabase Auth logs (Logs → Auth), and that the app password has no spaces.

## Limits and cautions
- A free Gmail account allows about 500 emails a day, which is plenty at launch. Google can block sign-ins it considers unusual. If that happens, sign in to Gmail once from a browser and approve the notice.
- Emails come from a Gmail address, so some inboxes may place them in spam. For a more professional sender such as `hello@yourshop.com` later, move to a transactional provider (Resend, Brevo or Postmark all have free plans) and change only the SMTP settings above.
- Never put the app password in this repository or in `.env` files committed to source control. It lives only in the Supabase dashboard.

## Order emails
The shop emails customers who give an address at checkout: "We received your order" right after checkout, and "Your order is confirmed" (with the delivery fee and total) when staff set the order to Confirmed in the studio. They use the same Gmail account and app password as above, read from two environment variables. Set them in Vercel (Project Settings → Environment Variables) and redeploy:
- `GMAIL_USER` – the Gmail address
- `GMAIL_APP_PASSWORD` – the 16-character app password

Without them the emails are skipped and orders still work. A failed email never cancels an order; the error is only logged.
