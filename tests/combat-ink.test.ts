import test from 'node:test';
import assert from 'node:assert/strict';
import {combatInk} from '../lib/combat-ink.ts';
test('spells, elements and status keywords keep phrasing, punctuation and case intact',()=>{
 const text='Water Jet · SOAK → Wet. Fire + water = Steam. Strike for 2 damage. +1 Flux';
 const pieces=combatInk(text);
 assert.equal(pieces.map(p=>p.value).join(''),text);
 assert.deepEqual(pieces.filter(p=>p.tone).map(p=>p.tone),['water','water','water','fire','water','frost','danger','danger','light']);
});
test('no partial matches and no markup parsing for player-provided names',()=>{
 const text='<Burn> Current health, rootless · Shadowfax & lightning. Guard → knocked out';
 const pieces=combatInk(text);
 assert.equal(pieces.map(p=>p.value).join(''),text);
 assert.deepEqual(pieces.filter(p=>p.tone).map(p=>p.value),['Burn','health','lightning','Guard','knocked out']);
 assert.deepEqual(combatInk(''),[]);
});

test('colour instructions do not masquerade as an element',()=>{
 const parts=combatInk('Dark blue edge. Light and Dark collide.');
 assert.deepEqual(parts.filter(p=>p.tone).map(p=>p.value),['Light','Dark']);
});
