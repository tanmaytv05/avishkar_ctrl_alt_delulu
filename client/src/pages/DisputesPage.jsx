/**
 * Disputes & Support page – raise and track transaction/quality/delivery disputes.
 */
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { FiAlertTriangle, FiSend } from 'react-icons/fi';
import toast from 'react-hot-toast';
import api from '../services/api';

export default function DisputesPage() {
  const { t } = useTranslation();
  const [disputes, setDisputes] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [form, setForm] = useState({
    transactionId: '',
    category: 'QUALITY_MISMATCH',
    description: '',
    evidenceNotes: '',
  });
  const [submitting, setSubmitting] = useState(false);

  const loadData = async () => {
    try {
      const [dspRes, txnRes] = await Promise.all([
        api.get('/disputes/my'),
        api.get('/transactions/my'),
      ]);
      setDisputes(dspRes.data.data.disputes);
      setTransactions(txnRes.data.data.transactions);
    } catch {
      toast.error('Failed to load disputes');
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await api.post('/disputes', {
        ...form,
        transactionId: form.transactionId || undefined,
      });
      toast.success('Dispute submitted for admin review');
      setForm({ transactionId: '', category: 'QUALITY_MISMATCH', description: '', evidenceNotes: '' });
      await loadData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to submit dispute');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">{t('disputes.title')}</h1>
        <p className="text-sm text-gray-500">
          {t('disputes.subtitle')}
        </p>
      </div>

      <form onSubmit={handleSubmit} className="card space-y-4">
        <h2 className="font-bold text-gray-900 flex items-center gap-2">
          <FiAlertTriangle className="text-amber-500" /> Raise a Dispute
        </h2>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-medium text-gray-600">Related Transaction (Optional)</label>
            <select
              value={form.transactionId}
              onChange={(e) => setForm({ ...form, transactionId: e.target.value })}
              className="input-field mt-1 text-sm"
            >
              <option value="">None / General</option>
              {transactions.map((t) => (
                <option key={t._id} value={t._id}>
                  {t.transactionCode} ({t.cropName})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-600">Dispute Category</label>
            <select
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
              className="input-field mt-1 text-sm"
            >
              <option value="QUALITY_MISMATCH">{t('disputeCategories.QUALITY_MISMATCH')}</option>
              <option value="QUANTITY_MISMATCH">{t('disputeCategories.QUANTITY_MISMATCH')}</option>
              <option value="DELAYED_DELIVERY">{t('disputeCategories.DELAYED_DELIVERY')}</option>
              <option value="NON_PAYMENT">{t('disputeCategories.NON_PAYMENT')}</option>
              <option value="PAYMENT_STATUS">{t('disputeCategories.PAYMENT_STATUS')}</option>
              <option value="OTHER">{t('disputeCategories.OTHER')}</option>
            </select>
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-gray-600">Description</label>
          <textarea
            rows={3}
            required
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            placeholder="Describe the issue clearly…"
            className="input-field mt-1 text-sm"
          />
        </div>

        <button type="submit" disabled={submitting} className="btn-primary inline-flex items-center gap-2 text-sm">
          <FiSend /> {submitting ? 'Submitting…' : 'Submit Dispute'}
        </button>
      </form>

      <div className="card space-y-3">
        <h2 className="font-bold text-gray-900">Your Submitted Disputes</h2>
        {disputes.length === 0 ? (
          <p className="text-sm text-gray-400">No disputes raised.</p>
        ) : (
          disputes.map((d) => (
            <div key={d._id} className="rounded-lg border border-gray-200 p-3 text-sm">
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs font-bold text-primary-700">{d.disputeCode}</span>
                <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-800">
                  {d.status}
                </span>
              </div>
              <p className="mt-1 font-medium text-gray-900">{d.category.replace('_', ' ')}</p>
              <p className="text-xs text-gray-600">{d.description}</p>
              {d.resolutionNote && (
                <p className="mt-2 rounded bg-green-50 p-2 text-xs text-green-800">
                  <strong>Resolution:</strong> {d.resolutionNote}
                </p>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}
