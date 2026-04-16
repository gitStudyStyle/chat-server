import { Injectable } from '@nestjs/common';
@Injectable()
export class Conventionsservice {
  async toCamel(obj: any, type: string) {
    let r: any;
    if (type == 'CM') {
      r = toCamelCase(obj);
    } else {
      r = toSnakeCase(obj);
    }
    return r;
  }

  async fieldConverions(type,params){
    let resData:any ={}
    if(type == 'reservation'){
      resData = {
        custId:params.custId,
        customerId:params.customerId||'',
        memberNo:params.memberNo||'',
        phone:params.phone||'',
        goodsTypeNm:params.goodTypeNm||'',
        reservationNo:params.reservationNm||'',
        custNm:params.name||'',
        gubun:params.gubun,
        goodsName:params.goodsName,
        startDate:params.startDate,
        endDate:params.endDate,
        manger:params.manger
      }
    }
    return resData
  }
}

const toCamelCase = (val) => {
  if (!val) {
    return val;
  }

  if (Array.isArray(val)) {
    const arr = [];
    val.forEach((element) => {
      arr.push(toCamelCase(element));
    });
    return arr;
  }

  if (typeof val === 'object') {
    const obj = {};
    for (const [key, value] of Object.entries(val)) {
      if (typeof value == 'object') {
        obj[toCamelCase(key)] = toCamelCase(value);
      } else {
        obj[toCamelCase(key)] = value;
      }
    }
    return obj;
  }

  if (typeof val !== 'string') return val;

  return toCamelCaseString(val);
};

const toCamelCaseString = (str) => {
  if ((typeof str === 'string' || str instanceof String) && str != null) {
    str = str.toLocaleLowerCase();
    return str.replace(/([-_][a-zA-Z])/g, (g) =>
      g.toUpperCase().replace('_', ''),
    );
  }
  return str;
};

const toSnakeCase = (val) => {
  if (!val) {
    return val;
  }
  if (Array.isArray(val)) {
    const arr = [];
    val.forEach((e) => {
      arr.push(toSnakeCase(e));
    });
    return arr;
  }
  if (typeof val === 'object') {
    const obj = {};
    for (const [key, value] of Object.entries(val)) {
      if (typeof value == 'object') {
        obj[toSnakeCase(key)] = toSnakeCase(value);
      } else {
        obj[toSnakeCase(key)] = value;
      }
    }
    return obj;
  }
  if (typeof val !== 'string') return val;
  return toSnakeCaseString(val);
};

const toSnakeCaseString = (str) => {
  if (typeof str === 'string' || str instanceof String) {
    str = str.replace(/[A-Z]/g, (g) => '_' + g.toLocaleLowerCase());
  }
};
