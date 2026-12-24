export class InputError extends Error {}
export const fail = (message: string): never => {throw new InputError(message);};
export function object(value: unknown): Record<string,unknown>{
  if(!value || typeof value!=="object" || Array.isArray(value))return fail("인수가 객체여야 합니다.");
  return value as Record<string,unknown>;
}
export function str(value:unknown,label:string,max:number){
  if(typeof value!=="string" || !value.trim() || value.length>max)return fail(label+" 값이 비어 있거나 너무 깁니다.");
  return value;
}
export function postId(value:unknown){const id=str(value,"post_id",24);if(!/^[0-9a-f]{24}$/i.test(id))return fail("post_id 형식이 올바르지 않습니다.");return id;}
export function expectedDate(value:unknown){const v=str(value,"expected_updated_at",40);const date=new Date(v);if(!Number.isFinite(date.getTime()) || date.toISOString()!==v)return fail("get_post 응답의 updatedAt 값을 그대로 입력하세요.");return date;}
export function validateSlug(value:unknown){const slug=str(value,"slug",150);if(!/^[\p{L}\p{N}][\p{L}\p{N}_-]{0,149}$/u.test(slug))return fail("slug는 글자·숫자·하이픈·밑줄만 사용할 수 있습니다.");return slug;}
export function tagNames(value:unknown){
  if(!Array.isArray(value)||value.length<1||value.length>10)return fail("태그는 1~10개를 입력하세요.");
  return [...new Set(value.map(v=>str(v,"태그",40).trim()))];
}
export function previewFor(content:string){
  return content.replace(/!\[[^\]]*\]\([^)]*\)/g,"").replace(/^\s*>\s*\[!(TIP|NOTE|WARNING|IMPORTANT|CAUTION)\]\s*/gim,"").replace(/[#_*\x60+\-\[\]()~|]/g,"").replace(/\s+/g," ").trim().slice(0,150);
}
function mediaReferences(content:string){
  // Existing Cloudflare media URLs are preserved exactly; uploads and relinking use the blog editor.
  return [...new Set(content.match(/https?:\/\/(?:imagedelivery\.net|iframe\.videodelivery\.net|(?:[a-z0-9-]+\.)*cloudflarestream\.com)\/[^\s<>"')\]]+/gi) ?? [])].sort();
}
export function unchangedMedia(previous:string,next:string){
  if(JSON.stringify(mediaReferences(previous))!==JSON.stringify(mediaReferences(next)))return fail("Cloudflare 이미지·영상 추가/삭제는 기존 블로그 편집기에서 처리하세요.");
}
export function validateKeys(args:Record<string,unknown>, allowed:string[]){
  if(Object.keys(args).some(k=>!allowed.includes(k)))return fail("지원하지 않는 인수가 포함되어 있습니다.");
}
