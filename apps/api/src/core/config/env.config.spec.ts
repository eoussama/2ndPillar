import { getEnvConfig } from "./env.config";



describe("getEnvConfig", () => {
  const { NODE_ENV } = process.env;

  afterEach(() => {
    process.env.NODE_ENV = NODE_ENV;
  });

  it("should load the environment for the whole application, besides for its tests", () => {
    expect(getEnvConfig()).toEqual({ isGlobal: true, ignoreEnvFile: true });

    process.env.NODE_ENV = "production";
    expect(getEnvConfig()).toEqual({ isGlobal: true, ignoreEnvFile: false });
  });
});
