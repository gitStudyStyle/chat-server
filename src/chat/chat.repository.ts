import { Injectable } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { ChatutilService } from "src/common/util/chat.util";
import { DbserviceService } from "src/common/util/dbservice";
import { LogService } from "src/common/util/log.service";
import * as xss from 'xss';
@Injectable()
export class ChatRepository{    
    constructor(
        private readonly dbService:DbserviceService,
        private readonly configService:ConfigService,
        private readonly logService:LogService,
        private readonly chatUtilService:ChatutilService
    ){}
    /**
     * 채팅 룸 조회
     * @param params 
     * @returns 
     */
    async getChatRoom(params){
        const query = `CALL spn_chat_room_s_v01(
            ?
            ,?
            ,?
            ,?
            ,?
            ,?
            ,?
            ,?
            ,@totalElements
            ,@code
            ,@message
        )`
        const queryParams = [params.projCd,params.userkey,params.sessionId,params.roomid,params.chatkey,params.operatorid,params.alive,params.actUserId]
        try{
            return await this.excuteProcedure(query,queryParams)
        }catch(err){
            const logText = `[ChatRepository][getChatRoom][ERROR]=>${JSON.stringify(err)}`
            this.logService.write(logText,'ERROR')
        }
    }

    /**
     * 채팅방 상태조회
     * @param params 
     * @returns 
     */
    async checkRoom(params){
        const query = `CALL spn_chat_room_check_s_v01(
            ?
           ,?
           ,?
           ,@code
           ,@message
        )`
        const queryParams = [params.projCd,params.userkey,params.roomid]
        try{
            return await this.excuteProcedure(query,queryParams)
        }catch(error){
            const logText = `[ChatRepository][checkRoom][ERROR]=>${JSON.stringify(error)}`
            this.logService.write(logText,'ERROR')
        }
    }

    /**
     * 대기 상담사,채널별 라우팅 정보
     * @param params 
     * @returns 
     */
    async chatSkillRouting(params){
        const query = `CALL spn_chat_skill_routing_s_v01(
            ?
            ,?
            ,?
            ,?
            ,?
            ,@code
            ,@message
        )`
        const queryParams = [params.gb,params.projCd,params.channelid,params.chattype,params.chatkey]
        try{
            return await this.excuteProcedure(query,queryParams)
        }catch(err){
            const logText = `[ChatRepository][chatSkillRouting][ERROR]=>${JSON.stringify(err)}`
            this.logService.write(logText,'ERROR')
        }
    }

     /**
     * 채팅데이터 조회
     * @param params 
     * @returns 
     */
    async getChatDatas(params){
        const query = `CALL spn_chat_s_v01(
            ?
            ,?
            ,?
            ,?
            ,?
            ,?
            ,?
            ,?
            ,?
            ,@code
            ,@message
        )`
        const queryParams = [params.gb,params.projCd,params.mallId,params.channelid,params.roomid,params.chatid,params.hisSeq,params.chattype,params.actUserid]
        try{
            return await this.excuteProcedure(query,queryParams)
        }catch(err){
            const logText = `[ChatRepository][chatSkillRouting][ERROR]=>${JSON.stringify(err)}`
            this.logService.write(logText,'ERROR')
        }
    }

    /**
     * 채팅방 업데이트
     * @param params 
     * @returns 
     */
    async setRoomInfo(params){
        let query = `CALL spn_chat_room_u_v03(
             ?
            ,?
            ,?
            ,?
            ,?
            ,?
            ,?
            ,?
            ,?
            ,?
            ,?
            ,?
            ,?
            ,?
            ,?
            ,?
            ,?
            ,?
            ,?
            ,?
            ,?
            ,?
            ,?
            ,?
            ,?
            ,?
            ,?
            ,?
            ,?
            ,?
            ,?
            ,?
            ,?
            ,?
            ,?
            ,?
            ,?
            ,?
            ,?
            ,?
            ,?
            ,?
            ,?
            ,?
            ,?
            ,?
            ,@code
            ,@message
        )`
        const queryParams = [
                                params.id,params.sessionId,params.projCd,params.customerid,
                                params.customername,params.operatorid,params.operatorname,params.supporterid,params.supportername,params.team,params.chats,
                                params.chatcount,params.chatstarttime,params.chatendtime,params.waitingtime,params.chattime,params.afterprocesstime,params.memo,
                                params.alive,params.complete,params.disconnect,params.waiting,params.operatorcallyn,params.operatorcalltime,params.endcause,
                                params.originoperatorid,params.originoperatorname,params.transfercause,params.transfertime,params.stTriggerMsg,params.edTriggerMsg,
                                params.lastchatuser,params.lastchattime,params.channelname,params.chattype,params.chatkey,params.channelid,params.chattag,
                                params.chatbotyn,params.agree,params.mobile,params.fixYn,params.flag,params.custId,params.chatGb,params.actUserId
                            ]
        try{
            return await this.excuteProcedure(query,queryParams)
        }catch(err){
            const logText = `[ChatRepository][setRoomInfo][ERROR]=>${JSON.stringify(err)}`
            this.logService.write(logText,'ERROR')
        }
    }

    /**
     * 휴일 조회
     * @param params 
     * @returns 
     */
    async getHolidays(params){
        const query = `CALL spn_holiday_s_v01(
            ?
            ,?
            ,?            
            ,?
            ,@code
            ,@message
        )`
        const queryParams = [params.projCd,params.mallId,params.channelid,params.actUserId]
        try{
            return await this.excuteProcedure(query,queryParams)
        }catch(err){
            const logText = `[ChatRepository][getHolidays][ERROR]=>${JSON.stringify(err)}`
            this.logService.write(logText,'ERROR')
        }
    }
    /**
     * 채널정보 ,종료 대상룸조회등 
     * @param params 
     * @returns 
     */
    async getChatChuriData(params){
        const query = `CALL spn_chat_churi_s_v02(
            ?
            ,?
            ,?
            ,?
            ,?
            ,?
            ,?
            ,?
            ,?
            ,@code
            ,@message
        )`
        const queryParams = [params.gb,params.projCd,params.channelid,params.chatkey,params.userkey,params.userId,params.roomid,params.chatGb,params.actUserId]
        try{
            return await this.excuteProcedure(query,queryParams)
        }catch(err){
            const logText = `[ChatRepository][getChatChuriData][ERROR]=>${JSON.stringify(err)}`
            this.logService.write(logText,'ERROR')
        }
    }

    /**
     * 대기룸 업데이트 처리
     * @param params 
     * @returns 
     */
    async setWaitRommInfo(params){
        let query = `CALL spn_chat_waitroom_u_v01(
            ?
            ,?
            ,?
            ,?
            ,?
            ,?
            ,?
            ,?
            ,?
            ,@code
            ,@message
        )`
        const queryParams = [params.gb,params.id,params.projCd,params.userkey,params.chattype,params.chatkey,params.channelid,params.chattag,params.actUserId]
        try{
            return await this.excuteProcedure(query,queryParams)
        }catch(err){
            const logText = `[ChatRepository][setWaitRommInfo][ERROR]=>${JSON.stringify(err)}`
            this.logService.write(logText,'ERROR')
        }

    }

    /**
     * 채팅데이터 저장
     * @param params 
     * @returns 
     */
    async setChatData(params){
        let chat = (params.data && params.data !== '') ? params.data.toString().replaceAll('<br>',"\r\n") : params.data.toString()
        chat = xss.filterXSS(chat)
        let query = `CALL spn_chat_u_v03(
            ?
            ,?
            ,?
            ,?
            ,?
            ,?
            ,?
            ,?
            ,?
            ,?
            ,?
            ,?
            ,?
            ,?
            ,?
            ,?
            ,?            
            ,@id
            ,@code
            ,@message
        )`
        const queryParams = [
                                
                                params.id,params.pid,params.roomid,params.isoperator,params.name,params.type,params.filename,chat,params.createdAt,
                                params.chatbottitle,params.chatbotcontents,params.chatbotdata,params.chatbotblock,params.chatbotapidata,params.intent,params.likeYn,params.actUserid
                            ]
        try{            
            return await this.excuteProcedure(query,queryParams)
        }catch(err){
            const logText = `[ChatRepository][setChatData][ERROR]=>${JSON.stringify(err)}`
            this.logService.write(logText,'ERROR')
        }
    }

    /**
     * 채팅룸 자동종료 지연/활성화 처리
     * @param params 
     * @returns 
     */
    async setChatDelay(params){
        const query = `CALL spn_chat_delay_u_v01(
            ?
            ,?
            ,?
            ,@code
            ,@message
        )`
        const queryParams = [params.roomid,params.flag,params.actUserId]
        try{
            return await this.excuteProcedure(query,queryParams)
        }catch(err){
            const logText = `[ChatRepository][setChatDelay][ERROR]=>${JSON.stringify(err)}`
            this.logService.write(logText,'ERROR')
        }

    }
    /**
     * 시나리오봇 이력 저장(미사용)
     * @param params 
     * @returns 
     */
    async setChatbotLogs(params){
        const query = `CALL spn_chatbotlog_u_v01(
            ?
            ,?
            ,?
            ,?
            ,?
            ,?
            ,?
            ,?
            ,?
            ,?
            ,?
            ,?
            ,?
            ,?
            ,@code
            ,@message
        )`
        const queryParams = [
                                params.projCd,params.mallId,'',params.roomid,params.target,params.type,params.blockid,params.blockname,params.buttonid,
                                params.buttonname,params.customerid,params.customername,params.chattype,params.actUserId
                            ]
        try{
            return await this.excuteProcedure(query,queryParams)
        }catch(err){
            const logText = `[ChatRepository][setChatbotLogs][ERROR]=>${JSON.stringify(err)}`
            this.logService.write(logText,'ERROR')
        }
    }

    /**
     * 금지어 조회
     * @param params 
     * @returns 
     */
    async getChatblockList(params) {
        const query = `CALL spn_chat_block_list_s_v01(
                ?
                ,?
                ,?
                ,?
                ,?
                ,?
                ,@totalElements
                ,@code
                ,@message
            )`;
        const queryParams = [params.gb,params.projCd,params.word,params.sDate,params.eDate,params.actUserId]
        try {
          return await this.excuteProcedure(query,queryParams)
        } catch (err) {
            const logText = `[ChatRepository][setChatbotLogs][ERROR]=>${JSON.stringify(err)}`
            this.logService.write(logText,'ERROR')
        }
      }

      /**
       * 시나리오 봇 이력 조회(미사용)
       * @param params 
       * @returns 
       */
      async getChatbot(params){
        const query = `CALL spn_chatbot_s_v01(
            ?
            ,?
            ,?
            ,?
            ,?
            ,@code
            ,@message
        )`
        const queryParams = [params.projCd,params.channelid,params.mainYn,params.id,'']
        try{
            return await this.excuteProcedure(query,queryParams)
        }catch(err){
            const logText = `[ChatRepository][getChatbot][ERROR]=>${JSON.stringify(err)}`
            this.logService.write(logText,'ERROR')
        }
      }
      /**
       * 채팅 자동종료 지연 및 활성화
       * @param params 
       * @returns 
       */
        async chatEndDelay(params){
        const query = `CALL spn_chat_delay_u_v01(
             ?
            ,?
            ,?
            ,@code
            ,@message
        )`
        const queryParams = [params.roomid,params.flagYn,params.userId]
        try{
            return await this.excuteProcedure(query,queryParams)
        }catch(err){
            const logText = `[ChatRepository][chatEndDelay][ERROR]=>${JSON.stringify(err)}`
            this.logService.write(logText,'ERROR')
        }
    }

    /**
     * 채팅상담 지원 처리
     * @param params 
     * @returns 
     */
    async chatAdmReq(params){
        const query = `CALL spn_admin_req_u_v01(
             ?
            ,?
            ,?
            ,?
            ,?
            ,?
            ,?
            ,?
            ,?
            ,@code
            ,@message
        )`
        const queryParams = [params.id,params.targetid,params.type,params.reqtype,params.cause,params.adminid,params.requserid,params.procyn,params.userId]
        try{
            return await this.excuteProcedure(query,queryParams)
        }catch(err){
            const logText = `[ChatRepository][chatEndDelay][ERROR]=>${JSON.stringify(err)}`
            this.logService.write(logText,'ERROR')
        }
    }

    /**
     * 채팅 내용 마스킹 처리
     * @param params 
     * @returns 
     */
    async chatMsgBlock(params){
        const query = `CALL spn_chat_msg_block_u_v01(
             ?
            ,?
            ,?
            ,?
            ,?
            ,?
            ,?
            ,@id
            ,@code
            ,@message
        )`
        const queryParams = [params.id,params.roomid,params.chatid,params.stidx,params.edidx,params.dispyn,params.userId]
        try{
            return await this.excuteProcedure(query,queryParams)
        }catch(err){
            const logText = `[ChatRepository][chatMsgBlock][ERROR]=>${JSON.stringify(err)}`
            this.logService.write(logText,'ERROR')
        }
    }

    /**
     * 설문정보 조회
     * @param params 
     * @returns 
     */
    async getSurveyInfo(params){
        const query = `CALL spn_campaign_script_s_v01(
            ?
            ,?
            ,?
            ,?
            ,?
            ,?
            ,?
            ,?
            ,?
            ,?
            ,?
            ,?
            ,?
            ,?
            ,?
            ,?
            ,?
            ,?
            ,@pageNo
            ,@pageRow
            ,@totalRows
            ,@totalPage
            ,@code
            ,@message
        )`

        const queryParams = [
            params.gb,'ko',params.projCd,params.sdate,params.edate,params.scriptNm,params.scriptGb,params.useYn,params.scriptNo,params.campaignCd,
            params.campaignGb,params.custId,params.qNo,params.sort,params.userCd,params.progPh,params.pageNo,params.pageRow
        ]
        
        try{
            return await this.excuteProcedure(query,queryParams)
        }catch(error){
            const logText = `[ChatRepository][getSurveyInfo][ERROR]=>${JSON.stringify(error)}`
            this.logService.write(logText,'ERROR')
        }


    }
    /**
     * 설문 정보 저장
     * @param params 
     * @returns 
     */
    async setSurveyInfo(params){
        const query = `CALL spn_campaign_survey_u_v01(
            ?
            ,?
            ,?
            ,?
            ,?
            ,?
            ,?
            ,?
            ,?
            ,?
            ,@code
            ,@message
        )`
        const queryParams = [params.projCd,params.seq,params.camapignCd,params.scriptNo,params.mid,params.qNo,params.aNo,params.aText,params.customerId,'']
        try{
            return await this.excuteProcedure(query,queryParams)
        }catch(error){
            const logText = `[ChatRepository][setSurveyInfo][ERROR]=>${JSON.stringify(error)}`
            this.logService.write(logText,'ERROR')
        }
    }
    /**
     * 차단 사용자 조회
     * @param params 
     * @returns 
     */
    async checkBlockUser(params){
        const query = `CALL spn_cust_mgmt_s_v02(
            ?
            ,?
            ,?
            ,?
            ,?
            ,?
            ,?
            ,?
            ,?
            ,?
            ,?
            ,?
            ,?
            ,?
            ,?
            ,?
            ,?
            ,?
            ,?
            ,@pageNo
            ,@pageRow
            ,@totalRows
            ,@totalPage
            ,@code
            ,@message
        )`

        const queryParams= [
            'ko',params.projCd,params.mallId,params.from,params.to,params.custMgmt,params.custMgmtDetail,params.name,params.phone,params.etcPhone,
            params.custId,params.customerId,params.ukey,params.cancelYn,params.blockYn,params.userCd,params.progPh,0,10
        ]
        try{
            return await this.excuteProcedure(query,queryParams)
        }catch(error){
            const logText = `[ChatRepository][checkBlockUser][ERROR]=>${JSON.stringify(error)}`
            this.logService.write(logText,'ERROR')
        }
    }
    /**
     * 채팅 이력조회
     * @param params 
     * @returns 
     */
    async getChatHistory(params){
        const query = `CALL spn_chat_his_s_v01(
            ?
            ,?
            ,?
            ,?
            ,?
            ,?
            ,@code
            ,@message
        )`
        const queryParams = [params.projCd,params.siteCd,params.startDate,params.endDate,params.customerId,params.roomid]
        
        try{
            return await this.excuteProcedure(query,queryParams)
        }catch(error){
            const logText = `[ChatRepository][checkBlockUser][ERROR]=>${JSON.stringify(error)}`
            this.logService.write(logText,'ERROR')
        }

    }
    /**
     * 채팅 읽음 처리
     * @param params 
     * @returns 
     */
    async setChatChuriData(params){
        const query = `CALL spn_chat_churi_u_v01(
            ?
            ,?
            ,?
            ,?
            ,@code
            ,@message
        )`
        const queryParams = [params.gb,params.roomid,params.flagYn,params.userId]
        try{
            return await this.excuteProcedure(query,queryParams)
        }catch(error){
            const logText = `[ChatRepository][setChatChuriData][ERROR]=>${JSON.stringify(error)}`
            this.logService.write(logText,'ERROR')
        }
    }

    /**
     * 출처관리 저장
     * @param params 
     * @returns 
     */
    async setSource(params){
        const query = `CALL spn_chatbot_source_u_v02(
            ?
            ,?
            ,?
            ,?
            ,?
            ,?
            ,?
            ,@id
            ,@code
            ,@message
        )`

        const queryParams = [params.id,params.pid,params.roomid,params.fileid,params.filenm,params.page,params.content]
        try{
            return await this.excuteProcedure(query,queryParams)
        }catch(error){
            const logText = `[ChatRepository][setSource][ERROR]=>${JSON.stringify(error)}`
            this.logService.write(logText,'ERROR')
        }
    }  

    /**
     * 개인정보 이력저장
     * @param params 
     * @returns 
     */
    async setPolicy(params){
        const query = `CALL spn_chat_mall_customer_u_v01(
            ?
            ,?
            ,?
            ,?
            ,?
            ,@code
            ,@message
        )`
        const queryParams = [params.siteCode,params.name,params.phone,params.email,params.flag]
        try{
            return await this.excuteProcedure(query,queryParams)
        }catch(error){
            const logText = `[ChatRepository][setPolicy][ERROR]=>${JSON.stringify(error)}`
            this.logService.write(logText,'ERROR')
        }

    }

    /**
     * 고객 정보 조회
     * @param params 
     * @returns 
     */
    async getCustomerInfo(params){
        const query = `CALL spn_cust_s_v01(
            ?
            ,?
            ,?
            ,?
            ,?
            ,?
            ,?
            ,?
            ,?
            ,?
            ,?
            ,?
            ,?
            ,@code
            ,@message
        )`
        const queryParams = ['KO',params.projCd,params.mallId,params.phone,params.email,params.name,params.birth,params.customerId,params.adminId,params.ukey,params.custId,params.userCd,params.progPh]
        try{
            return await this.excuteProcedure(query,queryParams)
        }catch(error){
            const logText = `[ChatRepository][getCustomerInfo][ERROR]=>${JSON.stringify(error)}`
            this.logService.write(logText,'ERROR')
        }
        
    }

    /**
     * 프로시서 수행 공통 함수 
     * @param query 
     * @param queryParams 
     * @returns 
     */
    async excuteProcedure(query,queryParams) {
        const cbq = await this.chatUtilService.makeCallbackQuery(query);
        return await this.dbService.excuteProcedure(query,queryParams,cbq);
    }
}
