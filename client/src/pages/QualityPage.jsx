/**
 * Quality Verification & Digital Lot Tracking page.
 */
import { useEffect, useState } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { FiCheckCircle, FiSearch, FiShield, FiRefreshCw, FiExternalLink, FiCopy } from 'react-icons/fi';
import toast from 'react-hot-toast';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';

export default function QualityPage() {
  const { user } = useAuth();
  const { t } = useTranslation();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const [reports, setReports] = useState([]);
  const [myListings, setMyListings] = useState([]);
  const [lookupCode, setLookupCode] = useState(searchParams.get('lot') || '');
  const [lookupResult, setLookupResult] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadData = async () => {
    setLoading(true);
    try {
      const reqs = [api.get('/quality/my')];
      if (['farmer', 'fpo', 'admin'].includes(user?.role)) {
        reqs.push(api.get('/listings/my'));
      }
      const [repRes, listRes] = await Promise.all(reqs);
      setReports(repRes.data.data.reports);
      if (listRes) setMyListings(listRes.data.data.listings);
    } catch {
      toast.error('Failed to load quality reports');
    } finally {
      setLoading(false);
    }
  };

  const openLotReport = async (code) => {
    const clean = (code || '').trim();
    if (!clean) return;
    setLookupCode(clean);
    setSearchParams({ lot: clean });
    try {
      const res = await api.get(`/quality/lots/${clean}`);
      setLookupResult(res.data.data.report);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch {
      setLookupResult(null);
      toast.error('Lot code not found');
    }
  };

  useEffect(() => {
    loadData();
  }, [user?.role]);

  useEffect(() => {
    const lotParam = searchParams.get('lot');
    if (lotParam) {
      setLookupCode(lotParam);
      api
        .get(`/quality/lots/${lotParam}`)
        .then((res) => setLookupResult(res.data.data.report))
        .catch(() => setLookupResult(null));
    }
  }, [searchParams]);

  const handleGenerateLot = async (listingId) => {
    try {
      const res = await api.post('/quality/lots', { listingId });
      const lotCode = res.data.data.report.lotCode;
      toast.success(`Lot ID ${lotCode} ready!`);
      await loadData();
      await openLotReport(lotCode);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to generate lot');
    }
  };

  const handleLookup = async (e) => {
    e.preventDefault();
    await openLotReport(lookupCode);
  };

  const handleVerifyLot = async (lotCode) => {
    const quality = window.prompt('Enter Verified Quality Grade (e.g., Grade A):', 'Grade A');
    if (!quality) return;
    const moisture = window.prompt('Enter Measured Moisture % (e.g., 11.8):', '11.8');
    try {
      await api.patch(`/quality/lots/${lotCode}/verify`, {
        verifiedQuality: quality,
        measuredMoisturePercent: Number(moisture) || 12,
        notes: 'Field/Lab verified via AgriConnect AI',
      });
      toast.success('Lot verified!');
      await loadData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Verification failed');
    }
  };

  const handleRetest = async (lotCode) => {
    try {
      await api.post(`/quality/lots/${lotCode}/retest`, { reason: 'Participant requested retest' });
      toast.success('Retest requested');
      await loadData();
    } catch {
      toast.error('Could not request retest');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">{t('quality.title')}</h1>
        <p className="text-sm text-gray-500">
          {t('quality.subtitle')}
        </p>
      </div>

      {/* Lot Lookup */}
      <form onSubmit={handleLookup} className="card flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <FiSearch className="absolute left-3 top-3.5 text-gray-400" />
          <input
            value={lookupCode}
            onChange={(e) => setLookupCode(e.target.value)}
            placeholder="Lookup Lot ID (e.g. LOT-1234ABCD)…"
            className="input-field pl-9"
          />
        </div>
        <button type="submit" className="btn-primary text-sm">Verify Lot Report</button>
      </form>

      {lookupResult && (
        <div className="card border-2 border-primary-300 bg-primary-50 space-y-2 text-sm">
          <div className="flex items-center justify-between">
            <span className="font-mono font-bold text-primary-800">{lookupResult.lotCode}</span>
            <span className="rounded-full bg-white px-2.5 py-0.5 text-xs font-bold text-primary-700">
              {lookupResult.verificationStatus}
            </span>
          </div>
          <p>
            <strong>Crop:</strong> {lookupResult.cropName} · <strong>Declared:</strong> {lookupResult.declaredQuality}
            {lookupResult.verifiedQuality ? ` · Verified: ${lookupResult.verifiedQuality}` : ''}
          </p>
          <p className="text-xs text-gray-600">
            Declared Moisture: {lookupResult.declaredMoisturePercent ?? 'N/A'}% · Measured Moisture:{' '}
            {lookupResult.measuredMoisturePercent ?? 'Pending'}%
          </p>
        </div>
      )}

      {/* Farmer: Generate Lot for Existing Listings */}
      {myListings.length > 0 && (
        <div className="card space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-gray-900">Generate Lot ID for Your Listings</h2>
            <button
              type="button"
              onClick={() => navigate('/dashboard/listings')}
              className="inline-flex items-center gap-1 text-xs font-medium text-primary-700 hover:underline"
            >
              View Listings <FiExternalLink size={12} />
            </button>
          </div>
          <div className="flex flex-wrap gap-2">
            {myListings.map((l) => (
              <button
                key={l._id}
                onClick={() => handleGenerateLot(l._id)}
                className="btn-secondary text-xs"
              >
                + Lot for {l.cropName} ({l.quantity} {l.unit})
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Reports List */}
      <div className="card space-y-4">
        <h2 className="text-lg font-bold text-gray-900">Digital Lot Reports</h2>
        {loading ? (
          <p className="text-sm text-gray-500">Loading reports…</p>
        ) : reports.length === 0 ? (
          <p className="text-sm text-gray-400">No lot reports generated yet.</p>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2">
            {reports.map((r) => (
              <div
                key={r._id}
                onClick={() => openLotReport(r.lotCode)}
                className="cursor-pointer rounded-xl border border-gray-200 p-4 space-y-2 text-sm transition hover:border-primary-300 hover:shadow-sm"
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono font-bold text-primary-700 underline-offset-2 hover:underline">
                    {r.lotCode}
                  </span>
                  <span
                    className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                      r.verificationStatus === 'VERIFIED'
                        ? 'bg-green-100 text-green-800'
                        : 'bg-amber-100 text-amber-800'
                    }`}
                  >
                    {r.verificationStatus === 'VERIFIED' ? <FiCheckCircle /> : <FiShield />}
                    {r.verificationStatus}
                  </span>
                </div>
                <p className="font-semibold text-gray-900">{r.cropName}</p>
                <div className="grid grid-cols-2 gap-2 text-xs text-gray-600 bg-gray-50 p-2.5 rounded-lg">
                  <div>Declared Quality: <strong>{r.declaredQuality}</strong></div>
                  <div>Verified Quality: <strong>{r.verifiedQuality || 'Pending'}</strong></div>
                  <div>Declared Moisture: <strong>{r.declaredMoisturePercent ?? 'N/A'}%</strong></div>
                  <div>Measured Moisture: <strong>{r.measuredMoisturePercent ?? 'Pending'}%</strong></div>
                </div>
                <div
                  className="flex items-center justify-between gap-2 text-[11px] font-mono text-gray-500"
                  onClick={(e) => e.stopPropagation()}
                >
                  <button
                    type="button"
                    onClick={() => openLotReport(r.lotCode)}
                    className="truncate text-left text-primary-700 hover:underline"
                    title="Open digital lot verification report"
                  >
                    Verify Link: /dashboard/quality?lot={r.lotCode}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const url = `${window.location.origin}/dashboard/quality?lot=${r.lotCode}`;
                      navigator.clipboard?.writeText(url);
                      toast.success('Verification link copied!');
                    }}
                    className="inline-flex shrink-0 items-center gap-1 rounded border border-gray-200 px-1.5 py-0.5 text-[10px] text-gray-600 hover:bg-gray-50"
                    title="Copy verification link"
                  >
                    <FiCopy size={10} /> Copy
                  </button>
                </div>

                <div className="flex flex-wrap gap-2 pt-1" onClick={(e) => e.stopPropagation()}>
                  <button
                    type="button"
                    onClick={() => openLotReport(r.lotCode)}
                    className="btn-secondary inline-flex items-center gap-1 text-xs py-1.5 px-3"
                  >
                    <FiSearch size={12} /> View Report
                  </button>
                  {['verifier', 'admin'].includes(user?.role) && r.verificationStatus !== 'VERIFIED' && (
                    <button onClick={() => handleVerifyLot(r.lotCode)} className="btn-primary text-xs py-1.5 px-3">
                      Submit Verification
                    </button>
                  )}
                  <button
                    onClick={() => handleRetest(r.lotCode)}
                    className="btn-secondary inline-flex items-center gap-1 text-xs py-1.5 px-3"
                  >
                    <FiRefreshCw /> Request Retest
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
