import { join } from "node:path";
import { startApi, startMinistry } from "@2ndpillar/testing";
import { preview } from "vite";
import { PORTS } from "./site";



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
  const ministry = await startMinistry();
  const api = await startApi(PORTS.api, { HABOUS_URL: ministry.url, ...NO_LIMITS });

  const site = await preview({
    configFile: false,
    root: join(__dirname, "../../../web"),
    build: { outDir: join(__dirname, "../../../../dist/apps/web") },
    preview: { host: "127.0.0.1", port: PORTS.site, strictPort: true, proxy: { "/api": api.url } },
  });

  return async () => {
    await site.close();
    await api.stop();
    ministry.stop();
  };
}
