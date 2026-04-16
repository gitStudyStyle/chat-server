import { Injectable } from '@nestjs/common';
import { HttpService} from '@nestjs/axios'
import { lastValueFrom, map } from 'rxjs';
import {AxiosResponse} from 'axios'

@Injectable()
export class ApiService {
    constructor(
        private axios:HttpService
    ){}
    async sendAxios(options:any):Promise<any>{
        let response,status 
        try{
            response = await lastValueFrom(
                this.axios.request({ ...options }).pipe(
                  map((response) => {
                    return {code:'OK',status : response.status,data : response.data}
                  }),
                ),
            )
        }catch(err){
           response = {status : "ERROR",data:{code:'NG',message:`${JSON.stringify(err)}`}} 
        }
        return response
    }
}
