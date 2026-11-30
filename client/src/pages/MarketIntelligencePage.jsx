/**
 * Market Intelligence Dashboard – Government MSP references, Mandi prices,
 * AgriConnect AI live bids, and Recharts price trend & forecast.
 */
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  ResponsiveContainer, LineChart, Line, XAxis, YAxis,
  CartesianGrid, Tooltip, Legend,
} from 'recharts';
import { FiTrendingUp, FiInfo, FiAlertTriangle } from 'react-icons/fi';
import toast from 'react-hot-toast';
import api from '../services/api';

const CROPS = ['Maize', 'Rice', 'Wheat', 'Tomato', 'Onion', 'Cotton', 'Pulses'];

export default function MarketIntelligencePage() {
  const { t } = useTranslation();
  const [crop, setCrop] = useState('Maize');
  const [state, setState] = useState('');
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const res = await api.get('/market-data/insights', {
          params: { crop, ...(state && { state }) },
        });
        setData(res.data.data);
      } catch (err) {
        toast.error(err.response?.data?.message || 'Failed to load market insights');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [crop, state]);

  return (
    <div className="space-y-6">
      {/* Header & Controls */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">{t('marketIntel.title')}</h1>
          <p className="text-sm text-gray-500">
            {t('marketIntel.subtitle')}
          </p>
        </div>

        <div className="flex flex-wrap gap-3">
          <select
            value={crop}
            onChange={(e) => setCrop(e.target.value)}
            className="input-field w-40"
          >
            {CROPS.map((c) => (
              <option key={c} value={c}>{t(`crops.${c}`, c)}</option>
            ))}
          </select>
          <input
            value={state}
            onChange={(e) => setState(e.target.value)}
            placeholder="Filter state (optional)"
            className="input-field w-48"
          />
        </div>
      </div>

      {loading ? (
        <div className="py-12 text-center text-gray-500">Loading market intelligence…</div>
      ) : data ? (
        <>
          {/* Price Distinction Cards */}
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="card border-l-4 border-amber-500">
              <p className="text-xs font-semibold uppercase text-amber-700">Government MSP Reference</p>
              <p className="mt-2 text-2xl font-extrabold text-gray-900">
                {data.msp ? `₹${data.msp.mspPrice.toLocaleString('en-IN')}/qtl` : 'Not Applicable'}
              </p>
              <p className="mt-1 text-xs text-gray-500">
                {data.msp
                  ? `${data.msp.season} · ${data.msp.agency}`
                  : 'No central MSP notified for this crop'}
              </p>
            </div>

            <div className="card border-l-4 border-blue-500">
              <p className="text-xs font-semibold uppercase text-blue-700">Mandi Modal Reference</p>
              <p className="mt-2 text-2xl font-extrabold text-gray-900">
                {data.mandiSummary.averageModalPrice
                  ? `₹${data.mandiSummary.averageModalPrice.toLocaleString('en-IN')}/qtl`
                  : 'No data'}
              </p>
              <p className="mt-1 text-xs text-gray-500">
                {data.mandiSummary.source} ({data.mandiSummary.marketsCount} markets)
              </p>
            </div>

            <div className="card border-l-4 border-green-500">
              <p className="text-xs font-semibold uppercase text-green-700">AgriConnect AI Top Bid</p>
              <p className="mt-2 text-2xl font-extrabold text-primary-700">
                {data.platformBidsSummary.highestPlatformBid
                  ? `₹${data.platformBidsSummary.highestPlatformBid.toLocaleString('en-IN')}/qtl`
                  : 'No active bids'}
              </p>
              <p className="mt-1 text-xs text-gray-500">
                {data.platformBidsSummary.activeListingsCount} active listings ·{' '}
                {data.platformBidsSummary.activeBidsCount} live bids
              </p>
            </div>
          </div>

          {/* Trend & Forecast Chart */}
          {data.trendAndForecast && (
            <div className="card space-y-4">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <h2 className="text-lg font-bold text-gray-900 flex items-center gap-2">
                  <FiTrendingUp className="text-primary-600" />
                  7-Day Reference Trend & Forecast ({data.trendAndForecast.trendDirection})
                </h2>
                <span className="text-xs text-gray-500">
                  {data.trendAndForecast.modelInfo.method} (±{data.trendAndForecast.modelInfo.uncertaintyPercent}%)
                </span>
              </div>

              <div className="h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={data.trendAndForecast.series}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                    <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                    <YAxis domain={['auto', 'auto']} tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Legend />
                    <Line
                      type="monotone"
                      dataKey="modalPrice"
                      name="Modal / Projected (₹/qtl)"
                      stroke="#16a34a"
                      strokeWidth={2.5}
                      dot={{ r: 3 }}
                    />
                    <Line
                      type="monotone"
                      dataKey="upperBound"
                      name="Upper Est."
                      stroke="#93c5fd"
                      strokeDasharray="4 4"
                      dot={false}
                    />
                    <Line
                      type="monotone"
                      dataKey="lowerBound"
                      name="Lower Est."
                      stroke="#fca5a5"
                      strokeDasharray="4 4"
                      dot={false}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>

              <div className="flex items-start gap-2 rounded-lg bg-amber-50 p-3 text-xs text-amber-800">
                <FiAlertTriangle className="mt-0.5 shrink-0" />
                <span>{data.trendAndForecast.modelInfo.disclaimer}</span>
              </div>
            </div>
          )}

          {/* Mandi Table */}
          <div className="card overflow-x-auto">
            <h2 className="mb-4 text-lg font-bold text-gray-900">Mandi-Wise Price Comparison</h2>
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-gray-200 text-xs uppercase text-gray-500">
                  <th className="py-2 pr-4">Market</th>
                  <th className="py-2 pr-4">State</th>
                  <th className="py-2 pr-4">Variety</th>
                  <th className="py-2 pr-4">Min (₹)</th>
                  <th className="py-2 pr-4">Modal (₹)</th>
                  <th className="py-2 pr-4">Max (₹)</th>
                  <th className="py-2">Source</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {data.mandiPrices.map((p) => (
                  <tr key={p._id}>
                    <td className="py-2.5 pr-4 font-medium text-gray-900">{p.market}</td>
                    <td className="py-2.5 pr-4 text-gray-600">{p.state}</td>
                    <td className="py-2.5 pr-4 text-gray-600">{p.variety}</td>
                    <td className="py-2.5 pr-4">₹{p.minPrice}</td>
                    <td className="py-2.5 pr-4 font-bold text-primary-700">₹{p.modalPrice}</td>
                    <td className="py-2.5 pr-4">₹{p.maxPrice}</td>
                    <td className="py-2.5 text-xs text-gray-500">{p.source}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Disclaimer */}
          <div className="flex items-start gap-2 rounded-lg border border-blue-200 bg-blue-50 p-3 text-xs text-blue-800">
            <FiInfo className="mt-0.5 shrink-0" />
            <span>
              <strong>Price Distinction:</strong> {data.priceDistinctionNote} MSP is a government support reference,
              not a guaranteed purchase price from private buyers.
            </span>
          </div>
        </>
      ) : null}
    </div>
  );
}
