/**
 * @description
 * Gets the address of a route of the API.
 *
 * @param api The address of the API.
 * @param path The path of the route.
 * @param params Its parameters, those without a value being left out.
 * @returns The address.
 */
export function getUrl(api: string, path: string, params: Record<string, string | number | true | null | undefined> = {}): URL {
  const url = new URL(`/api/v1/${path}`, api);

  for (const [name, value] of Object.entries(params)) {
    if (value !== null && value !== undefined) {
      url.searchParams.set(name, String(value));
    }
  }

  return url;
}
