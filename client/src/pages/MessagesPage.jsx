/**
 * Real-Time Voice-to-Voice & Multilingual Chat page.
 * Supports Kannada <-> Hindi <-> English with Original + Translated display,
 * audio replay, recording consent, and Socket.IO live delivery.
 */
import { useEffect, useState, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { FiMic, FiSend, FiVolume2, FiFlag, FiShield, FiMessageSquare, FiArrowLeft } from 'react-icons/fi';
import toast from 'react-hot-toast';
import api from '../services/api';
import { getSocket } from '../services/socket';
import { useAuth } from '../context/AuthContext';

const LANG_SPEECH_MAP = {
  en: 'en-IN',
  hi: 'hi-IN',
  kn: 'kn-IN',
  ta: 'ta-IN',
  te: 'te-IN',
  mr: 'mr-IN',
};

export default function MessagesPage() {
  const { user } = useAuth();
  const { t } = useTranslation();
  const [users, setUsers] = useState([]);
  const [conversations, setConversations] = useState([]);
  const [activeConv, setActiveConv] = useState(null);
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState('');
  const [recording, setRecording] = useState(false);
  const [consentGiven, setConsentGiven] = useState(true);
  const [sending, setSending] = useState(false);

  const loadConversations = useCallback(async () => {
    try {
      const [convRes, usersRes] = await Promise.all([
        api.get('/messages/conversations'),
        api.get('/messages/users'),
      ]);
      setConversations(convRes.data.data.conversations);
      setUsers(usersRes.data.data.users);
    } catch (err) {
      toast.error('Failed to load chats');
    }
  }, []);

  useEffect(() => {
    loadConversations();
  }, [loadConversations]);

  const openConversation = async (conv) => {
    setActiveConv(conv);
    try {
      const res = await api.get(`/messages/${conv._id}`);
      setMessages(res.data.data.messages);
    } catch {
      toast.error('Could not load messages');
    }
  };

  const startChatWithUser = async (recipientId) => {
    try {
      const res = await api.post('/messages/conversations', { recipientId });
      await loadConversations();
      openConversation(res.data.data.conversation);
    } catch {
      toast.error('Could not start conversation');
    }
  };

  // Socket.IO live messages
  useEffect(() => {
    if (!activeConv?._id) return;
    const socket = getSocket();
    socket.emit('join-room', `chat:${activeConv._id}`);

    const handleNewMsg = (msg) => {
      setMessages((prev) => (prev.some((m) => m._id === msg._id) ? prev : [...prev, msg]));
    };

    socket.on('chat:message', handleNewMsg);
    return () => {
      socket.emit('leave-room', `chat:${activeConv._id}`);
      socket.off('chat:message', handleNewMsg);
    };
  }, [activeConv?._id]);

  const speakText = async (content, langCode) => {
    try {
      const res = await api.post('/languages/tts', { text: content, languageCode: langCode });
      if (res.data?.data?.audioBase64) {
        const audio = new Audio(`data:audio/wav;base64,${res.data.data.audioBase64}`);
        await audio.play();
        return;
      }
    } catch {
      // Fall through to browser speechSynthesis
    }

    if (!('speechSynthesis' in window)) {
      toast.error('Speech synthesis is not supported in this browser');
      return;
    }
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(content);
    utter.lang = LANG_SPEECH_MAP[langCode] || 'en-IN';
    window.speechSynthesis.speak(utter);
  };

  const startVoiceInput = () => {
    if (!consentGiven) {
      toast.error('Please confirm voice recording consent first');
      return;
    }
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      toast.error('Voice input not supported in this browser — type your message below');
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.lang = LANG_SPEECH_MAP[user?.preferredLanguage] || 'kn-IN';
    recognition.interimResults = false;
    setRecording(true);

    recognition.onresult = (event) => {
      const transcript = event.results[0][0].transcript;
      setText(transcript);
      setRecording(false);
    };
    recognition.onerror = () => {
      setRecording(false);
      toast.error('Could not capture voice — use text fallback');
    };
    recognition.onend = () => setRecording(false);
    recognition.start();
  };

  const handleSend = async (e) => {
    e.preventDefault();
    if (!text.trim() || !activeConv) return;
    setSending(true);
    try {
      const res = await api.post(`/messages/${activeConv._id}`, {
        text,
        sourceLang: user?.preferredLanguage || 'en',
        wasVoiceInput: recording,
        audioConsentGiven: consentGiven,
      });
      setMessages((prev) =>
        prev.some((m) => m._id === res.data.data.message._id)
          ? prev
          : [...prev, res.data.data.message]
      );
      setText('');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to send message');
    } finally {
      setSending(false);
    }
  };

  const reportTranslation = async (messageId) => {
    try {
      await api.post(`/messages/${messageId}/report-translation`);
      toast.success('Translation issue reported');
    } catch {
      toast.error('Could not report');
    }
  };

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">{t('messages.title')}</h1>
        <p className="text-sm text-gray-500">
          {t('messages.subtitle')}
        </p>
      </div>

      {/* Trading safety & consent banner */}
      <div className="flex flex-col gap-2 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2">
          <FiShield className="shrink-0" />
          <span>
            <strong>Trading Safety:</strong> Translated messages are for communication only. Always confirm final price, quantity & terms in the Bidding Room.
          </span>
        </div>
        <label className="flex items-center gap-1.5 font-medium cursor-pointer">
          <input
            type="checkbox"
            checked={consentGiven}
            onChange={(e) => setConsentGiven(e.target.checked)}
            className="h-3.5 w-3.5"
          />
          Voice Recording Consent
        </label>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        {/* Left: Conversations & Contacts (hidden on mobile when a chat is open) */}
        <div className={`card space-y-4 h-[520px] overflow-y-auto ${activeConv ? 'hidden md:block' : 'block'}`}>
          <h2 className="text-sm font-bold uppercase text-gray-500">{t('messages.activeChats')}</h2>
          {conversations.length === 0 ? (
            <p className="text-xs text-gray-400">No conversations yet. Select a user below to start.</p>
          ) : (
            <div className="space-y-2">
              {conversations.map((c) => {
                const other = c.participants.find((p) => p._id !== (user?.id || user?._id));
                return (
                  <button
                    key={c._id}
                    onClick={() => openConversation(c)}
                    className={`w-full rounded-lg border p-2.5 text-left text-sm transition-colors ${
                      activeConv?._id === c._id
                        ? 'border-primary-500 bg-primary-50'
                        : 'border-gray-200 hover:bg-gray-50'
                    }`}
                  >
                    <p className="font-semibold text-gray-900">{other?.name || 'User'}</p>
                    <p className="text-xs text-gray-500 capitalize">
                      {other?.role} · {other?.state || 'India'} · Lang: {other?.preferredLanguage?.toUpperCase()}
                    </p>
                  </button>
                );
              })}
            </div>
          )}

          <h2 className="pt-2 text-sm font-bold uppercase text-gray-500 border-t border-gray-100">
            {t('messages.startNew')}
          </h2>
          <div className="space-y-1.5">
            {users.map((u) => (
              <button
                key={u._id}
                onClick={() => startChatWithUser(u._id)}
                className="flex w-full items-center justify-between rounded-lg border border-gray-100 p-2 text-left text-xs hover:bg-gray-50"
              >
                <div>
                  <p className="font-semibold text-gray-800">{u.name}</p>
                  <p className="text-gray-500 capitalize">
                    {u.role} · {u.state || 'India'} ({u.preferredLanguage?.toUpperCase()})
                  </p>
                </div>
                <FiMessageSquare className="text-primary-600" />
              </button>
            ))}
          </div>
        </div>

        {/* Right: Chat Window */}
        <div className={`md:col-span-2 card flex h-[520px] flex-col ${activeConv ? 'flex' : 'hidden md:flex'}`}>
          {!activeConv ? (
            <div className="flex flex-1 items-center justify-center text-sm text-gray-400">
              Select a conversation or user on the left to start chatting
            </div>
          ) : (
            <>
              {/* Active Chat Header */}
              {(() => {
                const other = activeConv.participants?.find((p) => p._id !== (user?.id || user?._id));
                return (
                  <div className="flex items-center justify-between border-b border-gray-100 pb-3 mb-3">
                    <div className="flex items-center gap-2.5">
                      <button
                        type="button"
                        onClick={() => setActiveConv(null)}
                        className="md:hidden rounded-lg p-1.5 text-gray-600 hover:bg-gray-100"
                        aria-label="Back to chats"
                      >
                        <FiArrowLeft size={18} />
                      </button>
                      <div>
                        <p className="font-bold text-gray-900">{other?.name || 'Conversation'}</p>
                        <p className="text-xs text-gray-500 capitalize">
                          {other?.role} · {other?.state || 'India'} · Lang: {other?.preferredLanguage?.toUpperCase()}
                        </p>
                      </div>
                    </div>
                  </div>
                );
              })()}
              <div className="flex-1 space-y-3 overflow-y-auto pr-1 pb-3">
                {messages.map((m) => {
                  const isMine = (m.sender?._id || m.sender) === (user?.id || user?._id);
                  return (
                    <div
                      key={m._id}
                      className={`rounded-xl p-3 text-sm max-w-[85%] ${
                        isMine ? 'ml-auto bg-primary-600 text-white' : 'bg-gray-100 text-gray-900'
                      }`}
                    >
                      <p className={`text-[10px] font-semibold ${isMine ? 'text-primary-100' : 'text-gray-500'}`}>
                        {m.sender?.name} · Original ({m.originalLanguage?.toUpperCase()})
                      </p>
                      <p className="mt-0.5 font-medium">{m.originalText}</p>

                      {m.translatedText && m.translatedText !== m.originalText && (
                        <div className={`mt-2 rounded-lg p-2 text-xs ${isMine ? 'bg-primary-700' : 'bg-white border border-gray-200'}`}>
                          <p className="font-semibold opacity-75">
                            Translated ({m.targetLanguage?.toUpperCase()}):
                          </p>
                          <p className="mt-0.5">{m.translatedText}</p>
                        </div>
                      )}

                      <div className="mt-2 flex items-center gap-3 text-[11px] opacity-85">
                        <button
                          type="button"
                          onClick={() => speakText(m.translatedText || m.originalText, m.targetLanguage)}
                          className="inline-flex items-center gap-1 hover:underline"
                        >
                          <FiVolume2 /> Replay Audio
                        </button>
                        {!isMine && (
                          <button
                            type="button"
                            onClick={() => reportTranslation(m._id)}
                            className="inline-flex items-center gap-1 hover:underline"
                          >
                            <FiFlag /> Report Translation
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Demo phrase quick-fill */}
              <div className="flex flex-wrap gap-1.5 pb-2">
                <button
                  type="button"
                  onClick={() => setText('ನನ್ನ ಹತ್ತಿರ 100 ಕ್ವಿಂಟಾಲ್ ಮೆಕ್ಕೆಜೋಳ ಇದೆ. ಮಾರಾಟಕ್ಕೆ ಹಾಕಬೇಕು.')}
                  className="rounded-full bg-gray-100 px-2.5 py-1 text-[11px] text-gray-700 hover:bg-gray-200"
                >
                  Kannada Demo Phrase
                </button>
                <button
                  type="button"
                  onClick={() => setText('आपका अंतिम भाव क्या है?')}
                  className="rounded-full bg-gray-100 px-2.5 py-1 text-[11px] text-gray-700 hover:bg-gray-200"
                >
                  Hindi Demo Phrase
                </button>
              </div>

              <form onSubmit={handleSend} className="flex gap-2 border-t border-gray-100 pt-3">
                <button
                  type="button"
                  onClick={startVoiceInput}
                  className={`rounded-lg px-3 py-2 text-white ${
                    recording ? 'bg-red-600 animate-pulse' : 'bg-accent-500 hover:bg-accent-600'
                  }`}
                  title="Speak"
                >
                  <FiMic size={18} />
                </button>
                <input
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  placeholder="Speak or type in your language…"
                  className="input-field flex-1"
                />
                <button type="submit" disabled={sending} className="btn-primary flex items-center gap-1.5">
                  <FiSend /> {sending ? '…' : 'Send'}
                </button>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
