import { Bind, Body, Controller, Post ,UploadedFile,UploadedFiles, UseInterceptors } from '@nestjs/common';
import { ChatService } from './chat.service';
import { Public } from 'src/skip-auth.decorator';
import { ApiOperation, ApiTags, ApiConsumes} from '@nestjs/swagger';
import { FileInterceptor, FilesInterceptor } from '@nestjs/platform-express';
import { multerDiskOptions, multerMemoryOptions } from 'src/common/util/multer.options';
import { FileService } from 'src/file/file.service';
import { CheckSessionDto, GetChatDataDto, GetChatHistoryDto } from './chat.dto';
import { threadId } from 'worker_threads';
import { Params } from 'nest-mqtt';

@Controller('/api/v1/chat')
@ApiTags('채팅 API')
export class ChatController {
    constructor(
        private readonly chatService:ChatService,
        private readonly fileService:FileService

    ){}

    /**
     * 고객차단 omni -> botcontroller -> server
     */
    @Post('/block')
    @ApiOperation({summary:'차단  메시지를 전송',description:`고객에게 차단메시지를 전송한다`} )
    async block(@Body() params:any){
        return this.chatService.block(params)
    }

    /**
     * 고객차단 해제
     * @param params 
     * @returns 
     */
    @Post('/unblock')
    @ApiOperation({summary:'차단해제',description:`차단해제를 한다`} )
    async unblock(@Body() params:any){
        return this.chatService.unblock(params)
    }

     /**
   * MetaCHAT 에서 파일 업로드 후 파일ID 기준으로 DATA 저장 API(Botcontroller -> Server 코오롱)
   * @param params 
   * @returns 
   */
    @Post('/setFileData')
    @ApiOperation({summary:'파일전송 후 메시지 저장',description:`파일전송`})
    async setFileData(@Body() params){
      return this.chatService.sendMessage(params)
    }

    /**
     * 고객 파일 업로드(코오롱)
     * @param file 
     * @param params 
     * @returns 
     */
    @Post('/uploadUser')
    @ApiOperation({summary: 'MetaCHAT파일업로드(고객)',description: '메타챗 파일 업로드를 한다',})
    @Public()
    @Bind(UploadedFile())
    // @UseInterceptors(FilesInterceptor('file', null, multerDiskOptions))
    @UseInterceptors(FileInterceptor('file',multerMemoryOptions))
    async metachatFileUploadUser(file,@Body() params:any){
      return this.fileService.metachatFileUpload(file,params);
    }

    /**
     * 파일 삭제
     * @param params 
     * @returns 
   */ 
    @Post('/delete')
    @ApiOperation({summary: 'MetaCHAT파일업로드(A_CHATTING_007)',description: '메타챗 파일 업로드를 한다',})
    async metachatFileDelete(@Body() params:any){
      return this.fileService.metachatFileDelete(params)
    }

    /**
     * 고객 복호화*(코오롱)
     * @param params 
     * @returns 
     */
    @Post('/customerDecrypt')
    @ApiOperation({summary:``})
    async metachatDecrypt(@Body() params:any){
      return this.chatService.metachatDecrypt(params)
    }

    /**
   * 채팅이력 조회 API
   * @param params 
   * @returns 
   */
    @Post('/getChatHistory')
    @ApiOperation({summary: '채팅방이력조회',description: '채팅방이력조회'})
    async getChatHistory(@Body() params:GetChatHistoryDto){
      return this.chatService.getChatHistory(params)
    }

    /**
   * LLM 에서 채팅 리스트가지고 가는 API(플랫폼실 김명국 대리 요청)
   * @param params 
   * @returns 
   */
    @Post('/getChatData')
    @ApiOperation({summary: '채팅이력조회',description: '채팅이력조회'})
    async getChatData(@Body() params:GetChatDataDto){
      return this.chatService.getChatListApi(params)
    }
    /**
   * 배송 조회(코오롱)
   * @param params 
   * @returns 
   */
    @Post('/getDeliveryInfo')
    @ApiOperation({summary: '배송정보 조회',description: '배송정보 조회'})
    async getDeliveryInfo(@Body() params:any){
      return this.chatService.delivery(params)
    }

    /**
   * 앱 세션 체크(코오롱 기준)
   * @param params 
   * @returns 
   */
    @Post('/checkSession')
    @ApiOperation({summary:'세션 유효성체크',description:`세션 유효성 체크를 한다`})
    async checkSession(@Body() params:CheckSessionDto){
      return this.chatService.checkSession(params)
    }

    /**
     * 미사용
     * @param params 
     * @returns 
     */
    @Post('/reference')
    @ApiOperation({summary:'세션연결',description:'세션을 연결한다'})
    async reference(@Body() params:any){
      return this.chatService.reference(params)
    }

    /**
     * 상담사 연결전 고객,GPT 메시지 전송
     * @param params 
     * @returns 
     */
    @Post('/sendMessage')
    @ApiOperation({summary:'메시지 전송',description:`메시지 전송을 한다`})
    async sendMessage(@Body() params:any){
      return this.chatService.sendMessage(params)
    }

    /**
     * 개인정보 수집여부(미사용)
     * @param params 
     * @returns 
     */
    @Post('/checkConscent')
    @ApiOperation({summary:'개인정보수집동의여부체크',description:`개인정보수집동의여부체크를 한다`})
    async checkConscent(@Body() params:any){
      return this.chatService.checkConscent(params)
    }

    /**
     * 상담사 연결(미사용 -> F/E 에서 MQTT 로 처리)
     * @param params 
     * @returns 
     */
    @Post('/operatorCall')
    @ApiOperation({summary:'상담사 연결',description:`상담사 연결을 한다`})
    async operatorCall(@Body() params:any){
      return this.chatService.operatorCall(params)
    }

    /**
     * 출처관리 저장
     * @param params 
     * @returns 
     */
    @Post('/setSource')
    @ApiOperation({summary:'GPT 출처등록',description:`GPT 출처를 등록한다`})
    async setSource(@Body() params:any){
      return this.chatService.setSource(params)
    }

    /**
     * 카카오 파일 업로드
     * @param file 
     * @param Params 
     * @returns 
     */
    @Post('/kakaoFileUpload')
    @ApiOperation({summary:`카카오 채팅상담 파일전송`,description:`카카오 채팅상담 파일전송을 한다`})
    @UseInterceptors(FilesInterceptor('file'))
    @ApiConsumes('multipart/form-data')
    async kakaoFileUpload(@UploadedFiles() file, @Body() Params){
      return this.chatService.kakaoFileUpload(file,Params)
    }

    /**
     * 개인정보 처리 저장 
     * @param params 
     * @returns 
     */
    @Post('/setPolicy')
    @ApiOperation({summary:'개인정보처리방침',description:`개인정보처리방침 동의를 저장한다`})
    async setPolicy(@Body() params:any){
      return this.chatService.setPolicy(params)
    } 

    /**
     * SNS(라인) 세션 연결
     * @param params 
     * @returns 
     */
    @Post('/snsReference')
    @ApiOperation({summary:'SNS세션 연결',description:`세션 연결을 한다`})
    async snsReference(@Body() params:any){
      return this.chatService.snsReference(params)
    }

}
