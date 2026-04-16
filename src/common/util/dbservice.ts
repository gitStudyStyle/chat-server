import { HttpException, HttpStatus, Inject } from '@nestjs/common';
import { WINSTON_MODULE_PROVIDER } from 'nest-winston';
import { Logger as WinstonLogger } from 'winston';
import { Connection } from 'typeorm';
import { HttpService } from '@nestjs/axios';
import { Conventionsservice } from './conventions.service';
import { log } from 'console';
import { LogService } from './log.service';

export class DbserviceService {
  constructor(
    @Inject(WINSTON_MODULE_PROVIDER) private readonly logger: WinstonLogger,
    private readonly connection: Connection,
    private readonly conventionService: Conventionsservice,
    private readonly logService : LogService
    // private readonly errorlogService: ErrorlogService,
  ) {}

  async excuteProcedure(query: string,params,cbq: string) {

    const qr = this.connection.createQueryRunner();
    await qr.connect();
    query = query.replace(/,'undefined'/g,',null')
    const logText = `[DbserviceService][excuteProcedure]\r\nParams:${JSON.stringify(params)}\r\nQuery:${query}`
    this.logService.write(logText,'INFO')
    return new Promise((resolve, reject) => {
      qr.query(query,params)
        .then(async (data) => {
          let resData:any={};
          let rData:any;
          if(data.length > 2){
              const arr:any = []
              for(let i = 0 ; i < data.length -2 ; i++){
                  const r = await this.conventionService.toCamel(data[i],'CM')
                  arr.push(r)
                  rData = arr
              }
          }else{
              rData = await this.conventionService.toCamel(data[0]||{},'CM')
          }
          const callbackQuery = cbq ? cbq : 'select @code,@message'
          const callbackData = await qr.query(callbackQuery)
          resData.data = rData
          for(const [key,value] of Object.entries(callbackData[0])){
              let _key = key.replace(/@/g,'')
              resData[_key] = value
          }
          qr.release();
          return resolve(resData);
        })
        .catch((err) => {
          const resData = {
            data: { code: 'NG', message: `${err}` ,data:null },
          };
          qr.release()
          return reject(resData);
        });
    });
  }
}
