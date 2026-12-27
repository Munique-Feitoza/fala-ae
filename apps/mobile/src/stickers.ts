export type StickerSoundId = 'fala_ae' | 'latido' | 'cafe' | 'samba' | 'aplausos' | 'risada' | 'gol';

export interface EmojiItem {
  emoji: string;
  label: string;
  keywords: string;
}

export interface StickerItem {
  id: string;
  emoji: string;
  label: string;
  keywords: string;
  sound?: StickerSoundId;
}

export const EMOJI_CATALOG: EmojiItem[] = [
  { emoji: '😂', label: 'Rindo muito', keywords: 'risada kkk engracado feliz' },
  { emoji: '❤️', label: 'Coração', keywords: 'amor carinho coracao' },
  { emoji: '🇧🇷', label: 'Brasil', keywords: 'brasil bandeira brasileiro' },
  { emoji: '🦜', label: 'Arara Azul', keywords: 'arara passaro brasil' },
  { emoji: '🐕', label: 'Caramelo', keywords: 'cachorro caramelo dog' },
  { emoji: '🔥', label: 'Fogo', keywords: 'fogo top incrivel' },
  { emoji: '👏', label: 'Palmas', keywords: 'palmas parabens mandou bem' },
  { emoji: '🙏', label: 'Obrigado', keywords: 'obrigado valeu por favor' },
  { emoji: '☕', label: 'Café', keywords: 'cafe manha pausa' },
  { emoji: '😎', label: 'Tranquilo', keywords: 'oculos tranquilo estilo' },
  { emoji: '🥳', label: 'Festa', keywords: 'festa aniversario sextou' },
  { emoji: '😭', label: 'Chorando', keywords: 'chorando triste emocao' },
  { emoji: '🤔', label: 'Pensando', keywords: 'pensando duvida hmmm' },
  { emoji: '👍', label: 'Joinha', keywords: 'ok sim beleza joinha' },
  { emoji: '🚀', label: 'Foguete', keywords: 'foguete rapido lancamento' },
  { emoji: '⚽', label: 'Futebol', keywords: 'futebol gol bola' },
  { emoji: '🎵', label: 'Música', keywords: 'musica som nota' },
  { emoji: '😴', label: 'Sono', keywords: 'sono dormir cansado' },
  { emoji: '💪', label: 'Força', keywords: 'forca treino foco' },
  { emoji: '🔒', label: 'Seguro', keywords: 'cadeado seguro privacidade' },
  { emoji: '🛡️', label: 'Escudo', keywords: 'escudo protecao defesa' },
  { emoji: '✨', label: 'Brilho', keywords: 'brilho especial' },
  { emoji: '🫶', label: 'Coração mãos', keywords: 'carinho gratidao amor' },
  { emoji: '😜', label: 'Piscadinha', keywords: 'brincadeira piscada lingua' },
];

export const STICKER_CATALOG: StickerItem[] = [
  {
    id: 'arara-fala-ae',
    emoji: '🦜',
    label: 'Fala Aê!',
    keywords: 'fala ae oi ola saudacao arara bom dia',
    sound: 'fala_ae',
  },
  {
    id: 'caramelo-raiz',
    emoji: '🐕',
    label: 'Caramelo Raiz',
    keywords: 'caramelo cachorro dog auau brasil latido',
    sound: 'latido',
  },
  {
    id: 'hora-do-cafe',
    emoji: '☕',
    label: 'Hora do Café',
    keywords: 'cafe manha pausa trabalho',
    sound: 'cafe',
  },
  {
    id: 'sextou-brasil',
    emoji: '🥁',
    label: 'Sextou!',
    keywords: 'sextou festa samba alegria fim de semana',
    sound: 'samba',
  },
  {
    id: 'mandou-bem',
    emoji: '👏',
    label: 'Mandou Bem!',
    keywords: 'palmas parabens show top aplausos',
    sound: 'aplausos',
  },
  {
    id: 'kkkkk-risada',
    emoji: '😂',
    label: 'Kkkkkk!',
    keywords: 'risada rindo kkk engracado',
    sound: 'risada',
  },
  {
    id: 'golaco-brasil',
    emoji: '⚽',
    label: 'Golaço!',
    keywords: 'gol futebol brasil vitoria',
    sound: 'gol',
  },
  {
    id: 'sem-ia-aqui',
    emoji: '🛡️',
    label: 'Zero IA Aqui',
    keywords: 'privacidade segredo escudo protecao',
  },
  {
    id: 'ponta-a-ponta',
    emoji: '🔒',
    label: 'Papo Seguro',
    keywords: 'cadeado criptografia seguro',
  },
  {
    id: 'valeu-demais',
    emoji: '🫶',
    label: 'Valeu Demais!',
    keywords: 'obrigado carinho amor valeu',
  },
];
