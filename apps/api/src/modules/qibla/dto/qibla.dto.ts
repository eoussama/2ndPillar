import { TQibla } from "@2ndpillar/core";
import { TNullable } from "@eoussama/core";
import { ApiProperty, ApiSchema } from "@nestjs/swagger";
import { CoordinatesDto } from "../../../core";
import { CityDto } from "../../timings/dto";



@ApiSchema({ name: "Qibla" })
export class QiblaDto implements TQibla {
  @ApiProperty({ description: "The city, null when coordinates were given instead.", type: CityDto, nullable: true })
  city: TNullable<CityDto>;

  @ApiProperty({ description: "The position the direction is given from.", type: CoordinatesDto })
  coordinates: CoordinatesDto;

  @ApiProperty({ description: "Direction of the Kaaba, in degrees clockwise from true north.", example: 97.21 })
  direction: number;

  @ApiProperty({ description: "Distance to the Kaaba, in kilometers.", example: 4684 })
  distance: number;
}
