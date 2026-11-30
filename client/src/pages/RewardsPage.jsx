/**
 * Farmer Rewards & Loyalty Points page.
 */
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { FiAward, FiShoppingCart, FiArrowUpRight, FiArrowDownLeft } from 'react-icons/fi';
import toast from 'react-hot-toast';
import api from '../services/api';

export default function RewardsPage() {
  const { t } = useTranslation();
  const [account, setAccount] = useState(null);
  const [history, setHistory] = useState([]);
  const [note, setNote] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const res = await api.get('/rewards');
        setAccount(res.data.data.account);
        setHistory(res.data.data.history);
        setNote(res.data.data.note);
      } catch (err) {
        toast.error(err.response?.data?.message || 'Failed to load rewards');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  if (loading) return <div className="py-12 text-center text-gray-500">Loading rewards…</div>;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">{t('rewards.title')}</h1>
          <p className="text-sm text-gray-500">
            {t('rewards.subtitle')}
          </p>
        </div>
        <Link to="/dashboard/equipment" className="btn-primary inline-flex items-center gap-2 text-sm">
          <FiShoppingCart /> {t('rewards.redeemBtn')}
        </Link>
      </div>

      {/* Summary Cards */}
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="card border-l-4 border-accent-500">
          <p className="text-xs font-semibold uppercase text-gray-500">{t('rewards.available')}</p>
          <p className="mt-2 text-3xl font-extrabold text-primary-700 flex items-center gap-2">
            <FiAward className="text-accent-500" /> {account?.totalPoints ?? 0}
          </p>
        </div>
        <div className="card">
          <p className="text-xs font-semibold uppercase text-gray-500">{t('rewards.earned')}</p>
          <p className="mt-2 text-2xl font-bold text-green-700">{account?.earnedPoints ?? 0}</p>
        </div>
        <div className="card">
          <p className="text-xs font-semibold uppercase text-gray-500">{t('rewards.redeemed')}</p>
          <p className="mt-2 text-2xl font-bold text-gray-700">{account?.redeemedPoints ?? 0}</p>
        </div>
      </div>

      {note && (
        <div className="rounded-lg border border-blue-200 bg-blue-50 p-3 text-xs text-blue-800">
          <strong>Important:</strong> {note}
        </div>
      )}

      {/* Ledger */}
      <div className="card">
        <h2 className="mb-4 text-lg font-bold text-gray-900">Reward Ledger</h2>
        {history.length === 0 ? (
          <p className="text-sm text-gray-500">No reward transactions yet.</p>
        ) : (
          <div className="divide-y divide-gray-100">
            {history.map((h) => (
              <div key={h._id} className="flex items-center justify-between py-3 text-sm">
                <div className="flex items-center gap-3">
                  <div
                    className={`flex h-8 w-8 items-center justify-center rounded-full ${
                      h.type === 'EARN' ? 'bg-green-100 text-green-700' : 'bg-amber-100 text-amber-700'
                    }`}
                  >
                    {h.type === 'EARN' ? <FiArrowDownLeft /> : <FiArrowUpRight />}
                  </div>
                  <div>
                    <p className="font-medium text-gray-900">{h.reason}</p>
                    <p className="text-xs text-gray-400">{new Date(h.createdAt).toLocaleString('en-IN')}</p>
                  </div>
                </div>
                <span className={`font-bold ${h.type === 'EARN' ? 'text-green-700' : 'text-amber-700'}`}>
                  {h.type === 'EARN' ? '+' : '-'}{h.points} pts
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
