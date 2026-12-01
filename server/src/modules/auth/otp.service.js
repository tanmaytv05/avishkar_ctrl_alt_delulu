/**
 * OTP Generation, Hashing & Multi-Provider SMS Delivery Service.
 * Supports Fast2SMS, Twilio, 2Factor.in, and MSG91 via env vars;
 * falls back to returning a short-lived in-app verification code when
 * no SMS gateway key is configured.
 */
import crypto from 'crypto';
import config from '../../config/env.js';

/** Generate a cryptographically random 6-digit OTP */
export const generateOtp = () => crypto.randomInt(100000, 1000000).toString();

/** Hash OTP with server secret before storing in MongoDB */
export const hashOtp = (otp) =>
  crypto.createHash('sha256').update(`${String(otp)}:${config.JWT_SECRET}`).digest('hex');

/** Constant-time comparison between candidate OTP and stored SHA-256 hash */
export const verifyOtpHash = (candidateOtp, storedHash) => {
  if (!candidateOtp || !storedHash) return false;
  const candidateHash = hashOtp(candidateOtp);
  const a = Buffer.from(candidateHash, 'utf8');
  const b = Buffer.from(storedHash, 'utf8');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
};

/**
 * Send OTP via configured SMS provider (Fast2SMS, Twilio, 2Factor, MSG91).
 * Returns { deliveredVia: 'sms', provider } on success, or
 * { deliveredVia: 'in-app-fallback', provider: null } when unconfigured or failed.
 */
export const sendOtpSms = async ({ mobile, otp }) => {
  const cleanMobile = String(mobile || '').replace(/\D/g, '').slice(-10);

  // 1. Fast2SMS (India)
  if (config.FAST2SMS_API_KEY) {
    try {
      const resp = await fetch('https://www.fast2sms.com/dev/bulkV2', {
        method: 'POST',
        headers: {
          authorization: config.FAST2SMS_API_KEY,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          route: 'otp',
          variables_values: otp,
          numbers: cleanMobile,
        }),
      });
      if (resp.ok) {
        return { deliveredVia: 'sms', provider: 'fast2sms' };
      }
      console.warn('Fast2SMS non-OK:', resp.status, await resp.text());
    } catch (err) {
      console.warn('Fast2SMS error:', err.message);
    }
  }

  // 2. Twilio
  if (config.TWILIO_ACCOUNT_SID && config.TWILIO_AUTH_TOKEN && config.TWILIO_PHONE_NUMBER) {
    try {
      const auth = Buffer.from(
        `${config.TWILIO_ACCOUNT_SID}:${config.TWILIO_AUTH_TOKEN}`
      ).toString('base64');
      const body = new URLSearchParams({
        To: `+91${cleanMobile}`,
        From: config.TWILIO_PHONE_NUMBER,
        Body: `Your AgriConnect AI verification code is ${otp}. Valid for ${config.OTP_EXPIRY_MINUTES} minutes.`,
      });
      const resp = await fetch(
        `https://api.twilio.com/2010-04-01/Accounts/${config.TWILIO_ACCOUNT_SID}/Messages.json`,
        {
          method: 'POST',
          headers: {
            Authorization: `Basic ${auth}`,
            'Content-Type': 'application/x-www-form-urlencoded',
          },
          body: body.toString(),
        }
      );
      if (resp.ok) {
        return { deliveredVia: 'sms', provider: 'twilio' };
      }
      console.warn('Twilio non-OK:', resp.status, await resp.text());
    } catch (err) {
      console.warn('Twilio error:', err.message);
    }
  }

  // 3. 2Factor.in (India)
  if (config.TWOFACTOR_API_KEY) {
    try {
      const resp = await fetch(
        `https://2factor.in/API/V1/${config.TWOFACTOR_API_KEY}/SMS/+91${cleanMobile}/${otp}`
      );
      if (resp.ok) {
        return { deliveredVia: 'sms', provider: '2factor' };
      }
      console.warn('2Factor non-OK:', resp.status, await resp.text());
    } catch (err) {
      console.warn('2Factor error:', err.message);
    }
  }

  // 4. MSG91 (India)
  if (config.MSG91_AUTH_KEY && config.MSG91_TEMPLATE_ID) {
    try {
      const resp = await fetch('https://control.msg91.com/api/v5/otp', {
        method: 'POST',
        headers: {
          authkey: config.MSG91_AUTH_KEY,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          template_id: config.MSG91_TEMPLATE_ID,
          mobile: `91${cleanMobile}`,
          otp,
        }),
      });
      if (resp.ok) {
        return { deliveredVia: 'sms', provider: 'msg91' };
      }
      console.warn('MSG91 non-OK:', resp.status, await resp.text());
    } catch (err) {
      console.warn('MSG91 error:', err.message);
    }
  }

  return { deliveredVia: 'in-app-fallback', provider: null };
};
