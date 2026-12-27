import React from 'react';
import { Platform, StyleSheet, Text, TouchableOpacity, View, type ViewStyle } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { AppTheme } from './themes';

/** Largura máxima do "celular" quando rodando no navegador (desktop). */
export const MAX_APP_WIDTH = 480;

interface ScreenProps {
  theme: AppTheme;
  /** Cor de fundo da área segura superior (normalmente a cor da barra do topo). */
  topColor?: string;
  /** Cor de fundo do conteúdo e da área segura inferior. */
  bottomColor?: string;
  children: React.ReactNode;
}

/**
 * Container base de todas as telas: respeita notch/barra de status (celular),
 * e centraliza uma coluna de largura de celular quando aberto no navegador.
 */
export function Screen({ theme, topColor, bottomColor, children }: ScreenProps) {
  return (
    <View style={[styles.outer, { backgroundColor: theme.isDark ? '#000000' : theme.border }]}>
      <View style={[styles.column, { backgroundColor: bottomColor ?? theme.bg }]}>
        <SafeAreaView edges={['top']} style={{ backgroundColor: topColor ?? theme.primary }} />
        <View style={styles.body}>{children}</View>
        <SafeAreaView edges={['bottom']} style={{ backgroundColor: bottomColor ?? theme.bg }} />
      </View>
    </View>
  );
}

interface AvatarProps {
  name: string;
  size?: number;
  theme: AppTheme;
  online?: boolean;
}

export function Avatar({ name, size = 48, theme, online }: AvatarProps) {
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: theme.primary,
        borderWidth: 2,
        borderColor: theme.accent,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Text style={{ color: theme.accent, fontWeight: '900', fontSize: size * 0.4 }}>
        {(name.trim()[0] ?? '?').toUpperCase()}
      </Text>
      {online ? (
        <View
          style={{
            position: 'absolute',
            right: -1,
            bottom: -1,
            width: size * 0.28,
            height: size * 0.28,
            borderRadius: size * 0.14,
            backgroundColor: '#22C55E',
            borderWidth: 2,
            borderColor: theme.card,
          }}
        />
      ) : null}
    </View>
  );
}

interface IconButtonProps {
  icon: string;
  label: string;
  onPress: () => void;
  style?: ViewStyle;
}

/** Botão redondo com ícone, área de toque de 40px+ e rótulo de acessibilidade. */
export function IconButton({ icon, label, onPress, style }: IconButtonProps) {
  return (
    <TouchableOpacity
      accessibilityRole="button"
      accessibilityLabel={label}
      activeOpacity={0.7}
      onPress={onPress}
      style={[styles.iconBtn, style]}
    >
      <Text style={styles.iconBtnText}>{icon}</Text>
    </TouchableOpacity>
  );
}

interface TopBarProps {
  theme: AppTheme;
  children: React.ReactNode;
}

export function TopBar({ theme, children }: TopBarProps) {
  return (
    <View style={[styles.topBar, { backgroundColor: theme.primary }]}>{children}</View>
  );
}

export function formatTime(ts: number): string {
  const d = new Date(ts);
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

function startOfDay(ts: number): number {
  const d = new Date(ts);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

/** "Hoje", "Ontem" ou data completa — usado nos separadores do chat. */
export function formatDayLabel(ts: number): string {
  const today = startOfDay(Date.now());
  const day = startOfDay(ts);
  const diffDays = Math.round((today - day) / 86400000);
  if (diffDays === 0) return 'Hoje';
  if (diffDays === 1) return 'Ontem';
  const d = new Date(ts);
  return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`;
}

export function isSameDay(a: number, b: number): boolean {
  return startOfDay(a) === startOfDay(b);
}

/** Hora para mensagens de hoje, "Ontem" ou dd/mm — usado na lista de conversas. */
export function formatListTime(ts: number): string {
  const today = startOfDay(Date.now());
  const day = startOfDay(ts);
  if (today === day) return formatTime(ts);
  const diffDays = Math.round((today - day) / 86400000);
  if (diffDays === 1) return 'Ontem';
  const d = new Date(ts);
  return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}`;
}

export const shadow = (elevation = 3): ViewStyle =>
  Platform.select<ViewStyle>({
    web: { boxShadow: `0 ${elevation}px ${elevation * 4}px rgba(0,0,0,0.12)` } as ViewStyle,
    default: {
      shadowColor: '#000',
      shadowOpacity: 0.12,
      shadowRadius: elevation * 2,
      shadowOffset: { width: 0, height: elevation },
      elevation,
    },
  }) ?? {};

const styles = StyleSheet.create({
  outer: { flex: 1, alignItems: 'center' },
  column: {
    flex: 1,
    width: '100%',
    maxWidth: MAX_APP_WIDTH,
    overflow: 'hidden',
  },
  body: { flex: 1 },
  iconBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.18)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconBtnText: { fontSize: 18 },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 12,
    gap: 10,
  },
});
