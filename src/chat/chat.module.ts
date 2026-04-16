import { Module } from '@nestjs/common';
import { ChatController } from './chat.controller';
import { ChatService } from './chat.service';
import { ChatRepository } from './chat.repository';
import { ChatMqttService } from './chat.mqtt.service';
import { KakaochatService } from './kakaochat.service';
import { MetachatService } from './metachat.service';
import { ChatutilService } from 'src/common/util/chat.util';
import { LogService } from 'src/common/util/log.service';
import { CommonModule } from 'src/common/common.module';
import { ApiService } from 'src/api/api.service';
import { ApiModule } from 'src/api/api.module';
import { CryptoService } from 'src/common/util/crypto.service';
import { FileService } from 'src/file/file.service';
import { FileModule } from 'src/file/file.module';
import { RedisModule } from 'src/redis/redis.module';
import { ChatScenarioService } from './chatscenario.service';

@Module({
  imports:[CommonModule,ApiModule,FileModule,RedisModule],
  controllers: [ChatController],
  providers: [ChatService,ChatRepository,ChatMqttService,KakaochatService,MetachatService,ChatutilService,LogService,CryptoService,ChatScenarioService],
  exports:[ChatService,ChatRepository,ChatScenarioService]
})
export class ChatModule {}
