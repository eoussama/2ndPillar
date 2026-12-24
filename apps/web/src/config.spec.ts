import { visit } from "./testing";



describe("config", () => {
  const load = async (address?: string, isDevelopment = false) => {
    vi.stubEnv("VITE_API_URL", address);
    vi.stubEnv("DEV", isDevelopment);
    vi.resetModules();

    return { ...await import("./config") };
  };

  it("should use the API the website was built with", async () => {
    expect(await load("https://api.example.com/")).toEqual({ API_URL: "https://api.example.com", DOCS_URL: "https://2ndpillar.example.com/docs/", ROOT_URL: "https://2ndpillar.example.com/" });
  });

  it("should find the website from the page of a city", async () => {
    visit("/pillar/fr/tanger/", { city: "14", lang: "fr" });

    expect(await load()).toMatchObject({ DOCS_URL: "https://2ndpillar.example.com/pillar/docs/", ROOT_URL: "https://2ndpillar.example.com/pillar/" });
  });

  it.each([undefined, "", "/"])("should use the one of the website when it is %j", async (address) => {
    expect((await load(address)).API_URL).toEqual("https://2ndpillar.example.com");
  });

  it("should use the documentation the API serves while it is being worked on", async () => {
    expect((await load("http://localhost:3000", true)).DOCS_URL).toEqual("http://localhost:3000/api/docs");
  });
});
