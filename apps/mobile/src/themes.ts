export type ThemeId = 'arara_claro' | 'arara_escuro' | 'caramelo_claro' | 'caramelo_escuro';

export interface AppTheme {
  id: ThemeId;
  name: string;
  animal: 'arara' | 'caramelo';
  mode: 'claro' | 'escuro';
  emoji: string;
  isDark: boolean;
  primary: string;
  primarySoft: string;
  accent: string;
  accentText: string;
  bg: string;
  chatBg: string;
  card: string;
  inputBg: string;
  border: string;
  text: string;
  textMuted: string;
  bubbleMe: string;
  bubbleMeText: string;
  bubbleMeMeta: string;
  bubbleThem: string;
  bubbleThemText: string;
  noticeBg: string;
  noticeBorder: string;
  noticeText: string;
}

export const THEMES: Record<ThemeId, AppTheme> = {
  arara_claro: {
    id: 'arara_claro',
    name: 'Arara Azul • Claro',
    animal: 'arara',
    mode: 'claro',
    emoji: '🦜',
    isDark: false,
    primary: '#0057B8',
    primarySoft: '#0D6EFD',
    accent: '#F4B400',
    accentText: '#6B4E00',
    bg: '#F2F6FC',
    chatBg: '#E6EFFA',
    card: '#FFFFFF',
    inputBg: '#EDF3FA',
    border: '#D3E1F2',
    text: '#0F1F38',
    textMuted: '#536A89',
    bubbleMe: '#0057B8',
    bubbleMeText: '#FFFFFF',
    bubbleMeMeta: '#CFE3FF',
    bubbleThem: '#FFFFFF',
    bubbleThemText: '#0F1F38',
    noticeBg: '#FFF8DF',
    noticeBorder: '#F4D36A',
    noticeText: '#6B4E00',
  },
  arara_escuro: {
    id: 'arara_escuro',
    name: 'Arara Azul • Escuro',
    animal: 'arara',
    mode: 'escuro',
    emoji: '🦜',
    isDark: true,
    primary: '#1565C0',
    primarySoft: '#1E88E5',
    accent: '#FFD23F',
    accentText: '#FFD23F',
    bg: '#0A1320',
    chatBg: '#0E1929',
    card: '#132238',
    inputBg: '#1A2D48',
    border: '#243B5C',
    text: '#F1F6FC',
    textMuted: '#9FB5D1',
    bubbleMe: '#1B74E4',
    bubbleMeText: '#FFFFFF',
    bubbleMeMeta: '#C7E0FF',
    bubbleThem: '#192B45',
    bubbleThemText: '#F1F6FC',
    noticeBg: '#1F2A1A',
    noticeBorder: '#6B5A18',
    noticeText: '#FFE17D',
  },
  caramelo_claro: {
    id: 'caramelo_claro',
    name: 'Cachorro Caramelo • Claro',
    animal: 'caramelo',
    mode: 'claro',
    emoji: '🐕',
    isDark: false,
    primary: '#B5651D',
    primarySoft: '#CC7722',
    accent: '#F5B041',
    accentText: '#784212',
    bg: '#FFF9F2',
    chatBg: '#F6EBDC',
    card: '#FFFFFF',
    inputBg: '#F7EFE4',
    border: '#EADBC8',
    text: '#2B1B10',
    textMuted: '#7A5C43',
    bubbleMe: '#B5651D',
    bubbleMeText: '#FFFFFF',
    bubbleMeMeta: '#FDE3C8',
    bubbleThem: '#FFFFFF',
    bubbleThemText: '#2B1B10',
    noticeBg: '#FFF3D6',
    noticeBorder: '#F0C975',
    noticeText: '#784212',
  },
  caramelo_escuro: {
    id: 'caramelo_escuro',
    name: 'Cachorro Caramelo • Escuro',
    animal: 'caramelo',
    mode: 'escuro',
    emoji: '🐕',
    isDark: true,
    primary: '#8D4913',
    primarySoft: '#C97A2B',
    accent: '#F5B95A',
    accentText: '#F5B95A',
    bg: '#17110C',
    chatBg: '#1D150F',
    card: '#261C14',
    inputBg: '#32251B',
    border: '#423124',
    text: '#FAF2E8',
    textMuted: '#C4A98E',
    bubbleMe: '#C06E22',
    bubbleMeText: '#FFFFFF',
    bubbleMeMeta: '#FBE1C4',
    bubbleThem: '#2D2118',
    bubbleThemText: '#FAF2E8',
    noticeBg: '#2B2113',
    noticeBorder: '#704E1D',
    noticeText: '#F7CB77',
  },
};

export const THEME_LIST: AppTheme[] = [
  THEMES.arara_claro,
  THEMES.arara_escuro,
  THEMES.caramelo_claro,
  THEMES.caramelo_escuro,
];
