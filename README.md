# Split Tape · Strava Review V3

The main address opens V3. The version picker also links to the original V2 at `/StravaReview/v2/`, preserved from commit `5943608` with a return link. Both builds use the same dependencies. Use `npm run build` followed by `npm run preview` to test switching between versions.

A free, mobile-friendly annual activity story built with React and Vite. Choose a year, connect your own Strava API application, or try the demo without an account.

## Run locally

```sh
npm ci --legacy-peer-deps
npm run dev
```

Run `npm test -- --runInBand`, `npm run lint`, and `npm run build` before deploying. The site is published to GitHub Pages by the deployment workflow.

## Connecting to Strava

Create an application in [Strava API settings](https://www.strava.com/settings/api) (Strava requires an active Strava subscription to register or manage an API app), set its authorisation callback domain to the hostname of this site, and enter its numeric Client ID and Client Secret. New apps start in Single Player Mode for your own account and can be self-upgraded to 10 athletes in Strava's dashboard. The site requests `activity:read_all` access to build your annual review and optional year-on-year comparison.

Credentials are held in the browser's session storage during the authorisation redirect; the Client Secret is removed immediately after the callback. Activity data is processed in the browser. Optional place-name lookup sends an approximate activity location to OpenStreetMap when selected. Treat your Client Secret as a password and only enter it on a site you trust. Values built into a static site's `VITE_` environment variables are public and must not contain a shared client secret unless paired with a server-side token exchange endpoint (`VITE_STRAVA_TOKEN_PROXY_URL`).

The year is based on each activity's local start date. The current year's story is a year-so-far snapshot, and year-on-year comparisons for an incomplete year use the equivalent calendar window from the previous year. Some figures, including calories and marathon-pace comparisons, are estimates and should not be treated as training or medical advice.

## Deployment

The live GitHub Pages site is deployed from the `2.0` branch by `.github/workflows/deploy.yml`. Keep `main` fast-forwarded to `2.0` (or restricted in the `github-pages` environment) so an older `main` workflow does not overwrite the live site.

