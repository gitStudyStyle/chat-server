import { ApiProperty } from "@nestjs/swagger";
import { IsString } from "class-validator";

export class CreateApiKeyDto{
    
    @IsString()
    @ApiProperty({description:"프로젝트코드"})
    projCd:string

}