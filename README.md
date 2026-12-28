# Festival platform (سامانه جشنواره)

Persian, right-to-left. Public site, submissions, secretariat review, blind jury, admin panel.
Next.js (App Router) · PostgreSQL · Drizzle ORM. Deployment: [DEPLOY.md](DEPLOY.md).

## Layout
| Concern | Location |
|---|---|
| Frontend | `src/app/**/page.tsx`, `src/components` |
| API | `src/app/api` |
| Database | `src/db`, `drizzle/` |
| Authentication | `src/lib/{auth,otp,sms,password}.ts` |
| Authorization | `src/lib/{rbac,api,csrf,submissions,jury}.ts` |
| Storage | `src/lib/storage.ts` |
| Business rules | `src/lib/{workflow,scoring,admin-resources}.ts` |

## Roles
`superadmin`, `admin`, `editor` (content), `secretary` (review and jury assignment), `judge`, `participant`.

## Submission statuses
draft → submitted → under_review → needs_revision / approved → in_judging → judged → awarded;
also rejected and withdrawn. Judging completes automatically when every assigned judge submits.

## First use
1. Sign in as the administrator (`ADMIN_MOBILE` / `ADMIN_PASSWORD`).
2. Settings: site name and texts. 3. Festival (status "published"), its categories and criteria.
4. Add judges from registered users. 5. News, featured slider, announcements, pages.

## Development and tests
```bash
npm ci
npm run typecheck && npm run lint
# The build only needs a syntactically valid URL; it does not connect to this database.
DATABASE_URL=postgresql://build:build@127.0.0.1:5432/build npm run build
npx vitest run tests/unit
npx vitest run tests/integration   # creates and drops database app_integration_test
npx playwright install chromium && npx vitest run tests/e2e
```
`TEST_ADMIN_DATABASE_URL` overrides the PostgreSQL server used by tests. For a real deployment,
set `DATABASE_URL` to the actual database and run the build again.

## Credits
Province/county names: [sajaddp/list-of-cities-in-Iran](https://github.com/sajaddp/list-of-cities-in-Iran),
published under **GPL-3.0** (`src/db/data/iran-locations.json`). Review this licence before distributing the code,
or replace the file with another source. Font: Vazirmatn (OFL).
