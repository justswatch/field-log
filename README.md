# THE ARCHIVE — Shared Library Build

Static frontend for THE ARCHIVE, backed by the existing Supabase project.

## Files
- `index.html` — application shell
- `config.js` — Supabase project URL and public publishable key
- `src/main.js` — auth, shared library, Yjs collaboration, releases, Trash, and presence
- `src/style.css` — responsive Nordic dark UI

## Deployment
This build is intended for a Cloudflare Pages **preview** deployment first. The preview branch is `archive-library-build`; production remains untouched until the preview has been tested and approved.

The Supabase publishable key in `config.js` is designed for browser use. Database RLS is the security boundary; no service-role key is included.
