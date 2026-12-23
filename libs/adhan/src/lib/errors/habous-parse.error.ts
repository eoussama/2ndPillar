/**
 * @description
 * Thrown when the data published by the Ministry of Habous
 * does not have the expected shape.
 */
export class HabousParseError extends Error {
  // #region Constructor

  /**
   * @description
   * Creates an error.
   *
   * @param message What is wrong with the data.
   */
  constructor(message: string) {
    super(message);
    this.name = "HabousParseError";
  }

  // #endregion
}
