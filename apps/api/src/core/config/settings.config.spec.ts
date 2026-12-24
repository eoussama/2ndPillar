import { readFileSync } from "node:fs";
import { join } from "node:path";
import { parseEnv } from "node:util";
import { readNumber, readString, readTrustedProxies, settings } from "./settings.config";



describe("settings", () => {
  afterEach(() => {
    delete process.env.TEST_VALUE;
    delete process.env.API_TRUST_PROXY;
  });

  it("should fall back when a variable is missing or empty", () => {
    expect(readString("TEST_VALUE", "default")).toEqual("default");

    process.env.TEST_VALUE = "  ";
    expect(readString("TEST_VALUE", "default")).toEqual("default");
    expect(readNumber("TEST_VALUE", 5)).toEqual(5);
  });

  it("should only read whole numbers", () => {
    process.env.TEST_VALUE = "42";
    expect(readNumber("TEST_VALUE", 5)).toEqual(42);

    process.env.TEST_VALUE = "-60";
    expect(readNumber("TEST_VALUE", 5)).toEqual(-60);

    for (const value of ["42 seconds", "about 42", "4.2"]) {
      process.env.TEST_VALUE = value;
      expect(readNumber("TEST_VALUE", 5)).toEqual(5);
    }
  });

  it("should not trust any proxy unless told to", () => {
    expect(readTrustedProxies()).toBe(false);

    process.env.API_TRUST_PROXY = "false";
    expect(readTrustedProxies()).toBe(false);

    process.env.API_TRUST_PROXY = "12";
    expect(readTrustedProxies()).toEqual(12);

    for (const addresses of ["loopback, 10.0.0.0/8", "10.0.0.0/8"]) {
      process.env.API_TRUST_PROXY = addresses;
      expect(readTrustedProxies()).toEqual(addresses);
    }
  });

  it("should never trust every proxy", () => {
    process.env.API_TRUST_PROXY = "true";
    expect(readTrustedProxies()).toEqual(1);
  });

  describe("example", () => {
    // Setting the variables is up to compose for these ones.
    const { API_BIND, WEB_PORT, TAG, ...example } = parseEnv(readFileSync(join(__dirname, "../../../../../.env.example"), "utf8"));
    const { env } = process;

    beforeEach(() => {
      process.env = {};
    });

    afterEach(() => {
      process.env = env;
    });

    it("should tell what the settings are by default", () => {
      const defaults = { ...settings };

      Object.assign(process.env, example);

      expect({ ...settings }).toEqual(defaults);
    });

    it("should list every setting", () => {
      const read = new Set<string>();

      process.env = new Proxy<NodeJS.ProcessEnv>({}, { get: (_, name) => void read.add(String(name)) });
      Object.values(settings);

      // The release is set by the container image.
      expect([...read].sort()).toEqual([...Object.keys(example), "API_RELEASE"].sort());
    });
  });
});
