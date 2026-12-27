import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';
import type { LocalAccount, ChatMessage, ContactProfile } from './types';
import type { ThemeId } from './themes';

const ACCOUNT_KEY = 'fala_ae_account_v2';
const MESSAGES_KEY = 'fala_ae_messages_v2';
const CONTACTS_KEY = 'fala_ae_contacts_v2';
const THEME_KEY = 'fala_ae_theme_v1';

async function saveRaw(key: string, value: string): Promise<void> {
  if (Platform.OS === 'web') {
    globalThis.localStorage?.setItem(key, value);
    return;
  }
  await SecureStore.setItemAsync(key, value);
}

async function loadRaw(key: string): Promise<string | null> {
  if (Platform.OS === 'web') {
    return globalThis.localStorage?.getItem(key) ?? null;
  }
  return SecureStore.getItemAsync(key);
}

async function deleteRaw(key: string): Promise<void> {
  if (Platform.OS === 'web') {
    globalThis.localStorage?.removeItem(key);
    return;
  }
  await SecureStore.deleteItemAsync(key);
}

export async function loadAccount(): Promise<LocalAccount | null> {
  const raw = await loadRaw(ACCOUNT_KEY);
  return raw ? (JSON.parse(raw) as LocalAccount) : null;
}

export async function saveAccount(account: LocalAccount): Promise<void> {
  await saveRaw(ACCOUNT_KEY, JSON.stringify(account));
}

export async function loadMessages(): Promise<ChatMessage[]> {
  const raw = await loadRaw(MESSAGES_KEY);
  return raw ? (JSON.parse(raw) as ChatMessage[]) : [];
}

export async function saveMessages(messages: ChatMessage[]): Promise<void> {
  await saveRaw(MESSAGES_KEY, JSON.stringify(messages));
}

export async function loadContacts(): Promise<Record<string, ContactProfile>> {
  const raw = await loadRaw(CONTACTS_KEY);
  return raw ? (JSON.parse(raw) as Record<string, ContactProfile>) : {};
}

export async function saveContacts(contacts: Record<string, ContactProfile>): Promise<void> {
  await saveRaw(CONTACTS_KEY, JSON.stringify(contacts));
}

export async function clearAllLocalData(): Promise<void> {
  await Promise.all([deleteRaw(ACCOUNT_KEY), deleteRaw(MESSAGES_KEY), deleteRaw(CONTACTS_KEY)]);
}

export async function loadThemeId(): Promise<ThemeId> {
  const raw = await loadRaw(THEME_KEY);
  if (
    raw === 'arara_claro' ||
    raw === 'arara_escuro' ||
    raw === 'caramelo_claro' ||
    raw === 'caramelo_escuro'
  ) {
    return raw;
  }
  return 'arara_claro';
}

export async function saveThemeId(themeId: ThemeId): Promise<void> {
  await saveRaw(THEME_KEY, themeId);
}
