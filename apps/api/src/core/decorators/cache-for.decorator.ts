import { Header } from "@nestjs/common";



/**
 * @description
 * Lets browsers, proxies and calendar applications reuse the response
 * of a route for a while. Failures are never cached, see the exceptions filter.
 *
 * @param seconds How long the response can be reused, in seconds.
 * @returns The decorator.
 */
export function CacheFor(seconds: number): MethodDecorator {
  return Header("Cache-Control", seconds > 0 ? `public, max-age=${seconds}` : "no-store");
}
