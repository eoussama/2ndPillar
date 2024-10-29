import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class AppService {

  //#region Constructor

  constructor(private readonly configService: ConfigService) { }

  //#endregion

  //#region Methods

  async index(): Promise<any> {
    return {
      description: 'إِنَّ ٱلصَّلَوٰةَ كَانَتۡ عَلَى ٱلۡمُؤۡمِنِينَ كِتَٰبٗا مَّوۡقُوتٗا',
      version: this.configService.get('API_VERSION'),
      home: 'https://github.com/eoussama/2ndPillar',
      name: 'The Second Pillar',
    }
  }

  //#endregion
}