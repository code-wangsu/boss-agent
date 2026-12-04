import {test} from 'node:test';
import assert from 'node:assert/strict';
import {decodeResponse} from '../electron/service.mjs';
test('proxy HTML is converted into a readable retryable service error',()=>{
  assert.throws(()=>decodeResponse(502,'<html><h1>502 Bad Gateway</h1></html>'),error=>error.status===502&&error.retryable===true&&!error.message.includes('<html>')&&/暂时/.test(error.message));
});
test('authentication and provider errors retain useful messages without HTML',()=>{
  assert.throws(()=>decodeResponse(401,'{"detail":"登录已过期"}'),error=>error.status===401&&!error.retryable&&error.message==='登录已过期');
  assert.deepEqual(decodeResponse(200,'{"state":"review"}'),{state:'review'});
});
