import { toQibla } from "@2ndpillar/core";
import { Controller, Get, HttpStatus, Query } from "@nestjs/common";
import { ApiOperation, ApiTags } from "@nestjs/swagger";
import { ApiFailure, ApiResult, CacheFor } from "../../core";
import { QiblaDto, QiblaQueryDto } from "./dto";
import { QiblaService } from "./qibla.service";



@ApiTags("Qibla")
@Controller("qibla")
export class QiblaController {
  // #region Constructor

  constructor(private readonly qiblaService: QiblaService) { }

  // #endregion

  // #region Routes

  @Get()
  @CacheFor(86_400)
  @ApiOperation({
    summary: "Get the Qibla",
    description: "Gets the direction of the Kaaba from a city or from any position on Earth.",
  })
  @ApiResult(QiblaDto)
  @ApiFailure(HttpStatus.BAD_REQUEST, HttpStatus.NOT_FOUND, HttpStatus.BAD_GATEWAY)
  async index(@Query() { city, lat, lng }: QiblaQueryDto) {
    return city === undefined
      ? toQibla({ latitude: Number(lat), longitude: Number(lng) })
      : this.qiblaService.getFromCity(city);
  }

  // #endregion
}
