import { Controller, Get, Param, Put, UseGuards } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { AuthService } from './auth.service';
import { CreateApiKeyDto } from './strategy/dto/auth.create.apikey.dto';

@Controller('auth')
// @ApiTags('Auth')
export class AuthController {
    constructor(
        private readonly authService : AuthService
    ){}

    // @ApiOperation({summary:"ApiKey생성 API",description:"신규프로젝트코드 ApiKey발급(apiKey.config.json에 Append"})
    // @ApiCreatedResponse({description:"프로젝트코드+yyyymmdd(SHA512)",type:CreateApiKeyDto})
    @Put('/:projCd')
    async createApiKey(@Param('projCd') projCd:string){
        return this.authService.createApiKey(projCd)
    }

    @Get('/test')
    @UseGuards(AuthGuard('api-key'))
    async test(){
    }

}
