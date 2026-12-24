import { copyFileSync, existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import process from "node:process";
import { DatabaseSync } from "node:sqlite";
import { addMonths, fromEpochDay, getToday, toGregorianMonth } from "@2ndpillar/core";
import { startMinistry } from "@2ndpillar/testing";



describe("update-history", () => {
  const { argv } = process;
  const today = fromEpochDay(getToday());

  let ministry: Awaited<ReturnType<typeof startMinistry>>;
  let folder: string;
  let path: string;
  let error: jest.SpyInstance;
  let exit: jest.SpyInstance;
  let output: string;

  const run = async (...options: string[]) => {
    process.argv = [...argv.slice(0, 2), "--history", path, ...options];
    output = "";
    jest.resetModules();
    await (await import("./update-history")).done;
  };

  // Changes a database, or reads it.
  const query = (file: string, sql: string) => {
    const database = new DatabaseSync(file);
    const rows = database.prepare(sql).all();

    database.close();

    return rows;
  };

  const nameOf = (offset: number) => {
    const { year, month } = addMonths(today, offset);

    return `${toGregorianMonth(month).name.en} ${year}`;
  };

  const only = (offset: number) => {
    const { year, month } = addMonths(today, offset);

    return `year = ${year} and month = ${month}`;
  };

  beforeAll(async () => {
    ministry = await startMinistry();
  });

  beforeEach(() => {
    folder = mkdtempSync(join(tmpdir(), "2ndpillar-"));
    path = join(folder, "history.db");
    process.env.HABOUS_URL = ministry.url;

    // Its temporary files go there too, for the ones it forgets about to be noticed.
    jest.doMock("node:os", () => ({ ...jest.requireActual("node:os"), tmpdir: () => folder }));

    error = jest.spyOn(console, "error").mockImplementation();
    exit = jest.spyOn(process, "exit").mockImplementation((() => undefined) as () => never);
    jest.spyOn(process.stdout, "write").mockImplementation((text) => {
      output += String(text);

      return true;
    });

    query(path, "create table months (year integer not null, month integer not null, source blob not null, saved_at integer not null, primary key (year, month)) strict");
  });

  afterEach(() => {
    process.argv = argv;
    delete process.env.HABOUS_URL;
    delete process.env.HISTORY_PATH;
    rmSync(folder, { recursive: true, force: true });
    jest.dontMock("node:os");
    jest.restoreAllMocks();
  });

  afterAll(() => ministry.stop());

  it("should add what was published, and tell so in a message to commit it with", async () => {
    await run("--message", join(folder, "message.txt"));

    const names = [-2, -1, 0, 1, 2].map(nameOf);
    const message = readFileSync(join(folder, "message.txt"), "utf8");

    expect(exit).not.toHaveBeenCalled();
    expect(message.split("\n")).toEqual([
      `feat: added ${names.slice(0, 4).join(", ")}, and ${names[4]} to the history`,
      "",
      ...names.map(name => `- Added the prayer times of ${name}`),
      "",
      expect.stringMatching(/^Checksum: [\da-f]{12}$/),
      "",
    ]);
    expect(output).toContain(message);
    expect(query(path, "select * from months").length).toEqual(5);
    expect(query(path, "select * from hijri_months").length).toEqual(2);
  });

  it("should leave the file as it is when there is no other month", async () => {
    await run();
    query(path, "delete from hijri_months");

    const before = readFileSync(path);

    await run("--message", join(folder, "message.txt"));
    expect(output).toContain("Nothing new was published");
    expect(readFileSync(path).equals(before)).toBe(true);
    expect(existsSync(join(folder, "message.txt"))).toBe(false);
  });

  it("should tell what was corrected from what was added", async () => {
    await run();
    query(path, `update months set source = (select source from months where ${only(1)}) where ${only(0)}`);
    await run();
    expect(output).toContain(`fix: corrected ${nameOf(0)} in the history\n\n- Corrected the prayer times of ${nameOf(0)}\n`);

    query(path, `update months set source = (select source from months where ${only(1)}) where ${only(0)}`);
    query(path, `delete from months where ${only(2)}`);
    await run();
    expect(output).toContain(`feat: added ${nameOf(2)} to the history\n\n- Added the prayer times of ${nameOf(2)}\n- Corrected the prayer times of ${nameOf(0)}\n`);
  });

  it("should add the months of another history, unless they are published", async () => {
    const other = join(folder, "other.db");

    await run();
    copyFileSync(path, other);
    query(other, "update months set year = 1999 where rowid = (select min(rowid) from months)");
    query(other, `update months set source = x'00', saved_at = saved_at + 1000 where ${only(1)}`);

    const [{ month }] = query(other, "select month from months where year = 1999") as Array<{ month: number }>;

    await run("--with", other);
    expect(output).toContain(`feat: added ${toGregorianMonth(month).name.en} 1999 to the history\n`);
    expect(output).not.toContain("Corrected");
  });

  it("should go by the latest version of what is not published anymore", async () => {
    const other = join(folder, "other.db");

    await run();
    query(path, `insert into months select 1999, month, source, 2000 from months where ${only(0)}`);
    copyFileSync(path, other);
    query(other, `update months set source = (select source from months where ${only(1)}), saved_at = 1000 where year = 1999`);
    await run("--with", other);
    expect(output).toContain("Nothing new was published");

    query(other, "update months set saved_at = 3000 where year = 1999");
    await run("--with", other);
    expect(output).toMatch(/^fix: corrected \w+ 1999 in the history\n/m);
  });

  it("should have another message once what it is about is corrected", async () => {
    const other = join(folder, "other.db");
    const before = readFileSync(path);

    // What the pull request that is waiting has, each time from the history it is not part of yet.
    const propose = async () => {
      writeFileSync(path, before);
      await run("--with", other, "--message", join(folder, "message.txt"));

      return readFileSync(join(folder, "message.txt"), "utf8").split("Checksum: ");
    };

    await run();
    query(path, `update months set year = 1999 where ${only(0)}`);
    copyFileSync(path, other);

    const [months, checksum] = await propose();

    expect(months).toContain(" 1999\n");
    expect(await propose()).toEqual([months, checksum]);

    query(other, `update months set source = (select source from months where ${only(1)}) where year = 1999`);
    expect(await propose()).toEqual([months, expect.not.stringContaining(checksum)]);
  });

  it("should leave the file as it is when something goes wrong", async () => {
    const kept = join(folder, "kept.db");
    const before = readFileSync(path);

    copyFileSync(path, kept);
    process.env.HABOUS_URL = "http://127.0.0.1:1";
    await run();
    expect(error).toHaveBeenLastCalledWith(expect.objectContaining({ message: "The website of the ministry could not be read, the history was left as it was" }));
    expect(output).toContain("Could not load");

    process.env.HABOUS_URL = ministry.url;
    await run("--with", __filename);
    expect(error).toHaveBeenLastCalledWith(expect.objectContaining({ message: `${__filename} could not be read, the history was left as it was` }));

    query(path, "alter table months rename to weeks");
    query(path, "create view months as select 1 as year");
    await run();
    expect(error).toHaveBeenLastCalledWith(expect.objectContaining({ message: `${path} could not be read, the history was left as it was` }));
    copyFileSync(kept, path);

    await run("--with", join(folder, "missing.db"));
    expect(error).toHaveBeenLastCalledWith(expect.objectContaining({ message: expect.stringMatching(/missing\.db does not exist$/) }));

    expect(exit.mock.calls).toEqual([[1], [1], [1], [1]]);
    expect(readFileSync(path).equals(before)).toBe(true);
    expect(readdirSync(folder)).toEqual(["history.db", "kept.db"]);
  });

  it("should not leave anything behind", async () => {
    await run();
    expect(readdirSync(folder)).toEqual(["history.db"]);
  });
});
