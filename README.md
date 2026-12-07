# VYORA

VYORA is a social discovery and music platform built with React, TypeScript, Vite, Express, Bun, MongoDB, and JWT authentication.

## Run locally

Create a root `.env` file using `.env.example`. Set `MONGODB_URI` and a long random `JWT_SECRET`. Start the API and frontend in separate terminals:

```powershell
cd backend
bun run dev
```

```powershell
cd frontend
bun run dev
```

Open `http://localhost:5173`. Vite proxies `/api` requests to the backend on port `5000`.

Run the TypeScript checks and production build from the repository root:

```powershell
bun run typecheck
bun run build
```

## Landing page and authentication

The public landing page is `/`; its Three.js hero is lazy-loaded and uses a locally bundled typeface at `frontend/public/fonts/helvetiker_bold.typeface.json`. The hero falls back to gradient VYORA text on small screens, when reduced motion is requested, or when WebGL is unavailable. The 3D bundle is not loaded on dashboard routes.

`/login` and `/signup` both use the existing authentication form and API. Registration and session behavior remain unchanged; the landing page buttons only navigate to those routes.

## Authentication and account data

The existing `/api/signup` and `/api/login` routes, password hashing, JWT issuance, local session storage, and protected dashboard routes remain in place. New registration fields are stored alongside the legacy `name` and `dept` fields; the additional MongoDB fields are optional, so existing user documents need no migration.

Password reset uses:

- `POST /api/forgot-password`
- `POST /api/reset-password`

Reset links contain a cryptographically random, single-use token. Only its SHA-256 hash and a 30-minute expiry are stored in MongoDB. Email delivery uses the Resend API and remains unavailable until these server environment variables are configured:

```env
RESEND_API_KEY=your-resend-api-key
EMAIL_FROM=VYORA <verified-sender@example.com>
FRONTEND_URL=https://your-frontend.example.com
```

Verify the sender/domain in Resend before using password resets. Without these values, the API reports that reset email is not configured; it does not pretend a message was sent. Never commit `.env` or expose provider credentials to the frontend.

## VYORA MUSIC and licensing

The My Mix page currently presents genre and mood discovery, but playback, catalog search, and recommendations are intentionally disabled until a licensed provider is approved and configured. No tracks or playable URLs are fabricated.

[Jamendo's developer API](https://developer.jamendo.com/v3.0/docs) exposes a Creative Commons catalog. Its [API terms](https://devportal.jamendo.com/api_terms_of_use) require per-item attribution and state that commercial use requires a separate license through Jamendo's licensing team. Before enabling it, register an application, obtain a client ID, secure the appropriate commercial permission, and check each track's license before playback.

[Apple Music API](https://developer.apple.com/documentation/applemusicapi) and MusicKit are another route; they require developer credentials, user authorization, and an eligible Apple Music subscription for catalog playback. No provider credentials or music licenses are currently configured.

## Dashboard integration status

Interest onboarding and preferences are stored per user in MongoDB and personalize the Home, Explore, and My Mix editorial starter content. Profile visibility and optional self-reported listening/mood status are also stored in MongoDB. Music status is private by default and is returned publicly only when the user explicitly enables it; it is not connected to a live music provider.

The initial persistent social API supports:

- `GET /api/me/interests` and `PUT /api/me/interests`
- `PUT /api/me/profile-status`
- `GET /api/profile/:id` (private profiles return `404` to other accounts)
- `GET /api/posts` and `POST /api/posts`
- `GET /api/posts/:id`
- `DELETE /api/posts/:id` (author only; post and poll-vote deletion run in a MongoDB transaction)
- `POST /api/posts/:id/poll-votes`
- `GET /api/search?q=...` (authenticated; returns public profiles, public posts, and public hashtags only)

Polls support two to six choices, expiry, aggregated results, and one vote per account enforced by a MongoDB unique index. New posts and polls are persistent. Older browser-local posts, reactions, bookmarks, and collections remain account-scoped in the current browser; likes, comments, follows, media uploads, and AI chat do not yet have backend APIs.

Global search excludes private profiles and non-public posts. MongoDB transactions require a replica set (including Atlas); configure a transaction-capable MongoDB deployment to use post deletion.

Import `postman/VYORA-Phase-1.postman_collection.json` and `postman/VYORA-Phase-1.postman_environment.json` to run the API checks. Set a disposable test database URL in the backend environment, and provide tokens for two dedicated test users plus the first user's ID in the Postman environment. The authenticated collection creates test posts and a poll, records a vote, and temporarily updates interests/profile settings before restoring the captured preferences. Do not run its write tests against production or personal data.

Music provider accounts, catalog data, playback history, and user playlists are not connected yet.
