/**
 * Logistics & Transportation page – schedule shipments & track delivery milestones.
 */
import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { FiTruck, FiMapPin, FiCheckSquare, FiExternalLink } from 'react-icons/fi';
import toast from 'react-hot-toast';
import api from '../services/api';

const STATUS_FLOW = [
  'PICKUP_SCHEDULED',
  'PICKED_UP',
  'IN_TRANSIT',
  'ARRIVED',
  'DELIVERED',
  'COMPLETED',
];

export default function LogisticsPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const selectedCode = searchParams.get('shipment');
  const [shipments, setShipments] = useState([]);
  const [transporters, setTransporters] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);

  const [form, setForm] = useState({
    transactionId: '',
    pickupLocation: 'Shivamogga, Karnataka',
    destinationLocation: 'Jaipur, Rajasthan',
    estimatedCost: '8000',
  });

  const loadData = async () => {
    setLoading(true);
    try {
      const [shpRes, trRes, txnRes] = await Promise.all([
        api.get('/logistics/shipments/my'),
        api.get('/logistics/transporters'),
        api.get('/transactions/my'),
      ]);
      setShipments(shpRes.data.data.shipments);
      setTransporters(trRes.data.data.transporters);
      setTransactions(txnRes.data.data.transactions);
    } catch {
      toast.error('Failed to load logistics data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleSchedule = async (e) => {
    e.preventDefault();
    try {
      await api.post('/logistics/shipments', {
        ...form,
        transactionId: form.transactionId || undefined,
        estimatedCost: Number(form.estimatedCost),
      });
      toast.success('Shipment scheduled!');
      await loadData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to schedule shipment');
    }
  };

  const setMilestone = async (shipment, targetStatus) => {
    try {
      await api.patch(`/logistics/shipments/${shipment._id}/status`, {
        status: targetStatus,
        note: `Milestone updated to ${targetStatus}`,
      });
      toast.success(`Updated to ${targetStatus}`);
      await loadData();
    } catch {
      toast.error('Failed to update status');
    }
  };

  const advanceStatus = async (shipment) => {
    const idx = STATUS_FLOW.indexOf(shipment.status);
    if (idx === -1 || idx >= STATUS_FLOW.length - 1) return;
    await setMilestone(shipment, STATUS_FLOW[idx + 1]);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">{t('logistics.title')}</h1>
        <p className="text-sm text-gray-500">
          {t('logistics.subtitle')}
        </p>
      </div>

      {/* Schedule Shipment Form */}
      <form onSubmit={handleSchedule} className="card space-y-4">
        <h2 className="text-base font-bold text-gray-900 flex items-center gap-2">
          <FiTruck className="text-primary-600" /> Schedule New Shipment
        </h2>
        <div className="grid gap-3 sm:grid-cols-4">
          <select
            value={form.transactionId}
            onChange={(e) => setForm({ ...form, transactionId: e.target.value })}
            className="input-field text-sm"
          >
            <option value="">Select Deal (Optional)</option>
            {transactions.map((t) => (
              <option key={t._id} value={t._id}>
                {t.transactionCode} ({t.cropName})
              </option>
            ))}
          </select>
          <input
            value={form.pickupLocation}
            onChange={(e) => setForm({ ...form, pickupLocation: e.target.value })}
            placeholder="Pickup Location"
            required
            className="input-field text-sm"
          />
          <input
            value={form.destinationLocation}
            onChange={(e) => setForm({ ...form, destinationLocation: e.target.value })}
            placeholder="Destination"
            required
            className="input-field text-sm"
          />
          <input
            type="number"
            value={form.estimatedCost}
            onChange={(e) => setForm({ ...form, estimatedCost: e.target.value })}
            placeholder="Est. Cost (₹)"
            className="input-field text-sm"
          />
        </div>
        <button type="submit" className="btn-primary text-sm">Schedule Shipment</button>
      </form>

      {/* Active Shipments */}
      <div className="card space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-gray-900">Your Shipments ({shipments.length})</h2>
          <button
            type="button"
            onClick={() => navigate('/dashboard/transactions')}
            className="inline-flex items-center gap-1 text-xs font-medium text-primary-700 hover:underline"
          >
            View Deals & Invoices <FiExternalLink size={12} />
          </button>
        </div>
        {loading ? (
          <p className="text-sm text-gray-500">Loading shipments…</p>
        ) : shipments.length === 0 ? (
          <p className="text-sm text-gray-400">No shipments scheduled yet.</p>
        ) : (
          <div className="space-y-4">
            {shipments.map((s) => {
              const isSelected = selectedCode === s.shipmentCode;
              return (
                <div
                  key={s._id}
                  onClick={() =>
                    setSearchParams(isSelected ? {} : { shipment: s.shipmentCode })
                  }
                  className={`cursor-pointer rounded-xl border p-4 space-y-3 transition ${
                    isSelected
                      ? 'border-primary-400 bg-primary-50/30 shadow-sm'
                      : 'border-gray-200 hover:border-primary-300'
                  }`}
                >
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <span className="font-mono text-xs font-bold text-primary-700">{s.shipmentCode}</span>
                      <h3 className="font-bold text-gray-900">
                        {s.cropName} ({s.quantity} {s.unit})
                      </h3>
                      <p className="text-xs text-gray-500 flex items-center gap-1">
                        <FiMapPin /> {s.pickupLocation} → {s.destinationLocation} · Est. ₹{s.estimatedCost.toLocaleString('en-IN')}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2" onClick={(e) => e.stopPropagation()}>
                      <span className="rounded-full bg-blue-100 px-3 py-1 text-xs font-bold text-blue-800">
                        {s.status}
                      </span>
                      {s.status !== 'COMPLETED' && (
                        <button
                          type="button"
                          onClick={() => advanceStatus(s)}
                          className="btn-secondary inline-flex items-center gap-1 text-xs py-1.5 px-3"
                        >
                          <FiCheckSquare /> Advance Milestone
                        </button>
                      )}
                      {s.transactionId && (
                        <button
                          type="button"
                          onClick={() => navigate('/dashboard/transactions')}
                          className="btn-secondary inline-flex items-center gap-1 text-xs py-1.5 px-3"
                        >
                          <FiExternalLink size={12} /> View Deal
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-2 text-[11px]" onClick={(e) => e.stopPropagation()}>
                    {STATUS_FLOW.map((st) => {
                      const reached = STATUS_FLOW.indexOf(s.status) >= STATUS_FLOW.indexOf(st);
                      return (
                        <button
                          type="button"
                          key={st}
                          onClick={() => setMilestone(s, st)}
                          title={`Set milestone to ${st}`}
                          className={`rounded px-2 py-0.5 font-medium transition hover:ring-1 hover:ring-primary-400 ${
                            reached ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-500 hover:bg-gray-200'
                          }`}
                        >
                          {st}
                        </button>
                      );
                    })}
                  </div>

                  {isSelected && s.milestones?.length > 0 && (
                    <div className="border-t border-gray-200 pt-2 text-xs text-gray-600 space-y-1">
                      <p className="font-semibold text-gray-700">Milestone Timeline:</p>
                      {s.milestones.map((m, idx) => (
                        <p key={idx}>
                          • <strong>{m.status}</strong> — {m.note || 'Updated'}{' '}
                          {m.timestamp ? `(${new Date(m.timestamp).toLocaleString()})` : ''}
                        </p>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {transporters.length > 0 && (
        <div className="card space-y-2">
          <h2 className="text-base font-bold text-gray-900">Registered Transporters</h2>
          {transporters.map((t) => (
            <div key={t._id} className="text-xs text-gray-600 border-b border-gray-100 py-2">
              <strong>{t.companyName}</strong> · {t.vehicleType} ({t.capacityQuintals} qtl capacity)
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
