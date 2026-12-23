/**
 * @description
 * Stops the API that was started for the tests.
 */
export default function teardown() {
  globalThis.__SERVER__?.kill();
}
