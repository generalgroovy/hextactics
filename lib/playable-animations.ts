import {ANIMATED_CHARACTER_IDS} from './animation-assets.ts';
import {EXTRA_CHAMPIONS} from './roster-v11.ts';

// The original packer's manifest is regenerated from the original art inputs.
// Champion drawings made directly in pixel space have a separate builder.
export const PLAYABLE_ANIMATIONS:readonly string[]=[
  ...EXTRA_CHAMPIONS.map(c=>c.id),...ANIMATED_CHARACTER_IDS,
];
