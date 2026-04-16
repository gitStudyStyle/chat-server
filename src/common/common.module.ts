import { Module } from '@nestjs/common';
import { DbserviceService } from './util/dbservice';
import { CryptoService } from './util/crypto.service';
import { HttpModule } from '@nestjs/axios';
import { EcommerceUtilService } from './util/ecommerce.util';
import { TransientService } from './util/transient.service';
import { VaildateUtil } from './util/validate.util';
import { Conventionsservice } from './util/conventions.service';
import { LogService } from './util/log.service';
import { ChatutilService } from './util/chat.util';

@Module({
  imports: [CryptoService, HttpModule],
  providers: [
    EcommerceUtilService,
    TransientService,
    VaildateUtil,
    DbserviceService,
    Conventionsservice,
    LogService,
    ChatutilService
  ],
  exports: [
    CryptoService,
    EcommerceUtilService,
    VaildateUtil,
    DbserviceService,
    Conventionsservice,
    ChatutilService
  ],
})
export class CommonModule {}
