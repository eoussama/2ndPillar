import { getUrl } from "./url";



describe("url", () => {
  it("should leave out what has no value, and only that", () => {
    const url = getUrl("https://api.example.com", "timings", { city: 14, alarm: 0, lang: "", sunrise: null, near: undefined, q: "a&b" });

    expect(url.href).toEqual("https://api.example.com/api/v1/timings?city=14&alarm=0&lang=&q=a%26b");
    expect(getUrl("https://api.example.com/", "timings/cities").href).toEqual("https://api.example.com/api/v1/timings/cities");
  });
});
