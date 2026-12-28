// Configurable Razorpay Payment Integration
// Never fakes payment confirmation when keys are not configured.

export const isRazorpayConfigured = Boolean(import.meta.env.VITE_RAZORPAY_KEY_ID);

function loadRazorpayScript() {
  return new Promise((resolve) => {
    if (window.Razorpay) {
      resolve(true);
      return;
    }
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

export async function initiateRazorpayPayment({
  amountInr,
  bookingCode,
  customerName,
  customerEmail,
  customerPhone,
  onSuccess,
  onError,
}) {
  const key = import.meta.env.VITE_RAZORPAY_KEY_ID;
  if (!key) {
    onError(
      'Razorpay is not configured yet (VITE_RAZORPAY_KEY_ID is missing in .env). Please use Cash on Delivery or UPI, or configure your Razorpay key.'
    );
    return;
  }

  const loaded = await loadRazorpayScript();
  if (!loaded) {
    onError('Failed to load Razorpay Checkout SDK. Please check your internet connection.');
    return;
  }

  const options = {
    key,
    amount: Math.round(Number(amountInr) * 100),
    currency: 'INR',
    name: 'FastDelivery Aurangabad',
    description: `Parcel Delivery Booking ${bookingCode}`,
    prefill: {
      name: customerName || '',
      email: customerEmail || '',
      contact: customerPhone || '',
    },
    theme: {
      color: '#FF6B00',
    },
    handler(response) {
      onSuccess({
        payment_reference: response.razorpay_payment_id,
        payment_status: 'paid',
      });
    },
    modal: {
      ondismiss() {
        onError('Payment window was closed before completion.');
      },
    },
  };

  const rzp = new window.Razorpay(options);
  rzp.open();
}
