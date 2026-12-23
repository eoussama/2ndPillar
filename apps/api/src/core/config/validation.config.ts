import { ValidationPipe, ValidationPipeOptions } from "@nestjs/common";
import { APP_PIPE } from "@nestjs/core";

export const getValidationConfig: () => ValidationPipeOptions = () => ({
  transform: true,
  whitelist: true
});

export const validationProvider = {
  provide: APP_PIPE,
  useFactory: () => new ValidationPipe(getValidationConfig())
};
