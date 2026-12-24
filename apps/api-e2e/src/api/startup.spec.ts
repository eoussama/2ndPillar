import { once } from "node:events";
import { spawnApi } from "@2ndpillar/testing";
import { describeBuild } from "../support/api";



describeBuild("startup", () => {
  it("should refuse to start without Redis", async () => {
    // Nothing listens on the port 1.
    const server = spawnApi({ API_PORT: "3994", REDIS_URL: "redis://127.0.0.1:1" });
    let output = "";

    server.stdout?.on("data", chunk => output += chunk);
    server.stderr?.on("data", chunk => output += chunk);

    const [code] = await once(server, "close");

    expect(code).toBe(1);
    expect(output).toContain("Redis is needed to start");
  }, 30_000);
});
