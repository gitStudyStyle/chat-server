import { Injectable } from "@nestjs/common";

@Injectable()
export class VaildateUtil{
    email = /^[0-9a-zA-Z]([-_\.]?[0-9a-zA-Z])*@[0-9a-zA-Z]([-_\.]?[0-9a-zA-Z])*\.[a-zA-Z]{2,3}$/i
    telNum = /^(070|02|0[3-9]{1}[0-9]{1})[0-9]{3,4}[0-9]{4}$/
    phoneNum = /^01([0|1|6|7|8|9])-?([0-9]{3,4})-?([0-9]{4})$/
    number = /[0-9]/g
    async checkRegexp(data,type){
        let result = true 
        switch(type){
            case'email':
                result = this.email.test(data)
                break
            case 'telNum':
                result = this.telNum.test(data)
                break;
            case 'phone':
                result = this.phoneNum.test(data)
                break
            case 'number':
                result = this.number.test(data)
                break
            default:
                break
        }
        return result
    }
}