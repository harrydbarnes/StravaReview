# Strava Wrapped

A free, mobile-friendly annual activity story built with React and Vite. Choose a year, connect your own Strava API application, or try the demo without an account.

## Run locally

```sh
npm ci --legacy-peer-deps
npm run dev
```

Run `npm test -- --runInBand`, `npm run lint`, and `npm run build` before deploying. The site is published to GitHub Pages by the deployment workflow.

## Connecting to Strava

Create an application in [Strava API settings](https://www.strava.com/settings/api), set its authorisation callback domain to the hostname of this site, and enter its client ID and secret. Strava may restrict a new application to its owner's account. The site requests access to activities, including private activities, to build the review.

The credentials are held in the browser's session storage during the authorisation redirect; the secret is removed after the callback. Activity data is processed in the browser. Optional place-name lookup sends an approximate activity location to OpenStreetMap when selected. Treat your client secret as a password and only enter it on a site you trust. Values built into a static site's `VITE_` environment variables are public and must not contain a shared client secret.

The year is based on each activity's local start date. The current year's story is a year-so-far snapshot. Some figures, including calories and marathon-pace comparisons, are estimates and should not be treated as training or medical advice.
