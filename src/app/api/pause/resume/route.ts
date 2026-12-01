/**
 * POST /api/pause/resume — Reactiva un vault pausado por stop-loss.
 *
 * Body: { contractAddress: string }
 * Pone pause_until = 0 en contract_runtime_state para la wallet del contrato.
 */

import { NextRequest, NextResponse } from 'next/server';
import { getPool } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  try {
    const { contractAddress } = await req.json();

    if (!contractAddress || typeof contractAddress !== 'string' || !contractAddress.startsWith('0x')) {
      return NextResponse.json({ error: 'Invalid contractAddress' }, { status: 400 });
    }

    const pool = getPool();
    const walletRes = await pool.query(
      `SELECT w.id FROM wallets w WHERE w.contract_address = $1 AND w.status = 'active'`,
      [contractAddress.toLowerCase()]
    );

    if (walletRes.rows.length === 0) {
      return NextResponse.json({ error: 'Wallet not found' }, { status: 404 });
    }

    const walletId = walletRes.rows[0].id;
    await pool.query(
      `UPDATE contract_runtime_state SET pause_until = 0, updated_at = $2 WHERE wallet_id = $1`,
      [walletId, Date.now()]
    );

    return NextResponse.json({ success: true, walletId, pauseUntil: 0 });
  } catch (error: any) {
    console.error('[api/pause/resume] Error:', error.message);
    return NextResponse.json(
      { error: error.message || 'Failed to resume wallet' },
      { status: 500 }
    );
  }
}
