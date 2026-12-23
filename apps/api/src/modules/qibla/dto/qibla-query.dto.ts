import { ApiPropertyOptional } from "@nestjs/swagger";
import { IsInt, IsLatitude, IsLongitude, Min, ValidateIf } from "class-validator";
import { ToNumber } from "../../../core";



export class QiblaQueryDto {
  @ApiPropertyOptional({
    description: "Identifier of the city, as listed by the cities route. Takes over the coordinates.",
    example: 14,
  })
  @ValidateIf((query: QiblaQueryDto) => query.city !== undefined)
  @ToNumber()
  @IsInt()
  @Min(1)
  city?: number;

  @ApiPropertyOptional({ description: "Latitude, in degrees. Needed without a city.", minimum: -90, maximum: 90, example: 34.0133 })
  @ValidateIf((query: QiblaQueryDto) => query.city === undefined)
  @ToNumber()
  @IsLatitude()
  lat?: number;

  @ApiPropertyOptional({ description: "Longitude, in degrees. Needed without a city.", minimum: -180, maximum: 180, example: -6.8326 })
  @ValidateIf((query: QiblaQueryDto) => query.city === undefined)
  @ToNumber()
  @IsLongitude()
  lng?: number;
}
