import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync,readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {dirname,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createElement,type ComponentType} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import ts from 'typescript';
import {CREATURES} from '../lib/campaign-creatures-v19.ts';
import {creatureIdlePhase,creatureMotion} from '../lib/creature-motion-v44.ts';
import type {CombatCreatureV19Props} from '../app/components/CombatCreatureV19.tsx';

const nodeRequire=createRequire(import.meta.url),modules=new Map<string,{exports:Record<string,unknown>}>();
function loadSource(filename:string):Record<string,unknown>{
 const cached=modules.get(filename);if(cached)return cached.exports;const moduleRecord={exports:{} as Record<string,unknown>};modules.set(filename,moduleRecord);
 const js=ts.transpileModule(readFileSync(filename,'utf8'),{fileName:filename,compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX,esModuleInterop:true}}).outputText;
 const local=(specifier:string):unknown=>{if(specifier.endsWith('.css'))return {};if(!specifier.startsWith('.'))return nodeRequire(specifier);const path=resolve(dirname(filename),specifier),found=['','.ts','.tsx','.js','.json'].map(ext=>path+ext).find(existsSync);assert.ok(found);return /\.tsx?$/.test(found)?loadSource(found):nodeRequire(found);};
 new Function('require','module','exports',js)(local,moduleRecord,moduleRecord.exports);return moduleRecord.exports;
}
const Sprite=loadSource(fileURLToPath(new URL('../app/components/CombatCreatureV19.tsx',import.meta.url))).default as ComponentType<CombatCreatureV19Props>;
const render=(creatureId:string,action:CombatCreatureV19Props['action']='idle',idleMotion=true)=>renderToStaticMarkup(createElement(Sprite,{creatureId,action,idleMotion}));

test('all 93 creatures render actual distinct SVG drawings without champion portrait fallbacks',()=>{
 const drawings=new Set<string>();
 for(const creature of CREATURES){
  const html=render(creature.id),svg=html.slice(html.indexOf('<svg'));
  assert.ok(html.includes('role="img"'));assert.ok(html.includes(creature.name));assert.ok(html.includes(creature.strengthClass));
  assert.ok(html.includes('shape-rendering="crispEdges"'));assert.ok(!html.includes('<image'));assert.ok(!html.includes('<img'));
  assert.ok(html.includes('data-creature-frame="0"'));assert.equal((html.match(/data-creature-frame=/g)||[]).length,1,'Idle shows one grounded drawing');
  drawings.add(svg);
 }
 assert.equal(drawings.size,CREATURES.length,'Each species needs a different visible drawing, not only a renamed accessible label');
});

test('movement, casting, hit and defeat expose four discrete authored poses with persistent final defeat markup',()=>{
 for(const family of [...new Set(CREATURES.map(creature=>creature.family))]){
  const creature=CREATURES.find(creature=>creature.family===family)!;
  for(const action of ['walk','cast','hit','defeat'] as const){
   const html=render(creature.id,action);assert.equal((html.match(/data-creature-frame=/g)||[]).length,4);
   const poses=[...html.matchAll(/data-creature-frame="\d" transform="([^"]*)"/g)].map(match=>match[1]);assert.equal(new Set(poses).size,4);
   assert.ok(html.includes(`data-creature-action="${action}"`));
   if(action==='defeat')assert.ok(html.includes('cc19-frame-3'));
  }
 }
});

test('large creature portraits use slow, identity-staggered idle gestures; reduced motion remains still',()=>{
 const css=readFileSync(new URL('../app/components/combat-creature-v19.css',import.meta.url),'utf8');
 const phases=new Set<number>();
 for(const family of [...new Set(CREATURES.map(creature=>creature.family))]){
  const creature=CREATURES.find(creature=>creature.family===family)!,motion=creatureMotion(family,'idle');
  assert.equal(motion.frames.length,1,'Idle keeps one clean underlying drawing');
  assert.ok(motion.duration>=5000&&motion.duration<=9000,`${family} stays quiet and unhurried`);
  const html=render(creature.id),delay=Number(html.match(/--cc19-idle-delay:([\-\d]+)ms/)?.[1]);
  assert.ok(html.includes('cc19-idle-active'));assert.ok(Number.isFinite(delay)&&delay<=0&&delay>=-motion.duration);
  assert.equal(-delay,creatureIdlePhase(creature.id,motion.duration));
  phases.add(-delay);
 }
 assert.ok(phases.size>=10,'different species should not all gesture in sync');
 assert.ok(!render(CREATURES[0].id,'idle',false).includes('cc19-idle-active'),'scaled map sprites stay still to protect tactical readability');
 for(const gesture of ['cc19-idle-breath','cc19-idle-tail','cc19-idle-wing'])assert.ok(css.includes(`@keyframes ${gesture}`));
 assert.match(css,/prefers-reduced-motion:reduce[\s\S]*?cc19-idle-active\.cc19-idle/);
 assert.ok(creatureMotion('moth','walk').duration>0&&creatureMotion('moth','cast').duration>0,'Action timing remains separate from idle rhythm');
});

