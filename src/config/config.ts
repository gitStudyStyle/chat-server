import { readFileSync } from 'fs';
import * as yaml from 'js-yaml';
import { join } from 'path';

const PRODUCTION = 'production.yaml'
const DEVELOP ='develop.yaml'
const LOCAL = 'local.yaml'

export default () => {
  return yaml.load(
    (process.env.NODE_ENV === 'prod') ? readFileSync(join(__dirname,PRODUCTION),'utf-8') :( process.env.NODE_ENV === 'develop') ?  readFileSync(join(__dirname,DEVELOP),'utf-8') : readFileSync(join(__dirname,LOCAL),'utf-8')  
  );
};
