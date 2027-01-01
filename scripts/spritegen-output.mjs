import {readFile,writeFile} from 'node:fs/promises';
import {verifyWebp} from './verify-webp.mjs';
import assert from 'node:assert/strict';

export async function publishAtlas(path,image,effort,check){
 if(!check)return image.webp({lossless:true,effort}).toFile(path);
 const {data,info}=await image.ensureAlpha().raw().toBuffer({resolveWithObject:true});
 await verifyWebp(path,data,info.width,info.height);
}
export async function publishIndex(path,source,check){
 if(!check)return writeFile(path,source);
 const current=await readFile(path,'utf8');
 assert.equal(current.replaceAll('\r\n','\n'),source,'Outdated index '+path);
}
