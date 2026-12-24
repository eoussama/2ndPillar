import { getUrl } from "./api";



/**
 * @description
 * What a route answers with, whether or not it succeeds.
 */
type TBody = {
  success: boolean;
  error: { status: number; code: string; message: string; details: string[] } | null;
  // eslint-disable-next-line ts/no-explicit-any
  result: any;
};

/**
 * @description
 * Paths that were asked for so far, without their query.
 */
export const visited = new Set<string>();

/**
 * @description
 * Asks the API for something.
 *
 * @param path The path, from the root of the API.
 * @param init The options of the request.
 * @returns The response.
 */
export async function request(path: string, init?: RequestInit): Promise<Response> {
  visited.add(path.split("?")[0]);

  return fetch(getUrl(path), init);
}

/**
 * @description
 * Asks a route for its result.
 *
 * @param path The path, from the root of the routes.
 * @returns The result.
 */
export async function get(path: string): Promise<TBody["result"]> {
  const response = await request(`/api/v1${path}`);
  const body: TBody = JSON.parse(await response.text());

  expect({ status: response.status, success: body.success, error: body.error }).toEqual({ status: 200, success: true, error: null });

  return body.result;
}

/**
 * @description
 * Asks a route for something it refuses.
 *
 * @param path The path, from the root of the routes.
 * @returns The error.
 */
export async function getError(path: string): Promise<TBody["error"]> {
  const response = await request(`/api/v1${path}`);
  const body: TBody = JSON.parse(await response.text());

  expect({ success: body.success, result: body.result, status: body.error?.status }).toEqual({ success: false, result: null, status: response.status });
  expect(response.headers.get("cache-control")).toEqual("no-store");

  return body.error;
}

/**
 * @description
 * Reads the events of a calendar feed.
 *
 * @param content The calendar.
 * @returns The properties of each event, by name.
 */
export function readEvents(content: string): Array<Record<string, string>> {
  // Long lines are folded: what follows starts with a space.
  const lines = content.replace(/\r\n[ \t]/g, "").split("\r\n");

  return lines.join("\n").split("BEGIN:VEVENT\n").slice(1).map(event => Object.fromEntries(
    event.split("END:VEVENT")[0].split("\n").filter(Boolean).map((line) => {
      const separator = line.indexOf(":");

      return [line.slice(0, separator), line.slice(separator + 1)];
    }),
  ));
}
