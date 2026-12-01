import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { 
  CreditCard, 
  Search, 
  QrCode, 
  Banknote, 
  RotateCcw, 
  CheckCircle2, 
  AlertCircle, 
  Download, 
  ShieldAlert, 
  DollarSign,
  TrendingUp,
  Receipt,
  FileSpreadsheet
} from 'lucide-react';
import { useRestaurant } from '../../context/RestaurantContext';
import { formatCurrency, formatTime, exportToCSV } from '../../lib/utils';

export const AdminPayments = () => {
  const { transactions, processRefund } = useRestaurant();
  const [searchTerm, setSearchTerm] = useState('');
  const [filterType, setFilterType] = useState('all');
  const [refundModalTxn, setRefundModalTxn] = useState(null);
  const [refundReason, setRefundReason] = useState('Customer guest request');

  const settledTxns = transactions.filter((t) => t.status === 'settled');
  const refundedTxns = transactions.filter((t) => t.status === 'refunded');

  const totalSettled = settledTxns.reduce((acc, t) => acc + t.amount, 0);
  const totalRefunded = refundedTxns.reduce((acc, t) => acc + t.amount, 0);
  const totalFees = settledTxns.reduce((acc, t) => acc + (t.fee || 0), 0);

  const filteredTransactions = transactions.filter((t) => {
    const matchesFilter =
      filterType === 'all' ||
      (filterType === 'upi' && t.method.toLowerCase().includes('upi')) ||
      (filterType === 'card' && (t.method.toLowerCase().includes('card') || t.method.toLowerCase().includes('visa') || t.method.toLowerCase().includes('mastercard') || t.method.toLowerCase().includes('amex'))) ||
      (filterType === 'cash' && t.method.toLowerCase().includes('cash')) ||
      (filterType === 'refunded' && t.status === 'refunded');

    const matchesSearch =
      t.id.toLowerCase().includes(searchTerm.toLowerCase()) ||
      t.orderId.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (t.customer && t.customer.toLowerCase().includes(searchTerm.toLowerCase()));

    return matchesFilter && matchesSearch;
  });

  const handleConfirmRefund = (e) => {
    e.preventDefault();
    if (!refundModalTxn) return;
    processRefund(refundModalTxn.id, refundReason);
    setRefundModalTxn(null);
  };

  const handleExportCSV = () => {
    exportToCSV(transactions, `aura_transactions_${new Date().toISOString().split('T')[0]}.csv`);
  };

  return (
    <div className="space-y-6">
      {/* Top Banner & Notice */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-extrabold text-brand-textPrimary">
            Payment Management & Transactions
          </h2>
          <p className="text-xs sm:text-sm text-brand-textSecondary mt-0.5">
            Audit settled tenders, UPI instant QR transactions, cash drawers, and manage refunds.
          </p>
        </div>

        <div className="flex items-center space-x-3">
          <button
            onClick={handleExportCSV}
            className="flex items-center space-x-2 px-4 py-2.5 rounded-2xl bg-white border border-lavender-200 text-burgundy-950 text-xs sm:text-sm font-bold shadow-sm hover:bg-lavender-50 transition-all"
          >
            <Download className="w-4 h-4 text-burgundy-800" />
            <span>Export CSV</span>
          </button>
        </div>
      </div>

      {/* Demo Gateway Status Banner */}
      <div className="p-4 rounded-3xl bg-amber-50 border border-amber-200 text-amber-900 flex flex-col md:flex-row md:items-center justify-between gap-3 text-xs">
        <div className="flex items-center space-x-3">
          <ShieldAlert className="w-5 h-5 text-amber-700 shrink-0" />
          <div>
            <span className="font-bold">Sandbox / Demonstration Gateway Mode Active</span>
            <p className="text-amber-800/80 mt-0.5">
              Card & UPI payments are simulated with high-fidelity validation. No live funds are charged without merchant gateway API keys.
            </p>
          </div>
        </div>
        <span className="px-3 py-1 rounded-full bg-white font-bold text-amber-800 border border-amber-300 shrink-0 self-start md:self-center">
          Testnet Environment
        </span>
      </div>

      {/* KPI Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        <div className="bg-white rounded-3xl p-5 border border-lavender-200 shadow-sm">
          <span className="text-xs font-semibold text-brand-textSecondary">Total Settled Volume</span>
          <p className="text-2xl font-black text-burgundy-950 mt-2">{formatCurrency(totalSettled)}</p>
          <span className="text-[11px] text-emerald-700 font-medium">100% captured</span>
        </div>

        <div className="bg-white rounded-3xl p-5 border border-lavender-200 shadow-sm">
          <span className="text-xs font-semibold text-brand-textSecondary">Refunds Processed</span>
          <p className="text-2xl font-black text-rose-700 mt-2">{formatCurrency(totalRefunded)}</p>
          <span className="text-[11px] text-rose-600 font-medium">{refundedTxns.length} transactions</span>
        </div>

        <div className="bg-white rounded-3xl p-5 border border-lavender-200 shadow-sm">
          <span className="text-xs font-semibold text-brand-textSecondary">Estimated Gateway Fees</span>
          <p className="text-2xl font-black text-brand-textPrimary mt-2">{formatCurrency(totalFees)}</p>
          <span className="text-[11px] text-brand-textSecondary">Avg 2.9% on cards</span>
        </div>

        <div className="bg-white rounded-3xl p-5 border border-lavender-200 shadow-sm">
          <span className="text-xs font-semibold text-brand-textSecondary">Total Transactions</span>
          <p className="text-2xl font-black text-magenta-700 mt-2">{transactions.length}</p>
          <span className="text-[11px] text-brand-textSecondary">All channels</span>
        </div>
      </div>

      {/* Controls: Search & Tabs */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center space-x-2 overflow-x-auto pb-1 scrollbar-none">
          {[
            { id: 'all', label: 'All Transactions' },
            { id: 'upi', label: 'UPI / QR' },
            { id: 'card', label: 'Demo Cards' },
            { id: 'cash', label: 'Cash Drawer' },
            { id: 'refunded', label: 'Refunded' },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setFilterType(tab.id)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold shrink-0 transition-all ${
                filterType === tab.id
                  ? 'bg-burgundy-800 text-white shadow-sm'
                  : 'bg-white text-brand-textSecondary hover:bg-lavender-100 border border-lavender-200'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="relative">
          <Search className="w-4 h-4 text-brand-textSecondary absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search txn ID, order or patron..."
            className="pl-9 pr-4 py-2 bg-white border border-lavender-200 rounded-2xl text-xs sm:text-sm text-brand-textPrimary placeholder-brand-textSecondary/70 focus:outline-none focus:ring-2 focus:ring-magenta-500/30 w-full sm:w-64 shadow-sm"
          />
        </div>
      </div>

      {/* Transactions Table */}
      <div className="bg-white rounded-3xl border border-lavender-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs sm:text-sm">
            <thead className="bg-lavender-50 border-b border-lavender-200 text-brand-textSecondary font-bold text-[11px] uppercase tracking-wider">
              <tr>
                <th className="py-3.5 px-4 sm:px-6">Transaction ID</th>
                <th className="py-3.5 px-4">Order Ref</th>
                <th className="py-3.5 px-4">Customer</th>
                <th className="py-3.5 px-4">Tender Method</th>
                <th className="py-3.5 px-4">Amount</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-4 sm:px-6 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-lavender-100">
              {filteredTransactions.map((txn) => {
                const isRefunded = txn.status === 'refunded';

                return (
                  <tr key={txn.id} className="hover:bg-lavender-50/50 transition-colors">
                    <td className="py-3.5 px-4 sm:px-6 font-bold text-burgundy-950">
                      {txn.id}
                      <span className="block text-[10px] text-brand-textSecondary font-normal">
                        {formatTime(txn.timestamp)}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 font-semibold text-brand-textPrimary">
                      {txn.orderId}
                    </td>
                    <td className="py-3.5 px-4 text-brand-textPrimary font-medium">
                      {txn.customer || 'Guest Diner'}
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="flex items-center space-x-2">
                        {txn.method.toLowerCase().includes('upi') ? (
                          <QrCode className="w-4 h-4 text-magenta-600" />
                        ) : txn.method.toLowerCase().includes('cash') ? (
                          <Banknote className="w-4 h-4 text-emerald-600" />
                        ) : (
                          <CreditCard className="w-4 h-4 text-burgundy-700" />
                        )}
                        <span className="text-brand-textSecondary font-medium">{txn.method}</span>
                      </div>
                    </td>
                    <td className="py-3.5 px-4 font-black text-brand-textPrimary">
                      {formatCurrency(txn.amount)}
                    </td>
                    <td className="py-3.5 px-4">
                      <span
                        className={`inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                          isRefunded
                            ? 'bg-rose-50 text-rose-700 border border-rose-200'
                            : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                        }`}
                      >
                        {isRefunded ? (
                          <AlertCircle className="w-3 h-3" />
                        ) : (
                          <CheckCircle2 className="w-3 h-3" />
                        )}
                        <span>{txn.status}</span>
                      </span>
                    </td>
                    <td className="py-3.5 px-4 sm:px-6 text-right">
                      {!isRefunded ? (
                        <button
                          onClick={() => setRefundModalTxn(txn)}
                          className="px-3 py-1 rounded-xl bg-rose-50 text-rose-700 hover:bg-rose-100 text-xs font-semibold border border-rose-200 transition-colors"
                        >
                          Refund
                        </button>
                      ) : (
                        <span className="text-[11px] text-brand-textSecondary italic">
                          {txn.refundReason || 'Refunded'}
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Refund Confirmation Modal */}
      {refundModalTxn && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-burgundy-950/40 backdrop-blur-sm">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white rounded-3xl shadow-2xl border border-lavender-200 w-full max-w-md p-6 space-y-4"
          >
            <div className="flex items-center space-x-3 text-rose-700">
              <div className="p-2.5 bg-rose-50 rounded-2xl border border-rose-200">
                <RotateCcw className="w-6 h-6" />
              </div>
              <div>
                <h3 className="font-extrabold text-base text-brand-textPrimary">Issue Customer Refund</h3>
                <p className="text-xs text-brand-textSecondary">Transaction {refundModalTxn.id}</p>
              </div>
            </div>

            <div className="p-4 bg-lavender-50 rounded-2xl text-xs space-y-1">
              <div className="flex justify-between">
                <span>Diner:</span>
                <strong>{refundModalTxn.customer}</strong>
              </div>
              <div className="flex justify-between">
                <span>Order Ref:</span>
                <strong>{refundModalTxn.orderId}</strong>
              </div>
              <div className="flex justify-between">
                <span>Refund Amount:</span>
                <strong className="text-rose-700 text-sm font-black">{formatCurrency(refundModalTxn.amount)}</strong>
              </div>
            </div>

            <form onSubmit={handleConfirmRefund} className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-brand-textPrimary mb-1">
                  Reason for Refund
                </label>
                <input
                  type="text"
                  value={refundReason}
                  onChange={(e) => setRefundReason(e.target.value)}
                  placeholder="e.g. Diner cancellation, meal dissatisfaction..."
                  className="w-full px-3.5 py-2 bg-lavender-50 border border-lavender-200 rounded-xl text-xs focus:outline-none"
                  required
                />
              </div>

              <div className="flex justify-end space-x-2 pt-2">
                <button
                  type="button"
                  onClick={() => setRefundModalTxn(null)}
                  className="px-4 py-2 text-xs font-semibold rounded-xl text-brand-textSecondary hover:bg-lavender-100"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-bold rounded-xl bg-rose-600 text-white hover:bg-rose-700 shadow-sm"
                >
                  Confirm & Reverse Funds
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </div>
  );
};
