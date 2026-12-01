/**
 * OTP Verification page.
 */
import { useState } from 'react';
import { useLocation, useNavigate, Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../context/AuthContext';
import LanguageSwitcher from '../components/common/LanguageSwitcher';
import toast from 'react-hot-toast';
import { FiShield, FiCheckCircle } from 'react-icons/fi';

export default function VerifyOtpPage() {
  const { user, verifyOtp, sendOtp } = useAuth();
  const { t } = useTranslation();
  const location = useLocation();
  const navigate = useNavigate();

  const initialMobile = location.state?.mobile || user?.mobile || '';
  const initialOtpPreview = location.state?.otpPreview || '';

  const [mobile, setMobile] = useState(initialMobile);
  const [otp, setOtp] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [sending, setSending] = useState(false);
  const [otpPreview, setOtpPreview] = useState(initialOtpPreview);

  const handleVerify = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await verifyOtp({ mobile, otp });
      toast.success('Mobile number verified!');
      navigate('/dashboard');
    } catch (err) {
      toast.error(err.response?.data?.message || 'OTP verification failed');
    } finally {
      setSubmitting(false);
    }
  };

  const handleResend = async () => {
    if (!mobile || !/^[6-9]\d{9}$/.test(mobile)) {
      toast.error('Enter a valid 10-digit mobile number first');
      return;
    }
    setSending(true);
    try {
      const res = await sendOtp(mobile);
      toast.success(res.message || 'OTP sent!');
      if (res.data?.otpPreview) {
        setOtpPreview(res.data.otpPreview);
        toast(`Verification OTP: ${res.data.otpPreview}`, { icon: '🔑', duration: 10000 });
      } else {
        setOtpPreview('');
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to send OTP');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="relative flex min-h-screen items-center justify-center bg-gradient-to-br from-primary-50 to-green-50 px-4">
      <div className="fixed top-4 right-4 z-20">
        <LanguageSwitcher />
      </div>
      <div className="w-full max-w-md card">
        <div className="text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-primary-100 text-primary-600">
            <FiShield size={24} />
          </div>
          <h1 className="mt-3 text-2xl font-bold text-gray-900">{t('auth.verifyTitle')}</h1>
          <p className="mt-1 text-sm text-gray-500">
            {t('auth.verifySubtitle')}
          </p>
        </div>

        {otpPreview && (
          <div className="mt-4 rounded-lg border border-amber-200 bg-amber-50 p-3 text-center text-sm text-amber-800">
            Verification OTP: <strong className="font-mono text-base tracking-widest">{otpPreview}</strong>
            <p className="mt-0.5 text-[11px] text-amber-700">
              Expires in 5 minutes (add an SMS key in Render env vars for real SMS delivery).
            </p>
          </div>
        )}

        <form onSubmit={handleVerify} className="mt-6 space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700">Mobile Number</label>
            <input
              type="tel"
              value={mobile}
              onChange={(e) => setMobile(e.target.value)}
              maxLength={10}
              required
              placeholder="10-digit mobile"
              className="input-field mt-1"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700">OTP Code</label>
            <input
              type="text"
              value={otp}
              onChange={(e) => setOtp(e.target.value)}
              maxLength={6}
              required
              placeholder="Enter 6-digit OTP (e.g. 123456)"
              className="input-field mt-1 text-center font-mono tracking-widest"
            />
          </div>

          <button type="submit" disabled={submitting} className="btn-primary flex w-full items-center justify-center gap-2">
            <FiCheckCircle />
            {submitting ? 'Verifying…' : 'Verify OTP'}
          </button>
        </form>

        <div className="mt-4 flex items-center justify-between text-sm">
          <button
            type="button"
            onClick={handleResend}
            disabled={sending}
            className="font-medium text-primary-600 hover:text-primary-500"
          >
            {sending ? 'Sending…' : 'Resend OTP'}
          </button>
          <Link to="/dashboard" className="text-gray-500 hover:text-gray-700">
            Skip for now →
          </Link>
        </div>
      </div>
    </div>
  );
}
