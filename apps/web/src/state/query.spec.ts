import type { TNullable } from "@eoussama/core";
import { createSignal } from "solid-js";
import { own, settle } from "../testing";
import { createQuery } from "./query";



describe("query", () => {
  const load = (initial: TNullable<{ id: number }>) => {
    const waiting: Array<{ id: number; answer: PromiseWithResolvers<string> }> = [];
    const [source, setSource] = createSignal(initial);

    const query = own(() => createQuery(source, async ({ id }) => {
      const answer = Promise.withResolvers<string>();

      waiting.push({ id, answer });

      return answer.promise;
    }));

    return { ...query, setSource, waiting, state: () => [query.data(), query.error()?.message] };
  };

  it("should load something, then again when what it depends on changes", async () => {
    const { state, waiting, setSource } = load({ id: 1 });

    await settle();
    expect(state()).toEqual([undefined, undefined]);

    waiting[0].answer.resolve("one");
    await settle();
    expect(state()).toEqual(["one", undefined]);

    setSource({ id: 2 });
    await settle();
    expect(state()).toEqual(["one", undefined]);

    waiting[1].answer.resolve("two");
    await settle();
    expect(state()).toEqual(["two", undefined]);
    expect(waiting.map(({ id }) => id)).toEqual([1, 2]);
  });

  it("should not load the same thing again", async () => {
    const { waiting, setSource } = load({ id: 1 });

    await settle();
    setSource({ id: 1 });
    await settle();

    expect(waiting).toHaveLength(1);
  });

  it("should not load anything until there is something to", async () => {
    const { state, waiting, setSource } = load(null);

    await settle();
    expect(waiting).toEqual([]);

    setSource({ id: 1 });
    await settle();
    waiting[0].answer.resolve("one");
    await settle();
    expect(state()).toEqual(["one", undefined]);

    setSource(null);
    await settle();
    expect(state()).toEqual([undefined, undefined]);
  });

  it("should ignore what comes too late", async () => {
    const { state, waiting, setSource } = load({ id: 1 });

    await settle();
    setSource({ id: 2 });
    await settle();
    waiting[1].answer.resolve("two");
    await settle();
    waiting[0].answer.resolve("one");
    await settle();

    expect(state()).toEqual(["two", undefined]);
  });

  it("should tell what went wrong until it is loaded again", async () => {
    const { state, waiting, retry } = load({ id: 1 });

    await settle();
    waiting[0].answer.reject(new Error("Nope"));
    await settle();
    expect(state()).toEqual([undefined, "Nope"]);

    retry();
    await settle();
    expect(state()).toEqual([undefined, undefined]);

    waiting[1].answer.resolve("one");
    await settle();
    expect(state()).toEqual(["one", undefined]);
  });

  it("should keep what is there while it is loaded again", async () => {
    const { state, waiting, reload } = load({ id: 1 });

    await settle();
    waiting[0].answer.resolve("one");
    await settle();

    reload();
    await settle();
    expect(state()).toEqual(["one", undefined]);

    waiting[1].answer.resolve("one, again");
    await settle();
    expect(state()).toEqual(["one, again", undefined]);
  });
});
