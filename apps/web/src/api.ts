import type { Calendar, TCity, TDateParts, TDayTimings, TEvent, TNextPrayer, TQibla, TResponse, TTarikh, TTimingMonth, TTimingTable } from "@2ndpillar/core";
import { API_URL } from "./config";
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
 * The routes of the API the page uses.
 */
export const api = {
  cities: async () => request<TCity[]>("timings/cities"),
  today: async (city: number) => request<TDayTimings>("timings", { city }),
  next: async (city: number) => request<TNextPrayer>("timings/next", { city }),
  month: async (city: number, date?: Pick<TDateParts, "year" | "month">) => request<TTimingTable>("timings/month", { city, ...date }),
  months: async () => request<TTimingMonth[]>("timings/months"),
  events: async (year?: number) => request<TEvent[]>("date/events", { year }),
  convert: async (date: string, from: Calendar) => request<TTarikh>("date/convert", { date, from }),
  qibla: async (city: number) => request<TQibla>("qibla", { city }),
};
