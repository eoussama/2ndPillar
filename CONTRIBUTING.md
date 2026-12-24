# Contributing to 2ndPillar

Thank you for wanting to help! Here is how to send me a change.

## Code of Conduct

This repo has a [Code of Conduct](CODE_OF_CONDUCT.md). Please read it, and follow it here.

## Getting Started

- The [README](README.md) explains what this repo does and how to run it.

- The [board](https://github.com/users/eoussama/projects/27) lists what is left to do. Found a bug, or have an idea? [Open an issue](https://github.com/eoussama/2ndPillar/issues).

## How to Contribute

1. Fork the repository to your GitHub account.

2. Create a new branch for your contribution:

   ```bash
   git checkout -b feat/your-feature-name
   ```

3. Make your changes, with tests for what they add or fix. The [README](README.md#working-on-the-code) explains how to run it.

4. Check everything at once, fixing what the linter can beforehand:

   ```bash
   pnpm fix
   pnpm check
   ```

   The CI also runs the [end-to-end tests](#testing).

5. Commit your changes following [Conventional Commits](https://www.conventionalcommits.org), along with the number of the issue. The changelog of a release is made out of these messages:

   ```bash
   git commit -m "feat: added the Qibla, #12"
   ```

6. Open a pull request to the `develop` branch.

## Testing

The tests are next to what they test, in `*.spec.ts` files. `pnpm nx test api` only runs the ones of the API, and `web`, `core` and `adhan` work the same way.

- **`pnpm test`** runs all of them, as part of `pnpm check`. They have to go through every line and every branch of the code: anything under 100% fails.

- **`pnpm e2e`** builds the API and the website, then uses them the way people do: every route of the [API](apps/api-e2e), and the [website](apps/web-e2e) on a computer and on a phone, in Chromium, Firefox and WebKit. It needs Redis, and the browsers the first time:

  ```bash
  pnpm dev:redis
  pnpm exec playwright install chromium firefox webkit
  pnpm e2e
  ```

  Nothing depends on the website of the ministry: another one stands for it, with made-up times. To test an API that is already running, such as a container, give its address: `E2E_URL=http://localhost:3000 pnpm nx e2e api-e2e`.

- **`pnpm mutation`** tests the tests. It changes the code in every way it can, one change at a time, and lists the ones no test fails for. It takes a while, so it is not part of `pnpm check` nor of the CI: run it once in a while, or on the project you changed. `--incremental` only tries what changed since the last time:

  ```bash
  pnpm nx mutation core
  pnpm nx mutation api --incremental
  ```

  The reports are in `coverage/mutation`. Not every change it lists needs a test: some of them make no difference.

## Maintaining the Project

### Releasing

The API comes with the months in [`apps/api/src/assets/history.db`](apps/api/src/assets/history.db), for a new server not to miss the ones that were taken down before it started. A pull request against `develop` [keeps it up to date](#updating-the-history): if there is one open, merge it first.

Then merge `develop` into `main` with a pull request, wait for the CI, and push a tag that starts with `v`. The release takes its version from it:

```bash
git switch main
git pull
git tag v0.2.0
git push origin v0.2.0
```

The [Release workflow](.github/workflows/release.yml) then runs the CI again, writes the changelog into a GitHub release, publishes the website along with the documentation to [2ndpillar.ouss.es](https://2ndpillar.ouss.es), and pushes the container image to `ghcr.io/eoussama/2ndpillar`. A tag such as `v0.2.0-rc.1` replaces neither the website nor the `latest` image.

The website is updated by then, but not the servers that run the API: [update them](README.md#updating-it) once the workflow is over.

It needs GitHub Pages to be published from GitHub Actions and the `github-pages` environment to accept tags. The website it publishes calls the API on `https://2ndpillar-api.ouss.es`, which has to be up. To use another address, set the `API_URL` variable of the repository, under "Secrets and variables" then "Actions" in its settings. `SITE_URL` does the same for the address of the website, which its sitemap and its pages give to search engines and to whatever shows a preview of its links.

GitHub only lets the default branch deploy to `github-pages` at first: add a rule for the tags that match `v*` under "Deployment branches and tags", in the settings of the environment.

The domain is set under "Custom domain" in the Pages settings, not in a `CNAME` file, which GitHub ignores when a workflow publishes the website. Keep "Enforce HTTPS" on: browsers only share a position and copy links on a secure page.

Turn on "Private vulnerability reporting" in the security settings of the repository too, which [SECURITY.md](SECURITY.md) relies on.

### Updating the History

Every Monday, the [History workflow](.github/workflows/history.yml) looks for the months the API doesn't come with yet, and opens a pull request with them against `develop`: about one a month. Until you merge it, it adds the next months and the corrections to the same one. If you close it instead, keep its `history` branch: the workflow then leaves these months alone until there is something new.

The file is binary, so GitHub can't show what changed: only merge the one `github-actions` opened from this repository, not from a fork.

It needs a few things from GitHub:

- The workflow has to be on `main`, as GitHub only follows the schedules of the default branch. It stops following them once nothing happened in the repository for 60 days, and says so by email.
- "Allow GitHub Actions to create and approve pull requests" has to be on, under "Actions" then "General" in the settings of the repository.
- The CI waits for you on that pull request, as a workflow opened it: approve it next to the merge button.

You can also do it by hand, then commit the file with the message it shows:

```bash
pnpm history
```

If the website of the ministry took a month down before that, a running API still has it. [Get its file](README.md#the-months-it-keeps), then add its months too. When both files have the same month, the one that was saved last is kept:

```bash
pnpm history --with history.db
```

### Drawing the Images

The [images](apps/web/public) of the website come from the [logo](assets/logo.svg) and its texts: its icons, and the cards WhatsApp and the like show along with a link to it. Draw them again once either changes, and commit them:

```bash
pnpm images
```

### Upgrading Scalar

The documentation loads a single version of Scalar, whose content is checked by the browser. To upgrade it, change its version in [`docs.config.ts`](apps/api/src/core/config/docs.config.ts), then its hash:

```bash
curl --silent --fail https://cdn.jsdelivr.net/npm/@scalar/api-reference@<version>/dist/browser/standalone.js | openssl dgst -sha384 -binary | openssl base64 -A
```

### Overridden Dependencies

[`pnpm-workspace.yaml`](pnpm-workspace.yaml) overrides the vulnerable versions some development tools still depend on. Remove an override once `pnpm audit` stays clean without it.
