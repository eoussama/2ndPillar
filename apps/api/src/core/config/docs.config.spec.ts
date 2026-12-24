import { getDocsPage } from "./docs.config";



describe("documentation page", () => {
  const getPolicy = (server?: string) => getDocsPage("API", "/openapi.json", server).policy;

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

    expect(getPolicy()).toMatch(/script-src 'sha256-[^']+' 'self';/);
  });

  it("should only send requests to the API", () => {
    expect(getPolicy()).toContain("connect-src 'self';");
    expect(getPolicy("https://api.example.com/v1")).toContain("connect-src 'self' https://api.example.com;");
  });

  it("should not let the page do more than it has to", () => {
    expect(getPolicy().split("; ").filter(rule => !/^(?:script|connect)-src/.test(rule))).toEqual([
      "default-src 'none'",
      "style-src 'unsafe-inline'",
      "img-src 'self' data: blob:",
      "font-src 'self' data:",
      "worker-src blob:",
      "base-uri 'none'",
      "form-action 'none'",
    ]);
  });

  it("should escape what it is made of", () => {
    const { page } = getDocsPage("<b>\"A&B\"</b>", "</script><script>alert(1)</script>");

    expect(page).toContain("<title>&lt;b&gt;&quot;A&amp;B&quot;&lt;/b&gt;</title>");
    expect(page).not.toContain("<script>alert(1)");
    expect(page).toContain("\\u003c/script>\\u003cscript>alert(1)");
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
