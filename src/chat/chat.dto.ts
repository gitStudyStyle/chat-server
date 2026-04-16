import { ApiProperty } from "@nestjs/swagger"
import { IsOptional, IsString } from "class-validator"

export class ChatDto {
    roomid:string = ''
    gb:string = ''
    isoperator:Boolean = false
    name:string = ''
    type:string = ''
    filename:string = ''
    data:string = ''
    createdAt:string = ''
    chatbottitle:string = ''
    chatbotcontents:string = ''
    chatbotdata:string = ''
    chatbotblock:string = ''
    userId:string = ''
}

export class GetChatbotDto{
    roomid:string
    projCd:string
    channelid:string
    mainYn:string
    id:string
}

// export class GetChatDataDto{
//     gb:string = ''
//     projCd:string = ''
//     mallId:string = ''
//     channelId:string = '' 
//     roomid:string = ''
//     hisSeq:string = ''
//     chattype:string = ''
//     userId:string = ''
// }


export class GetChatHistoryDto{
    @IsString()
    @ApiProperty({required:true,description:`프로젝트코드`})
    projCd:string
    
    @IsString()
    @ApiProperty({required:true,description:`사이트코드`})
    siteCd:string

    @IsString()
    @ApiProperty({required:true,description:`고객번호`})
    customerId:string

    @IsString()
    @ApiProperty({required:true,description:`조회시작일자`})
    startDate:string

    @IsString()
    @ApiProperty({required:true,description:`조회종료일자`})
    endDate:string
}


export class GetChatDataDto{
    @IsString()
    @ApiProperty({description:`구분`})
    gb:string
    
    @IsString()
    @ApiProperty({description:`프로젝트코드`})
    projCd:string
    
    @IsString()
    @ApiProperty({required:false,description:`MallID`})
    @IsOptional()
    mallId:string
    
    @IsString()
    @ApiProperty({required:false,description:`채널ID`})
    @IsOptional()
    channelId:string

    @IsString()
    @ApiProperty({description:`채팅방 ID`})
    roomid:string

    @IsString()
    @ApiProperty({required:false,description:`채팅방ID(ICS)`})
    hisSeq:string
    
    @IsString()
    @ApiProperty({required:false,description:`채팅유형`})
    @IsOptional()
    chattype:string
    
    @IsString()
    @ApiProperty({required:false,description:`상담사ID`})
    @IsOptional()
    userId:string
    

}

export class CheckSessionDto{
    @IsString()
    @ApiProperty({description:`세션정보`})
    payload:string
}