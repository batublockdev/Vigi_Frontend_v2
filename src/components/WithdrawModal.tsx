'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { Loader2, CheckCircle2, AlertCircle, ExternalLink } from 'lucide-react';
import { UsdtLogo } from './CoinLogos';
import { publicClient, getViemWalletClient, ERC20_ABI, VAULT_WITHDRAW_ABI } from '@/lib/web3';
import { parseUnits, formatUnits, getAddress, type Address } from 'viem';

type WithdrawStatus =
  | 'idle'
  | 'connecting'
  | 'withdrawing'
  | 'waiting'
  | 'success'
  | 'error';

interface WithdrawModalProps {
  isOpen: boolean;
  onClose: () => void;
  /** Dirección del vault StockWallet del usuario */
  vaultAddress: string | null;
  /** Balance USDT del vault (string leído on-chain por la API) */
  vaultUsdtBalance?: string;
  onSuccess?: () => void;
}

export const WithdrawModal: React.FC<WithdrawModalProps> = ({
  isOpen,
  onClose,
  vaultAddress,
  vaultUsdtBalance = '0',
  onSuccess,
}) => {
  const [amount, setAmount] = useState<string>('');
  const [walletAddress, setWalletAddress] = useState<string | null>(null);
  const [status, setStatus] = useState<WithdrawStatus>('idle');
  const [error, setError] = useState<string | null>(null);
  const [txHash, setTxHash] = useState<string | null>(null);

  const balanceNum = parseFloat(vaultUsdtBalance) || 0;

  // Reset al abrir
  useEffect(() => {
    if (isOpen) {
      setStatus('idle');
      setError(null);
      setTxHash(null);
      setAmount('');
    }
  }, [isOpen]);

  const getProvider = () =>
    typeof window !== 'undefined' ? (window as any).ethereum : null;

  const handleConnect = useCallback(async () => {
    const provider = getProvider();
    if (!provider) {
      setError('MetaMask no detectado');
      return;
    }
    setStatus('connecting');
    try {
      const accounts: string[] = await provider.request({ method: 'eth_requestAccounts' });
      setWalletAddress(accounts?.[0] || null);
      setStatus('idle');
    } catch (err: any) {
      setError(err?.message || 'Error conectando wallet');
      setStatus('error');
    }
  }, []);

  const handleMax = () => setAmount(balanceNum.toFixed(6));

  const handleWithdraw = useCallback(async () => {
    if (!vaultAddress || !walletAddress || !amount || parseFloat(amount) <= 0) return;
    if (parseFloat(amount) > balanceNum) {
      setError('El monto excede el balance USDT del vault');
      return;
    }
    if (getAddress(vaultAddress) !== walletAddress) {
      // El que firma debe ser el owner del vault
      console.warn('[withdraw] wallet != vault — el contrato puede rechazar si no es owner');
    }
    setStatus('waiting');
    setError(null);
    try {
      const provider = getProvider();
      const walletClient = getViemWalletClient(provider);
      const amountWei = parseUnits(amount, 18); // USDT en BSC usa 18 decimals

      const hash = await walletClient.writeContract({
        address: vaultAddress as Address,
        abi: VAULT_WITHDRAW_ABI,
        functionName: 'withdrawAssetUsdt',
        args: [amountWei],
        account: walletAddress as Address,
      });
      setTxHash(hash);
      setStatus('waiting');
      const receipt = await publicClient.waitForTransactionReceipt({ hash });
      if (receipt.status === 'success') {
        setStatus('success');
        onSuccess?.();
      } else {
        throw new Error('Transacción revertida');
      }
    } catch (err: any) {
      setError(err?.shortMessage || err?.message || 'Error en el withdraw');
      setStatus('error');
    }
  }, [vaultAddress, walletAddress, amount, balanceNum, onSuccess]);

  if (!isOpen) return null;

  const busy = status === 'connecting' || status === 'waiting';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0C1424]/40 backdrop-blur-sm p-4"
      onClick={() => !busy && onClose()}
    >
      <div
        className="w-full max-w-md rounded-2xl bg-white p-8 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-2.5">
            <UsdtLogo className="h-8 w-8" />
            <div>
              <h3 className="text-base font-semibold text-[#0C1424]">Withdraw USDT</h3>
              <p className="text-[11px] text-[#6B7280]">
                Retira USDT del vault a tu wallet
              </p>
            </div>
          </div>
          <button
            onClick={() => !busy && onClose()}
            className="text-[#6B7280] hover:text-[#0C1424] text-xl leading-none"
          >
            ×
          </button>
        </div>

        {/* Balance disponible */}
        <div className="rounded-xl bg-[#F5F5F4] p-4 mb-4 flex items-center justify-between">
          <span className="text-[11px] font-medium uppercase tracking-wider text-[#6B7280]">
            Disponible en vault
          </span>
          <span className="font-serif-display font-sans-display text-lg font-medium text-[#0C1424]">
            {balanceNum.toFixed(6)} USDT
          </span>
        </div>

        {/* Input de monto */}
        <label className="block mb-2 text-[11px] font-semibold uppercase tracking-wider text-[#6B7280]">
          Monto a retirar
        </label>
        <div className="flex items-center gap-2 rounded-xl border border-stone-200/60 px-4 py-3 mb-5 focus-within:border-[#2540EB]/50">
          <input
            type="text"
            inputMode="decimal"
            placeholder="0.00"
            value={amount}
            onChange={(e) => setAmount(e.target.value.replace(/[^0-9.]/g, ''))}
            disabled={busy || status === 'success'}
            className="flex-1 bg-transparent text-sm text-[#0C1424] outline-none placeholder:text-stone-300"
          />
          <button
            onClick={handleMax}
            disabled={busy || balanceNum <= 0}
            className="rounded-lg bg-[#2540EB]/5 px-3 py-1 text-[10px] font-bold uppercase text-[#2540EB] hover:bg-[#2540EB]/10 transition disabled:opacity-40"
          >
            Max
          </button>
        </div>

        {/* Error */}
        {error && (
          <div className="flex items-start gap-2 rounded-xl bg-rose-50 border border-rose-200/60 p-3 mb-4">
            <AlertCircle className="h-4 w-4 text-rose-600 mt-0.5 shrink-0" />
            <p className="text-xs text-rose-700">{error}</p>
          </div>
        )}

        {/* Success */}
        {status === 'success' && (
          <div className="flex items-start gap-2 rounded-xl bg-emerald-50 border border-emerald-200/60 p-3 mb-4">
            <CheckCircle2 className="h-4 w-4 text-emerald-600 mt-0.5 shrink-0" />
            <div className="text-xs text-emerald-700">
              <p className="font-semibold mb-0.5">Retiro completado</p>
              {txHash && (
                <a
                  href={`https://bscscan.com/tx/${txHash}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-emerald-700 underline"
                >
                  Ver en BscScan <ExternalLink className="h-3 w-3" />
                </a>
              )}
            </div>
          </div>
        )}

        {/* Waiting tx */}
        {status === 'waiting' && txHash && (
          <div className="rounded-xl bg-[#2540EB]/5 border border-[#2540EB]/10 p-3 mb-4">
            <p className="text-xs text-[#2540EB] mb-1">Confirmando transacción…</p>
            <a
              href={`https://bscscan.com/tx/${txHash}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-[10px] text-[#2540EB] underline"
            >
              Ver en BscScan <ExternalLink className="h-3 w-3" />
            </a>
          </div>
        )}

        {/* Botones */}
        <div className="flex flex-col gap-2 mt-6">
          {!walletAddress ? (
            <button
              onClick={handleConnect}
              disabled={busy}
              className="w-full rounded-2xl bg-[#0C1424] py-3 text-white text-xs font-semibold transition hover:bg-[#0C1424]/90 active:scale-[0.98] disabled:opacity-50"
            >
              {status === 'connecting' ? 'Conectando…' : 'Conectar MetaMask'}
            </button>
          ) : status !== 'success' ? (
            <button
              onClick={handleWithdraw}
              disabled={busy || !amount || parseFloat(amount) <= 0 || balanceNum <= 0}
              className="w-full rounded-2xl bg-[#0C1424] py-3 text-white text-xs font-semibold transition hover:bg-[#0C1424]/90 active:scale-[0.98] disabled:opacity-40 flex items-center justify-center gap-2"
            >
              {status === 'waiting' && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              {status === 'waiting'
                ? 'Confirmando…'
                : `Withdraw ${amount ? `${amount} USDT` : 'USDT'}`}
            </button>
          ) : (
            <button
              onClick={onClose}
              className="w-full rounded-2xl bg-[#0C1424] py-3 text-white text-xs font-semibold transition hover:bg-[#0C1424]/90"
            >
              Cerrar
            </button>
          )}
          {walletAddress && (
            <p className="text-center text-[10px] text-[#6B7280] font-mono">
              {walletAddress.slice(0, 6)}...{walletAddress.slice(-4)}
            </p>
          )}
        </div>
      </div>
    </div>
  );
};
