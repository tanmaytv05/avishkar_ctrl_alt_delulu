/**
 * AI Assistant & Deterministic Net-Return Engine page.
 */
import { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { FiSend, FiCpu, FiDollarSign, FiAward } from 'react-icons/fi';
import toast from 'react-hot-toast';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';

const QUICK_PROMPTS = [
  'I have 100 quintals of maize. Where can I sell it?',
  'Explain the difference between MSP and Mandi modal price.',
  'How do I start a live auction and accept a bid?',
];

export default function AiAssistantPage() {
  const { user } = useAuth();
  const { t } = useTranslation();
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      text: `Namaste ${user?.name || 'Farmer'}! Ask me about crop prices, MSP, live buyer bids, or net returns after transport costs.`,
    },
  ]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);

  // Net-Return Calculator state
  const [crop, setCrop] = useState('Maize');
  const [quantity, setQuantity] = useState('100');
  const [farmerState, setFarmerState] = useState(user?.state || 'Karnataka');
  const [recommendations, setRecommendations] = useState(null);
  const [calcLoading, setCalcLoading] = useState(false);

  const runNetReturnCalc = async () => {
    setCalcLoading(true);
    try {
      const res = await api.post('/ai/recommend-buyers', {
        crop,
        quantity: Number(quantity) || 100,
        unit: 'quintal',
        farmerState,
      });
      setRecommendations(res.data.data);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Calculation failed');
    } finally {
      setCalcLoading(false);
    }
  };

  useEffect(() => {
    runNetReturnCalc();
  }, []);

  const sendMessage = async (textToSend) => {
    const content = (textToSend ?? input).trim();
    if (!content) return;

    setMessages((prev) => [...prev, { role: 'user', text: content }]);
    if (!textToSend) setInput('');
    setSending(true);

    try {
      const res = await api.post('/ai/chat', { message: content });
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          text: res.data.data.reply,
          poweredBy: res.data.data.poweredBy,
        },
      ]);
    } catch (err) {
      toast.error(err.response?.data?.message || 'AI Assistant error');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">{t('aiAssistant.title')}</h1>
        <p className="text-sm text-gray-500">
          {t('aiAssistant.subtitle')}
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Left: Chat Assistant */}
        <div className="card flex h-[560px] flex-col">
          <div className="flex items-center gap-2 border-b border-gray-100 pb-3">
            <FiCpu className="text-primary-600" size={20} />
            <h2 className="font-bold text-gray-900">{t('aiAssistant.chatTitle')}</h2>
          </div>

          <div className="flex-1 space-y-3 overflow-y-auto py-4 pr-1">
            {messages.map((m, i) => (
              <div
                key={i}
                className={`rounded-xl p-3 text-sm whitespace-pre-line ${
                  m.role === 'user'
                    ? 'ml-8 bg-primary-600 text-white'
                    : 'mr-8 bg-gray-100 text-gray-800'
                }`}
              >
                {m.text}
                {m.poweredBy && (
                  <p className="mt-2 text-[10px] text-gray-500">Engine: {m.poweredBy}</p>
                )}
              </div>
            ))}
          </div>

          {/* Quick prompts */}
          <div className="flex flex-wrap gap-1.5 pb-2">
            {QUICK_PROMPTS.map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => sendMessage(q)}
                className="rounded-full border border-primary-200 bg-primary-50 px-2.5 py-1 text-xs text-primary-800 hover:bg-primary-100"
              >
                {q}
              </button>
            ))}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage();
            }}
            className="flex gap-2 pt-2 border-t border-gray-100"
          >
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about crop prices, buyers, or net earnings…"
              className="input-field flex-1"
            />
            <button type="submit" disabled={sending} className="btn-primary flex items-center gap-1.5">
              <FiSend /> {sending ? '…' : 'Send'}
            </button>
          </form>
        </div>

        {/* Right: Deterministic Net-Return & Buyer Matching */}
        <div className="card space-y-4">
          <div className="flex items-center gap-2 border-b border-gray-100 pb-3">
            <FiDollarSign className="text-green-600" size={20} />
            <h2 className="font-bold text-gray-900">Net-Return & Buyer Matching Engine</h2>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label className="block text-xs font-medium text-gray-600">Crop</label>
              <select value={crop} onChange={(e) => setCrop(e.target.value)} className="input-field mt-1 text-sm">
                {['Maize', 'Rice', 'Wheat', 'Tomato', 'Onion', 'Cotton'].map((c) => (
                  <option key={c} value={c}>{t(`crops.${c}`, c)}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-600">Quantity (qtl)</label>
              <input
                type="number"
                min="1"
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                className="input-field mt-1 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-600">Your State</label>
              <input
                value={farmerState}
                onChange={(e) => setFarmerState(e.target.value)}
                className="input-field mt-1 text-sm"
              />
            </div>
          </div>

          <button onClick={runNetReturnCalc} disabled={calcLoading} className="btn-secondary w-full text-sm">
            {calcLoading ? 'Calculating…' : 'Calculate Net Returns & Match Buyers'}
          </button>

          {recommendations && (
            <div className="space-y-3">
              {recommendations.bestNetReturnOffer && (
                <div className="rounded-lg border border-green-300 bg-green-50 p-3 text-sm">
                  <p className="flex items-center gap-1.5 font-bold text-green-800">
                    <FiAward /> Top Recommended Live Offer: {recommendations.bestNetReturnOffer.buyerName}
                  </p>
                  <p className="mt-1 text-xs text-green-700">
                    Gross ₹{recommendations.bestNetReturnOffer.grossPricePerUnit}/qtl − Est. Costs ₹
                    {recommendations.bestNetReturnOffer.totalEstimatedCostPerUnit}/qtl ={' '}
                    <strong>₹{recommendations.bestNetReturnOffer.netReturnPerUnit}/qtl net</strong> (Total:{' '}
                    <strong>
                      ₹{recommendations.bestNetReturnOffer.totalEstimatedNetReturn.toLocaleString('en-IN')}
                    </strong>
                    )
                  </p>
                </div>
              )}

              <div>
                <h3 className="text-xs font-semibold uppercase text-gray-500">
                  Matching Registered Buyers ({recommendations.matchingBuyers.length})
                </h3>
                {recommendations.matchingBuyers.length === 0 ? (
                  <p className="mt-1 text-xs text-gray-400">No additional matching buyer profiles found for {crop}.</p>
                ) : (
                  <div className="mt-2 space-y-2 max-h-56 overflow-y-auto">
                    {recommendations.matchingBuyers.map((b) => (
                      <div key={b.buyerId} className="rounded-lg border border-gray-200 p-2.5 text-xs">
                        <div className="flex items-center justify-between font-semibold text-gray-900">
                          <span>{b.buyerName}</span>
                          <span className="capitalize text-primary-700">{b.buyerType}</span>
                        </div>
                        <p className="text-gray-500">
                          {b.buyerLocation} · Reliability: {b.reliabilityScore}/100
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <p className="text-[11px] text-gray-400">{recommendations.disclaimer}</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
