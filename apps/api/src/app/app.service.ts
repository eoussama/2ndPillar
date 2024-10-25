import { Injectable } from '@nestjs/common';
import { test } from '@eoussama/core';

@Injectable()
export class AppService {
  getData(): { message: string } {
    return ({ message: test() });
  }
}
