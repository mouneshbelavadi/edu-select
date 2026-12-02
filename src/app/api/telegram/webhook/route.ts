import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import {
  getBotToken,
  setTelegramWebhook,
  getTelegramWebhookInfo,
  processTelegramWebhookUpdate,
  generateBotResponse,
} from '@/lib/telegram/bot';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  try {
    const webhookSecret = process.env.TELEGRAM_WEBHOOK_SECRET;
    if (webhookSecret) {
      const incomingSecret = req.headers.get('x-telegram-bot-api-secret-token');
      if (incomingSecret !== webhookSecret) {
        return NextResponse.json({ ok: false, error: 'Unauthorized webhook caller' }, { status: 401 });
      }
    }

    const body = await req.json();
    const result = await processTelegramWebhookUpdate(body);

    return NextResponse.json({
      ok: true,
      handled: result.handled,
      error: result.error,
    });
  } catch (error: any) {
    console.error('Error handling Telegram webhook POST:', error);
    // Telegram requires a 200 response to prevent retry loops on bad payloads
    return NextResponse.json({ ok: false, error: error?.message || 'Internal server error' }, { status: 200 });
  }
}

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const token = getBotToken();
  const isConfigured = Boolean(token);

  const action = searchParams.get('action');
  const simulateQuery = searchParams.get('simulate');
  const webhookUrl = searchParams.get('url');

  // 1. Admin-only bot configuration & inspection actions
  if (action === 'setWebhook' || action === 'getInfo') {
    const session = await getServerSession(authOptions);
    if (!session?.user || session.user.role !== 'ADMIN') {
      return NextResponse.json(
        { error: { message: 'Unauthorized. Admin privileges required.' } },
        { status: 403 }
      );
    }

    if (action === 'setWebhook' && webhookUrl) {
      if (!webhookUrl.startsWith('https://')) {
        return NextResponse.json({ error: { message: 'Webhook URL must use HTTPS.' } }, { status: 400 });
      }
      const res = await setTelegramWebhook(webhookUrl);
      return NextResponse.json(res);
    }

    if (action === 'getInfo' && isConfigured) {
      const info = await getTelegramWebhookInfo();
      return NextResponse.json({ success: true, webhookInfo: info });
    }
  }

  // 2. Simulate command without needing live Telegram connection (bounded input)
  if (simulateQuery) {
    const simResult = await generateBotResponse(simulateQuery.slice(0, 200), 'Student');
    return NextResponse.json({
      success: true,
      simulation: {
        input: simulateQuery.slice(0, 200),
        response: simResult.text,
        options: simResult.options,
      },
    });
  }

  // Default Status Check (never expose secret tokens or partial characters)
  return NextResponse.json({
    status: 'online',
    service: 'EduSelect Telegram Bot Integration Service',
    tokenConfigured: isConfigured,
  });
}
