import type { TStartedApi } from "@2ndpillar/testing";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { setTimeout } from "node:timers/promises";
import { startApi, startMinistry } from "@2ndpillar/testing";
import { describeBuild } from "../support/api";



describeBuild("history", () => {
  let folder: string;
  let api: TStartedApi | undefined;
  let ministry: Awaited<ReturnType<typeof startMinistry>> | undefined;

  const read = async (path: string) => JSON.parse(await (await fetch(`${api?.url}${path}`)).text());

  beforeAll(async () => {
    folder = await mkdtemp(join(tmpdir(), "2ndpillar-e2e-"));
  });

  afterAll(async () => {
    await api?.stop();
    ministry?.stop();
    await rm(folder, { recursive: true, force: true });
  });

  it("should serve what was published once it is not anymore", async () => {
    const HISTORY_PATH = join(folder, "history.db");

    ministry = await startMinistry();

    api = await startApi({ HABOUS_URL: ministry.url, HISTORY_PATH });

    // It goes through everything that is published on its own.
    for (let attempt = 0; attempt < 50 && (await read("/healthz")).status !== "ok"; attempt++) {
      await setTimeout(200);
    }

    const table = await read("/api/v1/timings/month?city=94");

    expect(table.result.days[0]).toMatchObject({ sunrise: "07:01", prayers: { fajr: "06:01" } });

    // Another one takes over, without Redis nor the ministry to help.
    await api.stop();
    ministry.stop();
    api = await startApi({ HISTORY_PATH });

    expect(await read("/api/v1/timings/month?city=94")).toEqual(table);
    expect(await read("/healthz")).toMatchObject({ status: "degraded", history: true, habous: { stale: true } });
  });
});
