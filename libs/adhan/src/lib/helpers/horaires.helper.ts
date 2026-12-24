import type { TNullable } from "@eoussama/core";

import type { THabousCity, THabousMonth, THabousTimes } from "../types";
import { getMonthLength } from "@2ndpillar/core";
import { HABOUS_COLUMNS } from "../consts";
import { HabousParseError } from "../errors";

import { resolveCityId } from "./cities.helper";



/**
 * @description
 * What a time zone is written with, such as `GMT+1` or `Africa/Casablanca`. It ends up in files
 * spreadsheets open, where anything else could be a formula.
 */
const TIMEZONE = /^[\w+/: -]+$/;

/**
 * @description
 * Gets the path of the prayer times of a Gregorian month.
 *
 * @param year The Gregorian year.
 * @param month The Gregorian month, starting from 1.
 * @returns The path, relative to the website.
 */
export function getHorairesPath(year: number, month: number): string {
  return `data/horaires-${String(year).padStart(4, "0")}-${String(month).padStart(2, "0")}.js`;
}

/**
 * @description
 * Parses the prayer times of a month as published by the Ministry of Habous,
 * a script pushing the month to `window.HORAIRES_MOIS`.
 *
 * @param source The content of the script.
 * @returns The prayer times of every city.
 * @throws {HabousParseError} When the content does not have the expected shape.
 */
export function parseHoraires(source: string): THabousMonth {
  const match = /\.push\(\s*(\{[\s\S]*\})\s*\)\s*(?:;\s*)?$/.exec(source ?? "");

  if (!match) {
    throw new HabousParseError("No month found");
  }

  let data: Record<string, unknown>;

  try {
    data = JSON.parse(match[1]);
  }
  catch {
    throw new HabousParseError("The month is not valid JSON");
  }

  const year = data.annee;
  const month = data.mois;
  const columns = data.cols;
  const cities = data.villes;

  if (!isInteger(year) || !isInteger(month) || month < 1 || month > 12) {
    throw new HabousParseError("Invalid year or month");
  }

  if (!Array.isArray(columns) || !Array.isArray(cities) || cities.length === 0) {
    throw new HabousParseError("Missing columns or cities");
  }

  const fields = Object.entries(HABOUS_COLUMNS).map(([column, field]) => {
    const index = columns.indexOf(column);

    if (index === -1) {
      throw new HabousParseError(`Missing column: ${column}`);
    }

    return { index, field };
  });

  const length = getMonthLength(year, month);

  return {
    year,
    month,
    timezone: typeof data.fuseau === "string" && TIMEZONE.test(data.fuseau) ? data.fuseau : "GMT",
    cities: cities.map(city => parseCity(city, fields, length)),
  };
}

/**
 * @description
 * Finds a city of a month, following the identifiers that were replaced.
 *
 * @param month The month.
 * @param id The identifier of the city.
 * @returns The city, null when it is not listed.
 */
export function findCity(month: THabousMonth, id: number): TNullable<THabousCity> {
  const target = resolveCityId(id);

  return month.cities.find(city => city.id === target) ?? null;
}

/**
 * @description
 * Parses the times of a city.
 *
 * @param city The city as published.
 * @param fields The position of every time within a day.
 * @param length The number of days of the month.
 * @returns The city, along with its prayer times.
 */
function parseCity(city: unknown, fields: Array<{ index: number; field: keyof THabousTimes }>, length: number): THabousCity {
  const { c: id, n: name, h: days } = (city ?? {}) as Record<string, unknown>;

  if (!isInteger(id) || typeof name !== "string" || !Array.isArray(days)) {
    throw new HabousParseError("Invalid city");
  }

  if (days.length === 0 || days.length > length) {
    throw new HabousParseError(`Unexpected number of days for city ${id}: ${days.length}`);
  }

  return {
    id,
    name: name.trim(),
    days: days.map((day, index) => {
      const times = {} as THabousTimes;

      for (const { index: position, field } of fields) {
        const time = Array.isArray(day) ? day[position] : undefined;

        if (typeof time !== "string" || !/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(time)) {
          throw new HabousParseError(`Invalid time for city ${id} on day ${index + 1}`);
        }

        times[field] = time;
      }

      return times;
    }),
  };
}

/**
 * @description
 * Whether a value is an integer.
 *
 * @param value The value to check.
 * @returns Whether it is one.
 */
function isInteger(value: unknown): value is number {
  return Number.isInteger(value);
}
