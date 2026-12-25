/**
 * Local profile lock only. This is not account security: there is no server,
 * and anyone who can erase the app's data can start over.
 */
import { sha256 } from 'js-sha256';
import * as Keychain from 'react-native-keychain';

const SERVICE = 'spendlyst.local-profile';
const ROUNDS = 5000;

function derive(password: string, salt: string): string {
  let digest = `${salt}:${password}`;
  for (let i = 0; i < ROUNDS; i += 1) {
    digest = sha256(salt + digest);
  }
  return digest;
}

const normalise = (email: string) => email.trim().toLowerCase();

export async function createCredentials(email: string, password: string) {
  const salt = sha256(`${Date.now()}:${Math.random()}:${Math.random()}`);
  await Keychain.setGenericPassword(
    normalise(email),
    JSON.stringify({ salt, hash: derive(password, salt) }),
    { service: SERVICE },
  );
}

export async function verifyCredentials(email: string, password: string): Promise<boolean> {
  const stored = await Keychain.getGenericPassword({ service: SERVICE });
  if (!stored || stored.username !== normalise(email)) {
    return false;
  }
  const { salt, hash } = JSON.parse(stored.password);
  return derive(password, salt) === hash;
}

export async function clearCredentials() {
  await Keychain.resetGenericPassword({ service: SERVICE });
}
