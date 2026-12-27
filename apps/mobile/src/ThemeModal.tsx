import React from 'react';
import { Modal, View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { THEME_LIST, type AppTheme, type ThemeId } from './themes';

interface ThemeModalProps {
  visible: boolean;
  currentTheme: AppTheme;
  onSelect: (id: ThemeId) => void;
  onClose: () => void;
}

export function ThemeModal({ visible, currentTheme, onSelect, onClose }: ThemeModalProps) {
  return (
    <Modal visible={visible} animationType="fade" transparent onRequestClose={onClose}>
      <View style={styles.overlay}>
        <View style={[styles.card, { backgroundColor: currentTheme.card, borderColor: currentTheme.border }]}>
          <Text style={[styles.title, { color: currentTheme.text }]}>🎨 Temas do Brasil</Text>
          <Text style={[styles.subtitle, { color: currentTheme.textMuted }]}>
            Escolha o visual do seu Fala Aê (claro ou escuro)
          </Text>

          <View style={styles.grid}>
            {THEME_LIST.map((item) => {
              const selected = item.id === currentTheme.id;
              return (
                <TouchableOpacity
                  key={item.id}
                  onPress={() => onSelect(item.id)}
                  style={[
                    styles.option,
                    {
                      backgroundColor: item.bg,
                      borderColor: selected ? item.primary : item.border,
                      borderWidth: selected ? 2.5 : 1,
                    },
                  ]}
                >
                  <View style={styles.optionTop}>
                    <Text style={styles.emoji}>{item.emoji}</Text>
                    <View style={[styles.swatch, { backgroundColor: item.primary }]} />
                    <View style={[styles.swatch, { backgroundColor: item.accent }]} />
                  </View>
                  <Text style={[styles.optionTitle, { color: item.text }]}>{item.name}</Text>
                  <Text style={[styles.optionSub, { color: item.textMuted }]}>
                    {selected ? '✓ Em uso' : 'Toque para aplicar'}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <TouchableOpacity style={[styles.closeBtn, { backgroundColor: currentTheme.primary }]} onPress={onClose}>
            <Text style={styles.closeText}>Pronto</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.55)',
    justifyContent: 'center',
    padding: 20,
  },
  card: {
    width: '100%',
    maxWidth: 440,
    alignSelf: 'center',
    borderRadius: 22,
    padding: 20,
    borderWidth: 1,
  },
  title: { fontSize: 20, fontWeight: '800' },
  subtitle: { fontSize: 13, marginTop: 4, marginBottom: 16 },
  grid: { gap: 10, marginBottom: 16 },
  option: {
    borderRadius: 14,
    padding: 13,
  },
  optionTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 6,
  },
  emoji: { fontSize: 20 },
  swatch: { width: 16, height: 16, borderRadius: 8 },
  optionTitle: { fontSize: 15, fontWeight: '800' },
  optionSub: { fontSize: 12, marginTop: 2 },
  closeBtn: {
    borderRadius: 12,
    paddingVertical: 13,
    alignItems: 'center',
  },
  closeText: { color: '#FFFFFF', fontWeight: '800', fontSize: 15 },
});
