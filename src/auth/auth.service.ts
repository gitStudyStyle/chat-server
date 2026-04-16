import { HttpException, HttpStatus, Injectable } from '@nestjs/common';
import {SHA3 as sha3} from 'crypto-js';
import * as fs from 'fs'
import { join } from 'path';
import { ApiResDto } from './strategy/dto/api.res.dto';



@Injectable()
export class AuthService {
    constructor(){}

    async validateApiKey(apiKey:string):Promise<any>{
        const filePath = `${join(__dirname,'../../')}/apiKey.config.json`
        let readFile = await fs.readFileSync(filePath)
        let jsonData = await JSON.parse(JSON.parse(`${JSON.stringify(`${readFile}`)}`))
        return  (jsonData.find(d => d.apiKey == apiKey)) ? true : false

    }

    async createApiKey(projCd:string):Promise<ApiResDto>{
        const nowDate = new Date().toISOString().substring(0,10).replace(/-/g,'')
        const apiKey = await sha3(`${projCd}_${nowDate}`)
        let code,message,data    
        const filePath = `${join(__dirname,'../../')}/apiKey.config.json`
        let readFile = await fs.readFileSync(filePath)
        let jsonData = await JSON.parse(JSON.parse(`${JSON.stringify(`${readFile}`)}`))
        if(!jsonData){
            throw new HttpException('apiKey file read fail',HttpStatus.NOT_FOUND)
        }
        let dupChk = jsonData.find(d => d.projCd == projCd)
        if(dupChk){
            code = "ng",
            message="기등록된 프로젝트",
            data={}
        }else{
            jsonData.push({projCd,apiKey:`${apiKey}`})
            try{
                fs.writeFileSync(filePath,JSON.stringify(jsonData))
                code = "ok"
                message = "apiKey 생성"
                data = `${apiKey}`
            }catch(err){
                code = "ng"
                message = "apiKey file write fail"
                data = `${apiKey}`
            }

        }
        const resData:ApiResDto={
            code,
            message,
            data
        }

        return resData
        
    }
}
