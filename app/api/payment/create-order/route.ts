import { NextRequest, NextResponse } from 'next/server';
import Razorpay from 'razorpay';

const razorpay = new Razorpay({
  key_id: process.env.RAZORPAY_KEY_ID!,
  key_secret: process.env.RAZORPAY_KEY_SECRET!,
});

export async function POST(req: NextRequest) {
  try {
    // 🔥 DEBUG: Ye check karo terminal mein
    console.log("🔑 KEY ID:", process.env.RAZORPAY_KEY_ID);
    console.log("🔑 SECRET LOADED:", !!process.env.RAZORPAY_KEY_SECRET);

    const { amount, plan, sessionId } = await req.json();

    if (!amount || amount < 1) {
      return NextResponse.json({ success: false, error: 'Invalid amount' }, { status: 400 });
    }

    const options = {
      amount: Math.round(amount * 100), // Razorpay paise mein leta hai
      currency: 'INR',
      receipt: `receipt_${sessionId || 'guest'}_${Date.now()}`,
      notes: {
        plan: plan || 'pro',
        sessionId: sessionId || '',
      },
    };

    const order = await razorpay.orders.create(options);

    return NextResponse.json({
      success: true,
      orderId: order.id,
      amount: order.amount,
      currency: order.currency,
    });
  } catch (error: any) {
    console.error('Razorpay Order Error:', error);
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to create order' },
      { status: 500 }
    );
  }
}