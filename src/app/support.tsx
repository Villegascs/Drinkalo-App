import { partnerMode } from '@/services/partnerMode';
import { MotionButton } from '@/components/MotionButton';
import Ionicons from '@expo/vector-icons/Ionicons';
import { Href, useRouter } from 'expo-router';
import React, { ComponentRef, useRef, useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Pressable,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useApp } from '@/context/AppContext';
import { getProductById } from '@/data/catalog';
import { BotQuickAction } from '@/services/supportBot';
import { COLORS, SHADOWS } from '@/theme/colors';

const QUICK_PROMPTS = [
  '¿Dónde está mi pedido?',
  'Cupón de descuento',
  'Calcular hielo p/ 12 personas',
  'Problema con mi entrega',
  'Métodos de pago',
  'Hablar con un agente',
];

function FormattedBotText({ text, isUser }: { text: string; isUser: boolean }) {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return (
    <Text style={[styles.msgText, isUser && styles.msgTextUser]}>
      {parts.map((part, i) => {
        if (part.startsWith('**') && part.endsWith('**')) {
          return (
            <Text key={i} style={{ fontWeight: '800' }}>
              {part.slice(2, -2)}
            </Text>
          );
        }
        return <Text key={i}>{part}</Text>;
      })}
    </Text>
  );
}

export default function SupportBotScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);

  const {
    chatMessages,
    isBotTyping,
    sendSupportMessage,
    resetSupportChat,
    applyCoupon,
    addToCart,
    advanceOrderStatus,
    profile,
    updateProfile,
  } = useApp();

  const [input, setInput] = useState('');
  const [aiSettingsModal, setAiSettingsModal] = useState(false);
  const [apiKeyDraft, setApiKeyDraft] = useState(profile.geminiApiKey || '');

  const handleSend = async (customText?: string) => {
    const msg = (customText ?? input).trim();
    if (!msg) return;
    if (!customText) setInput('');
    await sendSupportMessage(msg);
    setTimeout(() => {
      scrollRef.current?.scrollToEnd({ animated: true });
    }, 100);
  };

  const handleQuickAction = (action: BotQuickAction) => {
    if (action.type === 'prompt') {
      handleSend(action.payload);
      return;
    }
    if (action.type === 'apply_coupon') {
      applyCoupon(action.payload);
      return;
    }
    if (action.type === 'add_ice') {
      const iceProd = getProductById(action.payload);
      if (iceProd) {
        const pres5kg =
          iceProd.presentations.find((p) => p.id === '5kg') ||
          iceProd.presentations[0];
        addToCart(iceProd, pres5kg, 1);
      }
      return;
    }
    if (action.type === 'advance_order') {
      advanceOrderStatus(action.payload);
      return;
    }
    if (action.type === 'navigate') {
      router.push(action.payload as Href);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.screen}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      {/* Header del Bot */}
      <View
        style={[
          styles.header,
          {
            paddingTop:
              Math.max(insets.top, Platform.OS === 'web' ? 16 : 12) + 6,
          },
        ]}
      >
        <MotionButton
          onPress={() =>
            router.canGoBack() ? router.back() : router.replace('/profile')
          }
          style={styles.circleBtn}
        >
          <Ionicons name="chevron-back" size={21} color={COLORS.ink} />
        </MotionButton>

        <View style={styles.botIdentity}>
          <View style={styles.botAvatar}>
            <Ionicons name="sparkles" size={18} color={COLORS.ink} />
            <View style={styles.onlineDot} />
          </View>
          <View>
            <Text style={styles.botName}>DrinkBot IA</Text>
            <Text style={styles.botStatus}>
              {profile.geminiApiKey
                ? 'Gemini 2.5 Flash + Contexto en vivo'
                : 'Soporte Inteligente Contextual 24/7'}
            </Text>
          </View>
        </View>

        <View style={styles.headerRightBtns}>
          {!partnerMode && (
            <MotionButton
              onPress={() => {
                setApiKeyDraft(profile.geminiApiKey || '');
                setAiSettingsModal(true);
              }}
              style={styles.circleBtn}
            >
              <Ionicons name="key-outline" size={18} color={COLORS.ink} />
            </MotionButton>
          )}
          <MotionButton onPress={resetSupportChat} style={styles.circleBtn}>
            <Ionicons name="refresh-outline" size={19} color={COLORS.ink} />
          </MotionButton>
        </View>
      </View>

      {/* Mensajes del Chat */}
      <ScrollView
        ref={scrollRef}
        showsVerticalScrollIndicator={false}
        onContentSizeChange={() =>
          scrollRef.current?.scrollToEnd({ animated: true })
        }
        contentContainerStyle={styles.messagesContainer}
      >
        {chatMessages.map((msg) => {
          const isUser = msg.sender === 'user';
          return (
            <View
              key={msg.id}
              style={[
                styles.msgRow,
                isUser ? styles.msgRowUser : styles.msgRowBot,
              ]}
            >
              {!isUser ? (
                <View style={styles.msgBotBadge}>
                  <Ionicons name="sparkles" size={14} color={COLORS.ink} />
                </View>
              ) : null}

              <View style={{ maxWidth: '84%' }}>
                <View
                  style={[
                    styles.bubble,
                    isUser ? styles.bubbleUser : styles.bubbleBot,
                  ]}
                >
                  <FormattedBotText text={msg.text} isUser={isUser} />
                  <Text
                    style={[
                      styles.timestamp,
                      isUser && { color: '#334155', textAlign: 'right' },
                    ]}
                  >
                    {msg.timestamp}
                  </Text>
                </View>

                {msg.actions && msg.actions.length > 0 ? (
                  <View style={styles.actionsWrap}>
                    {msg.actions.map((act) => (
                      <MotionButton
                        key={act.id}
                        onPress={() => handleQuickAction(act)}
                        style={styles.actionChip}
                      >
                        <Ionicons
                          name={
                            act.type === 'apply_coupon'
                              ? 'pricetag-outline'
                              : act.type === 'add_ice'
                                ? 'add-circle-outline'
                                : act.type === 'navigate'
                                  ? 'open-outline'
                                  : 'chatbubble-outline'
                          }
                          size={14}
                          color={COLORS.primaryDeep}
                        />
                        <Text style={styles.actionChipText}>{act.label}</Text>
                      </MotionButton>
                    ))}
                  </View>
                ) : null}
              </View>
            </View>
          );
        })}

        {isBotTyping ? (
          <View style={[styles.msgRow, styles.msgRowBot]}>
            <View style={styles.msgBotBadge}>
              <Ionicons name="sparkles" size={14} color={COLORS.ink} />
            </View>
            <View style={[styles.bubble, styles.bubbleBot]}>
              <Text style={styles.typingText}>
                DrinkBot IA está analizando tu consulta...
              </Text>
            </View>
          </View>
        ) : null}
      </ScrollView>

      {/* Sugerencias rápidas + Barra de entrada */}
      <View
        style={[
          styles.composerArea,
          { paddingBottom: Math.max(insets.bottom, 14) },
        ]}
      >
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.quickPromptsRow}
        >
          {QUICK_PROMPTS.map((qp) => (
            <MotionButton
              key={qp}
              onPress={() => handleSend(qp)}
              style={styles.quickPromptPill}
            >
              <Text style={styles.quickPromptText}>{qp}</Text>
            </MotionButton>
          ))}
        </ScrollView>

        <View style={styles.inputCapsule}>
          <TextInput
            value={input}
            onChangeText={setInput}
            placeholder="Escribe tu consulta a DrinkBot IA..."
            placeholderTextColor={COLORS.textMuted}
            onSubmitEditing={() => handleSend()}
            returnKeyType="send"
            style={styles.textInput}
          />
          <MotionButton onPress={() => handleSend()} style={styles.sendBtn}>
            <Ionicons name="send" size={17} color={COLORS.ink} />
          </MotionButton>
        </View>
      </View>

      {/* Modal opcional para conectar API Key de Gemini en vivo */}
      <Modal
        visible={aiSettingsModal}
        transparent
        animationType="fade"
        onRequestClose={() => setAiSettingsModal(false)}
      >
        <Pressable
          onPress={() => setAiSettingsModal(false)}
          style={styles.modalBackdrop}
        >
          <Pressable onPress={() => {}} style={styles.modalCard}>
            <Text style={styles.modalTitle}>Motor de IA de DrinkBot</Text>
            <Text style={styles.modalDesc}>
              DrinkBot ya funciona sin configuración usando su motor contextual
              integrado (conoce tus pedidos, carrito, cupones y calculadora de
              fiestas). Opcionalmente puedes pegar una API Key de Google Gemini
              para respuestas abiertas con LLM.
            </Text>
            <TextInput
              value={apiKeyDraft}
              onChangeText={setApiKeyDraft}
              placeholder="AIzaSy... (Opcional - Gemini API Key)"
              placeholderTextColor={COLORS.textMuted}
              autoCapitalize="none"
              secureTextEntry
              style={styles.apiInput}
            />
            <View style={styles.modalBtnsRow}>
              <MotionButton
                onPress={() => {
                  setApiKeyDraft('');
                  updateProfile({ geminiApiKey: '' });
                  setAiSettingsModal(false);
                }}
                style={styles.modalSecondaryBtn}
              >
                <Text style={styles.modalSecondaryText}>Usar motor local</Text>
              </MotionButton>
              <MotionButton
                onPress={() => {
                  updateProfile({ geminiApiKey: apiKeyDraft.trim() });
                  setAiSettingsModal(false);
                }}
                style={styles.modalPrimaryBtn}
              >
                <Text style={styles.modalPrimaryText}>Guardar</Text>
              </MotionButton>
            </View>
          </Pressable>
        </Pressable>
      </Modal>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  header: {
    backgroundColor: COLORS.surface,
    paddingHorizontal: 16,
    paddingBottom: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
    borderBottomColor: COLORS.divider,
    gap: 10,
  },
  circleBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: COLORS.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
  botIdentity: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  botAvatar: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  onlineDot: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 11,
    height: 11,
    borderRadius: 6,
    backgroundColor: COLORS.success,
    borderWidth: 2,
    borderColor: COLORS.surface,
  },
  botName: {
    fontSize: 16,
    fontWeight: '800',
    color: COLORS.ink,
  },
  botStatus: {
    fontSize: 11,
    color: COLORS.primaryDeep,
    fontWeight: '600',
  },
  headerRightBtns: {
    flexDirection: 'row',
    gap: 6,
  },
  messagesContainer: {
    padding: 16,
    gap: 14,
  },
  msgRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 8,
  },
  msgRowBot: {
    justifyContent: 'flex-start',
  },
  msgRowUser: {
    justifyContent: 'flex-end',
  },
  msgBotBadge: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: COLORS.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  bubble: {
    borderRadius: 22,
    paddingHorizontal: 15,
    paddingVertical: 12,
  },
  bubbleBot: {
    backgroundColor: COLORS.surface,
    borderBottomLeftRadius: 6,
    ...SHADOWS.soft,
  },
  bubbleUser: {
    backgroundColor: COLORS.primary,
    borderBottomRightRadius: 6,
  },
  msgText: {
    fontSize: 13.8,
    lineHeight: 20,
    color: COLORS.ink,
  },
  msgTextUser: {
    color: COLORS.ink,
    fontWeight: '600',
  },
  timestamp: {
    fontSize: 10,
    color: COLORS.textMuted,
    marginTop: 5,
  },
  typingText: {
    fontSize: 13,
    fontStyle: 'italic',
    color: COLORS.textSecondary,
  },
  actionsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 7,
    marginTop: 8,
  },
  actionChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: COLORS.primarySoft,
    borderWidth: 1,
    borderColor: COLORS.primary,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
  },
  actionChipText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.ink,
  },
  composerArea: {
    backgroundColor: COLORS.surface,
    paddingTop: 10,
    paddingHorizontal: 14,
    borderTopWidth: 1,
    borderTopColor: COLORS.divider,
  },
  quickPromptsRow: {
    gap: 8,
    paddingBottom: 10,
  },
  quickPromptPill: {
    backgroundColor: COLORS.primaryTint,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
  },
  quickPromptText: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.primaryDeep,
  },
  inputCapsule: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.background,
    borderRadius: 999,
    paddingLeft: 16,
    paddingRight: 6,
    height: 50,
    gap: 8,
  },
  textInput: {
    flex: 1,
    fontSize: 14,
    color: COLORS.ink,
    height: '100%',
  },
  sendBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalCard: {
    width: '100%',
    maxWidth: 390,
    backgroundColor: COLORS.surface,
    borderRadius: 26,
    padding: 22,
    ...SHADOWS.floating,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: COLORS.ink,
    marginBottom: 8,
  },
  modalDesc: {
    fontSize: 13,
    lineHeight: 19,
    color: COLORS.textSecondary,
    marginBottom: 14,
  },
  apiInput: {
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 14,
    paddingHorizontal: 14,
    height: 46,
    fontSize: 13.5,
    color: COLORS.ink,
    marginBottom: 16,
  },
  modalBtnsRow: {
    flexDirection: 'row',
    gap: 10,
  },
  modalSecondaryBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 999,
    backgroundColor: COLORS.chipBg,
    alignItems: 'center',
  },
  modalSecondaryText: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.ink,
  },
  modalPrimaryBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 999,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
  },
  modalPrimaryText: {
    fontSize: 13.5,
    fontWeight: '800',
    color: COLORS.ink,
  },
});
