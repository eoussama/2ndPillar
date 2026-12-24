import { join } from "node:path";
import { startApi, startMinistry } from "@2ndpillar/testing";
import { preview } from "vite";
import { PORT } from "./site";



/**
 * @description
 * Limits no test gets to: every browser has the same address.
 */
const NO_LIMITS = { API_THROTTLE_LIMIT: "1000000", API_THROTTLE_BURST_LIMIT: "1000000" };

/**
 * @description
 * Starts the builds of the API and of the website, as if the former were on the address
 * of the latter, along with a website that stands for the one of the Ministry of Habous.
 *
 * @returns What stops them.
 */
export default async function setup() {
  const started = new AsyncDisposableStack();

  try {
    const ministry = await startMinistry();

    started.defer(ministry.stop);

    const api = await startApi({ HABOUS_URL: ministry.url, ...NO_LIMITS });

    started.defer(api.stop);

    const site = await preview({
      configFile: false,
      root: join(__dirname, "../../../web"),
      build: { outDir: join(__dirname, "../../../../dist/apps/web") },
      preview: { host: "127.0.0.1", port: PORT, strictPort: true, proxy: { "/api": api.url } },
    });

    started.defer(async () => site.close());
  }
  catch (error) {
    await started.disposeAsync();
    throw error;
  }

  return async () => started.disposeAsync();
}
