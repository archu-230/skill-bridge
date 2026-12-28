import Razorpay from 'razorpay';
import { env } from './env.js';

let razorpayInstance = null;

export const isRazorpayConfigured = () => {
  return Boolean(env.razorpay.keyId && env.razorpay.keySecret);
};

export const getRazorpayClient = () => {
  if (!isRazorpayConfigured()) {
    return null;
  }

  if (!razorpayInstance) {
    razorpayInstance = new Razorpay({
      key_id: env.razorpay.keyId,
      key_secret: env.razorpay.keySecret,
    });
  }

  return razorpayInstance;
};
