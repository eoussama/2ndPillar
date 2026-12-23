import { readNumber, readString, readTrustedProxies } from "./settings.config";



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

    process.env.TEST_VALUE = "42 seconds";
    expect(readNumber("TEST_VALUE", 5)).toEqual(5);
  });

  it("should not trust any proxy unless told to", () => {
    expect(readTrustedProxies()).toBeNull();

    process.env.API_TRUST_PROXY = "false";
    expect(readTrustedProxies()).toBeNull();

    process.env.API_TRUST_PROXY = "2";
    expect(readTrustedProxies()).toEqual(2);

    process.env.API_TRUST_PROXY = "loopback, 10.0.0.0/8";
    expect(readTrustedProxies()).toEqual("loopback, 10.0.0.0/8");
  });

  it("should never trust every proxy", () => {
    process.env.API_TRUST_PROXY = "true";
    expect(readTrustedProxies()).toEqual(1);
  });
});
