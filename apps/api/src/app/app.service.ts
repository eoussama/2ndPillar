import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

import { TIndex } from '../core';


@Injectable()
export class AppService {

  //#region Constructor

  constructor(private readonly configService: ConfigService) { }

  //#endregion

  //#region Methodsi

  index(): TIndex {
    return {
      description: 'إِنَّ ٱلصَّلَوٰةَ كَانَتۡ عَلَى ٱلۡمُؤۡمِنِينَ كِتَٰبٗا مَّوۡقُوتٗا',
      version: this.configService.get('API_VERSION'),
      home: 'https://github.com/eoussama/2ndPillar',
      name: 'The Second Pillar',
    }
  }

  //#endregion
}