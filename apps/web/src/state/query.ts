import type { TNullable } from "@eoussama/core";
import type { Accessor } from "solid-js";
import { tryCatch } from "@eoussama/core";
import { createEffect, createMemo, createSignal } from "solid-js";



/**
 * @description
 * Something that is loaded from the API.
 */
export type TQuery<T> = {

  /**
   * @description
   * What was loaded, undefined until something is and once something could not be.
   */
  data: Accessor<T | undefined>;

  /**
   * @description
   * Why it could not be loaded, undefined when it could.
   */
  error: Accessor<Error | undefined>;

  /**
   * @description
   * Loads it again, what is there staying in the meantime.
   */
  reload: () => void;

  /**
   * @description
   * Loads it again after a failure, which goes away in the meantime.
   */
  retry: () => void;
};

/**
 * @description
 * Loads something each time what it depends on changes. What was loaded before stays until
 * then, and the responses that come after it changed again are ignored.
 *
 * @param source What it depends on, null for not to load anything.
 * @param fetch Loads it, from what it depends on.
 * @returns What is loaded.
 */
export function createQuery<S, T>(source: Accessor<TNullable<S>>, fetch: (source: S) => Promise<T>): TQuery<T> {
  const [state, setState] = createSignal<{ data?: T; error?: Error }>({});
  const current = createMemo(source, { equals: (a, b) => JSON.stringify(a) === JSON.stringify(b) });

  let asked: TNullable<S> = null;
  let latest = 0;

  const load = async (): Promise<void> => {
    const attempt = ++latest;

    if (asked === null) {
      setState({});

      return;
    }

    const [error, data] = await tryCatch(fetch(asked));

    if (attempt === latest) {
      setState(error ? { error } : { data: data as T });
    }
  };

  const reload = (): void => void load();

  // The next attempt would go unnoticed if the failure stayed until it is over.
  const retry = (): void => {
    setState({});
    reload();
  };

  createEffect(current, (value) => {
    asked = value;
    reload();
  });

  return { data: () => state().data, error: () => state().error, reload, retry };
}
