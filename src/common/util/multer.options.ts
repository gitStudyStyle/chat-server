import { HttpException, HttpStatus, Inject, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { throws } from 'assert';
import { existsSync, mkdirSync } from 'fs';
import { diskStorage, memoryStorage } from 'multer';
import { extname } from 'path';
import { MimeType } from './mimetype';

// const configService = new ConfigService.proto
const cs = new ConfigService();

export const multerDiskOptions = {
  fileFilter: (request, file, callback) => {
    const configService = new ConfigService()
    const filePath = configService.get<string>('file.FILE_PATH')
    const valid = MimeType(file.mimetype);
    if (valid.flag) {
      file.mimetype = valid.type;
      callback(null, true);
    } else {
      callback(
        new HttpException(
          {
            message: 1,
            error: '지원하지 않는 이미지 형식입니다.',
          },
          HttpStatus.BAD_REQUEST,
        ),
        false,
      );
    }
  },


  storage: diskStorage({
    destination: (request, file, callback) => {
      //파일관리는 코오롱 고객사에서...

      // let uploadPath;
      // const targetType = (request.targetType) ? request.targetType : 'BOARD';
      // if (process.env.NODE_ENV == 'dev') {
      //   uploadPath = `${process.env.FILE_PATH}/${info.projCd.toUpperCase()}/${targetType}`;
      //   uploadPath = `/media/info.projCd/${targetType}`;


      //   uploadPath = `/media/HANCOM/${targetType}`;
      //   uploadPath = `/home/stylecom/media/kolon/CHAT`;
      // } else {
      //   uploadPath = `/media/${info.projCd.toUpperCase()}/${targetType}`;
      // }
      // if (!existsSync(uploadPath)) {
      //   mkdirSync(uploadPath, { recursive: true });
      // }
      // callback(null, uploadPath);
    },
    filename: (request, file, callback) => {
      // file.originalname = Buffer.from(file.originalname, 'latin1').toString(
      //   'utf8',
      // );
      callback(null, `${Date.now()}${extname(file.originalname)}`);
    },
  }),

  limits: {
    fieldNameSize: 200, // 필드명 사이즈 최대값 (기본값 100bytes)
    filedSize: 1024 * 1024, // 필드 사이즈 값 설정 (기본값 1MB)
    fields: 30, // 파일 형식이 아닌 필드의 최대 개수 (기본 값 무제한)
    fileSize: 26777216, //multipart 형식 폼에서 최대 파일 사이즈(bytes) "16MB 설정" (기본 값 무제한)
    files: 10, //multipart 형식 폼에서 파일 필드 최대 개수 (기본 값 무제한)
  },
};

export const multerDiskDestinationOutOptions = {
  fileFilter: (request, file, callback) => {
    const valid = MimeType(file.mimetype);
    if (valid.flag) {
      // 이미지 형식은 jpg, jpeg, png만 허용합니다.
      callback(null, true);
    } else {
      callback(
        new HttpException(
          {
            message: 1,
            error: '지원하지 않는 이미지 형식입니다.',
          },
          HttpStatus.BAD_REQUEST,
        ),
        false,
      );
    }
  },
  /**
   * @description Disk 저장 방식 사용
   *
   * destination 옵션을 설정 하지 않으면 운영체제 시스템 임시 파일을 저정하는 기본 디렉토리를 사용합니다.
   * filename 옵션은 폴더안에 저장되는 파일 이름을 결정합니다. (디렉토리를 생성하지 않으면 에러가 발생!! )
   */
  storage: diskStorage({
    filename: (request, file, callback) => {
      //파일 이름 설정
      callback(null, `${Date.now()}${extname(file.originalname)}`);
    },
  }),
  limits: {
    fieldNameSize: 200, // 필드명 사이즈 최대값 (기본값 100bytes)
    filedSize: 1024 * 1024, // 필드 사이즈 값 설정 (기본값 1MB)
    fields: 2, // 파일 형식이 아닌 필드의 최대 개수 (기본 값 무제한)
    fileSize: 16777216, //multipart 형식 폼에서 최대 파일 사이즈(bytes) "16MB 설정" (기본 값 무제한)
    files: 10, //multipart 형식 폼에서 파일 필드 최대 개수 (기본 값 무제한)
  },
};

export const multerMemoryOptions = {
  fileFilter: (request, file, callback) => {
    // if (file.mimetype.match(/\/(jpg|jpeg|png)$/)) {
      // 이미지 형식은 jpg, jpeg, png만 허용합니다.
      callback(null, true);
    // } else {
    //   callback(
    //     new HttpException(
    //       {
    //         message: 1,
    //         error: '지원하지 않는 이미지 형식입니다.',
    //       },
    //       HttpStatus.BAD_REQUEST,
    //     ),
    //     false,
    //   );
    // }
  },
  /**
   * @description Memory 저장 방식 사용
   */
  stroage: memoryStorage(),
  limits: {
    fieldNameSize: 200, // 필드명 사이즈 최대값 (기본값 100bytes)
    filedSize: 1024 * 1024, // 필드 사이즈 값 설정 (기본값 1MB)
    fields: 2, // 파일 형식이 아닌 필드의 최대 개수 (기본 값 무제한)
    fileSize: 16777216, //multipart 형식 폼에서 최대 파일 사이즈(bytes) "16MB 설정" (기본 값 무제한)
    files: 30, //multipart 형식 폼에서 파일 필드 최대 개수 (기본 값 무제한)
  },
};
