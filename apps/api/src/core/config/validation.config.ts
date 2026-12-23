import type { ValidationPipeOptions } from "@nestjs/common";
import { ValidationPipe } from "@nestjs/common";
import { APP_PIPE } from "@nestjs/core";



/**
 * @description
 * Gets how parameters are validated.
 *
 * @returns The options of the validation pipe.
 */
export const getValidationConfig: () => ValidationPipeOptions = () => ({
  transform: true,
  whitelist: true,
});

/**
 * @description
 * Validates the parameters of every route.
 */
export const validationProvider = {
  provide: APP_PIPE,
  useFactory: () => new ValidationPipe(getValidationConfig()),
};
