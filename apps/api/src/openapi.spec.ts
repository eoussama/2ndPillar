import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import process from "node:process";



describe("openapi", () => {
  const { argv } = process;
  let folder: string;
  let error: jest.SpyInstance;
  let exit: jest.SpyInstance;

  /**
   * @description
   * Runs the file that writes the documentation.
   *
   * @param options The options of the command.
   * @returns A promise that resolves once it is done, whether it worked or not.
   */
  const run = async (...options: string[]) => {
    process.argv = [...argv.slice(0, 2), ...options];
    jest.resetModules();

    const { NestApplication } = await import("@nestjs/core");
    const close = NestApplication.prototype.close;

    const done = new Promise<void>((resolve) => {
      error = jest.spyOn(console, "error").mockImplementation();
      exit = jest.spyOn(process, "exit").mockImplementation((() => resolve()) as () => never);

      jest.spyOn(NestApplication.prototype, "close").mockImplementation(async function (this: typeof NestApplication.prototype) {
        await close.call(this);
        resolve();
      });
    });

    await import("./openapi");
    await done;
  };

  const read = (name: string) => readFileSync(join(folder, "docs/api", name), "utf8");

  beforeEach(() => {
    folder = mkdtempSync(join(tmpdir(), "2ndpillar-"));
  });

  afterEach(() => {
    process.argv = argv;
    delete process.env.VITE_API_URL;
    rmSync(folder, { recursive: true, force: true });
    jest.restoreAllMocks();
  });

  it("should write the document and its page, for the API they are about", async () => {
    process.env.VITE_API_URL = "https://api.example.com";
    await run("--out", join(folder, "docs/api"));

    const document = JSON.parse(read("openapi.json"));

    expect(document.servers).toEqual([{ url: "https://api.example.com" }]);
    expect(Object.keys(document.paths)).toContain("/api/v1/timings");
    expect(read("index.html")).toContain("<title>The Second Pillar — API reference</title>");
    expect(read("index.html")).toContain("\"url\":\"./openapi.json\"");
    expect(read("index.html")).toContain("connect-src 'self' https://api.example.com;");
    expect(exit).not.toHaveBeenCalled();
  });

  it.each(["", "/"])("should be about the API that serves the document when the address is %j", async (address) => {
    process.env.VITE_API_URL = address;
    await run("--out", join(folder, "docs/api"));

    expect(JSON.parse(read("openapi.json")).servers).toEqual([]);
    expect(read("index.html")).toContain("connect-src 'self';");
  });

  it("should fail when it is not run as it should", async () => {
    await run("--output", folder);

    expect(error).toHaveBeenCalledWith(expect.objectContaining({ message: expect.stringContaining("--output") }));
    expect(exit).toHaveBeenCalledWith(1);
  });
});
