import { SHA3 as sha3 } from 'crypto-js';
import * as cryptoDb from 'mysql-aes';
import * as CryptoJS from 'crypto-js';
import { LogService } from './log.service';

export class CryptoService {
  constructor(
    private readonly cryptoKey = process.env.CRYPTO_KEY,
    private readonly kolonKey = process.env.KOLON_CRYPTO_KEY,
    private readonly logService:LogService
    ) {}
  async sha3NoSalt(plainText: string) {
    return sha3(plainText).toString();
    // return cryptoJs.
  }

  /**
   * DB Algorithm Encrypt
   * @param plainText
   * @returns encryptText
   */
  async encryptoDB(plainText: string) {
    return cryptoDb.encrypt(plainText, this.cryptoKey);
  }

  /**
   * DB Algorithm Decrypt
   * @param plainText
   * @returns decryptText
   */
  async decryptoDB(plainText: string) {
    return cryptoDb.decrypt(plainText, this.cryptoKey);
  }
  async kolonDecrypt(encryptText:string){
    try{
      if(!this.kolonKey || this.kolonKey === ''){
        const logText = `[CryptoService kolonDecrypt]=>No crpyto key!!!`
        this.logService.write(logText,'ERROR')
      }else{
        const key = this.kolonKey.substring(0,32)
        const iv = this.kolonKey.substring(0,16)
        const decryptedBytes = CryptoJS.AES.decrypt(encryptText,CryptoJS.enc.Utf8.parse(key), {iv: CryptoJS.enc.Utf8.parse(iv)});
        const decrypted = decryptedBytes.toString(CryptoJS.enc.Utf8);
        return decrypted
      }
    }catch(error){
      const logText = `[CryptoService kolonDecrypt]=>${error}`
        this.logService.write(logText,'ERROR')
    }
  }

}
