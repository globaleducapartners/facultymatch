import Stripe from 'stripe';
import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase-server';
import { t, userLocale, type Locale } from '@/lib/i18n';

const PRICE_IDS: Record<string, string | undefined> = {
  'faculty-pro': process.env.STRIPE_PRICE_FACULTY_PRO,
  'institution-pro': process.env.STRIPE_PRICE_INSTITUTION_PRO,
};

export async function POST(req: NextRequest) {
  let locale: Locale = 'es';
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();

    locale = userLocale(user);
    if (!user) {
      return NextResponse.json({ error: t(locale, 'No autenticado. Inicia sesión para continuar.') }, { status: 401 });
    }

    const { plan, promoCode } = await req.json();

    const priceId = PRICE_IDS[plan];
    if (!priceId) {
      return NextResponse.json({ error: locale === 'en' ? `Invalid or unconfigured plan (${plan}). Contact support@facultymatch.app.` : `Plan no válido o no configurado (${plan}). Contacta con support@facultymatch.app.` }, { status: 400 });
    }

    if (!process.env.STRIPE_SECRET_KEY) {
      return NextResponse.json({ error: t(locale, 'Pasarela de pago no configurada. Contacta con support@facultymatch.app.') }, { status: 500 });
    }

    const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);

    const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://www.facultymatch.app';
    const dashboardPath = plan.startsWith('faculty') ? 'faculty' : 'institution';

    // Resolve promo code to a Stripe promotion_code ID
    let discounts: { promotion_code: string }[] = [];
    if (promoCode) {
      const codes = await stripe.promotionCodes.list({
        code: promoCode.trim(),
        active: true,
      });
      if (codes.data.length === 0) {
        return NextResponse.json(
          { error: locale === 'en' ? `The code "${promoCode}" isn't valid or has already been used.` : `El código "${promoCode}" no es válido o ya ha sido utilizado.`, invalidPromoCode: true },
          { status: 400 }
        );
      }
      discounts = [{ promotion_code: codes.data[0].id }];
    }

    const session = await stripe.checkout.sessions.create({
      mode: 'subscription',
      payment_method_types: ['card'],
      customer_email: user.email,
      client_reference_id: user.id,
      line_items: [{ price: priceId, quantity: 1 }],
      success_url: `${siteUrl}/app/${dashboardPath}?upgrade=success`,
      cancel_url: `${siteUrl}/checkout?plan=${plan}`,
      locale: locale === 'en' ? 'en' : 'es',
      ...(discounts.length > 0 ? { discounts } : {}),
    });

    return NextResponse.json({ url: session.url });
  } catch (err: any) {
    console.error('[stripe/checkout] error:', err);
    return NextResponse.json(
      { error: err?.message || t(locale, 'Error al crear la sesión de pago. Inténtalo de nuevo.') },
      { status: 500 }
    );
  }
}
