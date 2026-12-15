import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
test('only public resources use the scoped cache',async()=>{
 const handlers={},scope='https://example.org/betofflife/',keys=[];
 vm.runInNewContext(readFileSync(new URL('../sw.js',import.meta.url),'utf8'),{
 URL,Response,fetch:async()=>{throw Error()},self:{registration:{scope},addEventListener:(k,v)=>handlers[k]=v},
 caches:{open:async name=>{assert.match(name,/^betofflife-shell-/);return {match:key=>keys.push(key)}}}
 });
 function visit(path,headers={}){let response;handlers.fetch({request:{method:'GET',mode:'navigate',headers:new Headers(headers),url:new URL(path,scope).href},respondWith:p=>response=p});return response}
 for(const p of ['../other/','/api/account','callback?code=private','index.html?token=private','index.html?lang=en&code=private'])assert.equal(visit(p),undefined);
 assert.equal(visit('index.html',{authorization:'Bearer synthetic'}),undefined);
 await visit('?lang=pt');assert.deepEqual(keys,[scope+'index.html']);
});
