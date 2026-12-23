import { TCoordinates } from "@2ndpillar/core";
import { ApiProperty, ApiSchema } from "@nestjs/swagger";



@ApiSchema({ name: "Coordinates" })
export class CoordinatesDto implements TCoordinates {
  @ApiProperty({ description: "Latitude, in degrees.", example: 35.7672 })
  latitude: number;

  @ApiProperty({ description: "Longitude, in degrees.", example: -5.7998 })
  longitude: number;
}
