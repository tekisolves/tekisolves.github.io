# Admin dashboard

One private page with everything that needs the owner: pull requests to merge, empty days in the social calendar, the blog runway, SEO problems and any automation that has failed or gone quiet.

- **Built by** `.github/workflows/admin.yml`: on every push to main, after each deploy or social run, and every 3 hours.
- **Hosted on** Cloudflare Pages (free), project `tekisolves-admin`. It's deployed straight from Actions and never committed, so it isn't on the public site.
- **Locked by** AES-256 encryption with your passphrase (see below).
- The page holds no secrets. It also sends `noindex` and `no-store` headers.

## How it's locked (no card needed)
The page is encrypted with AES-256-GCM before it leaves GitHub. The key comes from your passphrase via PBKDF2-SHA256 (600,000 rounds). Cloudflare only ever stores scrambled text, so the address alone shows nothing. The page is unlocked in your browser. "Remember on this device" keeps the key (never the passphrase) in that browser only.

- The passphrase lives in the GitHub secret `ADMIN_PASSPHRASE` and in your password manager. Use 20+ random characters.
- If the secret is missing, the workflow refuses to publish rather than publish in plain text.
- Every run deletes older deployments, so old preview links stop working.
- Optional extra layer later: Cloudflare Access (needs a card on file for its Free plan).

## One-time setup (about 15 minutes, on a laptop)

1. **API token:** Cloudflare dashboard > My Profile > API Tokens > Create Token > Custom token. Permission: *Account > Cloudflare Pages > Edit*. Copy the token.
2. **Account ID:** Cloudflare dashboard > Workers & Pages. The Account ID is in the right-hand column.
3. **GitHub secrets:** repo Settings > Secrets and variables > Actions. Add `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID`.
4. **First deploy:** Actions > Admin dashboard > Run workflow. This creates `tekisolves-admin.pages.dev`.
5. **Zero Trust:** Cloudflare dashboard > Zero Trust. Pick a team name and the Free plan. It may ask for a payment method even on Free.
6. **Lock the page:** Zero Trust > Access > Applications > Add an application > Self-hosted.
   - Domains: `tekisolves-admin.pages.dev` and `*.tekisolves-admin.pages.dev` (the second covers preview links).
   - Policy: Allow, Include > Emails > `tekisolutions2@gmail.com`. Nothing else.
   - Session duration: 24 hours.
7. **Google sign-in:** Zero Trust > Settings > Authentication > Login methods > Add > Google. Follow Cloudflare's steps to make a free OAuth client in Google Cloud. Then, in the application, allow only Google and turn off One-time PIN.
8. **Check it:** open `https://tekisolves-admin.pages.dev` in a private window. You should see the Cloudflare login first, and only your Google account gets through.

Your security then rests on your Google account, so keep 2-step verification on it.
