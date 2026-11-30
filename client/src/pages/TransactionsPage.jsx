/**
 * Transactions page – displays deals, auto-generated Invoices, and auto-scheduled Shipments.
 */
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  FiFileText, FiCheckCircle, FiCreditCard, FiTruck,
  FiPrinter, FiX,
} from 'react-icons/fi';
import toast from 'react-hot-toast';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';

export default function TransactionsPage() {
  const { user } = useAuth();
  const { t } = useTranslation();
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [payingId, setPayingId] = useState(null);
  const [activeInvoice, setActiveInvoice] = useState(null);
  const [loadingInvoice, setLoadingInvoice] = useState(false);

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

  const handleViewInvoice = async (transactionId) => {
    setLoadingInvoice(true);
    try {
      const res = await api.get(`/transactions/${transactionId}/invoice`);
      setActiveInvoice(res.data.data.invoice);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not load invoice');
    } finally {
      setLoadingInvoice(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">{t('transactions.title')}</h1>
        <p className="text-sm text-gray-500">
          {t('transactions.subtitle')}
        </p>
      </div>

      {loading ? (
        <div className="py-12 text-center text-gray-500">{t('transactions.loading')}</div>
      ) : transactions.length === 0 ? (
        <div className="card py-12 text-center">
          <FiFileText className="mx-auto text-gray-400" size={32} />
          <p className="mt-3 font-medium text-gray-600">{t('transactions.empty')}</p>
          <Link to="/dashboard/auctions" className="btn-primary mt-4 inline-block text-sm">
            {t('transactions.exploreAuctions')}
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {transactions.map((txn) => (
            <div key={txn._id} className="card flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-xs font-bold text-primary-700">{txn.transactionCode}</span>
                  <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-800">
                    <FiCheckCircle /> {txn.status.replace('_', ' ')}
                  </span>
                  {txn.invoice && (
                    <span className="rounded-full bg-blue-100 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-blue-800">
                      {txn.invoice.invoiceNumber}
                    </span>
                  )}
                  {txn.shipment && (
                    <Link
                      to="/dashboard/logistics"
                      className="inline-flex items-center gap-1 rounded-full bg-green-100 px-2.5 py-0.5 text-[11px] font-semibold text-green-800 hover:bg-green-200"
                    >
                      <FiTruck /> {txn.shipment.shipmentCode} ({txn.shipment.status})
                    </Link>
                  )}
                </div>

                <h3 className="text-lg font-bold text-gray-900">
                  {txn.cropName} — {txn.quantity} {txn.unit}
                </h3>
                <p className="text-sm text-gray-600">
                  {t('transactions.farmer')}: <strong>{txn.farmer?.name}</strong> · {t('transactions.buyer')}: <strong>{txn.buyer?.name}</strong>
                </p>
                <p className="text-xs text-gray-400">
                  {t('transactions.delivery')}: {txn.deliveryTerms} · {t('transactions.accepted')} {new Date(txn.acceptedAt).toLocaleString('en-IN')}
                </p>
              </div>

              <div className="text-left sm:text-right space-y-2">
                <div>
                  <p className="text-xs text-gray-500">{t('transactions.agreedTotal')}</p>
                  <p className="text-2xl font-extrabold text-primary-700">
                    ₹{txn.totalAmount.toLocaleString('en-IN')}
                  </p>
                  <p className="text-xs text-gray-500">
                    (₹{txn.agreedPricePerUnit.toLocaleString('en-IN')}/{txn.unit})
                  </p>
                </div>

                <div className="flex flex-wrap gap-2 sm:justify-end">
                  <button
                    onClick={() => handleViewInvoice(txn._id)}
                    disabled={loadingInvoice}
                    className="btn-secondary inline-flex items-center gap-1.5 text-xs py-1.5 px-3"
                  >
                    <FiFileText /> {t('transactions.viewInvoice')}
                  </button>

                  {txn.status === 'PENDING_PAYMENT' &&
                    (user?.id === txn.buyer?._id || user?._id === txn.buyer?._id) && (
                      <button
                        onClick={() => handlePayWallet(txn._id)}
                        disabled={payingId === txn._id}
                        className="btn-primary inline-flex items-center gap-1.5 text-xs py-1.5 px-3"
                      >
                        <FiCreditCard />
                        {payingId === txn._id ? t('transactions.paying') : t('transactions.payWallet')}
                      </button>
                    )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Printable Invoice Modal */}
      {activeInvoice && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-2xl rounded-2xl bg-white p-6 shadow-2xl space-y-5">
            <div className="flex items-start justify-between border-b border-gray-200 pb-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-primary-700">
                  🌾 AgriConnect AI — Automated Trade Invoice
                </p>
                <h2 className="mt-1 text-2xl font-extrabold text-gray-900">
                  {activeInvoice.invoiceNumber}
                </h2>
                <p className="text-xs text-gray-500">
                  Issued: {new Date(activeInvoice.issuedAt).toLocaleString('en-IN')}
                </p>
              </div>
              <button
                onClick={() => setActiveInvoice(null)}
                className="rounded-lg p-1.5 text-gray-400 hover:bg-gray-100 hover:text-gray-700"
              >
                <FiX size={20} />
              </button>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 text-sm">
              <div className="rounded-lg bg-gray-50 p-3">
                <p className="text-xs font-semibold uppercase text-gray-500">Seller (Farmer)</p>
                <p className="mt-1 font-bold text-gray-900">{activeInvoice.farmer?.name}</p>
                <p className="text-xs text-gray-600">{activeInvoice.pickupLocation}</p>
              </div>
              <div className="rounded-lg bg-gray-50 p-3">
                <p className="text-xs font-semibold uppercase text-gray-500">Buyer / Trader</p>
                <p className="mt-1 font-bold text-gray-900">{activeInvoice.buyer?.name}</p>
                <p className="text-xs text-gray-600">{activeInvoice.destinationLocation}</p>
              </div>
            </div>

            <table className="w-full text-sm border-t border-b border-gray-200">
              <thead>
                <tr className="text-left text-xs uppercase text-gray-500 border-b border-gray-100">
                  <th className="py-2">Item</th>
                  <th className="py-2">Qty</th>
                  <th className="py-2">Rate</th>
                  <th className="py-2 text-right">Amount</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td className="py-3 font-medium text-gray-900">{activeInvoice.cropName}</td>
                  <td className="py-3">{activeInvoice.quantity} {activeInvoice.unit}</td>
                  <td className="py-3">₹{activeInvoice.agreedPricePerUnit.toLocaleString('en-IN')}</td>
                  <td className="py-3 text-right font-bold">
                    ₹{activeInvoice.subtotalAmount.toLocaleString('en-IN')}
                  </td>
                </tr>
                <tr className="border-t border-gray-100 text-xs text-gray-600">
                  <td className="py-2" colSpan={3}>Farmer Platform Fee (Free for Farmers)</td>
                  <td className="py-2 text-right">₹{activeInvoice.farmerPlatformFee}</td>
                </tr>
                <tr className="border-t border-gray-100 text-xs text-gray-600">
                  <td className="py-2" colSpan={3}>
                    Est. Transport Reference ({activeInvoice.deliveryTerms})
                  </td>
                  <td className="py-2 text-right">
                    ₹{activeInvoice.estimatedTransportCost.toLocaleString('en-IN')}
                  </td>
                </tr>
              </tbody>
            </table>

            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <div className="text-xs text-gray-600">
                {activeInvoice.shipment && (
                  <p>
                    <strong>Auto-Generated Shipment:</strong> {activeInvoice.shipment.shipmentCode} (
                    {activeInvoice.shipment.status})
                  </p>
                )}
                <p>
                  <strong>Invoice Status:</strong>{' '}
                  <span className={activeInvoice.status === 'PAID' ? 'text-green-700 font-bold' : 'text-amber-700 font-bold'}>
                    {activeInvoice.status}
                  </span>
                </p>
              </div>
              <div className="text-right">
                <p className="text-xs text-gray-500">Total Deal Value</p>
                <p className="text-2xl font-extrabold text-primary-700">
                  ₹{activeInvoice.totalPayableAmount.toLocaleString('en-IN')}
                </p>
              </div>
            </div>

            <div className="flex justify-end gap-3 border-t border-gray-100 pt-3">
              <button onClick={() => setActiveInvoice(null)} className="btn-secondary text-sm">
                Close
              </button>
              <button onClick={() => window.print()} className="btn-primary inline-flex items-center gap-2 text-sm">
                <FiPrinter /> Print / Save PDF
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
