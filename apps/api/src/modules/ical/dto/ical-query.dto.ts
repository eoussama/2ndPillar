import { Language } from "@2ndpillar/core";
import { ApiPropertyOptional, IntersectionType } from "@nestjs/swagger";
import { Transform } from "class-transformer";
import { IsBoolean, IsEnum, IsInt, IsOptional, Max, Min } from "class-validator";
import { ToNumber } from "../../../core";
import { CityQueryDto } from "../../timings/dto";



export class EventsFeedQueryDto {
  @ApiPropertyOptional({
    description: "Language of the calendar.",
    enum: Language,
    enumName: "Language",
    default: Language.Arabic,
    example: Language.English,
  })
  @IsOptional()
  @IsEnum(Language)
  lang: Language = Language.Arabic;
}

export class TimingsFeedQueryDto extends IntersectionType(CityQueryDto, EventsFeedQueryDto) {
  @ApiPropertyOptional({
    description: "Number of minutes before a prayer to be reminded of it, 0 being the time of the prayer itself. There are no reminders by default.",
    minimum: 0,
    maximum: 60,
    example: 10,
  })
  @IsOptional()
  @ToNumber()
  @IsInt()
  @Min(0)
  @Max(60)
  alarm?: number;

  @ApiPropertyOptional({ description: "Whether to include the sunrise.", default: false, example: false })
  @IsOptional()
  @Transform(({ value }) => ({ true: true, false: false })[String(value)] ?? value)
  @IsBoolean()
  sunrise?: boolean = false;
}
