import { getDocsPage } from "./docs.config";



describe("documentation page", () => {
  const { policy: pinned } = getDocsPage("API", "/openapi.json");

  afterEach(() => {
    delete process.env.API_DOCS_CDN;
  });

  it("should only run the version of Scalar it was tested with", () => {
    const { page, policy } = getDocsPage("API", "/openapi.json");

    expect(page).toMatch(/<script src="(https:\/\/cdn\.jsdelivr\.net\/npm\/@scalar\/api-reference@[\d.]+\/[^"]+)" integrity="sha384-[^"]+" crossorigin="anonymous"><\/script>/);
    expect(policy).toMatch(/script-src 'sha256-[^']+' https:\/\/cdn\.jsdelivr\.net\/npm\/@scalar\/api-reference@[\d.]+\/\S+;/);
  });

  it("should load Scalar from elsewhere when told to, whatever it is made of", () => {
    process.env.API_DOCS_CDN = "https://example.com/scalar.js";

    const { page, policy } = getDocsPage("API", "/openapi.json");

    expect(page).toContain("<script src=\"https://example.com/scalar.js\"></script>");
    expect(policy).toMatch(/script-src 'sha256-[^']+' https:\/\/example\.com\/scalar\.js;/);
  });

  it("should load Scalar from the API itself when told to", () => {
    process.env.API_DOCS_CDN = "/scalar.js";

    expect(getDocsPage("API", "/openapi.json").policy).toMatch(/script-src 'sha256-[^']+' 'self';/);
  });

  it("should only send requests to the API", () => {
    expect(pinned).toContain("connect-src 'self';");
    expect(getDocsPage("API", "/openapi.json", "https://api.example.com/v1").policy).toContain("connect-src 'self' https://api.example.com;");
  });

  it("should escape what it is made of", () => {
    const { page } = getDocsPage("<b>\"A&B\"</b>", "</script><script>alert(1)</script>");

    expect(page).toContain("<title>&lt;b&gt;&quot;A&amp;B&quot;&lt;/b&gt;</title>");
    expect(page).not.toContain("<script>alert(1)");
  });

  it("should keep Scalar from promoting, assisting and tracking", () => {
    expect(getDocsPage("API", "/openapi.json").page).toContain([
      "\"showDeveloperTools\":\"never\"",
      "\"agent\":{\"disabled\":true}",
      "\"telemetry\":false",
      "\"withDefaultFonts\":false",
    ].join(","));
  });
});
