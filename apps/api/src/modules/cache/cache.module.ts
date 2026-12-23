import { Global, Module } from "@nestjs/common";
import { CacheService } from "./cache.service";
import { REDIS, redisProvider } from "./redis.provider";



@Global()
@Module({
  providers: [redisProvider, CacheService],
  exports: [REDIS, CacheService],
})
export class CacheModule { }
