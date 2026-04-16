import { Injectable } from '@nestjs/common';
import { FileRepository } from './file.repository';
import * as _ from 'lodash'
import { ApiService } from 'src/api/api.service';
import { ConfigService } from '@nestjs/config';
import * as FormData from 'form-data'
import { ChatRepository } from 'src/chat/chat.repository';
import { LogService } from 'src/common/util/log.service';
import { ChatMqttService } from 'src/chat/chat.mqtt.service';


@Injectable()
export class FileService {
    constructor(
        private readonly fileRepository:FileRepository,
        private readonly apiService:ApiService,
        private readonly configService:ConfigService,
        private readonly chatRepository:ChatRepository,
        private readonly logService:LogService,
        private readonly chatmqttService:ChatMqttService
    ){}

    async setFileInfo(file,params){
        const _params = _.cloneDeep(params)
        _params.fileNm = file.originalname
        _params.fileType = file.mimetype
        _params.saveNm = file.filename
        _params.fileSize = file.size
        return await this.fileRepository.setFileInfo(_params)
    }
    async metachatFileUpload(file,params){
        const url = `${this.configService.get('api.url')}/api/v1/file/s3UploadFile`
        const formData = new FormData();
        formData.append('file', file.buffer, { filename: file.originalname });
        formData.append('path','chat')
        let response;
        const options = {
            url,
            method:'POST',
            headers:{"Content-Type": "multipart/form-data"},
            data:formData
        }
        try{
            response = await this.apiService.sendAxios(options)
            return response
        }catch(err){
            return null
        }
    }

    async metachatFileDelete(params){
        const resData = {code:'OK',message:'처리가 완료 되었습니다',data:[]}
        console.info(`file delete params=`,params)
        try{
            const setChatDataParams = {
                roomid:params.roomid,
                id:params.chatid,
                // data:this.configService.get('image.deleteImg'),
                data:`${process.env.CHAT_FRONT}/deleteimage.png`,
                filename:'삭제파일'
            }
            const setChatDataRes:any =  await this.chatRepository.setChatData(setChatDataParams)
            if(setChatDataRes.code === 'OK'){
                const _params = _.cloneDeep(params) 
                _params.gb = '01'
                const getChatDataRes:any = await this.chatRepository.getChatDatas(_params)
                console.info(`getChatDataRes ==>${JSON.stringify(getChatDataRes)}`)
                if(getChatDataRes.code === 'OK'){
                    let _data = getChatDataRes.data.filter((d) => { return d.id === params.chatid })
                    resData.data = _data
                    const mqttParams = _data[0]||{}
                    await this.chatmqttService.deleteImage(mqttParams)

                }else{
                    resData.code = 'NG'
                    resData.message = ""
                }
            }


            // }
            return resData
        }catch(error){
            const logText =`[FileService][metachatFileDelete ERROR]=>${error}`
            await this.logService.write(logText,'ERROR')
        }
        
        

    }
}
