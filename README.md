# NeuroTech Solutions

A responsive training website for students and colleges, built from the supplied NeuroTech proposal and brand assets.

See [OWNER-HANDOVER.md](OWNER-HANDOVER.md) for content editing, enquiry handling, validation scope, outstanding launch decisions, and rollback guidance.

## Local development

- Install locked packages: `npm run install:ci`
- Build: `npm run build`
- Preview the built Worker: `npm start`
- Type check: `npx tsc --noEmit`
- Generate new database migrations after schema edits: `npm run db:generate`

The optional `DB` binding stores enquiries. Apply pending migrations locally using Wrangler with `dist/server/wrangler.json` and `.wrangler/state` before form testing. Hosted migrations are handled by Sites.

Never commit secrets or enquiry exports. Notification routing is optional and must be configured using server environment values. This version remains private for owner review.
