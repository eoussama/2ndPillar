import type { TNullable } from "@eoussama/core";
import { ApiProperty, ApiSchema } from "@nestjs/swagger";



@ApiSchema({ name: "HabousHealth" })
export class HabousHealthDto {
  @ApiProperty({
    description: "When data was last loaded, null when none was so far.",
    type: String,
    nullable: true,
    example: "2026-12-23T10:30:00.000Z",
  })
  loadedAt: TNullable<string>;

  @ApiProperty({
    description: "Whether something of the Ministry of Habous could not be loaded last time, what is served being possibly out of date.",
    example: false,
  })
  stale: boolean;
}

@ApiSchema({ name: "Health" })
export class HealthDto {
  @ApiProperty({ description: "Whether everything the API relies on works.", enum: ["ok", "degraded"], example: "ok" })
  status: "ok" | "degraded";

  @ApiProperty({ description: "Release of the API.", example: "0.1.0" })
  release: string;

  @ApiProperty({ description: "Whether Redis is reachable.", example: true })
  redis: boolean;

  @ApiProperty({ description: "Whether months are being kept for good.", example: true })
  history: boolean;

  @ApiProperty({ description: "State of the data of the Ministry of Habous.", type: HabousHealthDto })
  habous: HabousHealthDto;
}
