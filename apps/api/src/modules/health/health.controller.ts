import { Controller, Get, VERSION_NEUTRAL } from "@nestjs/common";
import { ApiOkResponse, ApiOperation, ApiTags } from "@nestjs/swagger";
import { SkipThrottle } from "@nestjs/throttler";
import { CacheFor, HEALTH_PATH, Raw, settings } from "../../core";
import { CacheService } from "../cache";
import { HabousService } from "../habous";
import { HistoryService } from "../history";
import { HealthDto } from "./dto";



@ApiTags("General")
@Controller({ path: HEALTH_PATH, version: VERSION_NEUTRAL })
export class HealthController {
  // #region Constructor

  constructor(
    private readonly cacheService: CacheService,
    private readonly habousService: HabousService,
    private readonly historyService: HistoryService,
  ) { }

  // #endregion

  // #region Routes

  @Get()
  @Raw()
  @CacheFor(0)
  @SkipThrottle({ default: true, burst: true })
  @ApiOperation({
    summary: "Check the health of the API",
    description: "Always answers with 200 as long as the API runs: it keeps serving what it has without Redis or the Ministry of Habous, and restarting it would not bring them back. Monitor `status` to be alerted.",
  })
  @ApiOkResponse({ description: "The state of the API.", type: HealthDto })
  async index(): Promise<HealthDto> {
    const redis = await this.cacheService.isUp();
    const history = this.historyService.isUp();
    const { loadedAt, stale } = this.habousService.getStatus();

    return {
      status: redis && history && !stale ? "ok" : "degraded",
      release: settings.release,
      redis,
      history,
      habous: { loadedAt: loadedAt === null ? null : new Date(loadedAt).toISOString(), stale },
    };
  }

  // #endregion
}
