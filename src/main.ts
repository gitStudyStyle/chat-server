import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import * as cookiparser from 'cookie-parser';
import * as bodyparser from 'body-parser';
import { ValidationPipe } from '@nestjs/common';
import { setupSwagger } from './common/util/swagger';
import { Transport } from '@nestjs/microservices/enums';
import { MicroserviceOptions } from '@nestjs/microservices';
import {
  ExpressAdapter,
  NestExpressApplication,
} from '@nestjs/platform-express';
import * as fs from 'fs';
import * as express from 'express';
import * as http from 'http';
import * as https from 'https';
async function bootstrap() {
  if (process.env.NODE_ENV === 'prod' || process.env.NODE_ENV === 'develop' || process.env.NODE_ENV === 'dev') {
    const certificatePath = process.env.PATH_CERTIFICATION
    const httpsOptions = {
      key: fs.readFileSync(`${certificatePath}/privkey.pem`),
      cert: fs.readFileSync(`${certificatePath}/cacert.pem`),
      ca: fs.readFileSync(`${certificatePath}/chained.pem`),
    };
    const server = express();
    const app = await NestFactory.create(AppModule, new ExpressAdapter(server));
    app.enableCors({
      allowedHeaders: 'Content-Type',
      methods: 'GET,PUT,POST,PATCH,DELETE,OPTIONS',
      credentials: true,
      origin: true,
    });
    setupSwagger(app);
    http.createServer(server).listen(3336);
    https.createServer(httpsOptions, server).listen(3335);
    app.use(bodyparser.json());
    app.use(bodyparser.urlencoded({ extended: true }));
    app.use(cookiparser());
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: false,
        forbidNonWhitelisted: false,
        transform: true,
      }),
    );
    await app.init();
  } else if(process.env.NODE_ENV == 'local'){
    const server = express();
    const app = await NestFactory.create(AppModule, new ExpressAdapter(server));
    app.enableCors({
      allowedHeaders: 'Content-Type',
      methods: 'GET,PUT,POST,PATCH,DELETE,OPTIONS',
      credentials: true,
      origin: true,
    });
    app.use(bodyparser.json({ limit: '50mb' }));
    app.use(bodyparser.urlencoded({ extended: true }));
    app.enableCors();
    setupSwagger(app);
    http.createServer(server).listen(3336);
    app.use(cookiparser());
    app.use(express.json());
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: false,
        forbidNonWhitelisted: false,
        transform: false,
      }),
    );
    await app.init();
  }
}
bootstrap();
