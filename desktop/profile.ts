import {
 applyBrowserBackup, captureBrowserBackup, parseBrowserBackup, serializeBrowserBackup,
 type BackupStores
} from '../lib/browser-backup.ts';

// A WebView2 profile is private to this installation, but localStorage is
// origin-specific. Migrate once in local documents, before mounting React.
// Allowlisted game keys only. Keep both the source and any newer destination.
export const marker = 'hex-desktop-import-v80';
export function completed(stores: BackupStores) {
 return stores.local.getItem(marker) === '1';
}
export function read(stores: BackupStores) {
 return serializeBrowserBackup(captureBrowserBackup(stores));
}
export function receive(serialized: string, stores: BackupStores) {
 if (completed(stores)) return true;
 applyBrowserBackup(parseBrowserBackup(serialized), stores, 'missing');
 // Interrupted or out-of-quota writes are retryable. Once finished, an
 // intentional deletion in the new profile must never resurrect old data.
 stores.local.setItem(marker, '1');
 return completed(stores);
}
