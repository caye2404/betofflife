import test from 'node:test';
import assert from 'node:assert/strict';
import worker from './worker.mjs';
const req = new Request('https://example.test/');
test('health uses only read-only SQL', async()=>{
 const res=await worker.fetch(req,{DB:{prepare(sql){assert.equal(sql,'SELECT 1');return {first:async()=>({1:1})}}}});
 assert.equal(res.status,200);assert.equal((await res.json()).database,'connected');
});
test('missing binding fails closed',async()=>assert.equal((await worker.fetch(req,{})).status,503));
test('no public write routes',async()=>assert.equal((await worker.fetch(new Request('https://example.test/subscribe',{method:'POST'}),{})).status,404));
