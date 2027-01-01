/**
 * Run with node --experimental-strip-types scripts/field-guide.mjs [--check].
 * The chapters own their prose. Only marked tables, static frames and the spell
 * diagram are generated. Never import frozen spell descriptions as Tower rules.
 */
import assert from 'node:assert/strict';
import { access, mkdir, readFile, writeFile } from 'node:fs/promises';
import sharp from 'sharp';
import { ACTOR_COLUMNS } from '../lib/actor-clock.ts';
import { CREATURES, getCreature, getCreaturePerk } from '../lib/campaign-creatures-v20.ts';
import { PLAYABLE_DESIGNS } from '../lib/character-design-v13.ts';
import { REFERENCE_ELEMENTS, REFERENCE_STATUSES, referenceMixtureTactics } from '../lib/combat-reference.ts';
import { forceBonus, ingredientLine, COMBINATIONS, ELEMENT_ORDER, combinationFor } from '../lib/element-rules.ts';
import { PROVINCES, homeland } from '../lib/lands.ts';
import { CHARMS } from '../lib/moontrail.ts';
import { PLAYABLE_CHAMPIONS as heroes, getChampion } from '../lib/roster-v13.ts';
import { CURRENT_SPELL_MODEL, focusZone, spellProfileBands, spellAtCell } from '../lib/spell-profile-v42.ts';
import { PLAYABLE_SPELLS as spells, STATUS_DEFINITIONS, getSpell, getSignature, spellAccess,
  spellElements, TEACHABLE_SPELLS } from '../lib/spells-v20.ts';
import { battleSpell, distance, spellArea } from '../lib/tactics-v22.ts';
import { fieldAnswer, fieldCounter, towerRule } from '../lib/tower-elements.ts';
import { spellAP, staminaProfile } from '../lib/tower-stamina.ts';
import { TOWER_CHARMS, TOWER_SCROLLS, towerScrollSpell } from '../lib/tower-supplies-v45.ts';
import { towerHeroStart, towerCreature } from '../lib/tower-v23.ts';

const dir = new URL('../docs/field-guide/', import.meta.url);
const check = process.argv.includes('--check');
const portraitsOnly = process.argv.includes('--portraits-only');
const stale = [];
async function output(file, content) {
  if (portraitsOnly && !file.startsWith('portraits/')) return;
  const url = new URL(file, dir);
  const old = await readFile(url).catch(error => { if (error.code !== 'ENOENT') throw error; });
  if (old && (typeof content === 'string' ? old.toString().replaceAll('\r\n', '\n') === content : old.equals(content))) return;
  if (!check) return writeFile(url, content);
  stale.push(file);
}

const cap = s => s[0].toUpperCase() + s.slice(1);
const sizeLabel = size => size==='middle' ? 'Medium' : cap(size);
const slug = s => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/-$/, '');
const anchor = name => `<a name="${slug(name)}"></a>**${name}**`;
const link = (chapter, name) => `[${name}](${chapter}.md#${slug(name)})`;
const spellLink = id => link('spells', getSpell(id).name);
const portrait = actor => heroes.includes(actor)
  ? `<img src="portraits/${actor.id}.png" alt="${actor.name}" width="112">`
  : `![${actor.name}](portraits/${actor.id}.png)`;
const ranks = allocation => Object.entries(allocation).sort((a,b) => b[1] - a[1]).map(([e,r]) => cap(e) + ' ' + r).join(' · ');
const group = (rows, key) => Object.entries(Object.groupBy(rows, key));
const sentences = s => s.replace(/; (\w)/g, (_, first) => '. ' + cap(first)).replace(/: /g, ' — ');
const table = (heading, data) => [heading, heading.map(() => '---'), ...data].map(row => {
  assert.equal(row.length, heading.length);
  return '| ' + row.map(value => String(value).replaceAll('|', '\\|')).join(' | ') + ' |';
}).join('\n');
const section = (title, body, level = 2) => '#'.repeat(level) + ' ' + title + '\n\n' + body;
const pages = {champions:'Champions', spells:'Spellbook', companions:'Companions', fields:'Fields and statuses', supplies:'Supplies'};
const nav = ['[Home](../../README.md)', ...Object.entries(pages).map(([k,v]) => `[${v}](${k}.md)`)].join(' · ');

// Use the resolver's actual post-affinity profile. Creature techniques use their
// native caster and signatures use their owner. School spells use minimum rank.
function profiled(base) {
  const creature = base.creatureId && getCreature(base.creatureId);
  const championId = creature?.championId ?? base.signatureChampionId ?? heroes.find(h => h.element === base.element).id;
  const rank = spellAccess(championId, base.id).requiredAffinity;
  const affinities = creature?.affinities ?? { [base.element]: rank };
  assert.equal(affinities[base.element], rank);
  assert(spellAccess(championId, base.id, affinities, [base.id]).unlocked);
  const unit = {id:'reader', championId, affinities};
  return {rank, spell:battleSpell({units:[unit], spellModel:CURRENT_SPELL_MODEL}, unit.id, base.id)};
}
const statuses = new Map(STATUS_DEFINITIONS.map(s => [s.id, s.name]));
function effects(spell) {
  const bands = spellProfileBands(spell);
  const scale = key => bands ? [bands.centre, bands.inner, bands.rim].map(s => s[key]).join('/') : spell[key];
  const hit = distance => spellAtCell(spell, {q:0,r:0}, {q:distance,r:0});
  const marks = channel => (spell[channel] ?? []).map(s => {
    const cells = channel === 'self' || !spell.lingers ? [spell] :
      bands ? [bands.centre, bands.inner, bands.rim] :
      Array.from({length:Math.min(3, spell.shape === 'sweep' ? spell.radius + 1 : spell.range)}, (_, i) => hit(i));
    const turns = cells.map(c => c[channel]?.find(t => t.id === s.id)?.turns ?? '–');
    const duration = new Set(turns).size === 1 ? turns[0] : turns.join('/');
    return statuses.get(s.id) + (s.id === 'ward' || s.power > 1 ? ' ' + s.power : '') + ' (' + duration + ')';
  });
  const who = spell.harm === 'enemy' ? 'Rivals' : 'All';
  const force = spell.forceFromCaster || !['ring','burst'].includes(spell.shape) ? 'caster' : 'centre';
  const aid = spell.range === 0 && spell.shape === 'hex' ? 'Self' : 'Allies';
  return [
    spell.damage && `${who} −${scale('damage')} HP${spell.pierce ? ' piercing' : ''}`,
    spell.bonus && `+${scale('bonusDamage')} damage vs ${statuses.get(spell.bonus) ?? spell.bonus}`,
    spell.harmful?.length && who + ' gain ' + marks('harmful').join(', '),
    spell.cleanse && 'Cleanse ' + aid.toLowerCase(),
    spell.heal && aid + ' +' + scale('heal') + ' HP',
    spell.friendly?.length && (aid === 'Self' ? 'Self gains ' : 'Allies gain ') + marks('friendly').join(', '),
    spell.recharge && aid + ' +' + spell.recharge + ' Flux',
    spell.push && (spell.push > 0 ? 'Push ' : 'Pull ') + Math.abs(spell.push) + forceBonus(spell) + (spell.push > 0 ? ' from ' : ' toward ') + force,
    spell.freeze && spellElements(spell).length === 1 && 'Freeze pure Water',
    spell.wall && 'Raise barriers', spell.dispel && 'Remove barriers',
    spell.steal && 'Steal up to ' + spell.steal + ' Flux per rival',
    spell.drain && 'Drain ' + spell.drain + ' HP per rival',
    spell.selfDamage && 'Self −' + spell.selfDamage + ' HP',
    spell.self?.length && 'Self gains ' + marks('self').join(', '),
  ].filter(Boolean).join(' · ');
}
function footprint({shape, radius:r}) {
  return ({hex:'1 hex', burst:'Burst ' + (1 + 3*r*(r+1)), ring:'Ring ' + 6*r,
    sweep:'Fan ' + (1 + 2*r), wall:'Wall ' + (1 + 2*r), line:'Line'})[shape];
}
function spellRow(base, scroll = false) {
  const {rank, spell:s} = scroll ? {spell:towerScrollSpell(base.id, CURRENT_SPELL_MODEL)} : profiled(base);
  const source = s.creatureId ? link('companions', getCreature(s.creatureId).name) :
    s.signatureChampionId ? link('champions', getChampion(s.signatureChampionId).name) : s.branch;
  const field = combinationFor(spellElements(s));
  assert(footprint(s) && effects(s) && field);
  return [scroll ? spellLink(base.id) : anchor(s.name) + '<br>' + source,
    scroll ? cap(s.element) : rank, spellAP(s.id, scroll) + ' / ' + s.cost, s.cooldown,
    (s.range || 'Self') + ' · ' + footprint(s), effects(s) + (field.elements.length > 1 ? '<br>Leaves ' + link('fields', field.name) : '')];
}
const spellHead = ['Spell', 'Rank', 'AP / Flux', 'CD', 'Reach · area', 'Direct effects'];
const spellbook = ELEMENT_ORDER.map(element => {
  const family = spells.filter(s => s.element === element);
  return section(cap(element), group(family, s => s.creatureId ? 'techniques' : s.signatureChampionId ? 'signatures' : 'spells')
    .map(([type, list]) => section(cap(element) + ' ' + type, table(spellHead, list.sort((a,b) => a.level - b.level).map(s => spellRow(s))), 3)).join('\n\n'));
}).join('\n\n');

const sizes = table(['Size', 'Champions', 'AP cap', 'AP recovered', 'Effort for 1 AP'], ['small','middle','large'].map(size => {
  const members = heroes.filter(h => h.body === size);
  const {max,refresh,stride} = staminaProfile({championId:members[0].id});
  return [sizeLabel(size), members.length, max, '+' + refresh, '1–' + stride];
}));
const champions = PROVINCES.map(province => {
  const residents = heroes.filter(h => homeland(h.race) === province);
  const rows = residents.map(h => {
    const {affinities, loadout} = towerHeroStart(h.id).members[0].build;
    const opening = combinationFor(loadout.slice(0,2).map(id => getSpell(id).element));
    const signature = getSignature(h.id);
    const {spell} = profiled(signature);
    const own = TEACHABLE_SPELLS.includes(signature) ? '' : '<br>Owner only';
    return [portrait(h) + '<br>' + anchor(h.name), `**${PLAYABLE_DESIGNS[h.id].role}**<br>${cap(h.race)} · ${sizeLabel(h.body)}<br>${ranks(affinities)}`,
      loadout.slice(0,2).map(spellLink).join(' → ') + '<br>**' + link('fields', opening.name) + '**<br>' + loadout.slice(2).map(spellLink).join(' · '),
      `${spellLink(spell.id)} · ${spellAP(spell.id)} AP<br>${effects(spell)}${own}`];
  });
  return section(province.name, province.lore + '\n\n' + table(['Champion','Role and build','First two → field<br>Other slots','Signature at rank 3'], rows));
}).join('\n\n');

const tiers = group(CREATURES, c => c.strengthClass);
const classes = table(['Class','Count','HP','Flux','Spells','AP cap','Recovery','Stride'], tiers.map(([tier, list]) => {
  const a = towerCreature(list[0].id, 'guide');
  const {max,refresh,stride} = staminaProfile(a);
  for (const c of list) assert.deepEqual([c.maxHp,c.maxFlux,c.loadout.length], [a.maxHp,a.maxFlux,a.loadout.length]);
  return [cap(tier), list.length, a.maxHp, a.maxFlux, a.loadout.length, max, '+' + refresh, stride];
}));
const benefits = {flux:'+1 Flux', heal:'+1 HP', ward:'Ward 1', haste:'Haste', clarity:'Clarity'};
const companions = tiers.map(([tier, list]) => section(cap(tier), table(['Companion', 'Family and role', 'Lineage and ranks', 'Native kit', 'Bond · partner → benefit'], list.map(c => {
  const perk = getCreaturePerk(c.perkId);
  const partners = perk.partnerElements.map(cap).join(' or ');
  const gains = Object.keys(perk.mechanics).map(k => benefits[k]).join(' · ');
  const lineage = combinationFor(c.elements);
  return [portrait(c) + '<br>' + anchor(c.name), cap(c.family) + '<br>' + cap(c.role), link('fields', lineage.name) + '<br>' + ranks(c.affinities),
    '**' + spellLink(c.loadout[0]) + '**<br>' + c.loadout.slice(1).map(spellLink).join(' · '), `${perk.name}<br>${partners} → ${gains}`];
})))).join('\n\n');

const fields = group([...COMBINATIONS].sort((a,b) => a.elements.length - b.elements.length), f => f.elements.length)
  .map(([n, list]) => section(n === '1' ? 'Base elements' : ['','','Pairs','Triples','Four elements','Five elements','Six elements'][n],
    table(n === '1' ? ['Element','Active ground','Spells to try','Watch for'] : ['Recipe','Tower effect','How to use it','Response'], list.map(f => {
      if (n === '1') {
        const {use, risk, exampleIds} = REFERENCE_ELEMENTS.find(e => e.element === f.id);
        return [`![${f.name}](../../public/pixel/folio/mark-${f.id === 'dark' ? 'void' : f.id}.png) ${anchor(f.name)}`,
          sentences(f.description.replace(' Affects either team.', '')), sentences(use) + '<br>' + exampleIds.map(spellLink).join(' · '), sentences(risk)];
      }
      const answer = fieldAnswer(f);
      const tactic = referenceMixtureTactics(f).pressure.replace('Fire Lance', getSpell('fire_lance').name);
      return [anchor(f.name) + '<br>' + f.elements.map(cap).join(' + '), towerRule(f.id) + '<details><summary>Contributions</summary>' + ingredientLine(f.id).replaceAll('\n', '<br>') + '</details>', sentences(tactic), fieldCounter(f.id) +
        (answer ? '<br>+' + cap(answer.element) + ' → ' + link('fields', answer.mix.name) : '')];
    })))).join('\n\n');
const statusTable = table(['Status','Duration','Effect'], REFERENCE_STATUSES.map(s => [s.symbol + ' **' + s.name + '**', s.duration,
  s.id === 'ward' ? 'Absorbs ordinary spell damage and then any Strike damage using the same pool. Guard blocks first. In new Tower climbs, unused Ward lasts until its timer ends. Piercing spells bypass it. A new Ward starts next round.' : sentences(s.description) + (['wet','wither','concussed'].includes(s.id)?' '+sentences(s.clearRule):'')]));
const charms = table(['Charm','Opening effect'], TOWER_CHARMS.map(c => [anchor(c.name), sentences(c.description)]));
const scrolls = table(['Scroll','School',...spellHead.slice(2)], TOWER_SCROLLS.map(id => spellRow(getSpell(id), true)));
const trail = table(['Charm','Element','Effect'], Object.values(CHARMS).map(c => [anchor(c.name), cap(c.element), sentences(c.text)]));

// Each diagram uses the same open, level board. The samples are equipped only
// to draw areas, independent of which actor can learn the spell on a given run.
function diagrams() {
  const centre = {q:0,r:0}, cells = [];
  for (let q=-3; q<=3; q++) for (let r=-3; r<=3; r++)
    if (distance({q,r}, centre) <= 3) cells.push({q,r,height:0,biome:'plain'});
  const examples = ['gust','water_jet','quake','fire_lance','tidal_surge','cyclone','raise_cairn','signature_joh_haynes'];
  const panels = examples.map((id,i) => {
    const {spell} = profiled(getSpell(id));
    const caster = {id:'guide',championId:'joh_haynes',affinities:{},q:spell.range ? -3 : 0,r:0};
    const aim = spell.shape === 'line' ? {q:0,r:2} : centre;
    const area = spellArea({cells,units:[caster],spellModel:CURRENT_SPELL_MODEL}, caster.id, id, aim);
    const shape = ({hex:'Precision',sweep:'Fan'})[spell.shape] ?? cap(spell.shape);
    const count = area.length === 1 ? '1 hex' : area.length + ' hexes' + (spell.shape === 'line' ? ' here' : '');
    const colors = {centre:'#ffd078', inner:'#55caba', rim:'#668ebf', precision:'#55caba'};
    const tiles = cells.map(cell => {
      const x = Math.round(27*(cell.q+cell.r/2)), y = Math.round(23.4*cell.r);
      const color = area.includes(cell) ? colors[focusZone(spell, aim, cell)] : '#2b414c';
      const symbol = (!distance(cell, caster) ? '<use href="#caster"/>' : '') + (!distance(cell, aim) ? '<use href="#aim"/>' : '');
      return `<g transform="translate(${x} ${y})"><use href="#tile" fill="${color}"/>${symbol}</g>`;
    });
    return `<g transform="translate(${140 + i%4*272} ${114 + Math.floor(i/4)*226})">
      <rect x="-131" y="-99" width="262" height="215" rx="14" fill="#192d38"/>
      <text y="-68" font-size="21" font-weight="bold">${spell.name}</text>
      <g transform="translate(0 32) scale(.8)">${tiles.join('')}</g>
      <text y="-44" font-size="16" fill="#bcd1de">${shape} · ${count}</text>
    </g>`;
  });
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1096" height="516" viewBox="0 0 1096 516" role="img" aria-labelledby="title desc">
<title id="title">Tower spell footprints on open ground</title>
<desc id="desc">The diamond marks the caster and the circle the target. Teal tiles receive full effects. Gold and blue mark a focused centre and a weaker rim.</desc>
<defs>
  <path id="tile" d="M0 -14.5 12.5 -7.25 12.5 7.25 0 14.5 -12.5 7.25 -12.5 -7.25Z"/>
  <path id="caster" d="M0 -11 11 0 0 11 -11 0Z" fill="#fcf7e9" stroke="#12212d" stroke-width="2.5"/>
  <circle id="aim" r="5" fill="#12212d" stroke="#fcf7e9" stroke-width="2"/>
</defs>
<rect width="1096" height="516" rx="17" fill="#0f202a"/>
<g fill="#f5f0e2" font-family="DejaVu Sans, Arial, sans-serif" text-anchor="middle">${panels.join('\n')}
<g transform="translate(0 484)" font-size="17" text-anchor="start">
<use href="#caster" x="125"/><text x="146" y="6">Caster</text>
<use href="#aim" x="285"/><text x="303" y="6">Aim</text>
<use href="#tile" fill="#ffd078" x="412"/><text x="436" y="6">Burst centre</text>
<use href="#tile" fill="#55caba" x="635"/><text x="659" y="6">Full effect</text>
<use href="#tile" fill="#668ebf" x="860"/><text x="884" y="6">Burst rim</text>
</g></g></svg>\n`;
}

const blocks = {nav, sizes, champions, spellbook, classes, companions, fields, statusTable, charms, scrolls, trail};
const chapters = new Map();
const pending = new Set(Object.keys(blocks));
const paths = new Set();
for (const key of Object.keys(pages)) {
  const file = key + '.md';
  const source = (await readFile(new URL(file, dir), 'utf8')).replaceAll('\r\n', '\n');
  const chapter = source.replace(/<!-- guide:(\w+) -->[\s\S]*?<!-- end -->/g, (_, id) => {
    assert(Object.hasOwn(blocks, id), 'Unknown guide block ' + id);
    pending.delete(id);
    return `<!-- guide:${id} -->\n\n${blocks[id]}\n\n<!-- end -->`;
  });
  assert(!/\b(undefined|NaN)\b/.test(chapter), file);
  chapters.set(file, chapter);
}
assert(!pending.size, 'Missing guide blocks: ' + [...pending].join(', '));
for (const [file, text] of chapters) {
  for (const [,path] of text.matchAll(/\]\(([^)#\s]+)/g)) paths.add(path);
  const targets = [...text.matchAll(/<a name="([^"]+)">/g)].map(m => m[1]);
  assert.equal(new Set(targets).size, targets.length, 'Duplicate anchor in ' + file);
  for (const [,page,id] of text.matchAll(/\]\(([\w.-]*\.md)?#([\w-]+)\)/g)) {
    const target = chapters.get(page || file);
    assert(target?.includes(`<a name="${id}">`) || target?.split('\n').some(s => /^#+ /.test(s) && slug(s.replace(/^#+ /,'')) === id), file + ' → ' + page + '#' + id);
  }
  await output(file, text);
}
await output('footprints.svg', diagrams());

// ChampionFrames and CombatCreature both use the first row for idle portraits.
// Extract a single native frame so Markdown never downloads an animation atlas.
if (!check) await mkdir(new URL('portraits/', dir), {recursive:true});
for (const actor of [...heroes, ...CREATURES]) {
  const champion = heroes.includes(actor);
  const atlas = champion ? 'showcase/' + actor.id + '.webp' : 'pocket/' + actor.id + '.png';
  const sheet = sharp(await readFile(new URL('../../public/pixel/' + atlas, dir)));
  const size = (await sheet.metadata()).width / ACTOR_COLUMNS;
  assert.equal(size, champion ? 200 : 100);
  await output('portraits/' + actor.id + '.png', await sheet.extract({left:0,top:0,width:size,height:size}).png().toBuffer());
}
for (const path of paths) await access(new URL(path, dir));
assert(!stale.length, 'Stale or missing field guide files: ' + stale.join(', '));
if (portraitsOnly) console.log(`Matched ${heroes.length + CREATURES.length} field guide portraits to their idle frames.`);
else console.log(`${check ? 'Checked' : 'Built'} ${chapters.size} chapters, ${heroes.length + CREATURES.length} portraits, ${spells.length} spells and ${COMBINATIONS.length} fields.`);
