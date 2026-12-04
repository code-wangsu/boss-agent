import https from 'node:https';
import tls from 'node:tls';
import {readFile} from 'node:fs/promises';

export function decodeResponse(status,text){
  let value;try{value=JSON.parse(text);}catch{value=null;}
  if(status>=200&&status<300){if(value===null)throw Error('服务器返回了无法识别的数据，请重新连接');return value;}
  const retryable=[502,503,504].includes(status);
  const fallback=retryable?'服务暂时不可用，正在恢复连接，请稍后重试。':status===401?'登录已过期，请重新登录。':'请求失败（HTTP '+status+'）';
  let message=typeof value?.detail==='string'?value.detail:fallback;
  if(/<\/?(?:html|body|head|h1|center)\b/i.test(message))message=fallback;
  const error=new Error(message);error.status=status;error.retryable=retryable;throw error;
}
export class Service{
  constructor(origin,certificate){this.origin=new URL(origin);if(this.origin.protocol!=='https:')throw Error('服务器必须使用 HTTPS');this.certificate=certificate;this.token='';}
  async request(route,body,method=body?'POST':'GET',secret){
    if(!route.startsWith('/')||route.startsWith('//'))throw Error('接口路径无效');
    const ca=[...tls.rootCertificates];if(this.certificate)ca.push(await readFile(this.certificate,'utf8'));
    // Only reads may retry automatically. Replaying a create/write request can duplicate work.
    const attempts=method==='GET'?3:1;
    for(let attempt=0;attempt<attempts;attempt++){
      try{return await new Promise((resolve,reject)=>{
        const req=https.request(new URL(route,this.origin),{method,ca,timeout:100000,headers:{'Content-Type':'application/json',...(secret||this.token?{Authorization:'Bearer '+(secret||this.token)}:{})}},response=>{
          let text='';response.setEncoding('utf8');response.on('error',reject);
          response.on('data',chunk=>{text+=chunk;if(text.length>2000000)req.destroy(Error('响应过大'));});
          response.on('end',()=>{try{resolve(decodeResponse(response.statusCode,text));}catch(error){reject(error);}});
        });
        req.on('error',reject);req.on('timeout',()=>req.destroy(Error('请求超时，请重试')));
        if(body)req.write(JSON.stringify(body));req.end();
      });}catch(error){if(!error.retryable||attempt===attempts-1)throw error;await new Promise(resolve=>setTimeout(resolve,400*(attempt+1)));}
    }
  }
  async login(email,password){const value=await this.request('/api/v1/auths/signin',{email,password});if(!value.token)throw Error('登录失败');this.token=value.token;return {name:value.name,role:value.role,email:value.email};}
  api(route,body,method){return this.request('/sdd-api'+route,body,method);}
}
