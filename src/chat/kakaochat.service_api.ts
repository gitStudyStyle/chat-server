import { Inject, Injectable, forwardRef } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { ApiService } from "src/api/api.service";
import { ChatutilService } from "src/common/util/chat.util";
import { LogService } from "src/common/util/log.service";
import { ChatService } from "./chat.service";
import { ChatRepository } from "./chat.repository";

@Injectable()
export class KakaochatService{
    constructor(
        private readonly configService : ConfigService,
        private readonly apiService:ApiService,
        private readonly chatutilService:ChatutilService,
        private readonly logService:LogService,
        @Inject(forwardRef(()=>ChatService))
        private readonly chatService:ChatService,
        private readonly chatRepository:ChatRepository
    ){}

    async reference(params){
        const resData = {
            code:'success',
            message:''
        }
        const chatKey = params.chatKey
        params['chatKey'] = chatKey
        params['gb'] = '01'
        params['chattype'] = '01'
        const res = await this.chatRepository.chatSkillRouting(params)
        const flag = res['data'][0]['skill']
        params['gb'] = '02'
        const channelRes:any = await this.chatRepository.chatSkillRouting(params)
        if(channelRes.code != 'OK') {
            resData.code ='fail'
            resData.message = '채널정보 조회 실패'
        }else{
            if(channelRes.data && channelRes.data.length > 0){
                const list = channelRes['data']
                if(flag == 'Y'){
                    const routeRes = await this.useSkillRoute(params,list)
                    if(routeRes['status'] != 1){
                        resData['code'] = 'fail'
                        resData['message'] = 'skillRoute Error'
                    }
                }else{
                    const workFlag = await this.chatService.holidayChk(params,list[0])

                    if(!workFlag){
                        const templateParams = {code:'S2',endFlag:true}
                        await this.sendSystemTemplate(params,templateParams)
                    }else{
                        params.siteNm = list[0].siteNm
                        params.channelId = list[0].channelId
                        const createRoomRes:any = await this.chatService.createRoom(params)
                        if(createRoomRes.code != 'OK'){
                            resData.code = 'fail'
                            resData.message = createRoomRes.message
                        }else{
                            params.roomid = createRoomRes.data.roomid
                            const distributeRes = await this.chatService.distribute(params,list[0])
                            if(distributeRes['code'] != 'OK'){
                                resData['code'] = 'fail'
                                resData['message'] = distributeRes['message']
                            }
                        }
                    }
                }
            }else{
                resData.code='fail'
                resData.message='채널정보 조회 실패'
            }
        }

        return resData
    }


    async sendChatEnd(params){
        const sendJson ={
            userKey : params.userKey,
            senderKey : params.senderKey
        }
        const sendParmas = {
            method:'POST',
            path : '/kakao/outData',
            gateType:'KAKAO_CHAT_END',
            middleCompany:params['middleCompany']||'SPECTRA',
            sendJson
        }
        const options = await this.setKakaoOptions(sendParmas)
        return await this.apiService.sendAxios(options)
    }


    async sendSystemTemplate(params,templateParams){
        const resData = {
            code:'OK',
            message:'시스템 템플릿 전송을 성공 하였습니다.'
        }
        const sendJson = {
            userKey :params.userKey,
            senderKey : params.senderKey,
            serialNumber:(Date.now() * 100) + params.userKey,
            autoAnswer:templateParams['code']
        }
        const sendParams ={
            method:'POST',
            path:'/kakao/outData',
            gateType:'KAKAO_MSG_TX',
            middleCompany:params['middleCopany']||'SPECTRA',
            sendJson
        }
        const options = await this.setKakaoOptions(sendParams)
        const res = await this.apiService.sendAxios(options)
        if(res['status'] != 1 ){
            resData['code'] = 'NG'
            resData['message'] = '시스템 템플릿 전송에 실패 하였습니다'
        }else{
            if(templateParams['endFlag']){
                const res = await this.sendChatEnd(params)
                if(res['status'] != 1){
                    resData['code'] = 'NG'
                    resData['message'] = '종료요청 실패'
                    this.logService.write(`시스템 템플릿에 따른 종료 요청 실패 sessionId:${params.sessionId},userKey :${params.userKey}`,'ERROR')
                }
            }
        }
        return resData
    }
    async sendRefrenceMent(params,siteInfo,userNm){
        const userKey = params.userKey
        const senderKey = params.senderKey
        const mentInfo ={siteNm:siteInfo.siteNm,userNm}

        const sendJson = {
            userKey,
            senderKey,
            serialNumber :(Date.now() * 100) + userKey,
            messageType:'TX',
            message:''
        }
        const sendParams = {
            method:'POST',
            path:'/kakao/outData',
            gateType:'KAKAO_MSG_TX',
            middleCompany:params.middleCompany||'SPECTRA',
        }
        let options = {}
        if(siteInfo.useintro == 'Y'){
            let introMent = await this.chatutilService.mentReplace(siteInfo['introment'],siteInfo['variable'],mentInfo)
            sendJson['message'] = introMent
            sendParams['sendJson'] = sendJson
            options = await this.setKakaoOptions(sendParams)
            await this.apiService.sendAxios(options)
        }
        if(siteInfo.uselunchtime == 'N'){
            if(siteInfo.lunchtimestart && siteInfo.lunchtimeend){
                const flag = await this.chatutilService.checkTiem('lunchTime',siteInfo['lunchtimestart'],siteInfo['lunchtimeend'])
                if(flag){
                    const lunchment = await this.chatutilService.mentReplace(siteInfo['lunchment'],siteInfo['variable'],mentInfo)
                    sendJson.message = lunchment
                    sendParams['sendJson'] = sendJson
                    options = await this.setKakaoOptions(sendParams)
                    await this.apiService.sendAxios(options)
                }
            }
        }
        if(siteInfo['useofftime'] == 'Y'){
            const flag = await this.chatutilService.checkTiem('offTime',siteInfo['offtimestart'],siteInfo['offtimeend'])
            if(flag){
                const offTimeMent = await this.chatutilService.mentReplace(siteInfo['offtimement'],siteInfo['variable'],mentInfo)
                sendJson['message'] = offTimeMent
                sendParams['sendJson'] = sendJson
                options = await this.setKakaoOptions(sendParams)
                await this.apiService.sendAxios(options)
            }
        }
    }
    async sendBlockwordCase(params,message){
        const sendJson = {
            userKey :params.userKey,
            senderKey : params.senderKey,
            serialNumber:(Date.now() * 100) + params.userKey,
            messageType : 'TX',
            message
        }
        const sendParams = {
            method:'POST',
            path:'/kakao/outData',
            gateType:'KAKAO_MSG_TX',
            middleCompany:params['middleCompany']||'SPECTRA',
            sendJson
        }
        const options = await this.setKakaoOptions(sendParams)
        const res = await this.apiService.sendAxios(options)
        return (res['status'] == 1) ? true : false
    }
    async sendMessage(params){
        const resData ={code:'OK',message:'처리가 완료 되었습니다.'}
        const sendJson = {
            userKey :params.userKey,
            senderKey : params.chatKey,
            serialNumber:(Date.now() * 100) + params.userKey,
            messageType : params.messageType,
            message: params['message']
        }
        if(params['type'] == 'LI'){
            sendJson['links'] = params['links']
        }
        const sendParams = {
            method:'POST',
            path:'/kakao/outData',
            gateType:'KAKAO_MSG_TX',
            middleCompany:params['middleCompany']||'SPECTRA',
            sendJson
        }
        const options = await this.setKakaoOptions(sendParams)
        const res = await this.apiService.sendAxios(options)
        if(res['status'] != 1){
            resData['code'] = 'NG'
            resData['message'] = JSON.stringify(res)
        }
        return resData
    }

    async sendFile(params){
        const resData = {
            code :'OK',
            message:'처리가 완료 되었습니다.',
            data : {}
        }
        const sendJson = {
            senderKey:params['chatKey'],
            b64Image:params['b64Image'],
            userKey:params['userKey'] ,
            fileNm:params['fileNm'],
            serialNumber:(Date.now() * 100) + params['userKey'],
            file_type:params['fileType'],
            fileSize:params['fileSize']
        }
        const sendParams = {
            method:'POST',
            path:'/kakao/outData',
            gateType:'KAKAO_IMG_SNED',
            middleCompany : params['middleCompany']||'SPECTRA',
            sendJson
        }
        const options = await this.setKakaoOptions(sendParams)
        const res = await this.apiService.sendAxios(options)
        if(res['status'] == 1){
            resData['data'] = res['url']
        }else{
            resData['code'] = 'NG'
            resData['message'] = '파일 전송실패'
        }
        return resData
    }

    async setKakaoOptions(params){
        const url = `${await this.configService.get('kakaoServer.url')}:${await this.configService.get('kakaoServer.port')}`
        const path = params['path']
        const method = params['method']
        const type = params['gateType']
        const sendJson = params['sendJson']
        const data = [params.middleCompany,type,sendJson]
        const options = {
            method,
            url:`${url}${path}`,
            headers:{
                'Cache-Control': 'no-cache',
                'Content-Type': 'application/json'
            },
            data
        }
        return options
    }

    async sendTriggerMsg(params){
        const resData = {
            code:'OK',
            message:'처리가 완료 되었습니다.'
        }
        const gb = params['triggerGb']
        const mentInfo = {
            mallNm : params['channelname'],
            userNm : params['operatorname']
        }
        let message = (gb == 'W') ? params['wtriggerment'] : params['etriggerment']
        message = await this.chatutilService.mentReplace(message,params['variable'],mentInfo)
        const sendJson ={
            userKey : params['customerid'],
            senderKey : params['chatkey'],
            serialNumber :(Date.now() * 1000) + params['customerid'],
            messageType:'TX',
            message
        }
        const sendParams = {
            method:'POST',
            path:'/kakao/outData',
            gateType:'KAKAO_MSG_TX',
            middleCompany:params['middlecompany']||'SPECTRA',
            sendJson
        }
        const options = await this.setKakaoOptions(sendParams)
        const res = await this.apiService.sendAxios(options)
        if(res['status'] != 1){
            resData['code'] = 'NG'
            resData['message'] = '트리거 메시지 발송 실패'
            const logText  = `트리거 메시지 발송 실패 ROOMID : ${params['roomid']} ERROR:${JSON.stringify(res)}`
            this.logService.write(logText,'ERROR')
        }else{
            const chatParams = {
                roomId:params['roomid'],
                isoperator:false,
                name:'SYSTEM',
                type:'system',
                filename:'',
                data:message,
                createdAt: await this.chatutilService.setDateFormat('string','yyyyMMddHHmmss')
            }
            const r = await this.chatRepository.setChatData(chatParams)
            if(r['code'] != 'OK'){
                const logText  = `트리거 메시지 저장 실패 ROOMID : ${params['roomid']} ERROR:${JSON.stringify(r['message'])}`
                this.logService.write(logText,'ERROR')
            }
        }
        return resData
    }
    async useSkillRoute(params,siteList){
        const senderKey = params['senderKey']
        const userKey = params['userKey']
        let links = []
        const message = siteList[0]['skillment']
        for(const siteInfo of siteList){
            const info = {
                name : siteInfo['channelNm'],
                type:'BK',
                extra:siteInfo['channelId']
            }
            links.push(info)
        }
        const sendJson = {
            userKey,
            senderKey,
            serialNumber:(Date.now() * 100) + userKey,
            links,
            message,
            messageType : 'LI'
        }
        const kakaoParams = {
            method:'POST',
            path : '/kakao/outData',
            gateType : 'KAKAO_MSG_TX',
            middleCompany:params['middleCompany'],
            sendJson
        }
        const options = await this.setKakaoOptions(kakaoParams)
        return await this.apiService.sendAxios(options)
    }
}