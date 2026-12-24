<p align="center">
  <img src="assets/logo.svg" width="200" alt="The Second Pillar" />
</p>
<h1 align="center">The Second Pillar</h1>
<p align="center">"إِنَّ ٱلصَّلَوٰةَ كَانَتۡ عَلَى ٱلۡمُؤۡمِنِينَ كِتَٰبٗا مَّوۡقُوتٗا"</p>
<p align="center">
  <a href="https://github.com/eoussama/2ndPillar/actions/workflows/ci.yml?query=branch%3Amain"><img alt="CI" src="https://img.shields.io/github/actions/workflow/status/eoussama/2ndPillar/ci.yml?branch=main&amp;label=CI" /></a>
  <a href="https://github.com/eoussama/2ndPillar/releases/latest"><img alt="Latest release" src="https://img.shields.io/github/v/release/eoussama/2ndPillar?color=blue" /></a>
  <a href="https://2ndpillar.ouss.es"><img alt="Website status" src="https://img.shields.io/website?url=https%3A%2F%2F2ndpillar.ouss.es&amp;label=website" /></a>
  <a href="https://2ndpillar-api.ouss.es/healthz"><img alt="API status" src="https://img.shields.io/website?url=https%3A%2F%2F2ndpillar-api.ouss.es%2Fhealthz&amp;label=API" /></a>
  <a href="CONTRIBUTING.md#testing"><img alt="Test coverage" src="https://img.shields.io/badge/coverage-100%25-brightgreen" /></a>
  <a href="LICENSE"><img alt="License" src="https://img.shields.io/github/license/eoussama/2ndPillar" /></a>
</p>
<p align="center">
  <a href="https://2ndpillar.ouss.es">Website</a> ·
  <a href="https://2ndpillar.ouss.es/docs/">API docs</a> ·
  <a href="#prayer-times-in-your-calendar">Calendars</a> ·
  <a href="#hosting-the-api">Hosting</a> ·
  <a href="CONTRIBUTING.md">Contributing</a>
</p>

---

## About

2ndPillar gives you the official prayer times of Morocco, the Hijri calendar and the direction of the Qibla. This repo has all of it:

* **[Website](https://2ndpillar.ouss.es)**: today's prayer times for every city of Morocco, calendars to subscribe to, printable months, a Hijri date converter and the Qibla, with a live compass on phones. It's in Arabic, Darija, English, French and Spanish. As Ramadan comes, it also counts down to the iftar and to the end of the suhoor, with a table to print.
* **[API](https://2ndpillar.ouss.es/docs/)**: everything the website shows, for you to build with, on `https://2ndpillar-api.ouss.es`. No key, no account.

I make it as Sadaqah, for the sake of Allah and for anyone it can help.

## Principles

* **Open source**: all the code is in this repo. Use it, change it, make it better.
* **No ads, no tracking**: there are no ads, and nothing follows you around.
* **Free**: no paid plan, no membership, no hidden fee.
* **Islamic values**: I want this to be useful to the Ummah, and to stay true to Islamic principles.

## Try It on Your Computer

You need [Node.js](https://nodejs.org) 24.9 or later, [pnpm](https://pnpm.io), and [Podman](https://podman.io) with a provider for `podman compose`, such as [podman-compose](https://github.com/containers/podman-compose).

```bash
pnpm install
pnpm compose:up    # Builds and starts the website, the API and Redis
pnpm compose:logs  # Shows what they are doing
pnpm compose:down  # Stops everything
```

The first build takes a few minutes. Then open:

| What | Address |
| --- | --- |
| Website | <http://localhost:5173> |
| API | <http://localhost:3000/api/v1/timings?city=14> |
| API docs | <http://localhost:3000/api/docs> |
| Calendar feed | <http://localhost:3000/api/v1/ical/timings.ics?city=14&lang=en> |
| Health check | <http://localhost:3000/healthz> |

`127.0.0.1` works in place of `localhost`.

### From Your Phone

With `pnpm compose:up` running, start this too, until you press Ctrl+C:

```bash
pnpm dev:phone
```

It prints a "Network" address, such as `http://192.168.1.20:5174`: open it on a phone that is on the same Wi-Fi. If it doesn't load, the firewall of your computer is probably blocking Node.js.

Finding the city nearest to you, copying links and the live compass only work over HTTPS or on `localhost`. Google Calendar can't read a feed from your computer either, as Google's servers are the ones loading it.

## Links to a City

The website starts with Rabat. Pick your city, or tap "Use my location" to get the closest one, and it's remembered like the language and the theme. Your position never leaves your device.

Every city has a page of its own in Arabic, English, French and Spanish, such as [`/fr/tanger/`](https://2ndpillar.ouss.es/fr/tanger/). They are all listed in [`/ar/`](https://2ndpillar.ouss.es/ar/), [`/en/`](https://2ndpillar.ouss.es/en/), [`/es/`](https://2ndpillar.ouss.es/es/) and [`/fr/`](https://2ndpillar.ouss.es/fr/), and the "Share" button of the website gives a link to the one you are looking at.

You can also write a link with the identifier of a city, as listed by `/api/v1/timings/cities`:

```text
https://2ndpillar.ouss.es/?city=58&lang=fr
```

Opening these links doesn't change the city nor the language you picked for yourself.

## On Your Home Screen

The website can be installed like an app, and works without a connection: it keeps the times of the month on your device, and the ones of the next month as soon as they are out.

* **iPhone and iPad**: tap the share button of Safari, then "Add to Home Screen".
* **Android and computers**: pick "Install" in the menu of the browser, or the link at the bottom of the page.

## On the Screen of a Mosque

"Open the screen", at the end of the website, shows the time, the prayers of the day and the next one in big letters, for the TV of a mosque or any other screen. Its address holds the city and the language, for you to open it straight from that screen:

```text
https://2ndpillar.ouss.es/?view=screen&city=14&lang=ar
```

It keeps the screen on and stays up to date by itself, even if the connection drops for a while. Leave it alone for a few seconds, and only the times are left.

## On Your Own Website

"Copy the code", at the end of the website, gives you a block with the prayers of the day and the next one, for the city and in the language you are looking at:

```html
<iframe src="https://2ndpillar.ouss.es/?view=widget&amp;city=14&amp;lang=fr&amp;theme=auto" title="Horaires de prière à Tanger" width="320" height="440" style="border: 0; border-radius: 16px; max-width: 100%" loading="lazy"></iframe>
```

`theme` is `light`, `dark`, or `auto` to follow the device of the visitor. The block goes from a list to a single row once it is wider than 768 pixels: `width="100%" height="200"` fits at the top of a page that is always that wide. It doesn't keep anything on the devices of your visitors.

## Prayer Times in Your Calendar

The website builds the link for you. To do it by hand, start from this one:

```text
https://2ndpillar-api.ouss.es/api/v1/ical/timings.ics?city=14&lang=en&alarm=10
```

| Parameter | Description | Default |
| --- | --- | --- |
| `city` | Identifier of the city, as listed by `/api/v1/timings/cities` | `1` (Rabat) |
| `lang` | `ar`, `en`, `es` or `fr` | `ar` |
| `alarm` | Minutes before a prayer to be reminded of it, from `0` to `60` | No reminders |
| `prayers` | Prayers to include, among `fajr`, `dhuhr`, `asr`, `maghrib` and `isha`. A number after one replaces `alarm` for it: `fajr:30,maghrib` | All of them |
| `sunrise` | Whether to include the sunrise | `false` |

Two other calendars only take a `lang`:

* **`/api/v1/ical/events.ics`** has Ramadan, the Eids and the other notable dates.
* **`/api/v1/ical/fasting.ics`** has the days it is recommended to fast: Ashura, the Day of Arafah, the Mondays, the Thursdays, and the 13th, the 14th and the 15th of each Hijri month. It leaves out Ramadan, both Eids and the three days that follow Eid al-Adha.

To add a calendar to your devices:

* **iPhone, iPad and Mac**: replace `https://` with `webcal://` and open the link. To keep the reminders, leave "Remove Alarms" off, or uncheck "Remove: Alerts" on a Mac.
* **Android**: open [Google Calendar](https://calendar.google.com/calendar/r/settings/addbyurl) on a computer, paste the link under "From URL", then turn the calendar on in the settings of the app. Google refreshes it about once a day and ignores the reminders of a feed: set them for the calendar in the app.

## API

Send a `GET` request from anywhere, a web page included:

```bash
curl "https://2ndpillar-api.ouss.es/api/v1/timings?city=14&date=2026-12-24"
```

The answer looks like this. I left a few fields out, such as the names of the city, the day and the month in Arabic, English, French and Spanish:

```json
{
  "success": true,
  "error": null,
  "result": {
    "city": { "id": 14 },
    "timezone": "GMT",
    "date": {
      "estimated": false,
      "hijri": { "date": "1448-07-14" },
      "gregorian": { "date": "2026-12-24" }
    },
    "sunrise": "07:26",
    "prayers": {
      "fajr": "05:53",
      "dhuhr": "12:28",
      "asr": "14:57",
      "maghrib": "17:20",
      "isha": "18:42"
    }
  }
}
```

`estimated` is `true` when the ministry didn't announce the start of that Hijri month: the date is then a calculated one, which the moon may shift by a day. When something goes wrong, `success` is `false`, `result` is `null`, and `error` has a `status`, a `code`, a `message` and `details`. The calendar feeds, the CSV file and the health check are sent as they are, without any of this around them.

| Route | Description | Parameters |
| --- | --- | --- |
| `/api/v1/timings` | Prayer times of a day | `city`, `date` |
| `/api/v1/timings/next` | Next prayer, and how long is left until it | `city` |
| `/api/v1/timings/month` | Prayer times of a month | `city`, `year`, `month` |
| `/api/v1/timings/range` | Prayer times of several days, up to 92 at once | `city`, `from`, `to` |
| `/api/v1/timings/range.csv` | The same days, as a file for a spreadsheet | `city`, `from`, `to`, `lang`, `separator` |
| `/api/v1/timings/months` | Months there are prayer times for | |
| `/api/v1/timings/cities` | Cities, by name or from the nearest to the farthest | `q`, or `near` as `35.77,-5.8` |
| `/api/v1/date` | A date in both calendars | `date` |
| `/api/v1/date/convert` | Conversion between the calendars | `date`, `from` as `gregorian` or `hijri` |
| `/api/v1/date/events` | Notable dates of a Hijri year | `year` |
| `/api/v1/calendar` | Current Hijri month | |
| `/api/v1/calendar/1448` | A Hijri year | |
| `/api/v1/calendar/1448/9` | A Hijri month | |
| `/api/v1/qibla` | Direction of the Kaaba, and how far it is | `city`, or `lat` and `lng` |
| `/api/v1/ical/timings.ics` | Calendar feed of the prayer times | [See above](#prayer-times-in-your-calendar) |
| `/api/v1/ical/events.ics` | Calendar feed of the notable dates | `lang` |
| `/api/v1/ical/fasting.ics` | Calendar feed of the days to fast | `lang` |
| `/api/v1` | Name and version of the API | |
| `/healthz` | Health check | |

Dates are written `YYYY-MM-DD`. Without a date, you get the current one in Morocco, and without a city, the times are the ones of Rabat. The [docs](https://2ndpillar.ouss.es/docs/) have every detail, and let you try each route.

Every address can send 120 requests per minute to each route, and up to 20 of them within a second. After that, the API answers with a `429` until the time is up. Calendar feeds have a higher limit of their own. Responses say how long they can be reused through `Cache-Control`.

For the times of a month in Excel, LibreOffice or Google Sheets, open a link like this one:

```text
https://2ndpillar-api.ouss.es/api/v1/timings/range.csv?city=14&from=2026-12-01&to=2026-12-31&lang=en
```

If Excel puts everything in a single column, add `&separator=semicolon`: it expects semicolons on computers that are set to French or Spanish.

## Hosting the API

[`infra/compose.yaml`](infra/compose.yaml) is all a server needs: it runs the released image along with Redis, and there is nothing to build.

**With Portainer**, add a stack, pick "Git Repository", then fill in:

| Field | Value |
| --- | --- |
| Source | "Create new source", with `https://github.com/eoussama/2ndPillar` as its repository URL. Turn "Authentication" off, as this repo is public. |
| Repository reference | `refs/heads/main` |
| Compose path | `infra/compose.yaml` |

Older versions have no sources, and ask for the repository URL right there.

**With a terminal**, from a copy of this repo:

```bash
podman compose -f infra/compose.yaml up --detach
```

These are the environment variables you may need, and [`.env.example`](.env.example) lists the others. In Portainer, add them to the stack under "Environment variables". In a terminal, put them in a `.env` file and add `--env-file .env` right after `podman compose`, each time you run it: a command without it goes back to the default values.

| Variable | When to set it |
| --- | --- |
| `API_TRUST_PROXY` | Set it to `1` behind a reverse proxy or a Cloudflare Tunnel, or to `2` if a tunnel or Cloudflare goes through your own reverse proxy first. Without it, all your visitors share the limits of a single address. With `2`, your reverse proxy has to pass on the `X-Forwarded-For` header it gets: Nginx Proxy Manager does, while Caddy only does for the addresses in its `trusted_proxies`. Only let the tunnel or Cloudflare reach that proxy, as whoever reaches it directly can get around the limits. |
| `API_BIND` | The API only answers on `127.0.0.1` by default. Set it to the private address of your server, such as `192.168.1.10`, if your reverse proxy or your tunnel is on another machine, or in a container with a network of its own. `0.0.0.0` works too, but it opens the port on every address of the server, and whoever reaches it directly can get around the limits. |
| `API_PORT` | The API uses port `3000` by default. Set another one, such as `7205`, if something on your server already uses it. |
| `TAG` | Set it to a release, such as `0.1.0`, to stay on it instead of following the latest. |

The API doesn't start without Redis, which keeps the latest data of the ministry and counts the requests. The compose file already runs one and connects the API to it, so there is no `REDIS_URL` to set. If Redis stops later on, the API keeps answering from its memory.

### Putting it online

Point your reverse proxy or your tunnel to `http://localhost:3000`, or to the address and the port you set, such as `http://192.168.1.10:7205`. It's `http` and not `https`: the API leaves HTTPS to what is in front of it. With a Cloudflare Tunnel, that address is the service of the route, and `API_TRUST_PROXY` is `1`.

Then open `/healthz` on your own address. `redis` and `history` should both be `true`: if they are and the status is still `degraded`, it's the website of the ministry that can't be loaded for now.

To be told when something breaks, have a tool such as Uptime Kuma look for `"redis":true,"history":true` on that page. Looking for `"status":"ok"` also tells you about the website of the ministry.

* **You get a 502**: the proxy or the tunnel can't reach the API. Check that its address starts with `http://` and has the right port, then that the container is running. In a container, `localhost` is the container itself: use the address you set in `API_BIND`.
* **The calendars don't update**: calendar apps can't log in nor prove they are human. With Cloudflare, don't put the API behind Access, and turn Bot Fight Mode off, which does so for the whole domain.

### Updating it

A server stays on the release it has until you update it:

* **With Portainer**, open the stack, pick "Pull and redeploy", turn "Re-pull image and redeploy" on, then "Update". Leave the automatic updates off: they look for new commits, not for new images.
* **With a terminal**, get the latest files and the latest image, then start it again:

  ```bash
  git pull
  podman compose -f infra/compose.yaml pull
  podman compose -f infra/compose.yaml up --detach --force-recreate
  ```

  If you have a `.env` file, don't forget `--env-file .env` in both.

`/healthz` says which release is running. The months it keeps and the data of Redis are on volumes, which an update leaves alone. To go back to an earlier release, set `TAG` to it and do the same.

### The months it keeps

The ministry only publishes a few months at a time. The API checks its website when it starts and then once a day, and keeps every month for good, starting with October 2026. They are all in a single SQLite file, `history.db`, on the `history` volume: there is no database to run. If that file can't be written, the API still works but forgets the new months when it restarts, and `/healthz` says `"history": false`.

To back it up, copy the file:

```bash
podman compose -f infra/compose.yaml exec -T api cat /data/history.db > history.db
```

### A website for your API

The website is made of static files, which any host can serve. Build it from a copy of this repo with the address of your API and its own, then publish `dist/apps/web`:

```bash
pnpm install
VITE_API_URL=https://api.example.com VITE_SITE_URL=https://example.com pnpm site
```

In PowerShell, set them beforehand instead, as in `$env:VITE_API_URL = "https://api.example.com"`.

## Working on the Code

To see your changes as you make them, run the code directly instead of `pnpm compose:up`. The addresses are the same:

```bash
pnpm dev:redis  # Starts Redis in the background, once
pnpm dev        # Starts the API and the website, until you press Ctrl+C
```

| Command | What it does |
| --- | --- |
| `pnpm dev:api`, `pnpm dev:web` | Starts only the API, or only the website |
| `pnpm test` | Runs the unit tests, which have to cover all of the code |
| `pnpm check` | Everything the CI checks, besides the container and the end-to-end tests |
| `pnpm fix` | Fixes what the linter can |
| `pnpm e2e` | Tests the builds of the API and of the website, in real browsers and with a real Redis |
| `pnpm mutation` | Breaks the code in every way it can, to find what the tests would not notice |
| `pnpm site` | Builds the website and the docs into `dist/apps/web`, as they get published |

To change a setting, copy [`.env.example`](.env.example) to `.env`.

The code is split into the [API](apps/api), made with NestJS, the [website](apps/web), made with Solid.js, [what they share](libs/core) and [what reads the data of the ministry](libs/adhan). [CONTRIBUTING.md](CONTRIBUTING.md) explains how to test a change, how to send it, and how a release is made.

## Credits

* Prayer times and Hijri month starts: [Moroccan Ministry of Habous and Islamic Affairs](https://www.habous.gov.ma).
* Coordinates of the cities: [GeoNames](https://www.geonames.org), licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).

## Support

This is free and will stay free. If you want to support it, you can [leave a tip](https://to.ouss.es/tip).

## License

This repo is under the [MIT License](LICENSE).

## Get in Touch

A question, an idea, or you want to help? Write to me at [hi@ouss.es](https://to.ouss.es/mail), or [open an issue](https://github.com/eoussama/2ndPillar/issues). For a security problem, follow [SECURITY.md](SECURITY.md) instead. May Allah reward you for your help!
