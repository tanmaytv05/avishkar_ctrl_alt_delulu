/**
 * Admin Dashboard page – platform metrics, user moderation, dispute resolution,
 * and human-reviewed fraud alerts.
 */
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { FiShield, FiUsers, FiCheckCircle, FiAlertTriangle, FiRefreshCw } from 'react-icons/fi';
import toast from 'react-hot-toast';
import api from '../services/api';

export default function AdminDashboardPage() {
  const { t } = useTranslation();
  const [metrics, setMetrics] = useState(null);
  const [users, setUsers] = useState([]);
  const [disputes, setDisputes] = useState([]);
  const [alerts, setAlerts] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadAdminData = async () => {
    setLoading(true);
    try {
      const [dashRes, usrRes, dspRes, altRes] = await Promise.all([
        api.get('/admin/dashboard'),
        api.get('/admin/users'),
        api.get('/admin/disputes'),
        api.get('/admin/fraud-alerts'),
      ]);
      setMetrics(dashRes.data.data.metrics);
      setUsers(usrRes.data.data.users);
      setDisputes(dspRes.data.data.disputes);
      setAlerts(altRes.data.data.alerts);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Admin access required');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAdminData();
  }, []);

  const toggleVerifyUser = async (u) => {
    try {
      await api.patch(`/admin/users/${u._id}/status`, { isVerified: !u.isVerified });
      toast.success(`Updated verification for ${u.name}`);
      await loadAdminData();
    } catch {
      toast.error('Failed to update user');
    }
  };

  const resolveDispute = async (id) => {
    const note = window.prompt('Enter resolution note:', 'Resolved after reviewing evidence');
    if (!note) return;
    try {
      await api.patch(`/admin/disputes/${id}`, { status: 'RESOLVED', resolutionNote: note });
      toast.success('Dispute resolved');
      await loadAdminData();
    } catch {
      toast.error('Failed to resolve dispute');
    }
  };

  const runFraudScan = async () => {
    try {
      const res = await api.post('/admin/fraud-alerts/scan');
      toast.success(res.data.message);
      await loadAdminData();
    } catch {
      toast.error('Scan failed');
    }
  };

  const reviewAlert = async (id, status) => {
    try {
      await api.patch(`/admin/fraud-alerts/${id}`, {
        status,
        reviewNotes: `Reviewed by admin (${status})`,
      });
      toast.success(`Alert marked ${status}`);
      await loadAdminData();
    } catch {
      toast.error('Failed to update alert');
    }
  };

  if (loading) return <div className="py-12 text-center text-gray-500">Loading admin dashboard…</div>;

  const kpis = metrics
    ? [
        { label: 'Total Users', value: metrics.totalUsers },
        { label: 'Farmers', value: metrics.totalFarmers },
        { label: 'Buyers', value: metrics.totalBuyers },
        { label: 'Active Listings', value: metrics.activeListings },
        { label: 'Active Auctions', value: metrics.activeAuctions },
        { label: 'Total Bids', value: metrics.totalBids },
        { label: 'Transactions', value: metrics.completedTransactions },
        { label: 'Rewards Issued', value: `${metrics.totalRewardsIssued} pts` },
        { label: 'Equipment Items', value: metrics.equipmentProducts },
        { label: 'Wallet Txns', value: metrics.walletTransactions },
        { label: 'Open Disputes', value: metrics.openDisputes },
        { label: 'Fraud Alerts', value: metrics.pendingFraudAlerts },
      ]
    : [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">{t('admin.title')}</h1>
          <p className="text-sm text-gray-500">{t('admin.subtitle')}</p>
        </div>
        <button onClick={runFraudScan} className="btn-secondary inline-flex items-center gap-2 text-sm">
          <FiRefreshCw /> {t('admin.scanBtn')}
        </button>
      </div>

      {/* KPI Grid */}
      <div className="grid gap-4 grid-cols-2 sm:grid-cols-3 lg:grid-cols-6">
        {kpis.map((k) => (
          <div key={k.label} className="card p-4">
            <p className="text-xs text-gray-500">{k.label}</p>
            <p className="mt-1 text-xl font-extrabold text-gray-900">{k.value}</p>
          </div>
        ))}
      </div>

      {/* Users Management */}
      <div className="card overflow-x-auto space-y-3">
        <h2 className="font-bold text-gray-900 flex items-center gap-2">
          <FiUsers className="text-primary-600" /> Registered Users ({users.length})
        </h2>
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-gray-200 text-xs uppercase text-gray-500">
              <th className="py-2 pr-4">Name</th>
              <th className="py-2 pr-4">Role</th>
              <th className="py-2 pr-4">Location</th>
              <th className="py-2 pr-4">Verified</th>
              <th className="py-2">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {users.map((u) => (
              <tr key={u._id}>
                <td className="py-2 pr-4 font-medium">{u.name}</td>
                <td className="py-2 pr-4 capitalize">{u.role}</td>
                <td className="py-2 pr-4 text-xs text-gray-500">{[u.district, u.state].filter(Boolean).join(', ')}</td>
                <td className="py-2 pr-4">
                  <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${u.isVerified ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-600'}`}>
                    {u.isVerified ? 'Verified' : 'Pending'}
                  </span>
                </td>
                <td className="py-2">
                  <button onClick={() => toggleVerifyUser(u)} className="text-xs font-semibold text-primary-600 hover:underline">
                    {u.isVerified ? 'Revoke' : 'Verify'}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Disputes & Fraud Alerts */}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="card space-y-3">
          <h2 className="font-bold text-gray-900 flex items-center gap-2">
            <FiAlertTriangle className="text-amber-500" /> Disputes ({disputes.length})
          </h2>
          {disputes.length === 0 ? (
            <p className="text-xs text-gray-400">No disputes on record.</p>
          ) : (
            disputes.map((d) => (
              <div key={d._id} className="rounded-lg border border-gray-200 p-3 text-xs space-y-1">
                <div className="flex justify-between font-bold">
                  <span>{d.disputeCode} · {d.category}</span>
                  <span>{d.status}</span>
                </div>
                <p className="text-gray-600">{d.description}</p>
                {d.status !== 'RESOLVED' && (
                  <button onClick={() => resolveDispute(d._id)} className="btn-primary py-1 px-2.5 text-[11px] mt-1">
                    Mark Resolved
                  </button>
                )}
              </div>
            ))
          )}
        </div>

        <div className="card space-y-3">
          <h2 className="font-bold text-gray-900 flex items-center gap-2">
            <FiShield className="text-red-500" /> Fraud Alerts — Human Review Required ({alerts.length})
          </h2>
          {alerts.length === 0 ? (
            <p className="text-xs text-gray-400">No pending alerts. Click "Run Rule-Based Fraud Scan" above to check.</p>
          ) : (
            alerts.map((a) => (
              <div key={a._id} className="rounded-lg border border-red-200 bg-red-50/40 p-3 text-xs space-y-1.5">
                <div className="flex justify-between font-bold text-red-900">
                  <span>{a.alertCode} · {a.indicatorType}</span>
                  <span>{a.status}</span>
                </div>
                <p className="text-gray-700">{a.details}</p>
                {a.status === 'PENDING_REVIEW' && (
                  <div className="flex gap-2">
                    <button onClick={() => reviewAlert(a._id, 'CLEARED')} className="btn-secondary py-1 px-2.5 text-[11px]">
                      <FiCheckCircle className="inline mr-1" /> Clear
                    </button>
                    <button onClick={() => reviewAlert(a._id, 'ACTION_TAKEN')} className="btn-primary py-1 px-2.5 text-[11px]">
                      Confirm Action
                    </button>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
