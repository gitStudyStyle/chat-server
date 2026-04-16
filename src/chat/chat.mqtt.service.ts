import { Inject, Injectable } from "@nestjs/common";
import { info } from "console";
import { MqttService } from "nest-mqtt";
import { LogService } from "src/common/util/log.service";

@Injectable()
export class ChatMqttService{
        action = 'RESPONSE'
    constructor(
        private readonly logService:LogService,
        @Inject(MqttService) private readonly mqttService:MqttService,
    ){}


    async onChat(params){
        const topic = `onChat_${params.userId}`
        this.logService.mqttLog(this.action,topic,params)
        this.mqttService.publish(topic,params,{qos:2})
    }

    async stCouns(params){
        const topic = `stCouns_${params.userId}`
        this.logService.mqttLog(this.action,topic,params)
        this.mqttService.publish(topic,params,{qos:2})
    }

    async receiveMessage(params){
        params.triggerMent = (params.triggerMent) ? params.triggerMent : false
        const topic = params.roomid + "";
        this.logService.mqttLog(this.action,topic,params)
        this.mqttService.publish(topic,params,{qos:2})
    }



    async expired(params){
        const topic = `expired_${params.roomid}`
        this.logService.mqttLog(this.action,topic,params)
        this.mqttService.publish(topic,params,{qos:2})
    }


    async errorHandle(params){
        const topic = 'error'
        params.error = (params.error) ? params.error+"" : "";
        this.logService.mqttLog(this.action,topic,params)
        this.mqttService.publish(topic,params,{qos:2})
    }

    async stCounsCustomer(params){
        params.id = params.roomid
        const topic = `stCouns_${params.customerId}_${params.sessionId}`
        this.logService.mqttLog(this.action,topic,params)
        this.mqttService.publish(topic,params,{qos:2})
        // const logText = `[MQTT][}]${}`
    }
    async callbackHandle(params) {
        const topic = 'callback'
        this.logService.mqttLog(this.action,topic,params)
        this.mqttService.publish(topic,params,{qos:2})
    }


    async chatAdmReq(params) {
        const topic = 'chatAdmReq_' + params.adminid
        this.logService.mqttLog(this.action,topic,params)
        this.mqttService.publish(topic,params,{qos:2})
    }

    async chatList(params){
        const topic = `chatList_${params.roomid}`
        this.logService.mqttLog(this.action,topic,params)
        this.mqttService.publish(topic,params,{qos:2})
    }

    async transferExpired(params){
        const topic = `transfer_${params.roomid}`
        this.logService.mqttLog(this.action,topic,params)
        this.mqttService.publish(topic,params,{qos:2})
    }

    async block(params){
        const topic = params.topic
        this.logService.mqttLog(this.action,topic,params)
        this.mqttService.publish(topic,params,{qos:2})
    }

    async customerLogin(params){
        const topic = params.subTopic
        this.logService.mqttLog(this.action,topic,params)
        this.mqttService.publish(topic,params,{qos:2})
    }

    async chatblock(params){
        const topic = params.topic
        this.logService.mqttLog(this.action,topic,params)
        this.mqttService.publish(topic,params,{qos:2})
    }

    async receiveSurvey(params){
        const topic = `receiveSurvey_${params.roomid}`
        this.logService.mqttLog(this.action,topic,params)
        this.mqttService.publish(topic,params,{qos:2})
    }

    async deleteImage(params){
        const topic = `image_${params.roomid}`
        this.logService.mqttLog(this.action,topic,params)
        this.mqttService.publish(topic,params,{qos:2})
    }

    
    async chatRead(params){
        const topic = params.subTopic
        this.logService.mqttLog(this.action,topic,params)
        this.mqttService.publish(topic,params,{qos:2})
    }

    async chatTa(params){
        const topic = params.topic
        this.logService.mqttLog(this.action,topic,params)
        this.mqttService.publish(topic,params,{qos:2})
    }

    async chatClose(params){
        const topic = params.topic
        this.logService.mqttLog(this.action,topic,params)
        this.mqttService.publish(topic,params,{qos:2})
    }

    async publish(params){
        const topic  = params.topic
        this.logService.mqttLog(this.action,topic,params)
        this.mqttService.publish(topic,params,{qos:2})
    }
    
}
