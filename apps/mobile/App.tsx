import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  FlatList,
  ScrollView,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  BackHandler,
  ActivityIndicator,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import {
  generateIdentityKeys,
  deriveSharedKey,
  encryptMessage,
  decryptMessage,
  computeSafetyNumber,
  signData,
} from '@fala-ae/crypto';
import type { ChatMessage, ContactProfile, LocalAccount, StickerPayload } from './src/types';
import {
  loadAccount,
  saveAccount,
  loadMessages,
  saveMessages,
  loadContacts,
  saveContacts,
  clearAllLocalData,
  loadThemeId,
  saveThemeId,
} from './src/storage';
import { THEMES, type ThemeId } from './src/themes';
import { ShieldModal } from './src/ShieldModal';
import { ThemeModal } from './src/ThemeModal';
import { NoticeModal, type Notice } from './src/NoticeModal';
import { StickerPicker } from './src/StickerPicker';
import type { StickerItem } from './src/stickers';
import { playStickerSound } from './src/sound';
import {
  Screen,
  Avatar,
  IconButton,
  TopBar,
  formatTime,
  formatDayLabel,
  formatListTime,
  isSameDay,
  shadow,
} from './src/ui';

/**
 * No navegador usamos o mesmo host da página (assim outro aparelho na mesma rede
 * também alcança o servidor). No celular, o usuário informa o IP do servidor.
 */
function defaultServerUrl(): string {
  if (Platform.OS === 'web' && typeof window !== 'undefined' && window.location?.hostname) {
    return `http://${window.location.hostname}:3333`;
  }
  return 'http://localhost:3333';
}

const USERNAME_RE = /^[a-z0-9._-]{3,24}$/;

function encodeWireText(msg: Pick<ChatMessage, 'text' | 'sticker'>): string {
  if (msg.sticker) {
    return JSON.stringify({ __falaae: 'sticker', ...msg.sticker });
  }
  return msg.text;
}

function decodeWireText(raw: string): { text: string; sticker?: StickerPayload } {
  if (raw.startsWith('{"__falaae":"sticker"')) {
    try {
      const parsed = JSON.parse(raw) as StickerPayload & { __falaae: string };
      return {
        text: `${parsed.emoji} ${parsed.label}`,
        sticker: { id: parsed.id, emoji: parsed.emoji, label: parsed.label, sound: parsed.sound },
      };
    } catch {
      return { text: raw };
    }
  }
  return { text: raw };
}

function AppContent() {
  const [account, setAccount] = useState<LocalAccount | null>(null);
  const [loading, setLoading] = useState(true);
  const [hydrated, setHydrated] = useState(false);
  const [themeId, setThemeId] = useState<ThemeId>('arara_claro');
  const theme = THEMES[themeId];

  // Onboarding
  const [usernameInput, setUsernameInput] = useState('');
  const [displayNameInput, setDisplayNameInput] = useState('');
  const [serverUrlInput, setServerUrlInput] = useState(defaultServerUrl());
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [authError, setAuthError] = useState('');
  const [authBusy, setAuthBusy] = useState(false);

  // App state
  const [contacts, setContacts] = useState<Record<string, ContactProfile>>({});
  const contactsRef = useRef<Record<string, ContactProfile>>({});
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [activePeer, setActivePeer] = useState<ContactProfile | null>(null);
  const [searchUsername, setSearchUsername] = useState('');
  const [searchBusy, setSearchBusy] = useState(false);
  const [draft, setDraft] = useState('');
  const [wsConnected, setWsConnected] = useState(false);
  const [shieldVisible, setShieldVisible] = useState(false);
  const [themeVisible, setThemeVisible] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [notice, setNotice] = useState<Notice | null>(null);

  const wsRef = useRef<WebSocket | null>(null);
  const listRef = useRef<FlatList<ChatMessage> | null>(null);

  const showNotice = useCallback((title: string, body: string, mono?: string) => {
    setNotice({ title, body, mono });
  }, []);

  useEffect(() => {
    contactsRef.current = contacts;
  }, [contacts]);

  // Carrega tudo do armazenamento local uma única vez
  useEffect(() => {
    (async () => {
      const [acc, msgs, cts, savedTheme] = await Promise.all([
        loadAccount(),
        loadMessages(),
        loadContacts(),
        loadThemeId(),
      ]);
      if (acc && acc.username) setAccount(acc);
      setMessages(msgs);
      setContacts(cts);
      contactsRef.current = cts;
      setThemeId(savedTheme);
      setHydrated(true);
      setLoading(false);
    })();
  }, []);

  // Persistência por efeito (não dentro de setState) — evita gravações duplicadas
  useEffect(() => {
    if (hydrated) saveMessages(messages);
  }, [messages, hydrated]);

  useEffect(() => {
    if (hydrated) saveContacts(contacts);
  }, [contacts, hydrated]);

  // Botão "voltar" do Android fecha o chat em vez de sair do app
  useEffect(() => {
    if (Platform.OS !== 'android') return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (activePeer) {
        setActivePeer(null);
        return true;
      }
      return false;
    });
    return () => sub.remove();
  }, [activePeer]);

  // Conexão em tempo real (assinada) com reconexão automática
  useEffect(() => {
    if (!account) return;

    let closedByUser = false;
    let reconnectTimer: ReturnType<typeof setTimeout> | null = null;

    const connect = () => {
      const ts = Date.now();
      const sig = signData(account.keys.identityPrivateKey, `ws-auth:${account.username}:${ts}`);
      const params = new URLSearchParams({ username: account.username, ts: String(ts), sig });
      const wsUrl = account.serverUrl.replace(/^http/, 'ws').replace(/\/$/, '') + `/ws?${params.toString()}`;
      const ws = new WebSocket(wsUrl);
      wsRef.current = ws;

      ws.onopen = () => setWsConnected(true);
      ws.onerror = () => setWsConnected(false);
      ws.onclose = () => {
        setWsConnected(false);
        // Mensagens que ainda não tinham sido confirmadas pelo servidor ficam marcadas como falha
        setMessages((prev) =>
          prev.some((m) => m.status === 'sending')
            ? prev.map((m) => (m.status === 'sending' ? { ...m, status: 'failed' as const } : m))
            : prev
        );
        if (!closedByUser) {
          reconnectTimer = setTimeout(connect, 2500);
        }
      };

      ws.onmessage = async (event) => {
        try {
          const data = JSON.parse(String(event.data));

          if (data.type === 'sent' && data.id) {
            setMessages((prev) =>
              prev.map((m) =>
                m.id === data.id && m.status !== 'seen' ? { ...m, status: 'sent' as const } : m
              )
            );
            return;
          }

          if (data.type === 'seen' && Array.isArray(data.ids)) {
            const seenSet = new Set<string>(data.ids);
            setMessages((prev) =>
              prev.map((m) => (seenSet.has(m.id) ? { ...m, status: 'seen' as const } : m))
            );
            return;
          }

          if (data.type !== 'message') return;

          const senderUsername = String(data.from);
          let senderProfile = contactsRef.current[senderUsername];

          if (!senderProfile) {
            const res = await fetch(
              `${account.serverUrl.replace(/\/$/, '')}/api/users/${encodeURIComponent(senderUsername)}`
            );
            if (!res.ok) return;
            senderProfile = (await res.json()) as ContactProfile;
            const profile = senderProfile;
            contactsRef.current = { ...contactsRef.current, [senderUsername]: profile };
            setContacts((prev) => ({ ...prev, [senderUsername]: profile }));
          }

          const sharedKey = deriveSharedKey(account.keys.ecdhPrivateKey, senderProfile.ecdhPublicKey);
          const rawPlain = decryptMessage(sharedKey, { ciphertext: data.ciphertext, nonce: data.nonce });
          const decoded = decodeWireText(rawPlain);

          const incoming: ChatMessage = {
            id: data.id,
            peerUsername: senderUsername,
            sender: senderUsername,
            text: decoded.text,
            sticker: decoded.sticker,
            createdAt: data.createdAt ?? Date.now(),
          };

          if (decoded.sticker?.sound) {
            playStickerSound(decoded.sticker.sound);
          }

          setMessages((prev) => (prev.some((m) => m.id === incoming.id) ? prev : [...prev, incoming]));
          ws.send(JSON.stringify({ type: 'ack', id: data.id }));
        } catch {
          // Ignora mensagens que não puderam ser decifradas
        }
      };
    };

    connect();

    return () => {
      closedByUser = true;
      if (reconnectTimer) clearTimeout(reconnectTimer);
      wsRef.current?.close();
      wsRef.current = null;
    };
  }, [account]);

  // Avisa o remetente que as mensagens foram vistas quando o chat está aberto
  const activeMessages = useMemo(() => {
    if (!activePeer) return [];
    return messages.filter((m) => m.peerUsername === activePeer.username);
  }, [messages, activePeer]);

  useEffect(() => {
    if (!account || !activePeer || !wsConnected) return;
    const ws = wsRef.current;
    if (!ws || ws.readyState !== WebSocket.OPEN) return;

    const unseenIds = activeMessages
      .filter((m) => m.sender === activePeer.username && !m.seenReported)
      .map((m) => m.id);
    if (unseenIds.length === 0) return;

    ws.send(JSON.stringify({ type: 'seen', ids: unseenIds, to: activePeer.username }));
    const seenSet = new Set(unseenIds);
    setMessages((prev) => prev.map((m) => (seenSet.has(m.id) ? { ...m, seenReported: true } : m)));
  }, [account, activePeer, activeMessages, wsConnected]);

  function handleSelectTheme(id: ThemeId) {
    setThemeId(id);
    saveThemeId(id);
  }

  async function handleRegister() {
    setAuthError('');
    const username = usernameInput.trim().toLowerCase().replace(/^@/, '');
    const displayName = displayNameInput.trim();
    const serverUrl = serverUrlInput.trim().replace(/\/$/, '');

    if (!USERNAME_RE.test(username)) {
      setAuthError('Use de 3 a 24 caracteres no @usuário: letras minúsculas, números, ponto, _ ou -.');
      return;
    }
    if (!displayName) {
      setAuthError('Informe como você quer aparecer para seus contatos.');
      return;
    }
    if (!/^https?:\/\//.test(serverUrl)) {
      setShowAdvanced(true);
      setAuthError('O endereço do servidor precisa começar com http:// ou https://');
      return;
    }

    setAuthBusy(true);
    try {
      const keys = generateIdentityKeys();
      const res = await fetch(`${serverUrl}/api/users/register`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          username,
          displayName,
          identityPublicKey: keys.identityPublicKey,
          ecdhPublicKey: keys.ecdhPublicKey,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAuthError(data.error ?? 'Erro ao registrar no servidor.');
        return;
      }

      const newAccount: LocalAccount = {
        username: data.username,
        displayName: data.displayName,
        serverUrl,
        keys,
      };
      await saveAccount(newAccount);
      setAccount(newAccount);
    } catch {
      setShowAdvanced(true);
      setAuthError('Não foi possível conectar ao servidor. Confira se ele está rodando e se o endereço está certo.');
    } finally {
      setAuthBusy(false);
    }
  }

  async function handleStartChat() {
    if (!account || searchBusy) return;
    const target = searchUsername.trim().toLowerCase().replace(/^@/, '');
    if (!target) return;
    if (target === account.username) {
      showNotice('Esse é você 😄', 'Digite o @usuário de outra pessoa para começar uma conversa.');
      return;
    }

    setSearchBusy(true);
    try {
      const res = await fetch(`${account.serverUrl}/api/users/${encodeURIComponent(target)}`);
      if (!res.ok) {
        showNotice('Contato não encontrado', `Ninguém está cadastrado com @${target}. Confira se digitou certo.`);
        return;
      }
      const profile = (await res.json()) as ContactProfile;
      contactsRef.current = { ...contactsRef.current, [profile.username]: profile };
      setContacts((prev) => ({ ...prev, [profile.username]: profile }));
      setSearchUsername('');
      setActivePeer(profile);
    } catch {
      showNotice('Sem conexão', 'Não foi possível falar com o servidor. Verifique sua internet e tente de novo.');
    } finally {
      setSearchBusy(false);
    }
  }

  function transmit(peer: ContactProfile, msg: ChatMessage): boolean {
    if (!account) return false;
    const ws = wsRef.current;
    if (!ws || ws.readyState !== WebSocket.OPEN) return false;
    const sharedKey = deriveSharedKey(account.keys.ecdhPrivateKey, peer.ecdhPublicKey);
    const envelope = encryptMessage(sharedKey, encodeWireText(msg));
    ws.send(
      JSON.stringify({
        type: 'send_message',
        id: msg.id,
        to: peer.username,
        ciphertext: envelope.ciphertext,
        nonce: envelope.nonce,
        createdAt: msg.createdAt,
      })
    );
    return true;
  }

  function handleSend() {
    const text = draft.trim();
    if (!account || !activePeer || !text) return;

    const msg: ChatMessage = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      peerUsername: activePeer.username,
      sender: account.username,
      text,
      createdAt: Date.now(),
      status: 'sending',
    };
    const ok = transmit(activePeer, msg);
    setMessages((prev) => [...prev, ok ? msg : { ...msg, status: 'failed' }]);
    setDraft('');
  }

  function handleSendSticker(sticker: StickerItem) {
    if (!account || !activePeer) return;
    if (sticker.sound) playStickerSound(sticker.sound);

    const payload: StickerPayload = {
      id: sticker.id,
      emoji: sticker.emoji,
      label: sticker.label,
      sound: sticker.sound,
    };
    const msg: ChatMessage = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      peerUsername: activePeer.username,
      sender: account.username,
      text: `${sticker.emoji} ${sticker.label}`,
      sticker: payload,
      createdAt: Date.now(),
      status: 'sending',
    };
    const ok = transmit(activePeer, msg);
    setMessages((prev) => [...prev, ok ? msg : { ...msg, status: 'failed' }]);
    setPickerOpen(false);
  }

  function handleRetry(msg: ChatMessage) {
    if (!activePeer) return;
    const ok = transmit(activePeer, msg);
    setMessages((prev) =>
      prev.map((m) => (m.id === msg.id ? { ...m, status: ok ? ('sending' as const) : ('failed' as const) } : m))
    );
    if (!ok) showNotice('Ainda sem conexão', 'Assim que reconectar ao servidor, toque na mensagem para reenviar.');
  }

  function showSafetyCode() {
    if (!account || !activePeer) return;
    const code = computeSafetyNumber(account.keys.identityPublicKey, activePeer.identityPublicKey);
    showNotice(
      `Código de segurança de ${activePeer.displayName}`,
      'Compare este código pessoalmente ou por voz. Se for igual nos dois aparelhos, ninguém está interceptando a conversa.',
      code
    );
  }

  async function handleReset() {
    await clearAllLocalData();
    setAccount(null);
    setMessages([]);
    setContacts({});
    contactsRef.current = {};
    setActivePeer(null);
    setShieldVisible(false);
    setAuthError('');
  }

  const onComposerKeyPress = (e: any) => {
    // Na web: Enter envia, Shift+Enter quebra linha
    if (Platform.OS === 'web' && e.nativeEvent?.key === 'Enter' && !e.nativeEvent?.shiftKey) {
      e.preventDefault?.();
      handleSend();
    }
  };

  // Lista de conversas ordenada pela mensagem mais recente + contagem de não lidas
  const conversations = useMemo(() => {
    const byPeer = new Map<string, { last?: ChatMessage; unread: number }>();
    for (const m of messages) {
      const entry = byPeer.get(m.peerUsername) ?? { unread: 0 };
      if (!entry.last || m.createdAt >= entry.last.createdAt) entry.last = m;
      if (m.sender === m.peerUsername && !m.seenReported) entry.unread += 1;
      byPeer.set(m.peerUsername, entry);
    }
    return Object.values(contacts)
      .map((c) => ({ contact: c, last: byPeer.get(c.username)?.last, unread: byPeer.get(c.username)?.unread ?? 0 }))
      .sort((a, b) => (b.last?.createdAt ?? 0) - (a.last?.createdAt ?? 0));
  }, [messages, contacts]);

  // ───────────────────────── TELAS ─────────────────────────

  if (loading) {
    return (
      <Screen theme={theme} topColor={theme.primary} bottomColor={theme.primary}>
        <View style={styles.splash}>
          <Text style={styles.splashEmoji}>{theme.emoji}</Text>
          <Text style={styles.splashTitle}>Fala Aê</Text>
          <ActivityIndicator color={theme.accent} style={{ marginTop: 18 }} />
        </View>
      </Screen>
    );
  }

  if (!account) {
    const fieldStyle = [styles.input, { backgroundColor: theme.inputBg, borderColor: theme.border, color: theme.text }];
    return (
      <Screen theme={theme} topColor={theme.primary} bottomColor={theme.primary}>
        <StatusBar style="light" />
        <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <ScrollView
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={styles.onboardingScroll}
            showsVerticalScrollIndicator={false}
          >
            <View style={styles.onboardingTop}>
              <View style={styles.badge}>
                <Text style={[styles.badgeText, { color: theme.accent }]}>🇧🇷 SEM IA FORÇADA • CRIPTOGRAFADO</Text>
              </View>
              <IconButton icon={theme.emoji} label="Escolher tema" onPress={() => setThemeVisible(true)} />
            </View>

            <Text style={styles.hero}>Fala Aê</Text>
            <Text style={styles.heroSub}>
              O mensageiro brasileiro que protege a sua conversa. Nenhum robô lendo suas mensagens, nenhum acesso aos seus
              outros apps.
            </Text>

            <View style={[styles.formCard, { backgroundColor: theme.card }, shadow(4)]}>
              <Text style={[styles.formTitle, { color: theme.text }]}>Criar meu acesso</Text>

              <Text style={[styles.label, { color: theme.textMuted }]}>Seu @usuário</Text>
              <TextInput
                style={fieldStyle}
                placeholder="ex: munique"
                placeholderTextColor={theme.textMuted}
                autoCapitalize="none"
                autoCorrect={false}
                value={usernameInput}
                onChangeText={setUsernameInput}
              />

              <Text style={[styles.label, { color: theme.textMuted }]}>Seu nome</Text>
              <TextInput
                style={fieldStyle}
                placeholder="ex: Munique Feitoza"
                placeholderTextColor={theme.textMuted}
                value={displayNameInput}
                onChangeText={setDisplayNameInput}
                onSubmitEditing={handleRegister}
                returnKeyType="go"
              />

              <TouchableOpacity onPress={() => setShowAdvanced((v) => !v)} style={styles.advancedToggle}>
                <Text style={[styles.advancedText, { color: theme.primarySoft }]}>
                  {showAdvanced ? '▾ Ocultar opções avançadas' : '▸ Opções avançadas (servidor)'}
                </Text>
              </TouchableOpacity>

              {showAdvanced ? (
                <>
                  <Text style={[styles.label, { color: theme.textMuted }]}>Endereço do servidor</Text>
                  <TextInput
                    style={fieldStyle}
                    autoCapitalize="none"
                    autoCorrect={false}
                    keyboardType="url"
                    value={serverUrlInput}
                    onChangeText={setServerUrlInput}
                  />
                </>
              ) : null}

              {authError ? (
                <View style={styles.errorBox}>
                  <Text style={styles.errorText}>{authError}</Text>
                </View>
              ) : null}

              <TouchableOpacity
                accessibilityRole="button"
                style={[styles.primaryBtn, { backgroundColor: theme.primary, opacity: authBusy ? 0.7 : 1 }]}
                onPress={handleRegister}
                disabled={authBusy}
              >
                {authBusy ? (
                  <ActivityIndicator color="#FFFFFF" />
                ) : (
                  <Text style={styles.primaryBtnText}>Criar chave segura e entrar</Text>
                )}
              </TouchableOpacity>

              <Text style={[styles.fineprint, { color: theme.textMuted }]}>
                🔒 Sua chave privada é criada e guardada só neste aparelho.
              </Text>
            </View>
          </ScrollView>
        </KeyboardAvoidingView>

        <ThemeModal
          visible={themeVisible}
          currentTheme={theme}
          onSelect={handleSelectTheme}
          onClose={() => setThemeVisible(false)}
        />
      </Screen>
    );
  }

  if (activePeer) {
    const canSend = draft.trim().length > 0;
    return (
      <Screen theme={theme} topColor={theme.primary} bottomColor={theme.card}>
        <StatusBar style="light" />
        <TopBar theme={theme}>
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel="Voltar"
            onPress={() => {
              setPickerOpen(false);
              setActivePeer(null);
            }}
            style={styles.backBtn}
          >
            <Text style={styles.backText}>‹</Text>
          </TouchableOpacity>
          <Avatar name={activePeer.displayName} size={40} theme={theme} />
          <View style={{ flex: 1 }}>
            <Text style={styles.topTitle} numberOfLines={1}>
              {activePeer.displayName}
            </Text>
            <Text style={styles.topSub} numberOfLines={1}>
              @{activePeer.username} · 🔒 criptografado
            </Text>
          </View>
          <IconButton icon="🔑" label="Ver código de segurança" onPress={showSafetyCode} />
        </TopBar>

        <KeyboardAvoidingView
          style={{ flex: 1, backgroundColor: theme.chatBg }}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          {!wsConnected ? (
            <View style={[styles.offlineBar, { backgroundColor: theme.noticeBg, borderColor: theme.noticeBorder }]}>
              <Text style={[styles.offlineText, { color: theme.noticeText }]}>Reconectando ao servidor…</Text>
            </View>
          ) : null}

          <FlatList
            ref={listRef}
            data={activeMessages}
            keyExtractor={(item) => item.id}
            keyboardShouldPersistTaps="handled"
            onContentSizeChange={() => listRef.current?.scrollToEnd({ animated: false })}
            contentContainerStyle={styles.chatList}
            renderItem={({ item, index }) => {
              const prev = activeMessages[index - 1];
              const next = activeMessages[index + 1];
              const isMe = item.sender === account.username;
              const showDay = !prev || !isSameDay(prev.createdAt, item.createdAt);
              const firstOfGroup = !prev || prev.sender !== item.sender || showDay;
              const lastOfGroup = !next || next.sender !== item.sender || !isSameDay(next.createdAt, item.createdAt);

              const bubbleRadius = {
                borderTopLeftRadius: 18,
                borderTopRightRadius: 18,
                borderBottomLeftRadius: !isMe && lastOfGroup ? 5 : 18,
                borderBottomRightRadius: isMe && lastOfGroup ? 5 : 18,
              };

              return (
                <View>
                  {showDay ? (
                    <View style={styles.dayWrap}>
                      <Text style={[styles.dayPill, { backgroundColor: theme.card, color: theme.textMuted }]}>
                        {formatDayLabel(item.createdAt)}
                      </Text>
                    </View>
                  ) : null}
                  <View style={[styles.row, isMe ? styles.rowMe : styles.rowThem, { marginTop: firstOfGroup ? 8 : 2 }]}>
                    <TouchableOpacity
                      activeOpacity={item.status === 'failed' ? 0.7 : 1}
                      disabled={item.status !== 'failed'}
                      onPress={() => handleRetry(item)}
                      style={[
                        styles.bubble,
                        bubbleRadius,
                        isMe
                          ? { backgroundColor: theme.bubbleMe }
                          : { backgroundColor: theme.bubbleThem, borderWidth: 1, borderColor: theme.border },
                      ]}
                    >
                      {item.sticker ? (
                        <TouchableOpacity
                          activeOpacity={item.sticker.sound ? 0.7 : 1}
                          onPress={() => item.sticker?.sound && playStickerSound(item.sticker.sound)}
                          style={styles.stickerBubbleBody}
                        >
                          <Text style={styles.stickerBubbleEmoji}>{item.sticker.emoji}</Text>
                          <Text
                            style={[
                              styles.stickerBubbleLabel,
                              { color: isMe ? theme.bubbleMeText : theme.bubbleThemText },
                            ]}
                          >
                            {item.sticker.label}
                          </Text>
                          {item.sticker.sound ? (
                            <View style={[styles.stickerSoundPill, { backgroundColor: theme.accent }]}>
                              <Text style={styles.stickerSoundText}>🔊 Tocar som</Text>
                            </View>
                          ) : null}
                        </TouchableOpacity>
                      ) : (
                        <Text style={[styles.bubbleText, { color: isMe ? theme.bubbleMeText : theme.bubbleThemText }]}>
                          {item.text}
                        </Text>
                      )}
                      <View style={styles.meta}>
                        <Text style={[styles.metaTime, { color: isMe ? theme.bubbleMeMeta : theme.textMuted }]}>
                          {formatTime(item.createdAt)}
                        </Text>
                        {isMe && item.status === 'sent' ? (
                          <View style={[styles.dot, { borderColor: theme.bubbleMeMeta }]} />
                        ) : null}
                        {isMe && item.status === 'seen' ? (
                          <View style={[styles.dot, { borderColor: theme.accent, backgroundColor: theme.accent }]} />
                        ) : null}
                        {isMe && item.status === 'failed' ? (
                          <Text style={styles.failedText}>! toque para reenviar</Text>
                        ) : null}
                      </View>
                    </TouchableOpacity>
                  </View>
                </View>
              );
            }}
            ListEmptyComponent={
              <View style={[styles.e2eNotice, { backgroundColor: theme.noticeBg, borderColor: theme.noticeBorder }]}>
                <Text style={[styles.e2eText, { color: theme.noticeText }]}>
                  🔒 As mensagens desta conversa são criptografadas no seu aparelho. Nem o servidor do Fala Aê consegue
                  lê-las.
                </Text>
              </View>
            }
          />

          {pickerOpen ? (
            <StickerPicker
              theme={theme}
              onSelectEmoji={(emoji) => setDraft((prev) => prev + emoji)}
              onSelectSticker={handleSendSticker}
              onClose={() => setPickerOpen(false)}
            />
          ) : null}

          <View style={[styles.composer, { backgroundColor: theme.card, borderTopColor: theme.border }]}>
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel="Abrir emojis e figurinhas"
              onPress={() => setPickerOpen((v) => !v)}
              style={[
                styles.emojiToggleBtn,
                { backgroundColor: pickerOpen ? theme.primary : theme.inputBg },
              ]}
            >
              <Text style={styles.emojiToggleText}>😊</Text>
            </TouchableOpacity>
            <TextInput
              style={[styles.composerInput, { backgroundColor: theme.inputBg, color: theme.text }]}
              placeholder="Escreva uma mensagem"
              placeholderTextColor={theme.textMuted}
              value={draft}
              onChangeText={setDraft}
              onKeyPress={onComposerKeyPress}
              multiline
              maxLength={4000}
            />
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel="Enviar mensagem"
              disabled={!canSend}
              onPress={handleSend}
              style={[styles.sendBtn, { backgroundColor: canSend ? theme.primary : theme.border }]}
            >
              <Text style={styles.sendIcon}>➤</Text>
            </TouchableOpacity>
          </View>
        </KeyboardAvoidingView>

        <NoticeModal notice={notice} theme={theme} onClose={() => setNotice(null)} />
      </Screen>
    );
  }

  return (
    <Screen theme={theme} topColor={theme.primary} bottomColor={theme.bg}>
      <StatusBar style="light" />
      <TopBar theme={theme}>
        <View style={{ flex: 1 }}>
          <Text style={styles.topTitle}>Fala Aê {theme.emoji}</Text>
          <View style={styles.statusRow}>
            <View style={[styles.statusLed, { backgroundColor: wsConnected ? '#22C55E' : '#F59E0B' }]} />
            <Text style={styles.topSub} numberOfLines={1}>
              @{account.username} · {wsConnected ? 'online' : 'reconectando…'}
            </Text>
          </View>
        </View>
        <IconButton icon="🎨" label="Trocar tema" onPress={() => setThemeVisible(true)} />
        <IconButton icon="🛡️" label="Abrir Escudo Fala Aê" onPress={() => setShieldVisible(true)} />
      </TopBar>

      <View style={[styles.searchWrap, { backgroundColor: theme.primary }]}>
        <View style={[styles.searchBox, { backgroundColor: theme.card }]}>
          <Text style={styles.searchIcon}>🔍</Text>
          <TextInput
            style={[styles.searchInput, { color: theme.text }]}
            placeholder="Procurar @usuário para conversar"
            placeholderTextColor={theme.textMuted}
            autoCapitalize="none"
            autoCorrect={false}
            value={searchUsername}
            onChangeText={setSearchUsername}
            onSubmitEditing={handleStartChat}
            returnKeyType="search"
          />
          {searchBusy ? (
            <ActivityIndicator color={theme.primary} />
          ) : searchUsername.trim() ? (
            <TouchableOpacity accessibilityRole="button" onPress={handleStartChat} style={styles.searchGo}>
              <Text style={[styles.searchGoText, { color: theme.primary }]}>Abrir</Text>
            </TouchableOpacity>
          ) : null}
        </View>
      </View>

      <FlatList
        style={{ backgroundColor: theme.bg }}
        data={conversations}
        keyExtractor={(item) => item.contact.username}
        contentContainerStyle={conversations.length === 0 ? styles.listEmptyWrap : { paddingVertical: 6 }}
        renderItem={({ item }) => {
          const { contact, last, unread } = item;
          const preview = last ? (last.sender === account.username ? `Você: ${last.text}` : last.text) : `@${contact.username}`;
          return (
            <TouchableOpacity
              activeOpacity={0.6}
              style={[styles.chatRow, { borderBottomColor: theme.border }]}
              onPress={() => setActivePeer(contact)}
            >
              <Avatar name={contact.displayName} size={52} theme={theme} />
              <View style={{ flex: 1 }}>
                <View style={styles.chatRowTop}>
                  <Text style={[styles.chatName, { color: theme.text }]} numberOfLines={1}>
                    {contact.displayName}
                  </Text>
                  {last ? (
                    <Text style={[styles.chatTime, { color: unread ? theme.primarySoft : theme.textMuted }]}>
                      {formatListTime(last.createdAt)}
                    </Text>
                  ) : null}
                </View>
                <View style={styles.chatRowTop}>
                  <Text
                    style={[styles.chatPreview, { color: unread ? theme.text : theme.textMuted, fontWeight: unread ? '700' : '400' }]}
                    numberOfLines={1}
                  >
                    {preview}
                  </Text>
                  {unread > 0 ? (
                    <View style={[styles.unreadBadge, { backgroundColor: theme.accent }]}>
                      <Text style={styles.unreadText}>{unread > 99 ? '99+' : unread}</Text>
                    </View>
                  ) : null}
                </View>
              </View>
            </TouchableOpacity>
          );
        }}
        ListEmptyComponent={
          <View style={styles.emptyWrap}>
            <Text style={styles.emptyEmoji}>{theme.emoji}</Text>
            <Text style={[styles.emptyTitle, { color: theme.text }]}>Tudo pronto, {account.displayName}!</Text>
            <Text style={[styles.emptyText, { color: theme.textMuted }]}>
              Digite acima o @usuário de alguém que também usa o Fala Aê para começar uma conversa privada.
            </Text>
          </View>
        }
      />

      <ShieldModal
        visible={shieldVisible}
        account={account}
        theme={theme}
        onClose={() => setShieldVisible(false)}
        onResetAccount={handleReset}
      />
      <ThemeModal
        visible={themeVisible}
        currentTheme={theme}
        onSelect={handleSelectTheme}
        onClose={() => setThemeVisible(false)}
      />
      <NoticeModal notice={notice} theme={theme} onClose={() => setNotice(null)} />
    </Screen>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <AppContent />
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  // Splash
  splash: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  splashEmoji: { fontSize: 56 },
  splashTitle: { fontSize: 34, fontWeight: '900', color: '#FFFFFF', marginTop: 8 },

  // Onboarding
  onboardingScroll: { flexGrow: 1, justifyContent: 'center', paddingHorizontal: 22, paddingVertical: 28 },
  onboardingTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 18 },
  badge: { backgroundColor: 'rgba(255,255,255,0.16)', borderRadius: 99, paddingHorizontal: 12, paddingVertical: 6 },
  badgeText: { fontWeight: '800', fontSize: 10.5, letterSpacing: 0.6 },
  hero: { fontSize: 42, fontWeight: '900', color: '#FFFFFF', letterSpacing: -0.5 },
  heroSub: { fontSize: 15, color: 'rgba(255,255,255,0.88)', lineHeight: 22, marginTop: 8, marginBottom: 24 },
  formCard: { borderRadius: 24, padding: 22 },
  formTitle: { fontSize: 20, fontWeight: '800', marginBottom: 16 },
  label: { fontSize: 12.5, fontWeight: '700', marginBottom: 6, marginLeft: 2 },
  input: { borderWidth: 1, borderRadius: 14, paddingHorizontal: 14, paddingVertical: 13, fontSize: 15.5, marginBottom: 14 },
  advancedToggle: { paddingVertical: 6, marginBottom: 8 },
  advancedText: { fontSize: 13, fontWeight: '700' },
  errorBox: { backgroundColor: 'rgba(239,68,68,0.12)', borderRadius: 12, padding: 12, marginBottom: 14 },
  errorText: { color: '#DC2626', fontSize: 13, fontWeight: '600', lineHeight: 18 },
  primaryBtn: { borderRadius: 14, paddingVertical: 16, alignItems: 'center', minHeight: 54, justifyContent: 'center' },
  primaryBtnText: { color: '#FFFFFF', fontSize: 16, fontWeight: '800' },
  fineprint: { fontSize: 12, textAlign: 'center', marginTop: 14, lineHeight: 17 },

  // Barra superior
  topTitle: { fontSize: 18, fontWeight: '800', color: '#FFFFFF' },
  topSub: { fontSize: 12.5, color: 'rgba(255,255,255,0.85)', marginTop: 1 },
  statusRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  statusLed: { width: 8, height: 8, borderRadius: 4, marginTop: 1 },
  backBtn: { width: 32, height: 40, alignItems: 'center', justifyContent: 'center' },
  backText: { fontSize: 34, color: '#FFFFFF', lineHeight: 36, marginTop: -4 },

  // Busca
  searchWrap: { paddingHorizontal: 14, paddingBottom: 14 },
  searchBox: { flexDirection: 'row', alignItems: 'center', borderRadius: 16, paddingHorizontal: 12, minHeight: 46, gap: 8 },
  searchIcon: { fontSize: 15 },
  searchInput: { flex: 1, fontSize: 15, paddingVertical: 10 },
  searchGo: { paddingHorizontal: 8, paddingVertical: 6 },
  searchGoText: { fontWeight: '800', fontSize: 14 },

  // Lista de conversas
  listEmptyWrap: { flexGrow: 1, justifyContent: 'center' },
  chatRow: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 16, paddingVertical: 12, borderBottomWidth: StyleSheet.hairlineWidth },
  chatRowTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  chatName: { flex: 1, fontSize: 16.5, fontWeight: '700' },
  chatTime: { fontSize: 12 },
  chatPreview: { flex: 1, fontSize: 14, marginTop: 3 },
  unreadBadge: { minWidth: 22, height: 22, borderRadius: 11, paddingHorizontal: 6, alignItems: 'center', justifyContent: 'center', marginTop: 3 },
  unreadText: { color: '#1A1200', fontSize: 12, fontWeight: '900' },
  emptyWrap: { alignItems: 'center', paddingHorizontal: 36 },
  emptyEmoji: { fontSize: 54, marginBottom: 10 },
  emptyTitle: { fontSize: 19, fontWeight: '800', marginBottom: 8, textAlign: 'center' },
  emptyText: { fontSize: 14.5, lineHeight: 21, textAlign: 'center' },

  // Chat
  offlineBar: { paddingVertical: 6, alignItems: 'center', borderBottomWidth: 1 },
  offlineText: { fontSize: 12, fontWeight: '700' },
  chatList: { paddingHorizontal: 12, paddingVertical: 10, flexGrow: 1 },
  dayWrap: { alignItems: 'center', marginVertical: 10 },
  dayPill: { fontSize: 12, fontWeight: '700', paddingHorizontal: 12, paddingVertical: 4, borderRadius: 99, overflow: 'hidden' },
  row: { flexDirection: 'row' },
  rowMe: { justifyContent: 'flex-end' },
  rowThem: { justifyContent: 'flex-start' },
  bubble: { maxWidth: '82%', paddingHorizontal: 13, paddingTop: 9, paddingBottom: 6 },
  bubbleText: { fontSize: 15.5, lineHeight: 21 },
  meta: { flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', gap: 6, marginTop: 3 },
  metaTime: { fontSize: 10.5 },
  dot: { width: 10, height: 10, borderRadius: 5, borderWidth: 1.7 },
  failedText: { color: '#FCA5A5', fontSize: 11, fontWeight: '800' },
  e2eNotice: { borderRadius: 14, padding: 14, marginTop: 14, marginHorizontal: 8, borderWidth: 1 },
  e2eText: { fontSize: 12.5, textAlign: 'center', lineHeight: 18 },
  composer: { flexDirection: 'row', alignItems: 'flex-end', gap: 8, paddingHorizontal: 10, paddingVertical: 8, borderTopWidth: StyleSheet.hairlineWidth },
  emojiToggleBtn: { width: 42, height: 44, borderRadius: 21, alignItems: 'center', justifyContent: 'center' },
  emojiToggleText: { fontSize: 20 },
  stickerBubbleBody: { alignItems: 'center', paddingVertical: 4, paddingHorizontal: 6 },
  stickerBubbleEmoji: { fontSize: 52 },
  stickerBubbleLabel: { fontSize: 13, fontWeight: '800', marginTop: 2 },
  stickerSoundPill: { marginTop: 6, borderRadius: 99, paddingHorizontal: 9, paddingVertical: 3 },
  stickerSoundText: { fontSize: 11, fontWeight: '800', color: '#1A1200' },
  composerInput: {
    flex: 1,
    minHeight: 44,
    maxHeight: 130,
    borderRadius: 22,
    paddingHorizontal: 16,
    paddingTop: Platform.OS === 'ios' ? 12 : 10,
    paddingBottom: Platform.OS === 'ios' ? 12 : 10,
    fontSize: 15.5,
    ...(Platform.OS === 'web' ? ({ outlineStyle: 'none' } as object) : null),
  },
  sendBtn: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  sendIcon: { color: '#FFFFFF', fontSize: 18, marginLeft: 2 },
});
