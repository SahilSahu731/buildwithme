# BuildWithMe

A community for builders: share progress, launch products, find a cofounder, and start building together.

Built with **Next.js App Router, React, TypeScript, Tailwind CSS v4, and Supabase**. Google and GitHub OAuth and passwordless email OTP use Supabase Auth. Authentication emails are delivered by **Resend through Supabase custom SMTP**.

## Run locally

Requires Node.js 22 or newer.

```bash
npm ci
cp .env.example .env.local
npm run dev
```

Open http://localhost:3000. With no Supabase configuration, the app runs an explicitly labeled **local preview**. Sample builders, products, posts, conversations, and your changes are saved in this browser only. Reset it with “Reset demo workspace” in the sidebar’s Settings panel. Preview identities are never sent to Supabase.

To enable real accounts and durable data, follow [the setup guide](docs/setup.md), apply the migrations in order, set the public Supabase URL/key, and restart Next.js. Provider secrets and the Resend SMTP password belong in Supabase, never browser code.

## Interface

A calm, warm dark interface inspired by Claude: charcoal neutrals, cream text and a single clay accent reserved for the primary action. There are no gradients. Interface text uses locally hosted Google Sans Flex; page titles, the wordmark and the feed greeting use Source Serif 4. The feed opens with a time-of-day greeting and a composer, followed by quiet tabs and post cards. Projects use a ranked list with softly tinted tiles and upvote boxes. The desktop sidebar collapses to an icon rail; mobile uses a bottom tab bar with a central New post button. Press ⌘K / Ctrl K to search and C to create a post. Motion respects reduced-motion preferences.

Styles live directly in each component’s Tailwind `className`, including responsive and interaction states. Edit shared colors and fonts in the `@theme` block of `src/app/globals.css`, along with the `font-display` utility; that file also contains base browser defaults and animation keyframes. There are no separate component stylesheets or inline React styles. `data-ui` attributes used by Tailwind variants identify nested elements or conditional UI states. Avatar sizes use a typed map of literal utilities so every size is generated at build time.

## Included flows

- Community feed with updates, launches, cofounder posts, comments, likes, private bookmarks, following, sorting, and ownership-checked editing/deletion.
- Product discovery with category filters, search, upvotes, linked product details, and create/edit/delete flows for makers.
- Public project and post pages with share previews. Project pages show the team, open roles, and a paginated build log. Public builder portfolios are available at `/builders/[username]`.
- Makers can list roles with required skills and weekly commitment. Applicants can include a work sample. Makers can reply privately, accept a teammate, and track recruiting conversations with replies from both people.
- Guided cofounder matching uses offered and desired skills, availability and weekly hours. Builders can opt into discovery, shortlist someone, revisit passes, and independently follow makers and projects.
- Accepted connections and recruiting replies open the correct private conversation. Opening a visible thread records incoming messages as read. Signed-in notification dismissals synchronize across devices.
- Saved posts and the Following feed query the viewer’s own collection with pagination. Both include older posts outside the initial feed.
- Safety settings support blocking, unblocking, reporting individual items, moderation decisions and confirmed account deletion.
- Editable builder profiles with skills, interests, availability, social links, and projects.
- Google/GitHub sign-in and six-digit email verification with expiry/error feedback and resend cooldown.
- Responsive navigation, native accessible dialogs, keyboard search, loading/error/empty states, validation, and same-origin mutation protection.

## Structure

```text
src/
  app/
    (platform)/          # Workspace pages and shared shell
    (auth)/login/        # OAuth and OTP UI
    auth/callback/      # PKCE authorization-code exchange
    api/                # Authenticated, validated route handlers
  components/
    auth/               # Authentication components
    features/           # Product, matching, messaging, profile features
    feed/               # Posts, comments, composition
    layout/             # Navigation and global search
    providers/          # Workspace state and data lifecycle
    ui/                 # Reusable avatars, icons, dialogs
  lib/
    server/             # Server-only Supabase repository
    supabase/           # Browser/server clients and session refresh
    types.ts            # Domain models and mutation contract
    validation.ts       # Shared runtime input schemas
    demo-data.ts         # Isolated sample content
    demo-reducer.ts      # Deterministic preview transitions
  proxy.ts              # Cookie-based auth refresh
supabase/
  migrations/           # Tables, RLS, grants, indexes, RPCs, limits
  templates/            # OTP email templates
  tests/                # Executable authorization assertions
tests/                  # Domain and security regression tests
docs/                   # Setup, deployment, and operational notes
```

## Verification

```bash
npm run typecheck
npm test
npm run build
```

CI runs the same checks plus migration and authorization tests against a disposable PostgreSQL service. `supabase/tests/authorization.sql` can be run against a disposable local database with the migration applied; it rolls back its fixtures. The CI scaffold simulates Supabase's auth roles and must never be run on a hosted Supabase database. Do not run test fixtures against production.

## Deployment

Deploy as a standard server-rendered Next.js application to Vercel or another Node.js host. Configure the public Supabase environment variables, production Site URL, both providers, redirect allowlist, Resend SMTP, and email templates before testing real sign-in. This repository does not contain production credentials or create external projects automatically.

The main workspace loads the first 100 posts and projects, up to 200 discoverable profiles and connections, and up to 50 conversations with the newest 100 messages per thread. Public record links, the paginated Saved and Following feeds, and targeted conversation links work independently of those limits. For a public launch, assign moderators, publish your policies, and configure monitoring and backups. See [setup](docs/setup.md) for provisioning and the local end-to-end test.
