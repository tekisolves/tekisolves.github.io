# Admin dashboard

One private page with everything that needs Khaya: pull requests to merge, empty days in the social calendar, the blog runway, SEO problems and any automation that has failed or gone quiet.

- **Built by** `.github/workflows/admin.yml`: on every push to main, after each deploy or social run, and every 3 hours.
- **Hosted on** Cloudflare Pages (free), project `tekisolves-admin`. It's deployed straight from Actions and never committed, so it isn't on the public site.
- **Locked by** Cloudflare Access (free for up to 50 users). Cloudflare checks the login before the page is served. Only `tekisolutions2@gmail.com` is allowed in.
- The page holds no secrets. It also sends `noindex` and `no-store` headers.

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
