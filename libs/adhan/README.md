# @2ndpillar/adhan

Reads what the Moroccan Ministry of Habous and Islamic Affairs publishes: the prayer times of every city, month by month, and the starts of the Hijri months.

`consts/cities.const.ts` completes the published cities with their French, English and Spanish names, and with their coordinates. A test compares it with `__fixtures__/cities.json`, the list of the cities as published. When the ministry adds a city, it goes by its Arabic name everywhere until it is added to both files.

Coordinates come from [GeoNames](https://www.geonames.org), licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).

```bash
pnpm nx test adhan
```
