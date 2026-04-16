import { ApiProperty } from "@nestjs/swagger";
import { IsObject, IsOptional, IsString } from "class-validator";

export class ApiResDto{
    @IsString()
    @ApiProperty({description:`결과코드 : 성공 - OK, 실패 - NG`})
    @IsOptional()
    code?:string
    
    @IsString()
    @ApiProperty({description:`메시지`})
    @IsOptional()
    message:string
    
    @ApiProperty({description:`데이터`})
    data:any

}