import test from 'node:test';
import assert from 'node:assert/strict';
import {normalizeTowerInvite,towerEntryFromUrl} from '../lib/tower-invite-v23.ts';

test('normalizes a pasted private code',()=>{
 assert.equal(normalizeTowerInvite(' abcd-2345 efgh '),'ABCD2345EFGH');
});

test('pulls the room code out of a full invite URL',()=>{
 assert.equal(normalizeTowerInvite('https://hex.example/tower?play=friends&code=abcd2345efgh'),'ABCD2345EFGH');
});

test('accepts a relative copied invite link and ignores surrounding text',()=>{
 assert.equal(normalizeTowerInvite('/tower?play=friends&code=ABCD2345EFGH'),'ABCD2345EFGH');
});

test('keeps a plain value when it is not a URL and handles blank input',()=>{
 assert.equal(normalizeTowerInvite('ABCD2345EFGH'),'ABCD2345EFGH');
 assert.equal(normalizeTowerInvite('   '),'');
});

test('a copied invite opens directly in join mode and resumes an existing seat for that code',()=>{
 assert.deepEqual(towerEntryFromUrl('?play=friends&code=abcd-2345-efgh','ZZZZ9999YYYY'),{code:'ABCD2345EFGH',join:true,resumeCode:'ABCD2345EFGH'});
});

test('the home join shortcut stays on the join form instead of reopening an unrelated saved climb',()=>{
 assert.deepEqual(towerEntryFromUrl('?play=friends&join=1','ZZZZ9999YYYY'),{code:'',join:true,resumeCode:''});
});

test('the regular friends route still resumes the last climb',()=>{
 assert.deepEqual(towerEntryFromUrl('?play=friends','zzzz-9999-yyyy'),{code:'',join:false,resumeCode:'ZZZZ9999YYYY'});
});
