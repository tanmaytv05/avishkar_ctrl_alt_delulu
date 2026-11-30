/**
 * Transactions page – displays completed/pending deals for farmer & buyer.
 */
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { FiFileText, FiCheckCircle, FiCreditCard } from 'react-icons/fi';
import toast from 'react-hot-toast';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';

export default function TransactionsPage() {
  const { user } = useAuth();
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [payingId, setPayingId] = useState(null);

  const load = async () => {
    try {
      const res = await api.get('/transactions/my');
      setTransactions(res.data.data.transactions);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to load transactions');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handlePayWallet = async (transactionId) => {
    setPayingId(transactionId);
    try {
      const res = await api.post('/wallet/pay-transaction', { transactionId });
      toast.success(res.data.message);
      await load();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Payment failed');
    } finally {
      setPayingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Transactions</h1>
        <p className="text-sm text-gray-500">Track accepted bids, agreed prices, and settlement status</p>
      </div>

      {loading ? (
        <div className="py-12 text-center text-gray-500">Loading transactions…</div>
      ) : transactions.length === 0 ? (
        <div className="card py-12 text-center">
          <FiFileText className="mx-auto text-gray-400" size={32} />
          <p className="mt-3 font-medium text-gray-600">No transactions yet.</p>
          <Link to="/dashboard/auctions" className="btn-primary mt-4 inline-block text-sm">
            Explore Live Auctions
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {transactions.map((txn) => (
            <div key={txn._id} className="card flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs font-bold text-primary-700">{txn.transactionCode}</span>
                  <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-800">
                    <FiCheckCircle /> {txn.status.replace('_', ' ')}
                  </span>
                </div>
                <h3 className="mt-1 text-lg font-bold text-gray-900">
                  {txn.cropName} — {txn.quantity} {txn.unit}
                </h3>
                <p className="text-sm text-gray-600">
                  Farmer: <strong>{txn.farmer?.name}</strong> · Buyer: <strong>{txn.buyer?.name}</strong>
                </p>
                <p className="text-xs text-gray-400">
                  Delivery: {txn.deliveryTerms} · Accepted {new Date(txn.acceptedAt).toLocaleString('en-IN')}
                </p>
              </div>

              <div className="text-left sm:text-right space-y-2">
                <div>
                  <p className="text-xs text-gray-500">Agreed Total</p>
                  <p className="text-2xl font-extrabold text-primary-700">
                    ₹{txn.totalAmount.toLocaleString('en-IN')}
                  </p>
                  <p className="text-xs text-gray-500">
                    (₹{txn.agreedPricePerUnit.toLocaleString('en-IN')}/{txn.unit})
                  </p>
                </div>
                {txn.status === 'PENDING_PAYMENT' &&
                  (user?.id === txn.buyer?._id || user?._id === txn.buyer?._id) && (
                    <button
                      onClick={() => handlePayWallet(txn._id)}
                      disabled={payingId === txn._id}
                      className="btn-primary inline-flex items-center gap-1.5 text-xs py-1.5 px-3"
                    >
                      <FiCreditCard />
                      {payingId === txn._id ? 'Paying…' : 'Pay via Wallet (Sandbox)'}
                    </button>
                  )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
