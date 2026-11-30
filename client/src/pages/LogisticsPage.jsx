/**
 * Logistics & Transportation page – schedule shipments & track delivery milestones.
 */
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { FiTruck, FiMapPin, FiCheckSquare } from 'react-icons/fi';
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

  const advanceStatus = async (shipment) => {
    const idx = STATUS_FLOW.indexOf(shipment.status);
    if (idx === -1 || idx >= STATUS_FLOW.length - 1) return;
    const nextStatus = STATUS_FLOW[idx + 1];
    try {
      await api.patch(`/logistics/shipments/${shipment._id}/status`, {
        status: nextStatus,
        note: `Milestone updated to ${nextStatus}`,
      });
      toast.success(`Updated to ${nextStatus}`);
      await loadData();
    } catch {
      toast.error('Failed to update status');
    }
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
        <h2 className="text-lg font-bold text-gray-900">Your Shipments ({shipments.length})</h2>
        {loading ? (
          <p className="text-sm text-gray-500">Loading shipments…</p>
        ) : shipments.length === 0 ? (
          <p className="text-sm text-gray-400">No shipments scheduled yet.</p>
        ) : (
          <div className="space-y-4">
            {shipments.map((s) => (
              <div key={s._id} className="rounded-xl border border-gray-200 p-4 space-y-3">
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

                  <div className="flex items-center gap-2">
                    <span className="rounded-full bg-blue-100 px-3 py-1 text-xs font-bold text-blue-800">
                      {s.status}
                    </span>
                    {s.status !== 'COMPLETED' && (
                      <button
                        onClick={() => advanceStatus(s)}
                        className="btn-secondary inline-flex items-center gap-1 text-xs py-1.5 px-3"
                      >
                        <FiCheckSquare /> Advance Milestone
                      </button>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap gap-2 text-[11px]">
                  {STATUS_FLOW.map((st) => {
                    const reached = STATUS_FLOW.indexOf(s.status) >= STATUS_FLOW.indexOf(st);
                    return (
                      <span
                        key={st}
                        className={`rounded px-2 py-0.5 font-medium ${
                          reached ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-400'
                        }`}
                      >
                        {st}
                      </span>
                    );
                  })}
                </div>
              </div>
            ))}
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
