import https from 'node:https';
import tls from 'node:tls';
import {readFile} from 'node:fs/promises';
export class Service{
 constructor(origin,certificate){this.origin=new URL(origin);if(this.origin.protocol!=='https:')throw Error('服务器必须使用 HTTPS');this.certificate=certificate;this.token='';}
 async request(route,body,method=body?'POST':'GET',secret){if(!route.startsWith('/')||route.startsWith('//'))throw Error('接口路径无效');const ca=[...tls.rootCertificates];if(this.certificate)ca.push(await readFile(this.certificate,'utf8'));return new Promise((resolve,reject)=>{const req=https.request(new URL(route,this.origin),{method,ca,timeout:100000,headers:{'Content-Type':'application/json',...(secret||this.token?{Authorization:'Bearer '+(secret||this.token)}:{})}},res=>{let text='';res.setEncoding('utf8');res.on('data',chunk=>{text+=chunk;if(text.length>2000000)req.destroy(Error('响应过大'));});res.on('end',()=>{let value;try{value=JSON.parse(text);}catch{value={detail:text.slice(0,500)};}if(res.statusCode<200||res.statusCode>=300)reject(Error(typeof value.detail==='string'?value.detail:'服务返回 HTTP '+res.statusCode));else resolve(value);});});req.on('error',reject);req.on('timeout',()=>req.destroy(Error('请求超时，请重试')));if(body)req.write(JSON.stringify(body));req.end();});}
 async login(email,password){const value=await this.request('/api/v1/auths/signin',{email,password});if(!value.token)throw Error('登录失败');this.token=value.token;return {name:value.name,role:value.role,email:value.email};}
 api(route,body,method){return this.request('/sdd-api'+route,body,method);}
}
