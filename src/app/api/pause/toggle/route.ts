/**
 * POST /api/pause/toggle — Alterna el estado de pausa del bot para un vault.
 *
 * Body: { contractAddress: string }
 * Si pause_until < now → pausa (pause_until = now + PAUSE_DURATION_S)
 * Si pause_until >= now → reanuda (pause_until = 0)
 */

import { NextRequest, NextResponse } from 'next/server';
import { getPool } from '@/lib/db';

export const dynamic = 'force-dynamic';

/** Duración de la pausa manual: 30 días en segundos */
const PAUSE_DURATION_S = 60 * 60 * 24 * 30;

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

    const stateRes = await pool.query(
      `SELECT pause_until FROM contract_runtime_state WHERE wallet_id = $1`,
      [walletId]
    );

    const current = Number(stateRes.rows[0]?.pause_until || 0);
    const now = Math.floor(Date.now() / 1000);
    const isPaused = current > now;
    const newPauseUntil = isPaused ? 0 : now + PAUSE_DURATION_S;

    await pool.query(
      `UPDATE contract_runtime_state SET pause_until = $2, updated_at = $3 WHERE wallet_id = $1`,
      [walletId, newPauseUntil, Date.now()]
    );

    return NextResponse.json({ success: true, walletId, isPaused: !isPaused, pauseUntil: newPauseUntil });
  } catch (error: any) {
    console.error('[api/pause/toggle] Error:', error.message);
    return NextResponse.json(
      { error: error.message || 'Failed to toggle pause' },
      { status: 500 }
    );
  }
}
