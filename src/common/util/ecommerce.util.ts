import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class EcommerceUtilService {
  constructor(private configService: ConfigService) {}
  async setCommonOptions(params, url) {
    const cafeParams = params;
    delete cafeParams['actionParams'];
    const options = {
      method: 'POST',
      url: `${this.configService.get('cafe24.URL')}${url}`,
      data: cafeParams,
    };
    return options;
  }
}
