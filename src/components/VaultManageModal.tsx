'use client';

import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Loader2, CheckCircle2, AlertCircle, ExternalLink, TrendingDown, Trash2, Save, Plus, LogOut, Minus } from 'lucide-react';
import { publicClient, getViemWalletClient, VAULT_MANAGE_ABI, VAULT_ADD_ASSET_ABI, VAULT_WITHDRAW_ABI } from '@/lib/web3';
import { ALL_TOKENS } from '@/lib/tokens';
import { type Address } from 'viem';

export interface ManagedAsset {
  address: string;
  symbol: string;
  allocationPct: number;
  stopLossPct: number;
  takeProfitPct: number;
  balance: string;
}

type TxState = 'idle' | 'waiting' | 'success' | 'error';

interface VaultManageModalProps {
  isOpen: boolean;
  onClose: () => void;
  vaultAddress: string | null;
  assets: ManagedAsset[];
  usdtBalance?: string;
  onDone?: () => void;
}

/**
 * Modal de gestión del vault:
 * - Editar allocation % / stop loss % / take profit % por token (updateAllocation + updateRiskConfig)
 * - Vender un token individual (SellAssetOwner)
 * - Retirar un token individual sin venderlo (withdrawAsset — transfiere el balance del vault al owner)
 * - Vender todo el portafolio en 1 tx (selltokenAll)
 */
export const VaultManageModal: React.FC<VaultManageModalProps> = ({
  isOpen,
  onClose,
  vaultAddress,
  assets,
  usdtBalance = '0',
  onDone,
}) => {
  const [walletAddress, setWalletAddress] = useState<string | null>(null);
  const [rows, setRows] = useState<ManagedAsset[]>([]);
  const [txKey, setTxKey] = useState<string | null>(null); // "alloc:<token>" | "risk:<token>" | "sell:<token>" | "sell-all"
  const [txState, setTxState] = useState<TxState>('idle');
  const [txHash, setTxHash] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [confirmSellAll, setConfirmSellAll] = useState(false);
  // Add New Asset
  const [showAddAsset, setShowAddAsset] = useState(false);
  const [newTokenAddr, setNewTokenAddr] = useState('');
  const [newAlloc, setNewAlloc] = useState(10);
  const [newSl, setNewSl] = useState(5);
  const [newTp, setNewTp] = useState(10);

  // Referencia al snapshot de assets con el que se abrió el modal (no pisar ediciones del usuario)
  const originalRef = useRef<ManagedAsset[]>([]);

  // Solo inicializar filas al abrir. Si `assets` cambia (polling del dashboard),
  // conservar las filas que el usuario ya editó (dirty) y actualizar solo las limpias.
  useEffect(() => {
    if (isOpen) {
      setRows((prev) => {
        const wasClosed = prev.length === 0;
        const source = wasClosed ? assets : assets;
        if (wasClosed) {
          originalRef.current = assets.map((a) => ({ ...a }));
          return assets.map((a) => ({ ...a }));
        }
        return assets.map((a) => {
          const orig = originalRef.current.find((o) => o.address === a.address) || a;
          const cur = prev.find((p) => p.address === a.address);
          if (cur && (cur.allocationPct !== orig.allocationPct || cur.stopLossPct !== orig.stopLossPct || cur.takeProfitPct !== orig.takeProfitPct)) {
            return cur; // conserva lo que el usuario escribió
          }
          return { ...a };
        });
      });
      setTxState('idle');
      setTxKey(null);
      setError(null);
      setConfirmSellAll(false);
      // Detectar wallet ya conectada
      const provider = typeof window !== 'undefined' ? (window as any).ethereum : null;
      provider?.request({ method: 'eth_accounts' }).then((accs: string[]) => {
        setWalletAddress(accs?.[0] || null);
      }).catch(() => {});
    }
  }, [isOpen, assets]);

  const updateRow = (token: string, field: 'allocationPct' | 'stopLossPct' | 'takeProfitPct', value: number) => {
    setRows((prev) => prev.map((r) => (r.address === token ? { ...r, [field]: value } : r)));
  };

  const dirty = (r: ManagedAsset, orig: ManagedAsset) =>
    r.allocationPct !== orig.allocationPct || r.stopLossPct !== orig.stopLossPct || r.takeProfitPct !== orig.takeProfitPct;

  const sendTxWithAbi = useCallback(async (fnName: string, abi: any, args: any[], key: string) => {
    if (!vaultAddress || !walletAddress) return;
    setTxKey(key);
    setTxState('waiting');
    setError(null);
    setTxHash(null);
    try {
      const provider = (window as any).ethereum;
      const walletClient = getViemWalletClient(provider);
      const hash = await walletClient.writeContract({
        address: vaultAddress as Address,
        abi,
        functionName: fnName as any,
        args: args as any,
        account: walletAddress as Address,
        gas: 300000n, // evita estimaciones fallidas de RPCs con cap bajo (Infura BSC)
      });
      setTxHash(hash);
      const receipt = await publicClient.waitForTransactionReceipt({ hash });
      if (receipt.status !== 'success') throw new Error('Transacción revertida');
      setTxState('success');
    } catch (err: any) {
      setError(err?.shortMessage || err?.message || 'Error en la transacción');
      setTxState('error');
    }
  }, [vaultAddress, walletAddress]);

  const sendTx = useCallback((fnName: string, args: any[], key: string) => {
    return sendTxWithAbi(fnName, VAULT_MANAGE_ABI, args, key);
  }, [sendTxWithAbi]);

  const busyFor = (key: string) => txKey === key && txState === 'waiting';

  const handleSaveAllocation = (r: ManagedAsset) =>
    sendTx('updateAllocation', [r.address, Math.round(r.allocationPct * 100)], `alloc:${r.address}`);

  const handleSaveRisk = (r: ManagedAsset) =>
    sendTx('updateRiskConfig', [r.address, 10000 - Math.round(r.stopLossPct * 100), 10000 + Math.round(r.takeProfitPct * 100)], `risk:${r.address}`);

  const handleSell = (r: ManagedAsset) =>
    sendTx('SellAssetOwner', [r.address], `sell:${r.address}`);

  /** Retira TODO el balance del token del vault a la wallet del owner (withdrawAsset) */
  const handleWithdraw = (r: ManagedAsset) =>
    sendTxWithAbi('withdrawAsset', VAULT_WITHDRAW_ABI, [r.address], `withdraw:${r.address}`);

  /** Elimina el token del vault (removeAsset) — debe estar en balance 0 */
  const handleRemoveAsset = (r: ManagedAsset) =>
    sendTx('removeAsset', [r.address], `remove:${r.address}`);

  const handleAddAsset = async () => {
    if (!vaultAddress || !walletAddress) return;
    const token = newTokenAddr.trim();
    if (!token.startsWith('0x') || newAlloc <= 0) {
      setError('Token address inválido o allocation 0');
      setTxState('error');
      return;
    }
    setTxKey('add-asset');
    setTxState('waiting');
    setError(null);
    setTxHash(null);
    try {
      const provider = (window as any).ethereum;
      const walletClient = getViemWalletClient(provider);
      // Reemplaza un asset si todos los slots están llenos, si no _oldToken = zero
      const oldToken = rows.length >= 6 ? rows[rows.length - 1].address : '0x0000000000000000000000000000000000000000';
      const hash = await walletClient.writeContract({
        address: vaultAddress as Address,
        abi: VAULT_ADD_ASSET_ABI,
        functionName: 'addAsset',
        args: [
          {
            token: token as Address,
            configs: {
              allocationBps: BigInt(Math.round(newAlloc * 100)),
              stopLossBps: (10000 - Math.round(newSl * 100)) as 0,
              takeProfitBps: (10000 + Math.round(newTp * 100)) as 0,
            },
          },
          oldToken as Address,
        ],
        account: walletAddress as Address,
      });
      setTxHash(hash);
      const receipt = await publicClient.waitForTransactionReceipt({ hash });
      if (receipt.status !== 'success') throw new Error('Transacción revertida');
      // El contrato addAsset setea SL/TP en 0 internamente — corregir con updateRiskConfig
      // (2da tx: el owner firma para aplicar el SL/TP configurado)
      const hash2 = await walletClient.writeContract({
        address: vaultAddress as Address,
        abi: VAULT_MANAGE_ABI,
        functionName: 'updateRiskConfig',
        args: [
          token as Address,
          BigInt(10000 - Math.round(newSl * 100)),
          BigInt(10000 + Math.round(newTp * 100)),
        ],
        account: walletAddress as Address,
      });
      const receipt2 = await publicClient.waitForTransactionReceipt({ hash: hash2 });
      if (receipt2.status !== 'success') throw new Error('La tx de SL/TP revertió (el token sí se agregó)');
      setTxHash(hash2);
      setTxState('success');
      setShowAddAsset(false);
      setNewTokenAddr('');
      onDone?.();
    } catch (err: any) {
      setError(err?.shortMessage || err?.message || 'Error agregando el asset');
      setTxState('error');
    }
  };

  const handleSellAll = async () => {
    setConfirmSellAll(false);
    // selltokenAll: 1 sola tx, liquida todos los tokens a USDT y resetea posiciones
    try {
      await sendTxWithAbi('selltokenAll', VAULT_MANAGE_ABI, [[]], 'sell-all');
      onDone?.();
    } catch {
      // sendTxWithAbi ya registra el error
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0C1424]/40 backdrop-blur-sm p-4" onClick={() => onClose()}>
      <div className="w-full max-w-2xl rounded-2xl bg-white p-8 shadow-xl max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div>
            <h3 className="text-base font-semibold text-[#0C1424]">Gestionar Portafolio</h3>
            <p className="text-[11px] text-[#6B7280]">
              Allocation, Stop-Loss y Take-Profit por token · Ventas
            </p>
          </div>
          <button onClick={onClose} className="text-[#6B7280] hover:text-[#0C1424] text-xl leading-none">×</button>
        </div>

        {/* Error global */}
        {txState === 'error' && error && (
          <div className="flex items-start gap-2 rounded-xl bg-rose-50 border border-rose-200/60 p-3 mb-4">
            <AlertCircle className="h-4 w-4 text-rose-600 mt-0.5 shrink-0" />
            <p className="text-xs text-rose-700 flex-1">{error}</p>
            {txHash && (
              <a href={`https://bscscan.com/tx/${txHash}`} target="_blank" rel="noopener noreferrer" className="text-[10px] text-rose-700 underline shrink-0">
                Tx <ExternalLink className="h-3 w-3 inline" />
              </a>
            )}
          </div>
        )}

        {/* Confirmación sell all */}
        {confirmSellAll && (
          <div className="rounded-xl bg-amber-50 border border-amber-200/60 p-4 mb-4">
            <p className="text-xs text-amber-800 font-semibold mb-1">¿Vender TODO el portafolio?</p>
            <p className="text-[11px] text-amber-800 mb-3">
              Se ejecutará selltokenAll (1 sola transacción). Todos los tokens se convierten a USDT y quedan en el vault (luego puedes retirarlos con withdrawAssetUsdt).
            </p>
            <div className="flex gap-2">
              <button
                onClick={handleSellAll}
                disabled={!!txKey && txState === 'waiting'}
                className="rounded-xl bg-rose-600 px-4 py-2 text-white text-[11px] font-semibold hover:bg-rose-700 disabled:opacity-50"
              >
                Sí, vender todo
              </button>
              <button onClick={() => setConfirmSellAll(false)} className="rounded-xl bg-white border border-stone-200 px-4 py-2 text-[11px] font-semibold text-[#0C1424]">
                Cancelar
              </button>
            </div>
          </div>
        )}

        {/* Tabla de tokens */}
        <div className="rounded-xl border border-stone-200/60 overflow-hidden">
          {/* Header row */}
          <div className="grid grid-cols-[1.4fr_repeat(3,0.7fr)_1fr] gap-2 px-4 py-2.5 bg-[#F5F5F4] text-[9px] font-bold uppercase tracking-wider text-[#6B7280]">
            <span>Token</span>
            <span className="text-center">Allocation %</span>
            <span className="text-center">Stop-Loss %</span>
            <span className="text-center">Take-Prft %</span>
            <span className="text-center">Retirar / Vender</span>
          </div>

          {rows.map((r, idx) => {
            const orig = assets[idx];
            const rowDirty = dirty(r, orig);
            return (
              <div key={r.address} className="grid grid-cols-[1.4fr_repeat(3,0.7fr)_1fr] gap-2 px-4 py-3 border-t border-stone-100 items-center">
                {/* Token */}
                <div>
                  <p className="text-xs font-bold text-[#0C1424]">{r.symbol}</p>
                  <p className="text-[9px] text-[#6B7280] font-mono">{parseFloat(r.balance).toFixed(4)}</p>
                </div>
                {/* Allocation */}
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={r.allocationPct}
                  onChange={(e) => updateRow(r.address, 'allocationPct', e.target.value === '' ? 0 : Math.max(0, Math.min(100, Number(e.target.value))))}
                  className="w-full rounded-lg border border-stone-200/60 px-2 py-1.5 text-xs text-center text-[#0C1424] outline-none focus:border-[#2540EB]/50"
                />
                {/* Stop loss */}
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={r.stopLossPct}
                  onChange={(e) => updateRow(r.address, 'stopLossPct', Math.max(0, Math.min(100, Number(e.target.value))))}
                  className="w-full rounded-lg border border-stone-200/60 px-2 py-1.5 text-xs text-center text-rose-700 outline-none focus:border-rose-400/60"
                />
                {/* Take profit */}
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={r.takeProfitPct}
                  onChange={(e) => updateRow(r.address, 'takeProfitPct', Math.max(0, Math.min(100, Number(e.target.value))))}
                  className="w-full rounded-lg border border-stone-200/60 px-2 py-1.5 text-xs text-center text-emerald-700 outline-none focus:border-emerald-400/60"
                />
                {/* Acciones */}
                <div className="flex items-center justify-center gap-1">
                  <button
                    onClick={() => handleWithdraw(r)}
                    disabled={busyFor(`withdraw:${r.address}`) || busyFor('sell-all')}
                    title={`Retirar ${parseFloat(r.balance).toFixed(4)} ${r.symbol} del vault (sin vender)`}
                    className="rounded-lg bg-[#2540EB]/5 border border-[#2540EB]/20 p-1.5 text-[#2540EB] hover:bg-[#2540EB]/10 disabled:opacity-40"
                  >
                    {busyFor(`withdraw:${r.address}`) ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <LogOut className="h-3.5 w-3.5" />}
                  </button>
                  <button
                    onClick={() => handleRemoveAsset(r)}
                    disabled={busyFor(`remove:${r.address}`) || busyFor('sell-all')}
                    title={`Remover ${r.symbol} del vault (removeAsset)`}
                    className="rounded-lg bg-stone-100 border border-stone-200/60 p-1.5 text-stone-600 hover:bg-stone-200 disabled:opacity-40"
                  >
                    {busyFor(`remove:${r.address}`) ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Minus className="h-3.5 w-3.5" />}
                  </button>
                  <button
                    onClick={() => handleSell(r)}
                    disabled={busyFor(`sell:${r.address}`) || busyFor('sell-all')}
                    title={`Vender todo el ${r.symbol}`}
                    className="rounded-lg bg-rose-50 border border-rose-200/60 p-1.5 text-rose-600 hover:bg-rose-100 disabled:opacity-40"
                  >
                    {busyFor(`sell:${r.address}`) ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Trash2 className="h-3.5 w-3.5" />}
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {/* Botones save por token (solo si hay cambios) */}
        <div className="mt-4 flex flex-wrap gap-2 justify-end">
          {rows.map((r, idx) => {
            if (!dirty(r, assets[idx])) return null;
            const key = `alloc:${r.address}`;
            return (
              <button
                key={r.address}
                onClick={() => {
                  // Guarda allocation + risk en secuencia
                  handleSaveAllocation(r).then(() => handleSaveRisk(r) as any);
                }}
                disabled={busyFor(key) || busyFor(`risk:${r.address}`)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#2540EB]/10 px-3 py-1.5 text-[10px] font-bold text-[#2540EB] hover:bg-[#2540EB]/15 disabled:opacity-50"
              >
                {busyFor(key) || busyFor(`risk:${r.address}`) ? <Loader2 className="h-3 w-3 animate-spin" /> : <Save className="h-3 w-3" />}
                Guardar {r.symbol}
              </button>
            );
          })}
        </div>

        {/* Add New Asset */}
        <div className="mt-6 border-t border-stone-100 pt-4">
          <button
            onClick={() => setShowAddAsset((v) => !v)}
            disabled={!!txKey && txState === 'waiting'}
            className="inline-flex items-center gap-1.5 rounded-2xl bg-emerald-600 px-4 py-2.5 text-[11px] font-semibold text-white hover:bg-emerald-700 disabled:opacity-40"
          >
            <Plus className="h-3.5 w-3.5" />
            Add New Asset
          </button>

          {showAddAsset && (
            <div className="mt-3 rounded-xl border border-stone-200/60 bg-[#F5F5F4] p-4 space-y-3">
              <p className="text-[10px] font-bold uppercase tracking-wider text-[#6B7280]">
                Nuevo token ({rows.length}/6 — si está lleno se reemplaza el último)
              </p>
              {/* Sugerencias rápidas del catálogo */}
              <div className="flex flex-wrap gap-1">
                {ALL_TOKENS.slice(0, 12).map((t) => (
                  <button
                    key={t.address}
                    onClick={() => setNewTokenAddr(t.address)}
                    className="rounded-full border border-stone-200 bg-white px-2 py-0.5 text-[9px] font-semibold text-[#0C1424] hover:border-[#2540EB]/50"
                  >
                    {t.symbol}
                  </button>
                ))}
              </div>
              {/* Dirección del token con selector de catálogo */}
              <select
                value={ALL_TOKENS.some((t) => t.address.toLowerCase() === newTokenAddr.toLowerCase()) ? newTokenAddr : 'custom'}
                onChange={(e) => { if (e.target.value !== 'custom') setNewTokenAddr(e.target.value); }}
                className="w-full rounded-lg border border-stone-200/60 px-2 py-1.5 text-[11px] text-[#0C1424] outline-none focus:border-[#2540EB]/50"
              >
                <option value="custom">— Dirección custom —</option>
                {ALL_TOKENS.map((t) => (
                  <option key={t.address} value={t.address}>{t.symbol} — {t.name}</option>
                ))}
              </select>
              <input
                type="text"
                placeholder="0x... dirección del token en BSC"
                value={newTokenAddr}
                onChange={(e) => setNewTokenAddr(e.target.value)}
                className="w-full rounded-lg border border-stone-200/60 px-2 py-1.5 text-[11px] font-mono text-[#0C1424] outline-none focus:border-[#2540EB]/50"
              />
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block text-[9px] font-bold uppercase tracking-wider text-[#6B7280] mb-1">Allocation %</label>
                  <input type="number" min={1} max={100} value={newAlloc}
                    onChange={(e) => setNewAlloc(Math.max(1, Math.min(100, Number(e.target.value))))}
                    className="w-full rounded-lg border border-stone-200/60 px-2 py-1.5 text-xs text-center text-[#0C1424] outline-none focus:border-[#2540EB]/50" />
                </div>
                <div>
                  <label className="block text-[9px] font-bold uppercase tracking-wider text-rose-400 mb-1">Stop-Loss %</label>
                  <input type="number" min={1} max={100} value={newSl}
                    onChange={(e) => setNewSl(Math.max(1, Math.min(100, Number(e.target.value))))}
                    className="w-full rounded-lg border border-stone-200/60 px-2 py-1.5 text-xs text-center text-rose-700 outline-none focus:border-rose-400/60" />
                </div>
                <div>
                  <label className="block text-[9px] font-bold uppercase tracking-wider text-emerald-500 mb-1">Take-Profit %</label>
                  <input type="number" min={1} max={100} value={newTp}
                    onChange={(e) => setNewTp(Math.max(1, Math.min(100, Number(e.target.value))))}
                    className="w-full rounded-lg border border-stone-200/60 px-2 py-1.5 text-xs text-center text-emerald-700 outline-none focus:border-emerald-400/60" />
                </div>
              </div>
              <button
                onClick={handleAddAsset}
                disabled={busyFor('add-asset') || !newTokenAddr.startsWith('0x') || newAlloc <= 0}
                className="w-full rounded-xl bg-emerald-600 py-2.5 text-[11px] font-semibold text-white hover:bg-emerald-700 disabled:opacity-40"
              >
                {busyFor('add-asset') ? (
                  <span className="inline-flex items-center gap-2"><Loader2 className="h-3.5 w-3.5 animate-spin" /> Agregando token...</span>
                ) : (
                  'Agregar token al vault (2 firmas: addAsset + SL/TP)'
                )}
              </button>
            </div>
          )}
        </div>

        {/* Vender todo */}
        <div className="mt-6 flex items-center justify-between gap-3 border-t border-stone-100 pt-4">
          <span className="text-[10px] text-[#6B7280]">
            USDT en vault: {parseFloat(usdtBalance).toFixed(4)} · Las ventas convierten todo a USDT
          </span>
          <button
            onClick={() => setConfirmSellAll(true)}
            disabled={!!txKey && txState === 'waiting' || rows.length === 0}
            className="inline-flex items-center gap-1.5 rounded-2xl bg-rose-600 px-4 py-2.5 text-[11px] font-semibold text-white hover:bg-rose-700 disabled:opacity-40"
          >
            {busyFor('sell-all') ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <TrendingDown className="h-3.5 w-3.5" />}
            Vender todo el portafolio
          </button>
        </div>

        {/* Wallet info */}
        <p className="mt-3 text-center text-[10px] text-[#6B7280] font-mono">
          {walletAddress ? `${walletAddress.slice(0, 6)}...${walletAddress.slice(-4)} (owner)` : 'Conecta MetaMask para operar'}
        </p>
        {!walletAddress && (
          <button
            onClick={async () => {
              const provider = (window as any).ethereum;
              if (!provider) { setError('MetaMask no detectado'); return; }
              try {
                const accs: string[] = await provider.request({ method: 'eth_requestAccounts' });
                setWalletAddress(accs?.[0] || null);
              } catch (e: any) {
                setError(e?.message || 'Error conectando');
              }
            }}
            className="mt-2 w-full rounded-2xl bg-[#0C1424] py-3 text-white text-xs font-semibold hover:bg-[#0C1424]/90"
          >
            Conectar MetaMask
          </button>
        )}
      </div>
    </div>
  );
};
