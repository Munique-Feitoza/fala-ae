import React, { useMemo, useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, ScrollView, StyleSheet } from 'react-native';
import type { AppTheme } from './themes';
import { EMOJI_CATALOG, STICKER_CATALOG, type StickerItem } from './stickers';

type PickerTab = 'emojis' | 'stickers' | 'sound';

interface StickerPickerProps {
  theme: AppTheme;
  onSelectEmoji: (emoji: string) => void;
  onSelectSticker: (sticker: StickerItem) => void;
  onClose: () => void;
}

export function StickerPicker({ theme, onSelectEmoji, onSelectSticker, onClose }: StickerPickerProps) {
  const [tab, setTab] = useState<PickerTab>('stickers');
  const [query, setQuery] = useState('');

  const q = query.trim().toLowerCase();

  const filteredEmojis = useMemo(() => {
    if (!q) return EMOJI_CATALOG;
    return EMOJI_CATALOG.filter(
      (e) => e.label.toLowerCase().includes(q) || e.keywords.toLowerCase().includes(q) || e.emoji.includes(q)
    );
  }, [q]);

  const filteredStickers = useMemo(() => {
    const base = tab === 'sound' ? STICKER_CATALOG.filter((s) => !!s.sound) : STICKER_CATALOG;
    if (!q) return base;
    return base.filter(
      (s) => s.label.toLowerCase().includes(q) || s.keywords.toLowerCase().includes(q) || s.emoji.includes(q)
    );
  }, [q, tab]);

  return (
    <View style={[styles.container, { backgroundColor: theme.card, borderTopColor: theme.border }]}>
      <View style={styles.topRow}>
        <View style={styles.tabs}>
          {(
            [
              { id: 'stickers', label: '🎨 Figurinhas' },
              { id: 'sound', label: '🔊 Com Som' },
              { id: 'emojis', label: '😊 Emojis' },
            ] as const
          ).map((t) => {
            const active = tab === t.id;
            return (
              <TouchableOpacity
                key={t.id}
                onPress={() => setTab(t.id)}
                style={[
                  styles.tabBtn,
                  { backgroundColor: active ? theme.primary : theme.inputBg },
                ]}
              >
                <Text style={[styles.tabText, { color: active ? '#FFFFFF' : theme.text }]}>{t.label}</Text>
              </TouchableOpacity>
            );
          })}
        </View>
        <TouchableOpacity onPress={onClose} style={styles.closeBtn} accessibilityLabel="Fechar painel">
          <Text style={[styles.closeText, { color: theme.textMuted }]}>✕</Text>
        </TouchableOpacity>
      </View>

      <TextInput
        style={[styles.searchInput, { backgroundColor: theme.inputBg, color: theme.text, borderColor: theme.border }]}
        placeholder="Pesquisar emoji ou figurinha (ex: caramelo, sextou, cafe)..."
        placeholderTextColor={theme.textMuted}
        value={query}
        onChangeText={setQuery}
      />

      <ScrollView style={styles.scroll} contentContainerStyle={styles.grid}>
        {tab === 'emojis' ? (
          filteredEmojis.length > 0 ? (
            filteredEmojis.map((item) => (
              <TouchableOpacity
                key={item.emoji + item.label}
                onPress={() => onSelectEmoji(item.emoji)}
                style={[styles.emojiCell, { backgroundColor: theme.inputBg }]}
              >
                <Text style={styles.emojiGlyph}>{item.emoji}</Text>
              </TouchableOpacity>
            ))
          ) : (
            <Text style={[styles.empty, { color: theme.textMuted }]}>Nenhum emoji encontrado para "{query}".</Text>
          )
        ) : filteredStickers.length > 0 ? (
          filteredStickers.map((item) => (
            <TouchableOpacity
              key={item.id}
              onPress={() => onSelectSticker(item)}
              style={[
                styles.stickerCard,
                { backgroundColor: theme.inputBg, borderColor: item.sound ? theme.accent : theme.border },
              ]}
            >
              {item.sound ? (
                <View style={[styles.soundTag, { backgroundColor: theme.accent }]}>
                  <Text style={styles.soundTagText}>🔊</Text>
                </View>
              ) : null}
              <Text style={styles.stickerEmoji}>{item.emoji}</Text>
              <Text style={[styles.stickerLabel, { color: theme.text }]} numberOfLines={1}>
                {item.label}
              </Text>
            </TouchableOpacity>
          ))
        ) : (
          <Text style={[styles.empty, { color: theme.textMuted }]}>Nenhuma figurinha encontrada para "{query}".</Text>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    borderTopWidth: 1,
    paddingHorizontal: 12,
    paddingTop: 10,
    paddingBottom: 8,
    maxHeight: 280,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
    gap: 8,
  },
  tabs: { flexDirection: 'row', gap: 6, flex: 1 },
  tabBtn: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 99,
  },
  tabText: { fontSize: 12, fontWeight: '700' },
  closeBtn: { padding: 6 },
  closeText: { fontSize: 16, fontWeight: '700' },
  searchInput: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 8,
    fontSize: 13.5,
    marginBottom: 10,
  },
  scroll: { maxHeight: 175 },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    paddingBottom: 6,
  },
  emojiCell: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emojiGlyph: { fontSize: 24 },
  stickerCard: {
    width: '31%',
    minWidth: 96,
    borderRadius: 14,
    borderWidth: 1,
    paddingVertical: 10,
    paddingHorizontal: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  soundTag: {
    position: 'absolute',
    top: 4,
    right: 4,
    borderRadius: 99,
    paddingHorizontal: 5,
    paddingVertical: 1,
  },
  soundTagText: { fontSize: 10 },
  stickerEmoji: { fontSize: 34, marginBottom: 4 },
  stickerLabel: { fontSize: 11.5, fontWeight: '700', textAlign: 'center' },
  empty: { fontSize: 13, paddingVertical: 18, textAlign: 'center', width: '100%' },
});
