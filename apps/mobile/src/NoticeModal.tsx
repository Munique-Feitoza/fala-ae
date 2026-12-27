import React from 'react';
import { Modal, Platform, StyleSheet, Text, TouchableOpacity, TouchableWithoutFeedback, View } from 'react-native';
import type { AppTheme } from './themes';
import { MAX_APP_WIDTH } from './ui';

export interface Notice {
  title: string;
  body: string;
  /** Texto em fonte monoespaçada (ex.: código de segurança). */
  mono?: string;
}

interface NoticeModalProps {
  notice: Notice | null;
  theme: AppTheme;
  onClose: () => void;
}

/**
 * Substitui o Alert nativo, que NÃO funciona no navegador (react-native-web),
 * garantindo o mesmo comportamento no celular e na web.
 */
export function NoticeModal({ notice, theme, onClose }: NoticeModalProps) {
  return (
    <Modal visible={!!notice} animationType="fade" transparent onRequestClose={onClose}>
      <TouchableWithoutFeedback onPress={onClose}>
        <View style={styles.overlay}>
          <TouchableWithoutFeedback>
            <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border }]}>
              <Text style={[styles.title, { color: theme.text }]}>{notice?.title}</Text>
              <Text style={[styles.body, { color: theme.textMuted }]}>{notice?.body}</Text>
              {notice?.mono ? (
                <View style={[styles.monoBox, { backgroundColor: theme.inputBg }]}>
                  <Text style={[styles.mono, { color: theme.text }]} selectable>
                    {notice.mono}
                  </Text>
                </View>
              ) : null}
              <TouchableOpacity
                accessibilityRole="button"
                style={[styles.btn, { backgroundColor: theme.primary }]}
                onPress={onClose}
              >
                <Text style={styles.btnText}>Entendi</Text>
              </TouchableOpacity>
            </View>
          </TouchableWithoutFeedback>
        </View>
      </TouchableWithoutFeedback>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.55)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  card: {
    width: '100%',
    maxWidth: MAX_APP_WIDTH - 40,
    borderRadius: 22,
    padding: 22,
    borderWidth: 1,
  },
  title: { fontSize: 19, fontWeight: '800', marginBottom: 8 },
  body: { fontSize: 14, lineHeight: 20 },
  monoBox: { borderRadius: 12, padding: 14, marginTop: 14 },
  mono: {
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: 1,
    lineHeight: 26,
    textAlign: 'center',
    fontFamily: Platform.select({ ios: 'Menlo', android: 'monospace', default: 'monospace' }),
  },
  btn: { borderRadius: 14, paddingVertical: 14, alignItems: 'center', marginTop: 18 },
  btnText: { color: '#FFFFFF', fontWeight: '800', fontSize: 15 },
});
