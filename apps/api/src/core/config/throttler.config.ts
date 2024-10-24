import { APP_GUARD } from "@nestjs/core";
import { ThrottlerGuard, ThrottlerModuleOptions } from "@nestjs/throttler";

export const getThrottlerConfig: () => ThrottlerModuleOptions = () => ({
  throttlers: [
    {
      ttl: parseInt(process.env.API_THROTTLE_TTL, 10),
      limit: parseInt(process.env.API_THROTTLE_LIMIT, 10)
    }
  ]
});

export const throttlerProvider = {
  provide: APP_GUARD,
  useClass: ThrottlerGuard
};