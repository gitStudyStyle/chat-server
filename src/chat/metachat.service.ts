import { Inject, Injectable, forwardRef } from "@nestjs/common";
import { ChatRepository } from "./chat.repository";
import { ChatutilService } from "src/common/util/chat.util";
import { ChatService } from "./chat.service";
import * as _ from 'lodash'
import { ConfigService } from "@nestjs/config";

@Injectable()
export class MetachatService{
    constructor(
        private readonly chatRepository:ChatRepository,
        private readonly chatutilService:ChatutilService,
        @Inject(forwardRef(()=>ChatService))
        private readonly chatService:ChatService,
        private readonly configService:ConfigService
    ){}

    async reference(params){
        const resData = {code:'OK',message:'처리가 완료 되었습니다.',data:{}}
        const channelParams = _.cloneDeep(params)
        channelParams.gb = '02'
        let roomid = "";
        const channelRes:any = await this.chatRepository.chatSkillRouting(channelParams)
        if(channelRes.code != 'OK'){
            resData.code = 'NG'
            resData.message = `채널정보 조회 오류 입니다 \r\n ${channelRes.message}`
        }else{
            const createRoomRes:any = await this.chatService.createRoom(params)
            if(createRoomRes.code != 'OK'){
                resData.code = 'NG'
                resData.message = `채팅 방 생성 실패:${createRoomRes.message}`
            }else{
                roomid = createRoomRes.data.roomid
                resData.data = {roomid}
            }
        }
        return resData
    }
    async metachatDistribute(params){
        const resData = {code:'OK',message:'처리가 완료 되었습니다.',data:{}}
        const channelParms = _.cloneDeep(params)
        channelParms.gb = '02'
        const channelRes:any = await this.chatRepository.chatSkillRouting(channelParms)
        const channelInfo = channelRes.data[0]
        if(channelRes.code != 'OK'){
            resData.code = 'CHANNEL NOT FOUND'
            resData.message = `채널 조회 실패`
            resData.data = channelRes.message
        }else{
            let workFlag = await this.chatService.holidayChk(params,channelInfo)
            if(params.customerId === '1-1Z1NMYT'){
                workFlag = true
            }
            //메타엠 테스트 용으로 계정 체크
            if(!workFlag && params.customerId !== '1-1Z1IVVV'){
                resData.code = 'OFFTIME'
                resData.message = '상담 가능요일 또는 시간이 아닙니다.'
                resData.data = channelInfo
            }else{
                if(channelInfo.errorflag ==='Y'){
                resData.code = 'SYSTEM-ERROR'
                    resData.message = '시스템장애'
                }else{
                    const distributeRes = await this.chatService.distribute(params,channelInfo)
                    if(distributeRes.code !='OK'){
                        resData.code ='DISTRIBUTE FAIL'
                        resData.message = '상담사 분배 실패'
                        resData.data = {error:distributeRes.message}
                    }
                }

            }
        }
        return resData
    }

    async getChatbot(params){
        return await this.chatRepository.getChatbot(params)
    }

    async metachatFileUpload(file,params){
        // const resData = {
        //     code:'OK',
        //     message:'처리 되었습니다.',
        //     data:{}
        // }
        // const fsParams = {
        //     targetType:params.targetType,
        //     targetId:params.roomId,
        //     userId:'02',
        //     projCd:params.projCd,
        //     id:'',
        //     delYn:'N',
        //     gb:'01'
        // }
        // const res:any = await this.fileSerivice.fileUpload(file,fsParams)
        // if(res.code != 'OK'){
        //     resData.code ='NG'
        //     resData.message = res.message
        // }else{
        //     resData.data = {id:res.data.id}
        // }
        // return resData
    }

    async sendTriggerMsg(params){
        const resData = {code:'OK',message:'처리가 완료 되었습니다.'}
        const triggerParams = {
            roomid:params.roomid,
            isoperator:true,
            type:'system',
            name:'system',
            filename:'',
            data:(params.triggerGb == 'W') ? params.wtriggerment : params.etriggerment,
            createdAt: await this.chatutilService.setDateFormat('string','yyyyMMddHHmmss')
        }
        const res:any = await this.chatRepository.setChatData(triggerParams)
        if(res.code != 'OK'){
            resData.code = 'NG'
            resData.message = res.message

        }
        return resData
    }

    async sendTemplateMent(params,channelInfo,type){
        const resData = {code:'OK',message:'처리가 완료 되었습니다.',data:{} as any}
        let chatParams = {
            roomid:params.roomid,
            isoperator:true,
            type:'system',
            name:'system',
            data :'',            
            createdAt:await this.chatutilService.setDateFormat('string','yyyyMMddHHmmss')
        }as any 
       
        if(type == 'INTRO'){
            let ment = ''
            let replaceMap = params.replaceMap
            let variableMap = channelInfo.variable 
            ment = channelInfo.introment ||'안녕하세요(멘트 미등록)'
            if(variableMap && replaceMap){
                const variableArr = replaceMap.split(',')
                for(const variable of variableArr){
                    ment += ment.replace(variable,replaceMap[variable])
                }
            }
            chatParams.data = ment
        }else if(type === 'OFFTIME' || type == 'SYSTEM-ERROR'){
            const _params = _.cloneDeep(params)
            _params.mainYn = 'N'
            _params.id = (type == 'OFFTIME') ? this.configService.get('chatbot.offtimeBlock') : this.configService.get('chatbot.systemerror')
            const getOfftimeBlock:any = await this.chatRepository.getChatbot(_params)
            const blockInfo = getOfftimeBlock.data[0]
            chatParams.type = 'GPT'
            chatParams.data = blockInfo.type
            chatParams.name = 'GPT'
            chatParams.chatbottitle = blockInfo.title
            chatParams.chatbotcontents = blockInfo.contens
            chatParams.chatbotblock = blockInfo.id
            if(type === 'OFFTIME'){
                const _info = JSON.parse(blockInfo.data)
                let offTimeData = [{title:_info[0].name,url:_info[0].text,endFlag:true}]
                chatParams.chatbotdata = JSON.stringify(offTimeData)
                chatParams.data = blockInfo.contens
                chatParams.chatbottitle = blockInfo.name
            }else{
                chatParams.chatbotdata = blockInfo.data
            }
            // ment = channelInfo.offtimement||'근무외 시간 멘트 미등록'
        }
        
        const setChatRes:any = await this.chatRepository.setChatData(chatParams)
        if(setChatRes.code != 'OK'){
            resData.code = 'NG'
            resData.message = setChatRes.message
        }else{
            const _params = _.cloneDeep(params) as any
            _params.gb = '01'
            const getChatData:any = await this.chatRepository.getChatDatas(_params)
            _params.data = getChatData.data
            resData.data = _params
        }
        return resData
    }
}