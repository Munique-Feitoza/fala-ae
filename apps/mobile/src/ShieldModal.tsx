import React, { useEffect, useState } from 'react';
import { Modal, View, Text, TouchableOpacity, StyleSheet, ScrollView } from 'react-native';
import type { LocalAccount } from './types';
import type { AppTheme } from './themes';

interface ShieldModalProps {
  visible: boolean;
  account: LocalAccount;
  theme: AppTheme;
  onClose: () => void;
  onResetAccount: () => void;
}

export function ShieldModal({ visible, account, theme, onClose, onResetAccount }: ShieldModalProps) {
  const [confirmReset, setConfirmReset] = useState(false);

  useEffect(() => {
    if (!visible) setConfirmReset(false);
  }, [visible]);

  return (
    <Modal visible={visible} animationType="fade" transparent onRequestClose={onClose}>
      <View style={styles.overlay}>
        <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border }]}>
          <View style={[styles.badge, { backgroundColor: theme.noticeBg }]}>
            <Text style={[styles.badgeText, { color: theme.noticeText }]}>🇧🇷 PRIVACIDADE VERIFICADA</Text>
          </View>
          <Text style={[styles.title, { color: theme.text }]}>🛡️ Escudo Fala Aê</Text>
          <Text style={[styles.subtitle, { color: theme.textMuted }]}>
            Conta ativa: @{account.username}
          </Text>

          <ScrollView style={styles.list}>
            <View style={[styles.item, { backgroundColor: theme.inputBg, borderLeftColor: theme.primary }]}>
              <Text style={[styles.itemTitle, { color: theme.text }]}>✅ Zero IA Invasiva</Text>
              <Text style={[styles.itemDesc, { color: theme.textMuted }]}>
                Nenhuma IA está rodando em segundo plano, lendo suas conversas ou controlando seu celular.
              </Text>
            </View>

            <View style={[styles.item, { backgroundColor: theme.inputBg, borderLeftColor: theme.primary }]}>
              <Text style={[styles.itemTitle, { color: theme.text }]}>✅ Zero Acesso a Bancos ou Outros Apps</Text>
              <Text style={[styles.itemDesc, { color: theme.textMuted }]}>
                O Fala Aê não solicita permissão de Acessibilidade nem leitura de notificações do sistema.
              </Text>
            </View>

            <View style={[styles.item, { backgroundColor: theme.inputBg, borderLeftColor: theme.primary }]}>
              <Text style={[styles.itemTitle, { color: theme.text }]}>✅ Conexão Assinada (Ed25519)</Text>
              <Text style={[styles.itemDesc, { color: theme.textMuted }]}>
                Cada mensagem é cifrada ponta a ponta (XChaCha20-Poly1305) e sua sessão é assinada pela chave do aparelho.
              </Text>
            </View>

            <View style={[styles.item, { backgroundColor: theme.inputBg, borderLeftColor: theme.primary }]}>
              <Text style={[styles.itemTitle, { color: theme.text }]}>🔑 Sua Chave Pública</Text>
              <Text style={[styles.mono, { color: theme.primarySoft }]} selectable>
                {account.keys.identityPublicKey}
              </Text>
            </View>
          </ScrollView>

          <TouchableOpacity
            style={[styles.dangerBtn, confirmReset && styles.dangerBtnActive]}
            onPress={() => (confirmReset ? onResetAccount() : setConfirmReset(true))}
          >
            <Text style={[styles.dangerText, confirmReset && { color: '#FFFFFF' }]}>
              {confirmReset
                ? 'Tem certeza? Isso apaga sua chave e conversas. Toque para confirmar'
                : 'Apagar dados locais e trocar @usuário'}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity style={[styles.closeBtn, { backgroundColor: theme.primary }]} onPress={onClose}>
            <Text style={styles.closeText}>Entendi, fechar</Text>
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
    padding: 22,
    maxHeight: '88%',
    borderWidth: 1,
  },
  badge: {
    alignSelf: 'flex-start',
    borderRadius: 99,
    paddingHorizontal: 10,
    paddingVertical: 4,
    marginBottom: 8,
  },
  badgeText: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  title: {
    fontSize: 22,
    fontWeight: '800',
  },
  subtitle: {
    fontSize: 13,
    marginTop: 4,
    marginBottom: 16,
  },
  list: {
    marginBottom: 14,
  },
  item: {
    borderRadius: 12,
    padding: 13,
    marginBottom: 10,
    borderLeftWidth: 3,
  },
  itemTitle: {
    fontSize: 14,
    fontWeight: '700',
    marginBottom: 4,
  },
  itemDesc: {
    fontSize: 13,
    lineHeight: 18,
  },
  mono: {
    fontSize: 11,
    fontFamily: 'monospace',
    marginTop: 4,
  },
  dangerBtn: {
    paddingVertical: 12,
    paddingHorizontal: 10,
    alignItems: 'center',
    marginBottom: 8,
    borderRadius: 12,
  },
  dangerBtnActive: {
    backgroundColor: '#DC2626',
  },
  dangerText: {
    color: '#EF4444',
    fontSize: 13,
    fontWeight: '600',
  },
  closeBtn: {
    borderRadius: 12,
    paddingVertical: 13,
    alignItems: 'center',
  },
  closeText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 15,
  },
});
