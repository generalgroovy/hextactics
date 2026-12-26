import type {TowerRoomSnapshot} from './tower-rooms-v23.ts';

// Include both seats so switching views never reuses a different squad's snapshot.
export function towerViewStamp(room:TowerRoomSnapshot) {
 return [room.runId,room.version,room.yourSeat,room.watch?.seat??'-'].join('.');
}
