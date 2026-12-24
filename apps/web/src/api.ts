import type { Calendar, TCity, TDateParts, TDayTimings, TEvent, TNextPrayer, TQibla, TResponse, TTarikh, TTimingMonth, TTimingTable } from "@2ndpillar/core";
import { toMonthIndex } from "@2ndpillar/core";
import { tryCatch } from "@eoussama/core";
import { API_URL } from "./config";
import { keepEvents, keepQibla, keepTable, recallEvents, recallMonths, recallQibla, recallTable } from "./kept";
import { getUrl } from "./url";



/**
 * @description
 * Thrown when the API could not be reached or refused a request.
 */
export class RequestError extends Error {
  // #region Constructor

  /**
   * @description
   * Creates an error.
   *
   * @param message What went wrong.
   * @param status The HTTP status, 0 when the API could not be reached.
   */
  constructor(message: string, readonly status: number) {
    super(message);
    this.name = "RequestError";
  }

  // #endregion
}

/**
 * @description
 * Requests a route of the API.
 *
 * @param path The path of the route.
 * @param params Its parameters, those that are not defined being left out.
 * @returns The result.
 * @throws {RequestError} When there is none.
 */
async function request<T>(path: string, params: Record<string, string | number | undefined> = {}): Promise<T> {
  let status = 0;

  try {
    const response = await fetch(getUrl(API_URL, path, params), { signal: AbortSignal.timeout(20_000) });

    status = response.status;

    const { error, result } = await response.json() as TResponse<T>;

    if (error || result === null) {
      throw new RequestError(error?.message ?? "The response is empty", status);
    }

    return result;
  }
  catch (error) {
    throw error instanceof RequestError ? error : new RequestError(String(error), status);
  }
}

/**
 * @description
 * Whether something could not be loaded because of the connection or of the API, rather than
 * because of what was asked for.
 *
 * @param error Why it could not be loaded.
 * @returns Whether it may be done without the API.
 */
export function isOutage(error: unknown): boolean {
  return !(error instanceof RequestError && [400, 404].includes(error.status));
}

/**
 * @description
 * Loads something and keeps it, or recalls what was kept when it cannot be loaded.
 *
 * @param loading What is being loaded.
 * @param recall Recalls it.
 * @param keep Keeps it.
 * @returns What was loaded, or kept.
 */
async function orKept<T extends object>(loading: Promise<T>, recall: () => T | undefined, keep?: (loaded: T) => void): Promise<T> {
  const [error, loaded] = await tryCatch(loading);

  if (loaded) {
    keep?.(loaded);

    return loaded;
  }

  const kept = isOutage(error) ? recall() : undefined;

  if (!kept) {
    throw error;
  }

  return kept;
}

/**
 * @description
 * The routes of the API the page uses. Some of them have an answer without a connection.
 */
export const api = {
  cities: async () => request<TCity[]>("timings/cities"),
  today: async (city: number) => request<TDayTimings>("timings", { city }),
  next: async (city: number) => request<TNextPrayer>("timings/next", { city }),
  month: async (city: number, date?: Pick<TDateParts, "year" | "month">) =>
    orKept(request<TTimingTable>("timings/month", { city, ...date }), () => recallTable(city, date && toMonthIndex(date.year, date.month)), keepTable),

  // They are the same for every city, unlike the ones that were kept.
  months: async (city: number) => orKept(request<TTimingMonth[]>("timings/months"), () => recallMonths(city)),
  events: async (year?: number) => orKept(request<TEvent[]>("date/events", { year }), () => recallEvents(year), keepEvents),
  convert: async (date: string, from: Calendar) => request<TTarikh>("date/convert", { date, from }),
  qibla: async (city: number) => orKept(request<TQibla>("qibla", { city }), () => recallQibla(city), keepQibla),
};
