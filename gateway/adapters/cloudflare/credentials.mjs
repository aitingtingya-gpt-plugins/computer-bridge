import {execFile as execFileCallback} from 'node:child_process';
import {readFile, stat} from 'node:fs/promises';
import {resolve} from 'node:path';
import {promisify} from 'node:util';

const execFile = promisify(execFileCallback);

/** Resolve a user-configured reference relative to its cluster file. */
export async function readCloudflareToken(ref, directory) {
  if (ref.type === 'env') {
    const value = process.env[ref.name];
    if (!value) throw Error('Configured credential unavailable');
    return value;
  }
  let value;
  if (ref.type === 'keychain') {
    if (process.platform !== 'darwin') throw Error('Keychain credentials require macOS');
    try {
      const result = await execFile('/usr/bin/security', [
        'find-generic-password', '-s', ref.service, '-a', ref.account, '-w',
      ]);
      value = result.stdout.trim();
    } catch {
      throw Error('Could not read the selected Cloudflare credential from Keychain');
    }
  } else {
    const file = resolve(directory, ref.path);
    const info = await stat(file);
    if (!info.isFile() || (info.mode & 0o077)) throw Error('Use a protected credential file (chmod 600)');
    value = (await readFile(file, 'utf8')).trim();
  }
  if (!/^[A-Za-z0-9_-]{20,}$/.test(value)) throw Error('Invalid credential');
  return value;
}
