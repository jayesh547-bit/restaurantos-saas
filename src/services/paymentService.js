import { INITIAL_TRANSACTIONS } from '../data/mockData';
import { storageClient, STORAGE_KEYS } from './storageClient';
import { supabase, isSupabaseConfigured } from '../lib/supabase';

const mapDbPayment = (row) => ({
  id: row.payment_code,
  dbId: row.id,
  restaurantId: row.restaurant_id,
  orderId: row.orders?.order_code || row.order_id,
  customer: row.customer_name,
  amount: Number(row.amount),
  method: row.method,
  channel: row.channel,
  status: row.status === 'paid' ? 'settled' : row.status,
  timestamp: row.created_at,
  fee: Number(row.fee || 0),
  refundReason: row.refund_reason || null,
});

export const paymentService = {
  getAll: () => storageClient.read(STORAGE_KEYS.TRANSACTIONS, INITIAL_TRANSACTIONS),

  fetchRemotePayments: async (restaurantId) => {
    if (!isSupabaseConfigured || !supabase || !restaurantId) return null;
    const { data, error } = await supabase
      .from('payments')
      .select('*, orders(order_code)')
      .eq('restaurant_id', restaurantId)
      .order('created_at', { ascending: false });

    if (error) throw new Error(error.message || 'Failed loading payments ledger.');
    return (data || []).map(mapDbPayment);
  },

  processRemoteRefund: async (restaurantId, payment, reason) => {
    if (!isSupabaseConfigured || !supabase || !restaurantId || !payment?.dbId) return null;
    const { data, error } = await supabase
      .from('payments')
      .update({
        status: 'refunded',
        refund_reason: reason || 'Customer dispute resolved',
      })
      .eq('id', payment.dbId)
      .eq('restaurant_id', restaurantId)
      .select('*, orders(order_code)')
      .single();

    if (error) throw new Error(error.message || 'Failed processing refund in database.');
    return mapDbPayment(data);
  },

  recordForOrder: (currentTransactions, order) => {
    const newTransaction = {
      id: `TXN-${Math.floor(1000 + Math.random() * 9000)}`,
      orderId: order.id,
      customer: order.customerName,
      amount: order.total,
      method:
        order.paymentMethod === 'upi'
          ? 'UPI (GPay / PhonePe / QR)'
          : order.paymentMethod === 'card'
          ? 'Demo Credit Card (Chip/Tap)'
          : 'Cash at Counter',
      channel: order.type === 'dine-in' ? 'Table Mobile Order' : 'Takeaway Web Order',
      status: 'settled',
      timestamp: order.createdAt,
      fee: order.paymentMethod === 'card' ? parseFloat((order.total * 0.029).toFixed(2)) : 0,
    };
    const updated = [newTransaction, ...currentTransactions];
    storageClient.write(STORAGE_KEYS.TRANSACTIONS, updated);
    return { newTransaction, transactions: updated };
  },

  processRefund: (currentTransactions, transactionId, reason) => {
    const updated = currentTransactions.map((t) =>
      t.id === transactionId
        ? { ...t, status: 'refunded', refundReason: reason || 'Customer dispute resolved' }
        : t
    );
    storageClient.write(STORAGE_KEYS.TRANSACTIONS, updated);
    return updated;
  },

  reset: () => {
    storageClient.write(STORAGE_KEYS.TRANSACTIONS, INITIAL_TRANSACTIONS);
    return INITIAL_TRANSACTIONS;
  },
};
