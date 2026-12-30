import {effectiveSpell, getSignature, getSpell, spellAccess, spellElements, type Spell} from './spells-v20.ts';
import {CURRENT_SPELL_MODEL, profileSpell} from './spell-profile-v42.ts';
import {prizePair} from './tower-prize-pair.ts';
import type {TowerActor, TowerRun} from './tower-v23.ts';

type Kit = Pick<TowerRun, 'party' | 'learnedSpells'>;
type Offer = {spell:Spell; actor:TowerActor};

/** What can I do with this next turn? Use combat shapes and effects. In particular
 * Sunburst pierces in the current rules and many printed single hits cover an area. */
export function spellJob(base:Spell) {
 const spell = profileSpell(base, CURRENT_SPELL_MODEL);
 if (spell.wall) return 'Raise cover';
 if (spell.push) return spell.push > 0 ? 'Push' : 'Pull';
 if (spell.heal) return 'Heal';
 if (spell.freeze) return 'Freeze';
 if (spell.pierce || spell.dispel) return 'Break guard';
 if (spell.steal) return 'Steal Flux';
 if (spell.recharge) return 'Restore Flux';
 if (spell.harmful?.some(s => s.id === 'rooted' || s.id === 'chilled')) return 'Pin down';
 if (spell.harmful?.some(s => s.id === 'blind' || s.id === 'concussed')) return 'Disrupt';
 if (spell.drain) return 'Drain';
 if (spell.cleanse || spell.friendly?.some(s => s.id === 'ward' || s.id === 'clarity')) return 'Protect';
 if (!spell.damage && spell.friendly?.some(s => s.id === 'haste')) return 'Speed up';
 return spell.damage ? 'Strike' : 'Protect';
}

function cast(actor:TowerActor, id:string) {
 return profileSpell(effectiveSpell(actor.championId, id, actor.affinities), CURRENT_SPELL_MODEL);
}

function usable(actor:TowerActor, id:string, library:string[]) {
 return spellAccess(actor.championId, id, actor.affinities, library).unlocked &&
  effectiveSpell(actor.championId, id, actor.affinities).cost <= (actor.maxFlux ?? 6);
}

// Keep different fields, footprints, friendly fire, force and status timing.
// Only collapse exact mechanical substitutes that cost or reach no better.
function equivalent(spell:ReturnType<typeof cast>) {
 return JSON.stringify([
  spell.element, spellElements(spell), spell.shape, spell.radius, spell.range === 0,
  spell.focus, spell.forceFromCaster, spell.harm, spell.damage, spell.heal,
  spell.harmful, spell.friendly, spell.self, spell.push, spell.wall, spell.freeze,
  spell.bonus, spell.bonusDamage, spell.pierce, spell.dispel, spell.cleanse,
  spell.recharge, spell.steal, spell.drain, spell.selfDamage
 ]);
}

/** Preserve the seeded recruit follow-up and high-rank unlocks. The next card
 * teaches a different job, preferably one nobody in the active party can do.
 * The full learned book and old saves are unaffected. */
export function distinctDraft(run:Kit & Pick<TowerRun,'floor'>, deck:Offer[]):Offer[] {
 const jobs = new Set<string>();
 const known = new Map<TowerActor,Map<string,Spell[]>>();
 for (const actor of run.party) {
  const active = actor.creatureId ? actor.loadout : [...actor.loadout, getSignature(actor.championId).id];
  for (const id of active) {
   if (actor.creatureId || usable(actor, id, run.learnedSpells)) jobs.add(spellJob(getSpell(id)));
  }
  if (actor.creatureId) continue;
  const book = new Map<string,Spell[]>();
  for (const id of run.learnedSpells) {
   if (!usable(actor, id, run.learnedSpells)) continue;
   const spell = cast(actor, id), key = equivalent(spell);
   book.set(key, [...(book.get(key) ?? []), spell]);
  }
  known.set(actor, book);
 }
 const distinct = deck.filter(({spell, actor}) => {
  const next = cast(actor, spell.id);
  return !known.get(actor)?.get(equivalent(next))?.some(old =>
   old.cost <= next.cost && old.range >= next.range && old.cooldown <= next.cooldown);
 });
 const result:Offer[] = [], offered = new Set<string>();
 const take = (option:Offer) => {
  const job = spellJob(option.spell);
  if (!offered.has(job) && result.length < 3) {
   offered.add(job);
   result.push(option);
  }
 };
 if (distinct.length) take(distinct[0]);
 // The first tuition room costs health. Keep its seeded healing alternative
 // against the recruit's attack, even if a party member already knows a heal.
 if (run.floor === 3 && distinct[1]?.spell.heal) take(distinct[1]);
 for (const option of distinct) if (!jobs.has(spellJob(option.spell))) take(option);
 for (const option of distinct) take(option);
 return result;
}

/** An explicit one-click alternative to shelving a prize. Never trade away
 * the actor's last spell of a job, last source of an element, cheapest basic
 * attack or the party's last way to form a reaction. All slots stay editable. */
export function quickSwap(run:Kit, actor:TowerActor, id:string) {
 if (actor.creatureId || actor.hp <= 0 || actor.loadout.includes(id) ||
     getSignature(actor.championId).id === id || !usable(actor, id, [...run.learnedSpells, id])) return;
 const next = cast(actor, id);
 const spells = actor.loadout.map(old => cast(actor, old));
 const options = spells.filter(old => {
  const after = [...spells.filter(s => s !== old), next];
  if (!after.some(s => spellJob(s) === spellJob(old))) return false;
  if (!spellElements(old).every(element => after.some(s => spellElements(s).includes(element)))) return false;
  if (old.damage && !old.cooldown && !after.some(s => s.damage && !s.cooldown && s.cost <= old.cost)) return false;
  return !prizePair(run, actor.id, id, old.id)?.lost.length;
 });
 const fit = (s:Spell) => 2 * Number(spellJob(s) === spellJob(next)) + Number(s.element === next.element);
 return options.sort((a,b) => fit(b) - fit(a))[0];
}
