/**
 * Voice-First Farmer Easy Mode page – large buttons, voice-based crop listing with confirmation.
 */
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { FiMic, FiCheck, FiVolume2, FiShoppingBag, FiTrendingUp, FiMessageSquare } from 'react-icons/fi';
import toast from 'react-hot-toast';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';

export default function EasyModePage() {
  const { user } = useAuth();
  const { t } = useTranslation();
  const navigate = useNavigate();

  const [transcript, setTranscript] = useState('');
  const [listening, setListening] = useState(false);
  const [extracted, setExtracted] = useState(null);
  const [expectedPrice, setExpectedPrice] = useState('2500');
  const [publishing, setPublishing] = useState(false);

  const speakGuide = (msg) => {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(msg);
      u.lang = user?.preferredLanguage === 'kn' ? 'kn-IN' : user?.preferredLanguage === 'hi' ? 'hi-IN' : 'en-IN';
      window.speechSynthesis.speak(u);
    }
  };

  const handleVoiceCapture = () => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      toast.error('Browser voice recognition unavailable — use the sample Kannada button or type below');
      return;
    }
    const recognition = new SpeechRecognition();
    recognition.lang = user?.preferredLanguage === 'kn' ? 'kn-IN' : user?.preferredLanguage === 'hi' ? 'hi-IN' : 'en-IN';
    setListening(true);
    recognition.onresult = async (e) => {
      const spoken = e.results[0][0].transcript;
      setTranscript(spoken);
      setListening(false);
      await extractDetails(spoken);
    };
    recognition.onerror = () => {
      setListening(false);
      toast.error('Could not hear clearly — try again or use text input');
    };
    recognition.onend = () => setListening(false);
    recognition.start();
  };

  const extractDetails = async (inputText) => {
    const textToParse = inputText ?? transcript;
    if (!textToParse.trim()) {
      toast.error('Please speak or enter your crop details first');
      return;
    }
    try {
      const res = await api.post('/languages/voice-extract', { text: textToParse });
      setExtracted(res.data.data);
      toast.success('Crop details extracted! Please confirm below.');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not extract crop details');
    }
  };

  const handleConfirmPublish = async () => {
    if (!extracted) return;
    setPublishing(true);
    try {
      const price = Number(expectedPrice) || 2500;
      const res = await api.post('/listings', {
        cropName: extracted.crop,
        category: extracted.crop,
        quantity: Number(extracted.quantity) || 100,
        unit: extracted.unit || 'quintal',
        expectedPrice: price,
        minimumAcceptablePrice: Math.round(price * 0.9),
        qualityGrade: 'Standard',
        location: {
          state: user?.state || 'Karnataka',
          district: user?.district || 'Shivamogga',
          village: user?.village || '',
        },
      });
      toast.success('Crop listing published!');
      navigate(`/dashboard/listings/${res.data.data.listing._id}`);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to publish');
    } finally {
      setPublishing(false);
    }
  };

  return (
    <div className="mx-auto max-w-4xl space-y-8">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-3xl font-extrabold text-gray-900">{t('easyMode.title')}</h1>
          <p className="text-base text-gray-600">{t('easyMode.subtitle')}</p>
        </div>
        <button
          onClick={() =>
            speakGuide('Tap the green microphone button and say your crop name and quantity.')
          }
          className="btn-secondary inline-flex items-center gap-2 text-base"
        >
          <FiVolume2 size={20} /> {t('easyMode.listenGuide')}
        </button>
      </div>

      {/* Big Action Tiles */}
      <div className="grid gap-4 sm:grid-cols-3">
        <Link
          to="/dashboard/auctions"
          className="flex flex-col items-center justify-center gap-3 rounded-2xl bg-blue-600 p-6 text-white shadow hover:bg-blue-700"
        >
          <FiTrendingUp size={36} />
          <span className="text-lg font-bold">{t('easyMode.checkBids')}</span>
        </Link>
        <Link
          to="/dashboard/market-intelligence"
          className="flex flex-col items-center justify-center gap-3 rounded-2xl bg-amber-500 p-6 text-white shadow hover:bg-amber-600"
        >
          <FiShoppingBag size={36} />
          <span className="text-lg font-bold">{t('easyMode.marketPrices')}</span>
        </Link>
        <Link
          to="/dashboard/messages"
          className="flex flex-col items-center justify-center gap-3 rounded-2xl bg-purple-600 p-6 text-white shadow hover:bg-purple-700"
        >
          <FiMessageSquare size={36} />
          <span className="text-lg font-bold">{t('easyMode.talkBuyer')}</span>
        </Link>
      </div>

      {/* Voice Crop Listing Card */}
      <div className="card space-y-5 border-2 border-primary-200">
        <h2 className="text-xl font-bold text-gray-900">{t('easyMode.voiceListingTitle')}</h2>

        <div className="flex flex-col items-center gap-4 sm:flex-row">
          <button
            type="button"
            onClick={handleVoiceCapture}
            className={`flex items-center gap-3 rounded-2xl px-8 py-5 text-lg font-bold text-white shadow-lg ${
              listening ? 'bg-red-600 animate-pulse' : 'bg-primary-600 hover:bg-primary-700'
            }`}
          >
            <FiMic size={28} />
            {listening ? t('easyMode.listening') : t('easyMode.tapSpeak')}
          </button>

          <button
            type="button"
            onClick={() => {
              const demo = 'ನನ್ನ ಹತ್ತಿರ 100 ಕ್ವಿಂಟಾಲ್ ಮೆಕ್ಕೆಜೋಳ ಇದೆ. ಮಾರಾಟಕ್ಕೆ ಹಾಕಬೇಕು.';
              setTranscript(demo);
              extractDetails(demo);
            }}
            className="btn-secondary text-sm"
          >
            Try Kannada Voice Sample: "100 quintal Maize"
          </button>
        </div>

        <div className="flex gap-2">
          <input
            value={transcript}
            onChange={(e) => setTranscript(e.target.value)}
            placeholder="Voice transcript appears here (or type in Kannada / Hindi / English)…"
            className="input-field flex-1 text-base"
          />
          <button type="button" onClick={() => extractDetails()} className="btn-primary text-base">
            Extract
          </button>
        </div>

        {extracted && (
          <div className="rounded-xl border-2 border-green-400 bg-green-50 p-5 space-y-4">
            <h3 className="text-lg font-bold text-green-900">Confirm Extracted Listing Details</h3>
            <div className="grid gap-4 sm:grid-cols-3 text-base">
              <div>
                <p className="text-xs text-gray-500">Crop</p>
                <p className="font-bold text-gray-900">{extracted.crop}</p>
              </div>
              <div>
                <p className="text-xs text-gray-500">Quantity</p>
                <p className="font-bold text-gray-900">
                  {extracted.quantity} {extracted.unit}
                </p>
              </div>
              <div>
                <label className="block text-xs text-gray-500">Expected Price (₹/{extracted.unit})</label>
                <input
                  type="number"
                  value={expectedPrice}
                  onChange={(e) => setExpectedPrice(e.target.value)}
                  className="input-field mt-1 text-base font-bold"
                />
              </div>
            </div>

            <button
              type="button"
              onClick={handleConfirmPublish}
              disabled={publishing}
              className="btn-primary flex w-full items-center justify-center gap-2 py-4 text-lg"
            >
              <FiCheck size={22} />
              {publishing ? 'Publishing…' : 'Confirm & Publish Crop Listing'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
