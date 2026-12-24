import type { TQuery } from "../state/query";
import { createSignal, flush } from "solid-js";
import { RequestError } from "../api";
import { browser, click, enter, find, mount, read, settle } from "../testing";
import { CopyButton, Failure, LanguageSelect, Loaded, Section } from "./ui";



describe("ui", () => {
  it("should name a part of the page by its title, and reveal it", async () => {
    await mount(() => <Section id="qibla" title="Qibla"><p>Content</p></Section>);

    const section = find("#qibla");

    expect(document.getElementById(section.getAttribute("aria-labelledby")!)?.textContent).toEqual("Qibla");
    expect(section.dataset.seen).toBeUndefined();
    browser.scrollTo(section);
    expect(section.dataset.seen).toEqual("");
  });

  it("should offer to try again", async () => {
    const retry = vi.fn();

    await mount(() => <Failure retry={retry} />);
    expect(read("[role=alert]")).toEqual(["This could not be loaded. Try again"]);

    await click(".failure button");
    expect(retry).toHaveBeenCalledTimes(1);
  });

  describe("what is loaded", () => {
    const show = async (missing?: string) => {
      const [data, setData] = createSignal<string>();
      const [error, setError] = createSignal<Error>();
      const query: TQuery<string> = { data, error, reload: vi.fn(), retry: vi.fn() };
      const root = await mount(() => <Loaded query={query} missing={missing}>{text => <p>{text()}</p>}</Loaded>);

      const change = (data?: string, error?: Error) => {
        setData(data);
        setError(error);
        flush();

        return read("p", root);
      };

      return { change, query };
    };

    it("should show nothing, then what was loaded", async () => {
      const { change } = await show();

      expect(change()).toEqual([]);
      expect(change("one")).toEqual(["one"]);
      expect(change("two")).toEqual(["two"]);
    });

    it("should tell a failure from what the API does not have", async () => {
      const { change, query } = await show("There is no such month.");

      expect(change(undefined, new RequestError("Nope", 404))).toEqual(["There is no such month."]);
      expect(change(undefined, new RequestError("Nope", 502))).toEqual(["This could not be loaded. Try again"]);
      expect(change(undefined, new Error("Nope"))).toEqual(["This could not be loaded. Try again"]);

      await click(".failure button");
      expect(query.retry).toHaveBeenCalledTimes(1);
    });

    it("should offer to try again when nothing says what to make of it", async () => {
      const { change } = await show();

      expect(change(undefined, new RequestError("Nope", 404))).toEqual(["This could not be loaded. Try again"]);
    });
  });

  it("should list the languages in their own", async () => {
    const pick = vi.fn();

    await mount(() => <LanguageSelect id="lang" names={{ ar: "العربية", en: "English" }} value={"en" as "ar" | "en"} label="Language" onPick={pick} />);

    expect(read("#lang option")).toEqual(["العربية", "English"]);
    expect(find<HTMLSelectElement>("#lang").value).toEqual("en");
    expect(find("#lang").getAttribute("aria-label")).toEqual("Language");
    expect(find("#lang option").lang).toEqual("ar");

    await enter("#lang", "ar");
    expect(pick).toHaveBeenCalledWith("ar");
  });

  describe("the button that copies a link", () => {
    const writeText = vi.fn();
    const [link, setLink] = createSignal("https://example.com/1");

    beforeEach(async () => {
      writeText.mockReset().mockResolvedValue(undefined);
      vi.stubGlobal("navigator", { clipboard: { writeText } });
      setLink("https://example.com/1");
      await mount(() => <CopyButton id="copy" link={link()} />);
    });

    const isCopied = () => find("#copy").classList.contains("copied");

    it("should say that it did for a moment", async () => {
      expect(read("[role=status]")).toEqual([""]);

      await click("#copy");
      expect(writeText).toHaveBeenCalledWith("https://example.com/1");
      expect([isCopied(), read("[role=status]")]).toEqual([true, ["Copied"]]);
      expect(find("[role=status]").className).toEqual("unseen");

      await settle(2_499);
      expect(isCopied()).toBe(true);

      await settle(1);
      expect([isCopied(), read("[role=status]")]).toEqual([false, [""]]);
    });

    it("should start over when it is used again", async () => {
      await click("#copy");
      await settle(2_000);
      await click("#copy");
      await settle(2_000);
      expect(isCopied()).toBe(true);

      await settle(500);
      expect(isCopied()).toBe(false);
    });

    it("should not say that another link was copied", async () => {
      await click("#copy");
      setLink("https://example.com/2");
      await settle();

      expect([isCopied(), read("[role=status]")]).toEqual([false, [""]]);
    });

    it("should show the link when the browser refuses to copy it", async () => {
      writeText.mockRejectedValue(new DOMException("Denied", "NotAllowedError"));
      await click("#copy");
      await settle(10_000);

      expect([isCopied(), read("[role=status]")]).toEqual([false, ["Copy this link: https://example.com/1"]]);
      expect(find("[role=status]").className).toEqual("status");
    });

    it("should show it as well when there is nothing to copy it with", async () => {
      vi.stubGlobal("navigator", {});
      await click("#copy");

      expect(read("[role=status] code")).toEqual(["https://example.com/1"]);
    });
  });
});
