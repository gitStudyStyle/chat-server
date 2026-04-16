import {
  CallHandler,
  ExecutionContext,
  Inject,
  Injectable,
  NestInterceptor,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { tap } from 'rxjs/operators';
import { LogService } from '../util/log.service';
import * as _ from 'lodash'

@Injectable()
export class ActionLogInterceptor implements NestInterceptor {
  excludePath = [
    '/api/v1/notice/save',
    '/api/v1/project/save',
    '/api/v1/trans/save',
    '/api/v1/campaign/save'
  ];

  constructor(private readonly logService: LogService) {}
  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {

    const request = context.switchToHttp().getRequest();
    const { method, url, body, query } = request;
    const cl = context.getClass().name;
    const hd = context.getHandler().name;
    let logParams = {};
    if (method == 'GET') {
      let _query:any = {}
      logParams = _.cloneDeep(query);
      logParams['param'] = JSON.stringify(logParams);
    } else {
      const _body = _.cloneDeep(body)
      if (_body['info'] && typeof _body['info'] == 'string') {
        const info = JSON.parse(_body['info']);
        const actionParms = info['actionParams'];
        actionParms['param'] = JSON.stringify(info);
        logParams = actionParms;
      } else {
        if (_body['actionParams']) {
          const actionParams = _body['actionParams'];
          const tmpParams = _body;
          actionParams['param'] = JSON.stringify(tmpParams);
          logParams = actionParams;
        }
      }
    }
    if (logParams) {
      const preLogText = `[Request][${url}][${cl}][${hd}]params:${JSON.stringify(logParams)}, start time =>${new Date()}`;
      this.logService.write(preLogText,'INFO');
    }
    return next.handle().pipe(
      tap(data => this.logService.write(`[Response][${url}][${cl}][${hd}]=>${JSON.stringify(data)}`,'INFO') )
      // tap(() =>
        // this.logService.write({
        //   preLogText: `[Response][${url}][${cl}][${hd}]param:${JSON.stringify(
        //     logParams,
        //   )}, complete time =>${new Date()}`,
        // }),
      // ),
    );
  }
}
