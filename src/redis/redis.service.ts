import { Inject, Injectable } from '@nestjs/common';
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import { Cache } from 'cache-manager';

@Injectable()
export class RedisService {
    constructor(
        @Inject(CACHE_MANAGER) private cacheManager:Cache
    ){}


    async put(key,value,ttl){
        this.cacheManager.set(key,value,ttl)
    }

    async get(key): Promise<any>{
        return await this.cacheManager.get(key)
    }

    async isExist(key) {
        const r = await this.cacheManager.get(key);
        return r ? true : false;
    }
    
    async delete(key) {
        const d = this.cacheManager.del(key);
    }
}
