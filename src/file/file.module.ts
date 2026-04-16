import { Module } from '@nestjs/common';
import { FileService } from './file.service';
import { FileRepository } from './file.repository';
import { DbserviceService } from 'src/common/util/dbservice';
import { CommonModule } from 'src/common/common.module';
import { ApiModule } from 'src/api/api.module';
import { ChatRepository } from 'src/chat/chat.repository';
import { LogService } from 'src/common/util/log.service';
import { ChatMqttService } from 'src/chat/chat.mqtt.service';

@Module({
  imports:[CommonModule,ApiModule],
  providers: [FileService,FileRepository,DbserviceService,ChatRepository,LogService,ChatMqttService],
  exports:[FileService]
})
export class FileModule {}
