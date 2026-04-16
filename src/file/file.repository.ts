import { Injectable } from "@nestjs/common";
import { DbserviceService } from "src/common/util/dbservice";

@Injectable()
export class FileRepository{
    cbq = `select @code,@message`
    constructor(
        private readonly dbService:DbserviceService
    ){}    

    async setFileInfo(params){
        const query = `call spn_file_u_v01(
            '${params.gb}'
           ,'${params.projCd}'
           ,'${params.id || ''}'
           ,'${params.targetType || ''}'
           ,'${params.targetId || ''}'
           ,'${params.fileNm || ''}'
           ,'${params.saveNm || ''}'
           ,'${params.fileType || ''}'
           ,'${params.extension || ''}'
           ,'${params.fileSize || ''}'
           ,'${params.delYn || ''}'
           ,'${params.fileDesc || ''}'
           ,'${params.lang || 'ko'}'
           ,'${params.sort || '1'}'
           ,'${params.userId || ''}'
           ,@outId
           ,@code
           ,@message
       )`
       const queryParams = [
                                params.gb,params.projCd,params.id,params.targetType,params.targetId,params.fileNm,params.saveNm,params.fileType,params.extension,
                                params.fileSize,params.delYn,params.fileDesc,'ko',params.sort,params.userId
                            ] 
       this.cbq += `,@id`

       return await this.dbService.excuteProcedure(query,queryParams,this.cbq)
    }

}