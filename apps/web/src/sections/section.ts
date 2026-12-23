/**
 * @description
 * A part of the page that depends on the city or on the language.
 */
export type TSection = {

  /**
   * @description
   * Loads what the section shows for the chosen city, then shows it.
   */
  load: () => Promise<void>;

  /**
   * @description
   * Shows what was loaded in the language of the page.
   */
  render: () => void;
};

/**
 * @description
 * Creates a section, which ignores the responses that come after the city changed again.
 *
 * @param fetchData Loads what the section shows.
 * @param show Shows what was loaded.
 * @param fail Shows that it could not be loaded.
 * @returns The section.
 */
export function createSection<T>(
  fetchData: () => Promise<T>,
  show: (data: T) => void,
  fail: (error: unknown, retry: () => void) => void,
): TSection {
  let latest = 0;
  let render = () => { };

  const load = async (): Promise<void> => {
    const current = ++latest;

    try {
      const data = await fetchData();

      if (current === latest) {
        render = () => show(data);
      }
    }
    catch (error) {
      if (current === latest) {
        render = () => fail(error, () => void load());
      }
    }

    if (current === latest) {
      render();
    }
  };

  return { load, render: () => render() };
}
