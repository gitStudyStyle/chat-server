import { SHA3 as sha3 } from 'crypto-js';

export class FileUtil {
  async multiPartFileToFileList(plainText: string) {
    return await sha3(plainText);
  }
}
