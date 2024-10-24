import { Injectable } from '@nestjs/common';
import { takbir } from '@eoussama/core';

@Injectable()
export class AppService {
  getData(): { message: string } {
    return ({ message: takbir() });
  }
}
