import type { IdentityKeyBundle } from '@fala-ae/crypto';
import type { StickerSoundId } from './stickers';

export interface LocalAccount {
  username: string;
  displayName: string;
  serverUrl: string;
  keys: IdentityKeyBundle;
}

export interface ContactProfile {
  username: string;
  displayName: string;
  identityPublicKey: string;
  ecdhPublicKey: string;
}

export type MessageStatus = 'sending' | 'sent' | 'seen' | 'failed';

export interface StickerPayload {
  id: string;
  emoji: string;
  label: string;
  sound?: StickerSoundId;
}

export interface ChatMessage {
  id: string;
  peerUsername: string;
  sender: string;
  text: string;
  sticker?: StickerPayload;
  createdAt: number;
  status?: MessageStatus;
  seenReported?: boolean;
}
