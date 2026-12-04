import { decode } from 'base64-arraybuffer';
export interface VoiceMessage { role: 'ai' | 'user'; text: string; key: string }
/** RTC datastream wire format documented by Agora's ChunkedMessageAssembler. */
export class VoiceTranscripts {
 private chunks = new Map<string, { at: number; total: number; parts: Map<number, string> }>();
 messages: VoiceMessage[] = [];
 errorMessage = '';
 receive(raw: string, now = Date.now()): 'updated' | 'interrupted' | 'error' | null {
  if (raw.length > 32768) return null;
  for (const [id, item] of this.chunks) if (now-item.at>30000) this.chunks.delete(id);
  try {
   let value;
   if (raw.startsWith('{')) value = JSON.parse(raw);
   else {
    const fields=raw.split('|'); if(fields.length!==4)return null;
    const [id, part, total, content]=fields, index=Number(part), count=Number(total);
    if(!id || !Number.isInteger(index)||index<1||index>128||!(count===-1||total==='???'||Number.isInteger(count)&&count>=index&&count<=128)||!/^[A-Za-z0-9+/]*={0,2}$/.test(content))return null;
    if(!this.chunks.has(id)) { if(this.chunks.size>=32)this.chunks.delete(this.chunks.keys().next().value!);this.chunks.set(id,{at:now,total:count,parts:new Map()}); }
    const item=this.chunks.get(id)!;item.parts.set(index,content);if(total!=='???')item.total=count;
    if(item.parts.size!==item.total)return null;
    let encoded='';for(let i=1;i<=item.total;i++){if(!item.parts.has(i))return null;encoded+=item.parts.get(i);}
    this.chunks.delete(id);if(encoded.length>131072)return null;
    const bytes=new Uint8Array(decode(encoded));
    value=JSON.parse(decodeURIComponent(Array.from(bytes,b=>'%'+b.toString(16).padStart(2,'0')).join('')));
   }
   if(value.object==='message.interrupt')return 'interrupted';
   if(value.object==='message.error'){
    const raw=JSON.stringify(value).toLowerCase();const rawCode=String(value.code||value.error_code||value.error?.code||'');
    const code=/^[a-zA-Z0-9_.-]{1,80}$/.test(rawCode)?`（代码 ${rawCode}）`:'';
    const reason=/insufficient|balance|quota|credit|arrears/.test(raw)?'语音服务商报告额度或余额不足，请检查声网、MiniMax及大模型账户':/unauthorized|forbidden|authentication|invalid.?key/.test(raw)?'语音服务商鉴权或权限校验失败，请检查密钥及服务开通状态':/rate.?limit|too.?many/.test(raw)?'语音服务商请求频率或并发超限，请稍后重试':/timeout|timed.?out/.test(raw)?'语音服务商响应超时，请检查网络后重试':'语音服务商返回错误，未提供可识别原因，请检查声网控制台及服务端日志';
    this.errorMessage=reason+code;return 'error';
   }
   if(!['user.transcription','assistant.transcription'].includes(value.object)||typeof value.text!=='string'||value.text.length>12000||!Number.isFinite(value.turn_id))return null;
   const role=value.object==='user.transcription'?'user':'ai';
   const key=`${role}:${value.turn_id}:${value.stream_id??0}`;
   const item=this.messages.find(m=>m.key===key);
   if(item)item.text=value.text;else this.messages.push({key,role,text:value.text});
   this.messages=this.messages.slice(-150);return 'updated';
  }catch{return null;}
 }
 clear(){this.chunks.clear();this.messages=[];this.errorMessage='';}
}
