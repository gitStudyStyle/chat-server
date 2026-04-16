import { Body, Injectable } from '@nestjs/common';
import { ChatRepository } from './chat.repository';
import { Params, Payload, Subscribe } from 'nest-mqtt';
import * as _ from 'lodash'
import { KakaochatService } from './kakaochat.service';
import { MetachatService } from './metachat.service';
import { ChatutilService } from 'src/common/util/chat.util';
import { ChatMqttService } from './chat.mqtt.service';
import { LogService } from 'src/common/util/log.service';
import { Cron } from '@nestjs/schedule';
import { ChatDto, GetChatDataDto, GetChatbotDto } from './chat.dto';
import { ConfigService } from '@nestjs/config';
import { ApiService } from 'src/api/api.service';
import { response } from 'express';
import { YAMLException } from 'js-yaml';
import { CryptoService } from 'src/common/util/crypto.service';
import { channel } from 'diagnostics_channel';
import { info } from 'console';

@Injectable()
export class ChatScenarioService {
    // pubId:string
    // topic:string
    // chatData:ChatDto = new ChatDto()
    // chatParams:GetChatDataDto = new GetChatDataDto()
    // chatbotParams:GetChatbotDto = new GetChatbotDto()
    isTrigger = false
    isNoactionTrigger = false
    constructor(
        private readonly chatRepository:ChatRepository,
        private readonly kakaochatService:KakaochatService,
        private readonly metachatService:MetachatService,
        private readonly chatutilService:ChatutilService,
        private readonly chatmqttService:ChatMqttService,
        private readonly logService:LogService,
        private readonly configService:ConfigService,
        private readonly apiService:ApiService,
        private readonly cryptoService:CryptoService
        ){}

    async onchat(params){
        try{
            const resData={code:'OK',message:'처리가 완료 되었습니다.',data:{}}
            const projCd = params.projCd
            let mallId = params.mallId
            let channelId = params.channelId
            let chatKey = params.chatKey
            const userId = params.userId
            const userCd = params.userCd
            const userNm = params.userNm
            const teamCd = params.teamCd
            
            const userInfoParams = {gb:'01-01',projCd,channelid:channelId,userId}
            const userInfoRes:any = await this.chatRepository.getChatChuriData(userInfoParams)
            
            if( userInfoRes.code === 'OK' && userInfoRes.data.length > 0 && userInfoRes.data[0].chatDistYn == 'Y'){
                const skillRoutingRes:any = await this.chatRepository.chatSkillRouting({gb:'02',...params});
                if(skillRoutingRes['code'] != 'OK'){
                    resData['code'] = 'NG'
                    resData['message'] = '채널정보 조회 실패',
                    resData['data'] = skillRoutingRes['message']
                }else{
                    const routingList = skillRoutingRes.data;
                    if(routingList){
                        for(let i =0 ;i< routingList.length;i++) {
                            const channelInfo = routingList[i];
                            if(channelInfo.distauto == 'Y'){

                                mallId = channelInfo.mallId;
                                channelId = channelInfo.channelId;
                                chatKey = channelInfo.chatKey;

                                const chatChuriParams ={gb : '04',projCd,mallId,channelId,chatKey,userId,actUserId:'chatssystem'}
                                const chatChuriRes:any = await this.chatRepository.getChatChuriData(chatChuriParams)
                                if(chatChuriRes['code'] != 'OK'){
                                    resData['code'] = 'NG'
                                    resData['message'] = '사용자정보 조회 실패'
                                    resData['data'] = chatChuriRes['message']
                                }else{
                                    const churiList = chatChuriRes.data;
                                    if(churiList.length > 0) {
                                        const userInfo = churiList[0]
                                        if(userInfo['idle'] == 'N'){
                                            const waitRoomParms = {gb:'02',projCd,mallId,channelId,chatKey}
                                            const waitRoomRes = await this.chatRepository.getChatChuriData(waitRoomParms)
                                            if(waitRoomRes['code'] == 'OK' && waitRoomRes['data'].length > 0){
                                                const waitRoomList = waitRoomRes['data'];
                                                let maxChat = userInfo['maxchat']||0
                                                let chatCount = userInfo['chatcount']||0
                                                let distcount = 0
                                                if(waitRoomList && waitRoomList.length > 0){
                                                    for(const waitRoomInfo of waitRoomList){
                                                        if(chatCount < maxChat && distcount <= 5){
                                                            let _params = _.cloneDeep(params)
                                                            _params = {..._params,...waitRoomInfo}
                                                            _params["roomid"] = waitRoomInfo["id"];
                                                            await this.receipt(_params);
                                                        }
                                                    }
                                                }
                                            }
                                        }
                                    }
                                }
                            }
                        }
                    }
                }
            }
            // }
            await this.chatmqttService.onChat(params)
        }catch(err){
            
            const _params = {topic:params.topic,pubId:params.pubId,error:err}
            await this.chatmqttService.errorHandle(_params)
        }

        // }
    }
    async customerLogin(params){
        const mqttParams = {} as any
        mqttParams.topic = params.topic
        mqttParams.pubId = params.pubId
        mqttParams.subTopic = params.subTopic
        try{
            // mqttParams.code = 'OK'
            const decrypt = await this.cryptoService.kolonDecrypt(params.payload)
            
            // if(decrypt && decrypt !==''){
                let obj = _.cloneDeep(params) as any
                const strArr = decrypt.split(`&`)
                for(const str of strArr){
                    const arr = str.split('=')
                    obj[arr[0]] = arr[1]
                }
                // const isExpired = await this.chatutilService.isExpired(obj.expire)
                // mqttParams.data = {...obj,...{code:'OK'}}
                // if(isExpired){
                //     mqttParams.data = {code:'NG',message:'세션이 만료 되었습니다.'}
                // }else{
                    mqttParams.data = {...obj,...{code:'OK'}}
                // }
                await this.chatmqttService.customerLogin(mqttParams)
            // }
        }catch(error){
            mqttParams.error = error
            await this.chatmqttService.errorHandle(mqttParams)
        }
    }
    // async customerLogin(params){
    //     const mqttParams = {} as any
    //     mqttParams.topic = params.topic
    //     mqttParams.pubId = params.pubId
    //     mqttParams.subTopic = params.subTopic
    //     try{
    //         // mqttParams.code = 'OK'
    //         const decrypt = await this.cryptoService.kolonDecrypt(params.payload)
            
    //         // if(decrypt && decrypt !==''){
    //             let obj = _.cloneDeep(params) as any
    //             const strArr = decrypt.split(`&`)
    //             for(const str of strArr){
    //                 const arr = str.split('=')
    //                 obj[arr[0]] = arr[1]
    //             }
    //             // const isExpired = await this.chatutilService.isExpired(obj.expire)
    //             // mqttParams.data = {...obj,...{code:'OK'}}
    //             // if(isExpired){
    //             //     mqttParams.data = {code:'NG',message:'세션이 만료 되었습니다.'}
    //             // }else{
    //                 mqttParams.data = {...obj,...{code:'OK'}}
    //             // }
    //             await this.chatmqttService.customerLogin(mqttParams)
    //         // }
    //     }catch(error){
    //         mqttParams.error = error
    //         await this.chatmqttService.errorHandle(mqttParams)
    //     }
    // }

    async getChatbot(params){
        try{
            return await this.metachatService.getChatbot(params)
        }catch(error){
            const _params = {topic:params.topic,pubId:params.pubId,error}
            await this.chatmqttService.errorHandle(_params)
        }

        return await this.metachatService.getChatbot(params)
    }

    async fallbakcBlock(params){
        let mqttParams = {topic:params.topic,pubId:params.pubId} as any
        const chatData = {} as any
        chatData.roomid = params.roomid
        chatData.isoperator=true
        chatData.name='시스템'
        chatData.type='system'
        chatData.data = `고객님께서 입력하신 메시지를 알아듣지 못했습니다.
죄송하지만, 아래의 버튼에서 다시 한 번 선택해 주세요.`
        chatData.chatbotdata = ''
        chatData.createdAt = await this.chatutilService.setDateFormat('string','yyyyMMddHHmmss')
        chatData.chatbottitle = ''
        chatData.chatbotcontents = ''
        chatData.chatbotblock = ''

        let setChatRes:any = await this.chatRepository.setChatData(chatData)
        if(setChatRes.code == 'OK'){
            const _params = _.cloneDeep(params)
            _params.gb = '01'
            const getChatRes:any = await this.chatRepository.getChatDatas(_params)
            if(getChatRes.code == 'OK'){
                mqttParams.data = getChatRes.data
                mqttParams.roomid= params.roomid
                mqttParams.customerId=params.customerId
                await this.chatmqttService.receiveMessage(mqttParams)
                await this.chatmqttService.callbackHandle(mqttParams)
            }
        }else{
            const logText = `[ChatService][fallbackBlock ERROR]=>${setChatRes.message}`
            await this.logService.write(logText,'ERROR')
            mqttParams.data = setChatRes.message
            await this.chatmqttService.errorHandle(mqttParams)
        }
    }

    async sendChatbot(params){
        try{
            const chatData = {} as any
            const sendChatbotRes:any = await this.chatRepository.getChatbot(params)
            const sendChatbot = sendChatbotRes.data[0]
            chatData.roomid = params.roomid
            chatData.isoperator=true
            chatData.name='챗봇'
            chatData.type='chatbot'
            chatData.data = sendChatbot.type
            chatData.chatbotdata = sendChatbot.data
            chatData.createdAt = await this.chatutilService.setDateFormat('string','yyyyMMddHHmmss')
            chatData.chatbottitle = sendChatbot.title
            chatData.chatbotcontents = sendChatbot.contens
            chatData.chatbotblock = sendChatbot.id

            if(params.replaceMap){
                let content = sendChatbot.contens
                let obj = params.replaceMap
                for(const [key,value] of Object.entries(obj)){
                    let _key = `{${key}}`
                    content = content.replace(_key,value)
                }
                chatData.chatbotcontents  = content
            }




            let setChatRes:any = await this.chatRepository.setChatData(chatData)
            let _chatData:any,_params:any = {};
            
            if(sendChatbot.apiYn == 'Y'){
                let now = new Date()
                let startDate = new Date(now)
                startDate.setDate(now.getDate()-90)
                startDate = await this.chatutilService.setDateFormat('string','yyyyMMdd',startDate)
                const endDate = await this.chatutilService.setDateFormat('string','yyyyMMdd',now)
                const apiParams = {
                    customerId:params.userkey,
                    siteUid:'',
                    startDate,
                    endDate,
                    path:sendChatbot.apiUrl
                }
                let apiData = await this.sendApi(apiParams)

                _params.apiType = sendChatbot.apiGb
                _params.apiData = (apiData && apiData.length > 0) ? apiData.slice(0,10) : []
                _params.description = sendChatbot.description
                let blockIdArr = JSON.parse(sendChatbot.data);
                let id = (apiData && apiData.length > 0 ) ? blockIdArr[1].text : blockIdArr[0].text
                const apiChatbotParams = {projCd:params.projCd,channelid:params.channelid,mainYn:'N',id,topic:params.topic,pubId:params.pubId}
                const afApiChatbot:any = await this.chatRepository.getChatbot(apiChatbotParams)
                let dataArr = JSON.parse(afApiChatbot.data[0].data)
                let buttonArr = dataArr.filter((d)=>{ return d.type !== 'A' })
                let blockArr =  dataArr.filter((d)=>{ return d.type === 'A'})
                _params.apiBlocakArr =blockArr
                chatData.data = afApiChatbot.data[0].type
                chatData.chatbotdata = JSON.stringify(buttonArr)
                chatData.chatbottitle = afApiChatbot.data[0].title
                chatData.chatbotcontents = afApiChatbot.data[0].contens
                chatData.chatbotblock = afApiChatbot.data[0].id
                chatData.createdAt = await this.chatutilService.setDateFormat('string','yyyyMMddHHmmss')
                setChatRes = await this.chatRepository.setChatData(chatData)

            }else{
                const chatbotParams = _.cloneDeep(params)
                chatbotParams.mainYn = 'N'
                // chatbotParams.id = '209'
                chatbotParams.id = this.configService.get('chatbot.commonBlock')
                const commonBlockRes:any = await this.chatRepository.getChatbot(chatbotParams)
                const commonBlock = commonBlockRes.data[0]
                commonBlock.chatbotdata=commonBlock.data
                _params.commonBlock = commonBlock
            }

            const chatParams = {} as any
            chatParams.projCd = params.projCd
            chatParams.roomid = params.roomid
            chatParams.gb = '01'
            const chatDataRes:any = await this.chatRepository.getChatDatas(chatParams)
            _chatData = chatDataRes.data[chatDataRes.data.length -1]
            _params.pubId = params.pubId
            _params.roomid=_chatData.roomid
            if(sendChatbot.mainyn == 'Y'){
                let tempCommonBlock = JSON.parse(_params.commonBlock.data)
                tempCommonBlock = tempCommonBlock.filter((d) => {return d.type == 'U'})
                _params.commonBlock.chatbotdata = JSON.stringify(tempCommonBlock)
            }
            _chatData.commonBlock = _params.commonBlock
            _params = {..._params,...{data:[_chatData]}}
            const setRoomParams = {
                id:params.roomid,
                // lastchattime: '',
                lastchatuser : 'chatbot',
                
            }
            await this.updateChatRoom(setRoomParams)
            await this.chatmqttService.receiveMessage(_params)


        }catch(error){
            const _params = {topic:params,pubId:params.pubId,error}
            await this.chatmqttService.errorHandle(_params)
        }

    }

    async operatorCall(params){
        const mqttParams = {} as any
        mqttParams.topic = params.topic
        mqttParams.pubId = params.pubId
        mqttParams.subTopic = params.subTopic
        mqttParams.customerId = params.customerId
        mqttParams.roomid = params.roomid
        try{
            const now = await this.chatutilService.setDateFormat('string','yyyyMMddHHmmss')
            let chatParams = {roomid:params.roomid,name:'시스템',isoperator:1,type:'system',createdAt:now,data:'상담사 연결을 요청 하셨습니다.',filename:''}
            const setChatRes:any = await this.chatRepository.setChatData(chatParams)
            const getChatDataRes:any = await this.chatRepository.getChatDatas({...params,gb:'01'})
            const _params = {...params,...{data:getChatDataRes.data}}
            const setRoomParams = {id:params.roomid,operatocallyn:1}
            await this.updateChatRoom(setRoomParams)
            await this.chatmqttService.receiveMessage(_params)
            if(setChatRes.code !== 'OK'){
                const errorHandleParams = {topic:params.topic,pubId:params.pubId,error:setChatRes.message}
                await this.chatmqttService.errorHandle(errorHandleParams)
            }else{
                const blockCheckParams = {
                    projCd:params.projCd,
                    ukey : params.customerId,
                    blockYn:'Y',
                }
                const blockUserCheckRes:any = await this.chatRepository.checkBlockUser(blockCheckParams)
                if(blockUserCheckRes.code == 'OK'){
                    if(blockUserCheckRes.data.length > 0){
                        mqttParams.data =`차단사용자 :${params.customerId}`
                        await this.chatmqttService.callbackHandle(mqttParams)
                        return false
                    }else{
                        const response = await this.metachatService.metachatDistribute(params)
                        console.info(`response.code=>${response.code}`)
                        mqttParams.code = response.code
                        if(response.code == 'OK'){
                            mqttParams.data = response
                            await this.chatmqttService.callbackHandle(mqttParams)
                        }else if(response.code == 'OFFTIME' || response.code == 'SYSTEM-ERROR'){
                            const sendTemplateRes = await this.metachatService.sendTemplateMent(params,response.data,response.code)
                            mqttParams.data = sendTemplateRes.data.data
                            this.chatmqttService.receiveMessage(mqttParams)
                            setTimeout( async() => {
                                //채팅 종료 멘트 
                                const chatParams = {
                                    type:'system',
                                    data:'상담이 종료되었습니다.(챗봇 종료)',
                                    name:'system',
                                    createdAt:await this.chatutilService.setDateFormat('string','yyyyMMddHHmmss'),
                                    isoperator:false,
                                    roomid:params.roomid
                                }
                                const chatRes:any = await this.chatRepository.setChatData(chatParams)
                                if(chatRes.code == 'OK'){
                                    const _params = _.cloneDeep(params)
                                    _params.id = params.roomid
                                    await this.setRoomComplete(_params)
                                    const _getChatParams = _.cloneDeep(params)
                                    _getChatParams.gb = '01'
                                    const chatData:any = await this.chatRepository.getChatDatas(_getChatParams)
                                    mqttParams.data = chatData.data
                                    
                                }
                                this.chatmqttService.callbackHandle(mqttParams)
                            }, 300);
                        }
                    }

                }else{
                    mqttParams.error = blockUserCheckRes.message
                    await this.chatmqttService.errorHandle(mqttParams)
                }
                // params.gb,params.projCd,params.mallId,params.channelid,params.roomid,params.chatid,params.hisSeq,params.chattype,params.actUserid
            }

        }catch(err){
            const _params = {topic:params.topic,pubId:params.pubId,error:err}
            await this.chatmqttService.errorHandle(_params)
        }
    }

    async reference(params){
        try{
            const chatbotParams = {} as any
            const resData = {code :'OK',message:''}
            const chattype = params.chattype
            const _params = _.cloneDeep(params)
            const dupRoomChkRes:any = await this.chatRepository.getChatRoom(_params)
            if(dupRoomChkRes.code == 'OK' && dupRoomChkRes.data.length > 0){
                resData.code = 'NG'
                resData.message = '중복인입 입니다.'
            }else{

                

                if(chattype == '01'){
                    _params.chatKey = params.senderKey
                    const reference:any = await this.kakaochatService.reference(_params)
                    if(reference.code != 'OK'){
                        resData.code = 'NG'
                        resData.message = reference.message
                    }
                }else{
                    const reference:any = await this.metachatService.reference(_params)
                    if(reference.code != 'OK'){
                        resData.code = 'NG'
                        resData.message = reference.message
                    }else{
                        _params.roomid  = reference.data.roomid
                        const roomInfoRes:any = await this.chatRepository.getChatRoom(_params)
                        await this.chatmqttService.stCounsCustomer({..._params,...roomInfoRes.data[0]})
                        setTimeout( async () => {
                            chatbotParams.projCd = params.projCd
                            chatbotParams.mainYn = 'Y'
                            chatbotParams.channelid = params.channelid
                            chatbotParams.id = ''
                            chatbotParams.roomid = _params.roomid
                            await this.sendChatbot(chatbotParams)
                            
                        }, 500);
                    }
                }
            }
            return resData
        }catch(err){
            const _params = {topic:params.topic,pubId:params.pubId,error:err}
            await this.chatmqttService.errorHandle(params)
        }

    }

    async holidayChk(params,channelInfo){
        const holidayRes:any = await this.chatRepository.getHolidays(params)
        console.info(`holidayRes=>${JSON.stringify(holidayRes)}`)
        const holidayList = holidayRes.data||[]
        return await this.chatutilService.getWorktimeCheck(channelInfo,holidayList)
    }

    async distribute(params,channelInfo){
        const resData = {code:'OK',message:'처리가 완료 되었습니다',data:{}}
        const regExp = /[^0-9]/g
        let newDate = new Date()
        let now = new Date(newDate.getTime() - (newDate.getTimezoneOffset()*60000)).toISOString()
        now = now.replace(regExp,'').substring(0,14)
        let room = {
            id:params.roomid,
            waiting:0,
            operatorcallyn:1,
            operatorcalltime : now,
            chatbotyn:'N'

        } as any
        const chkParams = {
            gb:'01-02',
            projCd:params.projCd,
            mallId:channelInfo.mallId,
            channelid:channelInfo.channelId,
            chatKey:params.chatKey,
            actUserId:'SYSTEM'
        }
        const agentChkRes:any = await this.chatRepository.getChatChuriData(chkParams)
        const waitAgents = agentChkRes.data||[]
        if(waitAgents.length === 0){
            const logText = `채팅 분배 대상 0 건`
            this.logService.write(logText,info)
        }
        chkParams.gb = '02'
        const waitRoomRes:any = await this.chatRepository.getChatChuriData(chkParams)
        const waitRooms = waitRoomRes.list||[]
        const setRoomRes:any = await this.chatRepository.setRoomInfo(room)

        if(setRoomRes.code = 'OK'){
            //메타챗 인트로 멘트 나가야함
            if(params.chattype == '02'){
                   const introMentRes:any = await this.metachatService.sendTemplateMent(params,channelInfo,'INTRO')
                   if(introMentRes.code == 'OK'){
                        await this.chatmqttService.receiveMessage(introMentRes.data)
                   }
            }
            if(waitAgents.length == 0 || channelInfo.distauto !='Y'){
                if(channelInfo.usewaittingcount == 'Y' && waitRooms.length > channelInfo.waitingcount){
                    if(params.chattype == '01'){
                        const templateParams = {code:'S1',endFlag:true}
                        await this.kakaochatService.sendSystemTemplate(params,templateParams)
                    }else{
                        resData.code = 'NG'
                        resData.message = '상담원을 연결 할 수 없습니다.'
                    }
                }else{

                    if(params.chattype == '01'){
                        await this.kakaochatService.sendRefrenceMent(params,channelInfo,'')
                    }
                    if(setRoomRes.code === 'OK'){
                        const waitRoomParams={
                            gb:'01',
                            id:params.roomid,
                            projCd:params.projCd,
                            userkey:params.userkey,
                            chatkey:params.senderkey,
                            chattype:params.chattype,
                            channelid:params.channelid,
                            chattag:channelInfo.mallId,
                            actUserId:'system'
                        }
                        const waitRoomRes:any =  await this.chatRepository.setWaitRommInfo(waitRoomParams)
                        if(waitRoomRes.code != 'OK'){
                            resData.code = 'NG'
                            resData.message = waitRoomRes.mesage
                            let waitRoomError = `[WaitRoomError] ${resData.message}`
                            this.logService.write(waitRoomError,'ERROR')
                        }
                    }else{
                       resData.code = 'NG'
                       resData.message = setRoomRes.message
                    }
                }
            }else{
                const operator = waitAgents[0]
                room.operatorid = operator.userId
                room.operatorname = operator.userNm,
                room.chatstarttime = now
                const setRoomRes:any = await this.chatRepository.setRoomInfo(room)
                if(setRoomRes.code != 'OK'){
                    resData.code = 'NG'
                    resData.message = setRoomRes.message
                }else{
                    if(params.chattype == '01'){
                        await this.kakaochatService.sendRefrenceMent(params,channelInfo,operator.userNm)
                    }else{

                    }
                    const stCounsParams = {
                        roomid:params.roomid,
                        userkey:params.userkey,
                        senderKey:params.senderKey,
                        projCd:params.projCd,
                        mallId:channelInfo.mallId,
                        userId:operator.userId,
                        middleCompany:params.middleCompany||'SPECTRA',
                        chattype:params.chattype
                    }
                    await this.chatmqttService.stCouns(stCounsParams)
                }
            }
        }else{

        }


        return resData
    }

    async sendMessage(params){
        const handleParams:any = {topic:params.topic,pubId:params.pubId};
        try{
            
            const resData = {code:'OK',message:'처리가 완료 되었습니다.'}
            const channelId = params['channelid']
            const middleCompany = params['middleCompany']||'SPECTRA'
            const projCd = params['projCd']
            const senderKey = params['chatkey']
            let message = params['message']
            const type = params['type']
            const userKey = params['userkey']
            const userId = params['userId']||''
            const roomid=params['roomid']
            const mallId = params['mallId']
            const userNm = params['userNm']
            const chattype = params['chattype']
            const filename = params['filename']||''
            const blockWordParams = {gb:'01',projCd,mallId,actUserId:userId,word:''}
            const now = await this.chatutilService.setDateFormat('string','yyyyMMddHHmmss')
            const chat = {roomid,name:userNm,isoperator:params.isoperator,type,createdAt:now,data:'',filename} as any

            if(type == "template") {
				chat["chatbotcontents"] = params["chatbotcontents"];
				chat["chatbottitle"]    = params["chatbottitle"];
				chat["chatbotdata"]     = params["chatbotdata"];
            }
            const getChatParams  = {gb:'01',projCd,channelId,roomid,chattype,actUserId:userId}
            const getRoomParams = {projCd,roomid,actUserId:userId}
            const setRoomParams:any = {id:roomid,lastchatuser:params.lastChatUser||'operator'}
           
            let blockChkInfo = {} as any;

            const messageParams = {
                roomid,
                projCd,
                mallId,
                senderKey,
                userKey,
                userId,
                middleCompany,
                data:'',
                chattype,
                endGb:'',
                pubId:params.pubId,
                dataBlock:''
            } as any
            if(type != "file" && type != 'support') {
                const blockWordRes = await this.chatRepository.getChatblockList(blockWordParams)
                const blockWordList = blockWordRes['data']||[]
                blockChkInfo = await this.chatutilService.checkWordBlock(message,blockWordList)
            }else{
                blockChkInfo['flag'] = true;
            }
            if(!blockChkInfo['flag']){
                const blockWords = blockChkInfo.message||[]
                let replaceMessage = message
                for(const word of blockWords){
                    let masking = ''
                    for(let i = 0 ; i < word.length ; i++){
                        masking += '*'
                    }
                    replaceMessage = replaceMessage.replaceAll(word,masking)
                }
                chat.data = replaceMessage
                chat.chatbotdata = message
                chat.type = 'block'
                chat.isoperator = params.isoperator
                // let word = `${blockChkInfo['message']}\n\n[입력 메시지 : ${message}]`
                // chat['data'] = word
                // chat['type'] = 'block'
                // chat['isoperator'] = params.isoperator
                const chatRes = await this.chatRepository.setChatData(chat)
                if(chatRes['code'] != 'OK'){
                    resData['code'] = 'NG'
                    resData['message'] = '채팅이력 저장실패'
                }else{

                    messageParams.data = chat.data
                    messageParams.dataBlock = chat.data
                    let mqttParams = {
                        topic:params.topic,                        
                        pubId:params.pubId,                        
                        roomid,
                        data:''
                    }
                    const getChatRes:any = await this.chatRepository.getChatDatas(getChatParams);
                    mqttParams.data = getChatRes.data
                    await this.chatmqttService.receiveMessage(mqttParams)
                }
            }else{
                const getRoomRes = await this.chatRepository.getChatRoom(getRoomParams)
                const roomInfo = getRoomRes['data'][0]
                

                setRoomParams['lastchattime'] = now
                setRoomParams.lastchatuser= 'operator'
                if(!params.isoperator){
                    setRoomParams['stTriggerMsg']=false
                    setRoomParams['edTriggerMsg']=false
                    setRoomParams['lastchatuser'] = 'customer'
                }else{
                    setRoomParams['stTriggerMsg']=false
                    setRoomParams['edTriggerMsg']=false
                }
                if(!roomInfo.chatstarttime || roomInfo.chatstarttime === ''){
                    setRoomParams['chatstarttime'] = now
                }
                if(!roomInfo.alive){
                    message = `세션이 종료되어 상담이 종료되었으니 채팅상담을 다시 시작해 주세요. 죄송합니다.`
                    setRoomParams['lastchatuser'] = 'system'
                }
                const setRoomRes = await this.chatRepository.setRoomInfo(setRoomParams);
                if(setRoomRes['code'] != 'OK'){
                    resData['code'] = 'NG'
                    resData['message'] = '채팅방 정보변경 실패'
                }else{
                    chat['data'] = message
                    chat['type'] = params.type||'chat'
                    const chatRes:any = await this.chatRepository.setChatData(chat)
                    if(chatRes.code == 'OK'){
                        const submitRes:any = await this.submitMessage(params)
                        if(submitRes.code == 'OK'){
                            const getChatRes = await this.chatRepository.getChatDatas(getChatParams);
                            messageParams['data'] = getChatRes['data']
                            messageParams['dataBlock'] = getChatRes['dataBlock']
                        }else{
                            messageParams.data = '메시지 전송에 실패 하였습니다.'
                        }
                    }
                    await this.chatmqttService.receiveMessage(messageParams)
                    if(!roomInfo.alive || roomInfo.alive === 0){
                        setTimeout(() => {
                            const mqttParams = {roomid:roomInfo.id,subTopic:'sessionTimeout',triggerExpired:true}
                            this.chatmqttService.expired(mqttParams)
                        }, 500);
                    }
                }
                
            }
            if(handleParams.pubId){
                handleParams["res"] = resData
                await this.chatmqttService.callbackHandle(handleParams);
            }
            return resData
        }catch(err){
            if(handleParams.pubId){
                const _params = {topic:params.topic,pubId:params.pubId,error:err}
                await this.chatmqttService.errorHandle(_params)
            }
        }
    }

    async submitMessage(params){
        const resData = {
            code:'OK',
            message:''
        }
        return resData
    }

    async createRoom(params){
        const resData={code:'OK',message:'처리가 완료 되었습니다.',data:{}}
        const roomid = await this.chatutilService.createRoomId()
        const room ={
            id:roomid,
            sessionId:params.sessionId,
            projCd:params.projCd,
            customerid:params.userkey,
            customername:params.userkey,
            channelname:params.siteNm,
            channelid:params.channelid,
            chattype:params.chattype,
            chatkey:params.chatKey,
            waiting:1,
            chattime:0,
            afterprocesstime:0,
            lastchatuser:params.lastchatuser||'chatbot',
            alive:1,
            complete:0,
            disconnect:0,
            operatorcallyn:0,
            stTriggerMsg:0,
            edTriggerMsg:0,
            chatbotyn:params.chatbotYn||'Y',
            operatorcalltime: await this.chatutilService.setDateFormat('string','yyyyMMddHHmmss'),
            chatGb:params.chatGb
            
        }

        const res:any = await this.chatRepository.setRoomInfo(room)
        if(res.code != 'OK'){
            resData.code = 'NG',
            resData.message = res.message
        }else{
            resData.data ={roomid}
        }
        return resData
    }
    async receipt(params){
        const handleParams:any = {topic:params.topic,pubId:params.pubId}
        try{
            const resData = {
                code:'OK',
                message:'처리가 완료 되었습니다',
                data:{}
            }
            const getRoomRes = await this.chatRepository.getChatRoom(params);
            console.log(`getRoomRes=>${JSON.stringify(getRoomRes)}`);
            
            if(getRoomRes['code'] != 'OK'){
                resData['code'] = 'NG'
                resData['message'] = '채팅방 조회에 실패 하였습니다.'
                resData['data'] = getRoomRes['message']
                throw new Error('채팅방 조회에 실패 하였습니다.');
            }else{
                const roomInfo = getRoomRes['data'][0]
                console.log(`roomInfo =>${JSON.stringify(roomInfo)}`);
                
                if(roomInfo['operatorid'] && roomInfo['operatorid'] != ''){
                    resData['message'] = '기 할당된 채팅방입니다.'
                    resData['code'] = 'NG'
                    throw new Error('기 할당된 채팅방입니다.');
                }
                else if(roomInfo['alive'] != 1){
                    resData['message'] = '상담이 종료 된 방입니다.'
                    resData['code'] = 'NG'
                    throw new Error('상담이 종료 된 방입니다.');
                }
                else{
                    const setRoomParams = {
                        id : params['roomid'],
                        operatorid:params['userId'],
                        operatorname:params['userNm'],
                        team:params['teamCd'],
                        operatorcallyn:1,
                        waiting:0,
                        chatstarttime:await this.chatutilService.setDateFormat('string','yyyyMMddHHmmss'),
                        actUserId:params['actionParams']['actUserId']
                    }
                    console.info("setRoomParams",setRoomParams);
                    const setRoomRes = await this.chatRepository.setRoomInfo(setRoomParams)
                    console.info("setRoomRes",setRoomRes);
                    if(setRoomRes['code'] != 'OK'){
                        resData['code'] = 'NG'
                        resData['message'] = '채팅방 할당이 실패 하였습니다.'
                        resData['data'] = setRoomRes['message']
                    }else{
                        const waitRoomParams = {gb:'02',id:params['roomid'],projCd:params['projCd']}
                        const setWaitRoomRes:any = await this.chatRepository.setWaitRommInfo(waitRoomParams)
                        if(setWaitRoomRes['code'] != 'OK'){
                            resData['code'] = 'NG'
                            resData['message'] = setWaitRoomRes.message,
                            resData['data'] = setWaitRoomRes['message']
                            this.logService.write(resData.message,'ERROR')
                        }else{
                            const stCounsParams = {
                                roomid:roomInfo['id'],
                                userKey:roomInfo['customerid'],
                                senderKey:roomInfo['chatkey'],
                                projCd:roomInfo['projCd'],
                                mallId:roomInfo['mallId'],
                                userId:params['userId'],
                                middleCompany:params['middleCompany'],
                                chattype:params['chattype'],
                                pubId:params.pubId
                            }
                            await this.chatmqttService.stCouns(stCounsParams)
                        }
                    }
                }
            }
            handleParams["res"] = resData
            await this.chatmqttService.callbackHandle(handleParams);
            return resData
        }catch(err){
            handleParams["error"] = err
            await this.chatmqttService.errorHandle(handleParams)
        }

    }

    async updateChatRoom(params){
        const resData = {code : 'OK',message:'처리가 완료 되었습니다.'}
        const setRoomRes:any = await this.chatRepository.setRoomInfo(params)
        if(setRoomRes.code != 'OK'){
            resData.code = setRoomRes.code
            resData.message = setRoomRes.message
        }
        return resData
    }

    async notCompleteRoomChk(params){
        const resData = {code:'OK',message:'처리가 완료 되었습니다.'}
        const projCd = params.projCd
        const userKey = params.userKey
        const sessionId = params.sessionId
        const chkParams = {projCd,userKey,sessionId}
        const roomRes:any = await this.chatRepository.getChatRoom(chkParams)
        if(roomRes.code == 'OK' && roomRes.list.length > 0){
            const lastRoom = roomRes.list[0]
            if(lastRoom.complete != 1){
                const res:any = await this.setRoomComplete(lastRoom)
                if(res.code != 'OK'){
                    const logText = res.message||''
                    this.logService.write(logText,'ERROR')
                    resData.code = 'NG'
                    resData.message = res.message
                }
            }
        }
        return resData
    }

    async setRoomComplete(roomInfo){
        const chatParams = {
            gb:'01',
            projCd:roomInfo['projCd'],
            channelid:roomInfo['channelid'],
            roomid:roomInfo['id'],
            chattype:roomInfo.chattype,
            actUserId:'SYSTEM',
            edtriggermsg:roomInfo.edtriggermsg||1
        }
        const chatDataRes = await this.chatRepository.getChatDatas(chatParams)
        const chats = chatDataRes['list']
        let chatData = ''
        let chatcount = 0
        if(chatDataRes['code'] == 'OK' && chats && chats.length > 0 ){
            for(const chat of chats){
                const type = chat['type']
                chatcount = (type == 'chat' || type == 'image' || type == 'file')  ? chatcount ++ : chatcount
                if(type == 'system'){
                    chatData += `"{시스팀:${chat['data']}},CHAR(10)`
                }else{
                    chatData += (chat.isoperator) ? `"{상담사:${chat.data}}",CHAR(10),` : `"{고객:${chat.data}}",CHAR(10),`
                }
            }
            chatData += ')'
        }
        const now = new Date()
        let chatendtime = await this.chatutilService.setDateFormat('string','yyyyMMddHHmmss')
        const pattern = /^(\d{4})(\d\d)(\d\d)(\d\d)(\d\d)(\d\d)$/
        const chatstarttime = (roomInfo['chatstarttime']) ? new Date(roomInfo['chatstarttime'].replace(pattern,'$1-$2-$3 $4:$5:$6')) : ''
        const chattime = (chatstarttime) ? now.getTime() - chatstarttime.getTime() : 0
        const waitingtime = (chatstarttime) ? 0 : roomInfo['waittingtime']
        const roomParam ={
            id:roomInfo['id'],
            chats:chatData,
            chattime,
            chatendtime,
            chatcount,
            alive:0,
            waitingtime,
            actUserId:'system',
            waiting:0,
            edTriggerMsg:roomInfo.edTriggerMsg
        }
        const setChatRoomRes:any = await this.chatRepository.setRoomInfo(roomParam)
        if(setChatRoomRes.code == 'OK'){
            const waitRoomParms = {
                gb:'02',
                id:roomInfo.id,
                projCd:roomInfo.projCd

            }
            const waitRoomRes:any =  await this.chatRepository.setWaitRommInfo(waitRoomParms)
            if(waitRoomRes.code != 'OK'){
                const waitRoomError = `[WaitRoom Error]${waitRoomRes.message||''}`
                this.logService.write(waitRoomError,'ERROR')
            }

        }
        return setChatRoomRes
        // return await this.chatRepository.setRoomInfo(roomParam)
    }

    
    async message(params){
        const skillFlag = params.extra||''
        const resData = {code:'OK',message:''}
        if(skillFlag){
            const chkParams = {gb:'02',mallId:params.projCd,channelId:skillFlag,chattype:params.chattype,chatKey:params.senderKey,actUserId:'SYSTEM'}
            const siteRes = await this.chatRepository.chatSkillRouting(chkParams)
            if(siteRes['code'] != 'OK'){
                resData.code = 'fail'
                resData.message = (siteRes['message']) ? siteRes['message'] : 'Site정보 없음'
            }else{
                const siteInfo = siteRes['list'][0]
                params.siteNm = siteInfo.siteNm
                const res = await this.kakaochatService.reference(params)
                // const createRoomRes = await this.createRoom(params)
                // const res = await this.distribute(params,siteInfo)
                resData.code = res['code']
                resData.message = res['message']
            }
        }else{
            const _params = _.cloneDeep(params)
            _params.projCd = params.projCd
            _params.userKey = params.userKey
            _params.chatKey = params.senderKey
            _params.sessionId = params.sessionId
            _params.name = params.userKey
            _params.middleCompany = params.middleCompany
            _params.cahtType = params.chattype
            _params.type = params.type
            const res = await this.receiveMessage(_params)
            if(res.code != 'success'){
                resData.code = res.code
                resData.message = res.message
            }

        }
        
        return resData
    }

    async receiveMessage(params){
        const resData = {code:'success',message:''}
        const roomRes = await this.chatRepository.getChatRoom(params)
        if(roomRes['code'] == 'OK' && roomRes['list'].length > 0){
            const roomInfo = roomRes['list'][0]
            if(roomInfo['alive'] == 1 && roomInfo['operatorcallyn'] == 1){
                const now = await this.chatutilService.setDateFormat('string','yyyyMMddHHmmss')
                const chat ={roomId:roomInfo['id'],name:params['name'],isoperator:0,type:'chat',createdAt:now,data:'',filename:''}
                const messageParams = {
                    roomid:roomInfo['id'],
                    projCd:roomInfo['projCd'],
                    mallId:params['projCd'],
                    senderKey:params['chatKey'],
                    userKey:params['userKey'],
                    userId:roomInfo['userId'],
                    middleCompany:params['middleCompany'],
                    data:'',
                    chattype:params['chattype'],
                    endGb:params.endGb||'',
                    pubId:params.pubId,
                    dataBlock:''
                }
                const chatParams = {gb:'01',mallId:roomInfo['mallId'],channelId:roomInfo['channelid'],roomId:roomInfo['id'],chattype:params['chattype'],actUserId:'SYSTEM'}
                const roomParam = {id:roomInfo['id'],lastchatuser:'customer',stTriggerMsg:0,edTriggerMsg:0}
                if(params['type'] == 'text'){
                    const blockParams = {gb:'01',projCd:params['projCd'],mallId:roomInfo['mallId'],actUserId:'SYSTEM'}
                    const blockWordRes = await this.chatRepository.getChatblockList(blockParams)
                    const blockWordList = blockWordRes['list']||[]
                    // kakao 정책 변경으로 인한 필드명 변경 content -> contents(2023.07 적용예정)
                    // const content = params['content']
                    const content = params['contents'][0]||''
                    const blockChkInfo = await this.chatutilService.checkWordBlock(content,blockWordList)
                    if(!blockChkInfo['flag']){
                        const sendBlockRes = await this.kakaochatService.sendBlockwordCase(params,blockChkInfo['message'])
                        if(!sendBlockRes){
                            resData['code'] = 'fail'
                            resData['message'] = '금지어 고객발송 실패'
                        }
                    }else{
                        chat['data'] = content
                        const setChatRes = await this.chatRepository.setChatData(chat)
                        if(setChatRes['code'] != 'OK'){
                            //나중에 Exception Message 전달하는 모듈 개발
                        }else{
                            const roomRes = await this.chatRepository.setRoomInfo(roomParam)
                            if(roomRes['code'] != 'OK'){
                                //나중에 Exception Message 전달하는 모듈 개발
                            }else{
                                const chatRes = await this.chatRepository.getChatDatas(chatParams)
                                messageParams['data'] = (chatRes['code'] =='OK' && chatRes['list'].length > 0) ? chatRes['list'] : content
                                await this.chatmqttService.receiveMessage(messageParams)
                            }

                        }
                    }
                }else if (params['type'] == 'photo' || params['type'] == 'video'){
                    chat['type'] = (params['type'] == 'photo') ? 'image' : 'chat'
                    chat['filename'] = params['content']['url']
                    chat['data'] = (params['type'] == 'photo') ? params['content']['url'] :'첨부파일'
                    // for(const content of contents){
                    //     chatParams.
                    // }
                    const setChatRes = await this.chatRepository.setChatData(chat)
                    const contents = params.contents||[]
                    if(setChatRes['code'] !='OK'){
                        //나중에 Exception Message 전달하는 모듈 개발
                    }else{
                        const roomRes = await this.chatRepository.setRoomInfo(roomParam)
                        if(roomRes['code'] !='OK'){

                        }else{

                            const chatRes = await this.chatRepository.getChatDatas(chatParams)
                            messageParams['data'] =(chatRes['code'] =='OK' && chatRes['list'].length > 0) ? chatRes['list'] :[]
                            await this.chatmqttService.receiveMessage(messageParams)
                        }
                    }
                }
            }else{
                resData['code'] = 'fail'
                resData['message'] = '진행 채팅 ROOM 정보가 없음'
            }
        }else{
            resData['code'] = 'fail'
            resData['message'] = '채팅 ROOM 정보가 없음'
        }
        return resData
    }

    async expiredRequest(params){
        try{
            const resData={
                code:'OK',
                message:'처리되었습니다.',
                data:{}
            }

            const projCd = params['projCd']
            const mallId = params['mallId']
            const channelid = params['channelid']
            const roomid = params['roomid']
            const userId = params['userId']
            const userNm = params['userNm']
            const chattype = params['chattype']
            const senderKey = params['chatKey']
            const userKey = params['userKey']
            const middleCompany = params['middleCompany']
            const message = params['message']
            const type = params['type']
            const now = await this.chatutilService.setDateFormat('string','yyyyMMddHHmmss')
            const setChatParams ={roomid,name:userNm,isoperator:1,type:'chat',createdAt:now,data:message,filename:''}
            const setCharRes = await this.chatRepository.setChatData(setChatParams)
            params.messageType='LI'
            if(setCharRes['code'] != 'OK') {
                resData['code'] = 'NG'
                resData['message'] = '종료멘트 저장 실패'
                resData['data'] = setCharRes['message']
            }else{
                if(chattype == '01'){
                    const sendMsgRes = await this.kakaochatService.sendMessage(params)
                    if(sendMsgRes['code'] != 'OK'){
                        resData['code'] = 'NG'
                        resData['message'] = sendMsgRes['message']
                    }
                }else{

                }
                if(resData.code == 'OK'){
                    const getChatParams = {gb:'01',projCd,channelid,roomid,chattype,actUserId:userId}
                        const getChatRes = await this.chatRepository.getChatDatas(getChatParams)
                        //resData['data'] =getChatRes['data']
                        const messageParams = {
                            projCd,
                            middleCompany,
                            roomid,
                            mallId,
                            userId,
                            senderKey,
                            userKey,
                            data : getChatRes['data'],
                            chattype,
                            endGb:params.endGb||'',
                            pubId:params.pubId,
                            dataBlock:''
                        }

                        await this.chatmqttService.receiveMessage(messageParams)
                }
            }
        }catch(err){
            const _params = {topic:params.topic,pubId:params.pubId,error:err}
            await this.chatmqttService.errorHandle(params)
        }

        // return resData

    }

    async transfer(params){
        try{
            const handleParams:any = {topic:params.topic,pubId:params.pubId};
            console.info(`transfer params => ${JSON.stringify(params)}`)
            const resData = {
                code:'OK',
                message:'처리가 완료 되었습니다',
                data:{}
            }
            const projCd = params['projCd']
            const roomid = params['roomid']
            const userKey = params['userKey']
            const operatorid = params['operatorid']
            const operatorname = params['operatorname']
            const senderKey = params['senderKey']
            const originoperatorid = params['originOperatorid']
            const originoperatorname=params['originOperatorname']
            const mallId = params['mallId']
            const now = await this.chatutilService.setDateFormat('string','yyyyMMddHHmmss')
            const lastchattime = now
            const transfertime = now
            const transfercause = params['transferCause']
            const getRoomParams = {projCd,roomid}
            const getRoomRes = await this.chatRepository.getChatRoom(getRoomParams)
            if(getRoomRes['code'] != 'OK'){
                resData['code'] = 'NG'
                resData['message'] = '채팅방 조회 오류'
                resData['data'] = getRoomRes['message']
            }else{
                const roomInfo = getRoomRes['data'][0]
                if(!roomInfo){
                    resData['code'] = 'NG'
                    resData['message'] = '채팅룸이 존재 하지 않습니다.'
                }else{                                                                                         
                    const setRoomParams = {projCd,id:roomid,operatorid,actUserId:originoperatorid,operatorname,originoperatorid,originoperatorname,lastchattime,transfercause,transfertime}
                    const setRoomRes = await this.chatRepository.setRoomInfo(setRoomParams)
                    if(setRoomRes['code'] !='OK'){
                        resData['code'] = 'NG'
                        resData['message'] = '채팅룸 정보변경 실패'
                        resData['data'] = setRoomRes['message']
                    }else{
                        const setChatParams = {roomid,isoperator:true,name:'chat_system',type:'system',data:'상담이 전환처리 되었습니다',filename:'',createdAt:now}
                        const setChatRes = await this.chatRepository.setChatData(setChatParams)
                        if(setChatRes['code'] != 'OK'){
                            resData['code'] = 'NG'
                            resData['message'] = '채팅데이터 추가 실패'
                            resData['data'] = setChatRes['message']
                        }else{                                               
                            const expiredParams = {roomid,userKey,userId:originoperatorid,projCd,senderKey}
                            await this.chatmqttService.transferExpired(expiredParams)
                            const referenceParams = {roomid,userKey,projCd,userId:operatorid,mallId,senderKey}
                            await this.chatmqttService.stCouns(referenceParams)
                            handleParams["res"] = setRoomRes
                            await this.chatmqttService.callbackHandle(handleParams);
                            // setRoomRes
                        }
                    }
                }
            }
            return resData
        }catch(err){
            const _params = {topic:params.topic,pubId:params.pubId,error:err}
            await this.chatmqttService.errorHandle(params)
        }

    }

    async expired(params){
        const resData = {
            code:'OK',
            message:''
        }

        const projCd = params['projCd']
        const senderKey = params['chatkey']
        const userkey = params['userkey']

        const roomParams = {projCd,userkey,chatkey:senderKey,roomid: params.roomid||'',sessionId:params.sessionId||''}
        const roomRes:any = await this.chatRepository.getChatRoom(roomParams)
        if(roomRes['code'] != 'OK'){
            resData['code'] = 'fail'
            resData['message'] = roomRes['message']
        }else{
            if(roomRes.data.length > 0 ){
                const roomInfo = roomRes['data'][0]
                const setRoomRes = await this.setRoomComplete(roomInfo)
                if(setRoomRes['code'] != 'OK'){
                    resData['code'] = 'fail'
                    resData['message'] = '채팅룸 종료 처리 실패'
                }
                const waitRoomParams = {
                    gb:'02',
                    projCd,
                    id:roomInfo.id,
                    chatkey:senderKey,
                    userkey,
                    actUserId:'SYSTEM'
                }
                const waitRoomRes = await this.chatRepository.setWaitRommInfo(waitRoomParams)
                if(waitRoomRes['code'] != 'OK'){
                    resData['code'] = 'fail'
                    resData['message'] = waitRoomRes['message']
                    const waitRoomError = `[WaitRoom ERROR]${resData.message}`
                    this.logService.write(waitRoomError,'ERROR')
                }
                const chat ={
                    roomid:roomInfo['id'],
                    isoperator:0,
                    name:'SYSTEM',
                    type:'system',
                    actUserId:'SYSTEM',
                    data:'고객님이 종료 하였습니다.',
                    createdAt:await this.chatutilService.setDateFormat('string','yyyyMMddHHmmss')
                }
                const chatRes = await this.chatRepository.setChatData(chat)
                if(chatRes['code'] != 'OK'){
                    resData['code'] = 'fail'
                    resData['message'] = chatRes['message']
                }

                const chatParams = {
                    gb:'01',
                    projCd:roomInfo['projCd'],
                    channelid:roomInfo['channelid'],
                    roomid:roomInfo['id'],
                    chattype:params.chattype,
                    actUserId:'SYSTEM'
                }
                const chatDataRes = await this.chatRepository.getChatDatas(chatParams)
                if(chatDataRes['code'] != 'OK'){
                    resData['code'] = 'fail'
                    resData['message'] = chatDataRes['message']
                }
                const data = chatDataRes['data']||[]
                const messageParams = {
                    roomid:params.roomid,
                    topic:params.topic,
                    pubId:params.pubId,
                    data
                }
                await this.chatmqttService.receiveMessage(messageParams)
                const expiredParams={
                    roomid:roomInfo['id'],
                    userkey:params['userKey'],
                    userid:params['userId'],
                    projCd:params['projCd'],
                    senderkey:params['senderKey'],
                    data
                }
                this.chatmqttService.expired(expiredParams)
                const timestamp = new Date().getTime()
                const requestId = `expired_${params.roomid}_${timestamp}`
                const taParams = {
                    request_id :requestId,
                    chat_room_uid:params.roomid
                }
                const options = {
                    url : `${process.env.TA_URL}/process_chat`,
                    data:taParams,
                    method:'POST'
                }
                let _logText = `[expired TA] [options][${params.roomid}] = ${JSON.stringify(options)}`
                this.logService.write(_logText,'INFO')
                try{
                    const response = await this.apiService.sendAxios(options)
                    _logText = `[expired TA] [response][${params.roomid}] = ${JSON.stringify(response)}`
                    this.logService.write(_logText,'INFO')
                    let _data = {} as any
                    _data.topic = `ta`
                    if(response.data.code && response.data.code === 'NON-TARGET'){
                        _data.code = 'OK'
                        _data.CONTENT_CUSTOMER = '고객발화 없음'
                        _data.CONTENT_AGENT = '고객의 발화없이 무응답 종결'
                        _data.UID = params.roomid
                    }else{
                        if(response.data.successYN){
                            // data.topic = `${roomInfo.id}_ta` 
                            _data = response.data.data
                            _data.code = 'OK'
                        }else{
                            _data.code = 'NG'
                        }
                    }
                    this.chatmqttService.chatTa(_data)
                }catch(err){
                    const logText = `[CHAT TA][ERROR][${params.roomid}] = ${err.message || err}`; // err.message를 사용하여 오류 메시지만 추출
                    const logText1 = `[CHAT TA][ERROR][${params.roomid}] = ${JSON.stringify(err, null, 2)}`; // JSON.stringify로 상세한 정보 기록
                
                    this.logService.write(logText, 'ERROR');
                    this.logService.write(logText1, 'ERROR');
                    console.info(`ta pub error =>${err}`)
                }
            }else{
                resData['message'] = '진행중인 채팅룸을 찾을 수 없음'
            }
        }


        // if(roomRes['list'].length == 0 ){
        //     resData['message'] = '진행중인 채팅룸을 찾을 수 없음'
        // }

    }

    async getChatRoom(params){
        const resData = {
            code:'OK',
            message:'처리가 완료 되었습니다.',
            data:{}
        }
        const projCd = params['projCd']
        const mallId = params['mallId']
        const operatorId = params['operatorId']
        const getRoomParams={projCd,mallId,operatorId,alive:1}
        const getRoomRes = await this.chatRepository.getChatRoom(getRoomParams)
        if(getRoomRes['code'] != 'OK'){
            resData['code'] = 'NG'
            resData['message'] = '채팅방 조회 실패'
            resData['data'] = getRoomRes['message']
        }else{
            resData['data'] = getRoomRes['list']
        }
        return resData
    }

    async expiredForce(params){
        const handleParams:any = {topic:params.topic,pubId:params.pubId};
        try{
            const resData = {
                code:'OK',
                message:'처리가 완료 되었습니다.',
                data:{}
            }
            const list = params['list']||[]
            
            const failList = []
            if(list.length > 0 ){

                for(const info of list){
                    console.log(`expireForce Info`,info);
                    
                    let msgRes
                    if(info.chattype == '01'){
                        msgRes = await this.kakaochatService.sendMessage(info)
                    }else if(info.chattype == '02'){
                        const chat = {
                            roomid:info.roomid,
                            isoperator:1,
                            name:info.userNm,
                            type:'chat',
                            actUserId:params.actionParams.actUserId||'',
                            data:info.message,
                            createdAt:await this.chatutilService.setDateFormat('string','yyyyMMddHHmmss')
                        }
                        msgRes = await this.chatRepository.setChatData(chat)
                    }
                    if(msgRes['code'] == 'OK'){
                        const roomid = info['roomid']
                        const userKey = info['userKey']
                        const chatKey = info['chatKey']
                        const middleCompany = info['middleCompany']||'SPECTRA'
                        const senderKey = info['chatKey']
                        const userId = info['userId']
                        const chatEndParams = {
                            userKey,
                            senderKey,
                            middleCompany
                        }
                        let reqExpiredRes
                        if(info.chattype == '01'){
                            reqExpiredRes = await this.kakaochatService.sendChatEnd(chatEndParams)
                            if(reqExpiredRes['status'] != 1){
                                resData['code'] = 'NG'
                                resData['message'] = '종료요청 실패'
                                info['mssage'] = reqExpiredRes['mesage']
                                failList.push(info)
                            }
                        }else if(info.chattype == '02'){
                            const _roomInfo:any = await this.chatRepository.getChatRoom(info);

                            console.log(`_roomInfo ==>${JSON.stringify(_roomInfo)}`);

                            await this.setRoomComplete(_roomInfo.data[0])
                            const getChatParams = {gb:'01',roomid:info.roomid}
                            const getChatRes:any = await this.chatRepository.getChatDatas(getChatParams)
                            console.log(`expired Force getChatRes=>${JSON.stringify(getChatRes)}`);
                            
                            if(getChatRes.code != 'OK' ){
                                resData.code = 'NG'
                                resData.message = 'MetaCHAT 채딩데이터 조회 실패'
                            }else{
                                const messageParams={
                                    chattype:info.chattype,
                                    data:getChatRes.data,
                                    middleCompany:info.middleCompany||'SPECTRA',
                                    projCd:info.projCd,
                                    roomid,
                                    senderKey:chatKey,
                                    mallId:info.mallId,
                                    userId:info.userId,
                                    userKey:userKey,
                                    endGb:info.endGb||'',
                                    pubId:params.pubId,
                                    dataBlock:''
                                } as any
                                await this.chatmqttService.receiveMessage(messageParams)
                                // setTimeout(async () => {
                                    const mqttParams = {...messageParams,...{subTopic:'expiredForce'}}
                                    const timestamp = new Date().getTime()
                                    const request_id = `forceExpired_${roomid}_${timestamp}`
                                    const chat_room_uid = roomid.toString()
                                    const taParams = {request_id,chat_room_uid}
                                    const options = {
                                        url : `${process.env.TA_URL}/process_chat`,
                                        data:taParams,
                                        method:'POST'
                                    }
                                    let _logText =`[Force expired TA][${chat_room_uid}] [options] = ${JSON.stringify(options)}` 
                                    this.logService.write(_logText,'INFO')
                                    const response = await this.apiService.sendAxios(options)
                                    _logText = `[Force expired TA][${chat_room_uid}] [response] = ${JSON.stringify(response)}`
                                    this.logService.write(_logText,'INFO')
                                    let data = {} as any
                                    data.topic = `ta`
                                    if(response.data.code && response.data.code === 'NON-TARGET'){
                                        data.topic = `ta`
                                        data.code = 'OK'
                                        data.CONTENT_CUSTOMER = '고객발화 없음'
                                        data.CONTENT_AGENT = '고객의 발화없이 무응답 종결'
                                        data.UID = roomid
                                        this.chatmqttService.chatTa(data)
                                    }else{
                                        if(response.data.successYN){
                                            data = response.data.data
                                            data.code = 'OK'
                                            data.topic = `ta`
                                            // data.topic = `${roomInfo.id}_ta`
                                            this.chatmqttService.chatTa(data)
                                        }
                                    }
                                    // await this.chatmqttService.receiveSurvey(mqttParams)
                                    await this.chatmqttService.expired(mqttParams)
                                // }, 300);
                            }
                        }

                        
                        const setRoomParams = {id:roomid,lastchatuser:'operator',memo:'Y',alive:0}
                        const setRoomRes = await this.chatRepository.setRoomInfo(setRoomParams)
                        if(setRoomRes['code'] != 'OK'){
                            info['message'] = setRoomRes['message']
                            resData['message'] = '채팅방 정보변경 처리실패'
                            resData['code'] = 'NG'
                            failList.push(info)
                        }
                    }else{
                        info['message'] = msgRes['message']
                        resData['code'] = 'NG'
                        resData['message'] = '종료 안내 메시지 발송실패'
                        failList.push(info)
                    }

                }
            }
            resData['data'] = failList
            handleParams["res"] = resData
            await this.chatmqttService.callbackHandle(handleParams);

            return resData
        }catch(err){
            //const params = {topic:this.topic,pubId:this.pubId,}
            handleParams["error"] = err;
            await this.chatmqttService.errorHandle(handleParams)
        }
    }

    async getChatData(params){
        params['actUserId'] = (params['actionParams']) ? params['actionParams']['actUserId'] :params['userId']
        return await this.chatRepository.getChatDatas(params)
    }

    // @Cron('*/1 * * * * ',{name:'TriggerExpired'})
    async checkTriggerTarget(){
        try{
            this.isTrigger = true
            const params={
                gb:'05',
                projCd:'',
                mallId:'',
                channelid:'',
                chatKey:'',
                actUserId:'SYSTEM',
                chatGb:'SCENARIO'
            }
            const agentRes = await this.chatRepository.getChatChuriData(params)
            const list = agentRes['data'] ||[]
            if(list && list.length > 0){
                for(const info of list){
                    const chatPrams = {
                        gb:'01',
                        projCd:info.projCd,
                        channelid:info.channelid,
                        roomid:info.roomid,
                        // chattype:'02',
                        actUserId:'SYSTEM'
                    }
                    if(info['wtriggeryn'] == 'Y' && info['sttriggermsg'] == 0){

                        //trigger start target 로그 적재 
                        const _logText = `[Trigger][StartMessage][${info.roomid}] : ${JSON.stringify(info)}`
                        await this.logService.write(_logText,'INFO')
                        
                        info['triggerGb'] = 'W'
                        const setRoomParams = {
                            id:info['roomid'],
                            stTriggerMsg:1
                        }
    
                        let res;
                        if(info.chattype == '01'){
                            res = await this.kakaochatService.sendTriggerMsg(info)
                        }else{
                            res = await this.metachatService.sendTriggerMsg(info)
                        }
                        if(res.code == 'OK'){
                            await this.updateChatRoom(setRoomParams)
                            const chatRes:any = await this.chatRepository.getChatDatas(chatPrams)
                            let mqttParams = {
                                roomid:info.roomid,
                                data:chatRes.data
                            }
                            await this.chatmqttService.receiveMessage(mqttParams)
    
                        }
                    }else if(info['etriggeryn'] == 'Y' && info['edtriggermsg'] == 0){
                        //trigger end target 로그 적재 
                        const _logText = `[Trigger][EndMessage][${info.roomid}] : ${JSON.stringify(info)}`
                        await this.logService.write(_logText,'INFO')

                        info['triggerGb'] = 'E'
                        let res:any
                        if(info.chattype == '01'){
                        }else{
                            res = await this.metachatService.sendTriggerMsg(info)
                        }
                        if(res.code === 'OK'){
                            const chatRes:any = await this.chatRepository.getChatDatas(chatPrams)
                            const _info = info
                            _info.id = _info.roomid
                            _info.edTriggerMsg = 1
                            await this.setRoomComplete(_info)
                            let mqttParams = {
                                roomid:_info.roomid,
                                data:chatRes.data,
                                triggerMent:true
                            } as any
                            
                            await this.chatmqttService.receiveMessage(mqttParams)
                            // await this.chatmqttService.handleChat(mqttParams)
                            // setTimeout( async () => {
                            let _mqttParams= {roomid:info.roomid,subTopic:`trigger`,triggerExpired:true}
                            this.chatmqttService.expired(_mqttParams)
                            const timestamp = new Date().getTime()
                            const requestId = `trigger_${info.id}_${timestamp}`
                            const taParams = {
                                request_id :requestId,
                                chat_room_uid:info.roomid
                            }
                            const options = {
                                url : `${process.env.TA_URL}/process_chat`,
                                data:taParams,
                                method:'POST'
                            }
                            let _logText = `[trigger expired TA] [${info.roomid}] [options] = ${JSON.stringify(options)}`
                            this.logService.write(_logText,'INFO')
                            const response = await this.apiService.sendAxios(options)
                            _logText = `[trigger expired TA] [${info.roomid}] [response] = ${JSON.stringify(response)}`
                            this.logService.write(_logText,'INFO')
                            let _data = {} as any
                            _data.topic = `ta`
                            if(response.data.code && response.data.code === 'NON-TARGET'){
                                _data.code = 'OK'
                                _data.CONTENT_CUSTOMER = '고객발화 없음'
                                _data.CONTENT_AGENT = '고객의 발화없이 무응답 종결'
                                _data.UID = info.roomid
                            }else{

                                if(response.data.successYN){
                                    // data.topic = `${roomInfo.id}_ta` 
                                    _data = response.data.data
                                    _data.code = 'OK'
                                }else{
                                    _data.code = 'NG'
                                }
                            }
                            this.chatmqttService.chatTa(_data)
                            // }, 1000);
    
                        }
                    }
                }
            }
        }catch(error){
            const _logText =`[Trigger Error]: ${JSON.stringify(error)}`
            await this.logService.write(_logText,'ERROR')
        } finally{
            this.isTrigger = false
        }


    }

    async setChatDelay(params){
        return await this.chatRepository.setChatDelay(params)
    }


    // @Cron('*/1 * * * * ',{name:'sessionClose'})
    async sessionCloseTarget(){
        try{
            this.isNoactionTrigger = true
            const params={
                gb:'06',
                projCd:'',
                mallId:'',
                channelid:'',
                chatKey:'',
                actUserId:'SYSTEM',
                chatGb:'SCENARIO'
            }
            const sessionCheckRes:any = await this.chatRepository.getChatChuriData(params)
            const targetList = sessionCheckRes.data
            if(targetList && targetList.length > 0){                
                for(const target of targetList){
                    //무응답 대상 종료대상 로그 적재
                    const _logText = `[No Action Trigger][EndMessage][${target.roomid}] : ${JSON.stringify(target)}`
                    await this.logService.write(_logText,'INFO')
                    
                    const chatParams = {
                        roomid:target.roomid,
                        isoperator:true,
                        type:'system',
                        name:'system',
                        filename:'',
                        data :`5분 동안 대화가 없어 채팅이 종료되었습니다. 추가 문의사항이 있으시다면 언제든 새로운 채팅을 시작해 주세요. 좋은 하루 보내세요! 😊`,
                        createdAt: await this.chatutilService.setDateFormat('string','yyyyMMddHHmmss')                    
                    }
                    const response:any = await this.chatRepository.setChatData(chatParams)
                    if(response.code == 'OK'){
                        const _target = _.cloneDeep(target)
                        _target.lastchatuser = 'system'
                        _target.id = _target.roomid
    
                        await this.setRoomComplete(_target)
                        let chatParams = {gb:'01',projCd:target.projCd,channelid:target.channelid,roomid:target.roomid,actUserId:'SYSTEM'}
                        const chatRes:any = await this.chatRepository.getChatDatas(chatParams)                    
                        let receiveChatParam = {roomid:target.roomid,data:chatRes.data} as any
                        await this.chatmqttService.receiveMessage(receiveChatParam)
                        // setTimeout(async () => {
                            let mqttParams = {roomid:target.roomid} as any
                            if(target.operatocallyn == 'Y'){
                                mqttParams.subTopic='sessionTimeout'
                            }else{
                                mqttParams.subTopic='NotOperatorSessionTimeout'
                            }
                            this.chatmqttService.expired(mqttParams)
    
                            const timestamp = new Date().getTime()
                            const requestId = `noaction_${target.roomid}_${timestamp}`
                            const taParams = {
                                request_id :requestId,
                                chat_room_uid:target.roomid
                            }
                            const options = {
                                url : `${process.env.TA_URL}/process_chat`,
                                data:taParams,
                                method:'POST'
                            }
                            let _logText = `[expired TA] [${target.roomid}] [options] = ${JSON.stringify(options)}`
                            this.logService.write(_logText,'INFO')
                            try{
                                const response = await this.apiService.sendAxios(options)
                                _logText = `[expired TA] [${target.roomid}] [response] = ${JSON.stringify(response)}`
                                this.logService.write(_logText,'INFO')
                                let _data = {} as any
                                _data.topic = `ta`
                                if(response.data.code && response.data.code === 'NON-TARGET'){
                                    _data.code = 'OK'
                                    _data.CONTENT_CUSTOMER = '고객발화 없음'
                                    _data.CONTENT_AGENT = '고객의 발화없이 무응답 종결'
                                    _data.UID = target.roomid
                                }else{
                                    if(response.data.successYN){
                                        // data.topic = `${roomInfo.id}_ta` 
                                        _data = response.data.data
                                        _data.code = 'OK'
                                    }else{
                                        _data.code = 'NG'
                                    }
                                }
                                this.chatmqttService.chatTa(_data)
                            }catch(error){
                                _logText = `[expired TA] [${target.roomid}] [ERROR] = ${JSON.stringify(response)}`
                                await this.logService.write(_logText,'ERROR')
                            }
                        // }, 1000);
    
                    }
    
                }
            }
        }catch(error){
            const _logText =`[No Action Trigger Error]: ${JSON.stringify(error)}`
            await this.logService.write(_logText,'ERROR')
        }finally{
            this.isNoactionTrigger = false
        }
        
    }

    async sendSurvey(params){
        const mqttParams = {}  as any
        mqttParams.topic = params.topic
        mqttParams.pubId = params.pubId
        mqttParams.customerId = params.customerId
        mqttParams.roomid = params.roomid
        try{
            const _params = _.cloneDeep(params)
            _params.gb = '04'
            _params.scriptGb = '01'
            _params.useYn='Y'
            _params.pageNo = 0
            _params.pageRow =100

            const responseSurveyInfo:any = await this.chatRepository.getSurveyInfo(_params)
            if(responseSurveyInfo.code != 'OK'){
                mqttParams.error = responseSurveyInfo.message
                await this.chatmqttService.errorHandle(mqttParams)
            }else{
                const qList = responseSurveyInfo.data
                let tempQno = ''
                for(const qData of qList){
                    let obj = {} as any
                    if(tempQno != qData.qNo){
                        obj.projCd = params.projCd
                        obj.scriptNo = qData.scriptNo
                        obj.mid = params.roomid
                        obj.qNo = qData.qNo
                        obj.customerId = params.customerId
                        if(qData.answType == '01'){
                            obj.aNo = params.optional
                            tempQno = qData.qNo
                            await this.chatRepository.setSurveyInfo(obj)
                        }else if(qData.answType == '03'){
                            obj.aText = params.descriptive
                            tempQno = qData.qNo
                            await this.chatRepository.setSurveyInfo(obj)
                        }
                    }

                }

                let roomInfo:any = await this.chatRepository.getChatRoom(params)
                roomInfo = roomInfo.data[0]
                if(!roomInfo.alive){
                    params.subTopic = 'EXPIRED'
                }else{
                    const chatParams = {
                        roomid:params.roomid,
                        isoperator:0,
                        name:'SYSTEM',
                        type:'system',
                        actUserId:'system',
                        createdAt: await this.chatutilService.setDateFormat('string','yyyyMMddHHmmss'),
                        data:'고객님이 종료 하였습니다.'
                    }
    
                    await this.chatRepository.setChatData(chatParams)
                    const getChatDataParams = _.cloneDeep(params)
                    getChatDataParams.gb = '01'
                    const getChatDataRes:any = await this.chatRepository.getChatDatas(getChatDataParams)
                    if(getChatDataRes.code == 'OK'){
                        mqttParams.data = getChatDataRes.data
                        await this.chatmqttService.receiveMessage(mqttParams)
                        const roomCompleteParams = _.cloneDeep(params)
                        roomCompleteParams.id = roomCompleteParams.roomid
                        await this.setRoomComplete(roomCompleteParams)
                        mqttParams.subTopic = params.subTopic
                        
                    }else{
                        mqttParams.error = getChatDataRes.message
                        await this.chatmqttService.errorHandle(mqttParams)
                    }
                }
                await this.chatmqttService.expired(params)

            }
        }catch(error){
            mqttParams.error = error
            await this.chatmqttService.errorHandle(mqttParams)
        }


    }

    async metachatFileUpload(file,params){
        // const resData:ResultDataDto = {code:'OK',message:'처리가 완료 되었습니다.',data:{}}
        // const _params = JSON.parse(_.cloneDeep(params.info))
        // const fileParams = {
        //     targetType: _params.targetType,
        //     targetId:_params.targetId,
        //     userId:_params.actUserId,
        //     projCd:_params.projCd,
        //     id:'',
        //     delYn:'N',
        //     gb:'01'
        // }

        // const res:any = await this.fileService.fileUpload(file[0],fileParams)
        // if(res.code != 'OK'){
        //     resData.code = 'NG'
        //     resData.message = res.message
        // }else{
        //     resData.data = {fileId:res.data.id}
        // }
        // return resData
    }



    //상담종료 대기
    async chatEndDelay(params) {
        const handleParams:any = {topic:params.topic,pubId:params.pubId};
        try{
            const res:any = await this.chatRepository.chatEndDelay(params)
            if(res.code == "OK") {
                res["flagYn"] = params.flagYn;
                handleParams["res"]  = res;
                console.info(handleParams)
                await this.chatmqttService.callbackHandle(handleParams);
            }else{
                const message = res.message||"";
                throw new Error(message);
            }
        }catch(e){
            handleParams["error"] = e + "";
            await this.chatmqttService.errorHandle(handleParams)
        }
    }

    async chatAdmReq(params) {
        const handleParams:any = {topic:params.topic,pubId:params.pubId};
        try{
            const res:any = await this.chatRepository.chatAdmReq(params)
            if(res.code == "OK") {
                res["reqtype"]  = params.reqtype;
                res["adminid"]  = params.adminid;
                handleParams["res"]      = res;
                await this.chatmqttService.callbackHandle(handleParams);
                //요청 들어온거 알림.. 나중에 필요하면 sub 하고 아니면 안해도됨..
                await this.chatmqttService.chatAdmReq(handleParams);
            }else{
                const message = res.message||"";
                throw new Error(message);
            }
        }catch(e){
            handleParams["error"] = e + "";
            await this.chatmqttService.errorHandle(handleParams)
        }
    }

    async chatMsgBlock(params) {
        //disp_yn == 'N'

        const handleParams:any = {topic:params.topic,pubId:params.pubId};
        try{
            const res:any = await this.chatRepository.chatMsgBlock(params);
            if(res.code == "OK") {
                const chatInfo:any = await this.chatRepository.getChatDatas({gb : "01", roomid : params.roomid, chatid : params.chatid});
                res["data"] = chatInfo.data ? chatInfo.data[0] : {};
                handleParams["res"]  = res;
                await this.chatmqttService.callbackHandle(handleParams);
                 if(params.dispyn === 'N'){
                    const topic = `chatblock_${res.data.roomid}`
                    const pubId = params.pubId
                    const _params = {topic,pubId,data:res.data,roomid:res.data.roomid}
                    await this.chatmqttService.chatblock(_params)
                 }
            }else{
                const message = res.message||"";
                throw new Error(message);
            }
        }catch(e){
            handleParams["error"] = e + "";
            await this.chatmqttService.errorHandle(handleParams)
        }
    }

    async checkRoom(params){
        const mqttParams = {} as any
        mqttParams.topic = params.topic
        mqttParams.pubId = params.pubId
        mqttParams.subTopic = params.subTopic||''
        mqttParams.customerId = params.customerId
        mqttParams.state = ''
        try{

            if((!params.roomid || params.roomid == '' ) && (!params.userkey || params.userkey == '' ) ){
                const _params = {topic:params.topic,pubId:params.pubId,error:`CutomerId false && roomid false`}
                await this.chatmqttService.errorHandle(_params)
            }else{
                const resData = {code:'OK',message:'조회가 완료 되었습니다',data:{} as any}
                const response:any = await this.chatRepository.checkRoom(params)
                if(response.code == 'OK'){
                    if(response.data.length > 0){
                        const roomInfo = response.data[0]
                        resData.data.roomid = roomInfo.id
                        if(roomInfo.alive == 1){
                            resData.data.roomInfo = roomInfo
                            if(roomInfo.operatorcallyn === 1){
                                mqttParams.state = 'CHAT'
                            }else{
                                mqttParams.state = 'BOT'
                            }
                        }else{
                            mqttParams.state= 'EXPIRED'
                        }
                    }else{
                        mqttParams.state = 'NOTEXIST'
                    }
                    mqttParams.data = response.data[0]
                    await this.chatmqttService.callbackHandle(mqttParams)
                }else{
                    const _params = {topic:params.topic,pubId:params.pubId,error:response.message}
                    await this.chatmqttService.errorHandle(_params)
                }
                
            }

        }catch(error){
            const _params = {topic:params.topic,pubId:params.pubId,error}
            await this.chatmqttService.errorHandle(_params)
        }
    }

    async setRoomData(params) {
        const handleParams:any = {topic:params.topic,pubId:params.pubId};
        try{
            params["id"] = (params["id"]) ? params["id"] : params["roomid"];
            console.info("params",params);
            const res:any = await this.chatRepository.setRoomInfo(params);
            if(res.code == "OK") {
                handleParams["res"]  = res;
                await this.chatmqttService.callbackHandle(handleParams);
            }else{
                const message = res.message||"";
                throw new Error(message);
            }
        }catch(e){
            handleParams["error"] = e + "";
            await this.chatmqttService.errorHandle(handleParams)
        }
    }

    async getChatList(params){
        const mqttParams = {}  as any
        mqttParams.topic = params.topic
        mqttParams.pubId = params.pubId
        mqttParams.roomid = params.roomid
        mqttParams.subTopic = params.subTopic||''
        try{
            // const resData = {code:'OK',message:'조회가 완료 되었습니다',data:[]}
            const _params = _.cloneDeep(params)
            _params.gb ='01'
            const response:any = await this.chatRepository.getChatDatas(_params)

            if(response.code != 'OK' ){
                mqttParams.error = response.message
                await this.chatmqttService.errorHandle(mqttParams)
            }else{
                let list = []
                for(const data of response.data){
                    let addFlag = true 
                    let chatbotdata = []
                    if(data.type == 'chatbot'){
                        let _chatbotdata = JSON.parse(data.chatbotdata)
                        chatbotdata = _chatbotdata.filter((d)=>{return d.type !== 'A'})
                        //api 호출 블럭은 제외 시켜야 됨
                        if(chatbotdata.length === 0){
                            addFlag = false
                        }
                        //채팅방 이력에서 챗봇 상태일 때 공통 블럭을 붙여줌
                        let id = this.configService.get('chatbot.commonBlock')
                        const mainYn = (data.chatbotblock === '167') ? 'Y' :'N'
                        const blockParams = {projCd:'SAAS3002',channelid :params.channelid,mainYn:'N',id}
                        const commonBlockRes:any = await this.chatRepository.getChatbot(blockParams)
                        let commonBlock:any = commonBlockRes.data[0]
                        let _commonBlock = {} as any
                        _commonBlock.chatbotdata = commonBlock.data||'[]'
                        if(mainYn === 'Y'){
                            let tempCommonBlock = JSON.parse(_commonBlock.chatbotdata)
                            tempCommonBlock = tempCommonBlock.filter((d)=>{return d.type === 'U'})
                            _commonBlock.chatbotdata = JSON.stringify(tempCommonBlock)
                        }
                        if (!data.commonBlock) {
                            data.commonBlock = {} as any;
                        }
                        data.commonBlock =_commonBlock
                        data.chatbotdata = JSON.stringify(chatbotdata)
                    }
                    if(addFlag){
                        list.push(data)
                    }
                }
                mqttParams.data = list
                await this.chatmqttService.chatList(mqttParams)
            }
        }catch(error){
            mqttParams.error = error
            await this.chatmqttService.errorHandle(mqttParams)
        }
    }


    async getChatListApi(params){
        const response = {code:'OK',message:'조회가 완료 되었습니다',data:[]}
        try{
            const res:any = await this.chatRepository.getChatDatas(params)
            if(res.code != 'OK'){
                response.code = 'NG'
                response.message = res.mesage
            }else{
                let list = []
                for(const data of res.data){
                    let chatbotdata = []
                    if(data.type == 'chatbot'){
                        let _chatbotdata = JSON.parse(data.chatbotdata)
                        chatbotdata = _chatbotdata.filter((d)=>{return d.type !== 'A'})
                        data.chatbotdata = JSON.stringify(chatbotdata)
                    }
                    list.push(data)
                }

                response.data = list
            }
        }catch(error){
            const logText = `[ChatService][getChatListApi][ERROR]=>${error}`
            await this.logService.write(logText,'ERROR')
        }
        return response
    }
    async block(params){
        const resData = {code :'OK',message:'처리가 완료 되었습니다.'}
        const mqttParams = {} as any
        mqttParams.customerId = params.customerId
        try{
            const chatParams = {
                roomid:params.roomid,
                name:params.customerId,
                isoperator:1,
                type:'system',
                createdAt:await this.chatutilService.setDateFormat('string','yyyyMMddHHmmss'),
                data:'더이상 상담진행이 불가하여 사용자차단 등록을 실시 합니다',
                filename:''
            }

            const setChatRes:any = await this.chatRepository.setChatData(chatParams)
            if(setChatRes.code != 'OK'){
                resData.code = 'NG'
                resData.message = setChatRes.message
            }else{
                mqttParams.topic = `block_${params.customerId}`
                const getChatRes:any = await this.getChatData(params)
                mqttParams.data = getChatRes.data
                await this.chatmqttService.block(mqttParams)
            }
            return resData
        }catch(error){
            const logText = `[ChatService block]=>${error}`
            this.logService.write(logText,'ERROR')
        }
    }

    async sendApi(params){
        const url = `${this.configService.get('api.url')}${params.path}`
        const options = {method:'POST',url,data:params}
        console.log(`sendApi options =>${JSON.stringify(options)}`);
        try{
            const response = await this.apiService.sendAxios(options)
            if(response.data.data.errorMessage){
                return []
            }else{
                // if(response.data.data.length > 0 ){
                //     const list = response.data.data||[]
                    return response.data.data
                // }
            }
        }catch(error){

        }
    }

    async delivery(params){
        const resData ={code:'OK',message:'',data :{} as any}
        const options  = {
            url :`${this.configService.get('api.url')}/api/v1/product/traceInfoByInvoice`,
            data : {invoiceNo:params.invoiceNo,logisticsCode:params.logisticsCode,isUseGoodsFlow:params.isUseGoodsFlow},
            method:'POST'
        }
        console.log(`options = >${JSON.stringify(options)}`);
        
        try{
            const deliveryRes = await this.apiService.sendAxios(options)
            console.log(`deliveryRes =>${JSON.stringify(deliveryRes)}`);
            
            if(deliveryRes && deliveryRes.data.code === 'OK' ){
                resData.data = deliveryRes
                return resData
            }else{
                // const setChatParams = {
                //     roomid:params.roomid,
                //     name: 'system',
                //     type:'system',
                //     data:'배송조회를 실패 하였습니다',
                //     isoperator:true,
                //     createdAt: await this.chatutilService.setDateFormat('string','yyyyMMddHHmmss')
                // }
                // const setChatRes:any = await this.chatRepository.setChatData(setChatParams)
                // if(setChatRes.code === 'OK'){
                //     const _params = _.cloneDeep(params)
                //     _params.gb='01'
                //     const getChatDataRes:any = await this.chatRepository.getChatDatas(_params)
                //     if(getChatDataRes.code === 'OK'){
                //         mqttParams.roomid = params.roomid
                //         mqttParams.data = getChatDataRes.data
                //         await this.chatmqttService.receiveMessage(mqttParams)
                //     }
                // }else{
                    resData.code = 'NG'
                    resData.message = deliveryRes.message
                    return resData
                // }
            }
        }catch(error){
            resData.code = 'NG'
            resData.message = error
            return resData
            // await this.chatmqttService.errorHandle(mqttParams)
        }
    }
    // async delivery(params){
    //     let mqttParams = {} as any
    //     mqttParams.topic = params.topic
    //     mqttParams.pubId = params.pubId
    //     mqttParams.customerId = params.customerId
    //     mqttParams.subTopic = params.subTopic
    //     console.log(`params =>${JSON.stringify(params)}`);
    //     const options  = {
    //         url :`${this.configService.get('api.url')}/api/v1/product/traceInfoByInvoice`,
    //         data : {invoiceNo:params.invoiceNo,logisticsCode:params.logisticsCode,isUseGoodsFlow:params.isUseGoodsFlow},
    //         method:'POST'
    //     }
    //     console.log(`options = >${JSON.stringify(options)}`);
        
    //     try{
    //         const deliveryRes = await this.apiService.sendAxios(options)
    //         console.log(`deliveryRes =>${JSON.stringify(deliveryRes)}`);
            
    //         if(deliveryRes && deliveryRes.data.code === 'OK' ){
    //             mqttParams.data = deliveryRes
    //             await this.chatmqttService.callbackHandle(mqttParams)
    //             return mqttParams
    //         }else{
    //             const setChatParams = {
    //                 roomid:params.roomid,
    //                 name: 'system',
    //                 type:'system',
    //                 data:'배송조회를 실패 하였습니다',
    //                 isoperator:true,
    //                 createdAt: await this.chatutilService.setDateFormat('string','yyyyMMddHHmmss')
    //             }
    //             const setChatRes:any = await this.chatRepository.setChatData(setChatParams)
    //             if(setChatRes.code === 'OK'){
    //                 const _params = _.cloneDeep(params)
    //                 _params.gb='01'
    //                 const getChatDataRes:any = await this.chatRepository.getChatDatas(_params)
    //                 if(getChatDataRes.code === 'OK'){
    //                     mqttParams.roomid = params.roomid
    //                     mqttParams.data = getChatDataRes.data
    //                     await this.chatmqttService.receiveMessage(mqttParams)
    //                 }
    //             }else{
    //                 mqttParams.error = deliveryRes.message
    //                 await this.chatmqttService.errorHandle(mqttParams)
    //             }
    //         }
    //     }catch(error){
    //         mqttParams.error = error
    //         await this.chatmqttService.errorHandle(mqttParams)
    //     }
    // }

    async metachatDecrypt(params){
        try{
            console.log(`params.payload=>${params.payload}`);
            
            const decrypt = await this.cryptoService.kolonDecrypt(params.payload)
            console.log(`decrypt=>${decrypt}`);
            
            let obj = _.cloneDeep(params) as any
            const strArr = decrypt.split(`&`)
            for(const str of strArr){
                const arr = str.split('=')
                obj[arr[0]] = arr[1]
            }
            return obj
        }catch(error){
            let logText = `metachatDecrypt ERROR payload=>${JSON.stringify(params)}`
            this.logService.write(logText,'ERROR')
            
        }
    }

    async getChatHistory(params){
        const response = {
            result:'success',
            message:'조회가 완료 되었습니다',
            data :[] as any,
        }

        const res:any = await this.chatRepository.getChatHistory(params)
        
        
        if(res.code == 'OK'){
            response.data = res.data
        }else{
            response.result = 'fail'
            response.message = res.message
        }
        return response
    }

    async chatRead(params){
        let mqttParams = {
            topic :params.topic,
            pubId:params.pubId,
            subTopic:params.subTopic,
            ids:params.ids,
            roomid:params.roomid
        } as any
        
        try{
            const list = params.ids
            if(list.length > 0){
                for(const data of list){
                    const info = {gb:'03',flagYn:'Y',roomid:data,userId:'CHAT-SYSTEM'}
                    await this.chatRepository.setChatChuriData(info)
                }
            }
            await this.chatmqttService.chatRead(mqttParams)

        }catch(error){
            mqttParams.error = error
            const logText = `[ChatService][chatRead][ERROR]=>${JSON.stringify(error)}`
            await this.logService.write(logText,'ERROR')
            await this.chatmqttService.errorHandle(mqttParams)
        }
    }


    async checkSession(params){
        console.info(`params =>${JSON.stringify(params)}`)
        const payload = params.payload
        const resData = {code:'OK',message:'인증이 완료 되었습니다.'}
        try{
            const decrypt = await this.cryptoService.kolonDecrypt(payload)
            console.info(`decrypt =>${decrypt}`)
            let obj = {} as any
            const strArr = decrypt.split(`&`)
            for(const str of strArr){
                const arr = str.split('=')
                obj[arr[0]] = arr[1]
            }
            console.info(`obj =>${JSON.stringify(obj)}`)
            console.info(`obj.expire=>${obj.expire}`)
            const isExpired = await this.chatutilService.isExpired(obj.expire)
            //개발서버 임시 제외
            // if(isExpired){
            //     resData.code ='NG'
            //     resData.message = '인증이 만료 되었습니다.'
            // }

            return resData
        }catch(error){
            console.info(`error=>${error}`)
            console.info(`error=>${JSON.stringify(error)}`)
            const logText = `[ChatService][checkSession] ERROR:${JSON.stringify(error)}`
            await this.logService.write(logText,'ERROR')
        }

    }

    async chatClose(params){
        let mqttParams = {} as any
        mqttParams = _.cloneDeep(params)
        try{
            mqttParams.topic = `close_${params.roomid}`
            await this.chatmqttService.chatClose(mqttParams)
        }catch(error){
            const _params = {topic:params.topic,pubId:params.pubId,error}
            await this.chatmqttService.errorHandle(_params)
        }
    }
}

