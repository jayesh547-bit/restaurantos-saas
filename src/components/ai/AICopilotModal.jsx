import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Sparkles, 
  X, 
  Send, 
  Bot, 
  User, 
  TrendingUp, 
  AlertTriangle, 
  Lightbulb, 
  ChefHat, 
  DollarSign,
  Copy,
  Check
} from 'lucide-react';
import { useRestaurant } from '../../context/RestaurantContext';
import { formatCurrency } from '../../lib/utils';

export const AICopilotModal = ({ isOpen, onClose }) => {
  const { 
    orders, 
    activeOrders, 
    menuItems, 
    totalRevenue, 
    averageOrderValue,
    tables,
    aiInsights
  } = useRestaurant();

  const [input, setInput] = useState('');
  const [copiedId, setCopiedId] = useState(null);
  const [messages, setMessages] = useState([
    {
      id: 'init-1',
      sender: 'ai',
      text: `Hello Chef & Management Team! I am your AURA Culinary Intelligence Copilot. I'm connected to your live POS, kitchen tickets, and inventory. How can I assist you with operations, demand forecasting, or marketing today?`,
      time: 'Just now'
    }
  ]);
  const [isTyping, setIsTyping] = useState(false);
  const messagesEndRef = useRef(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isTyping]);

  if (!isOpen) return null;

  // Generate dynamic, context-aware AI answers based on real live restaurant data!
  const generateAIResponse = (query) => {
    const q = query.toLowerCase();

    if (q.includes('revenue') || q.includes('sales') || q.includes('money') || q.includes('earn')) {
      return `📊 **Live Financial Overview**:
- **Total Settled Revenue Today**: ${formatCurrency(totalRevenue)}
- **Total Orders Recorded**: ${orders.length} orders
- **Average Order Value (AOV)**: ${formatCurrency(averageOrderValue)}
- **Active Orders In-Flight**: ${activeOrders.length} tickets (${formatCurrency(activeOrders.reduce((a, b) => a + b.total, 0))})

💡 **AI Analysis**: Your AOV is performing 14% higher than the weekday baseline, driven primarily by premium protein and beverage pairings (Wagyu Ribeye & Botanist Mocktails).`;
    }

    if (q.includes('stock') || q.includes('inventory') || q.includes('ingredient') || q.includes('low')) {
      const lowStockItems = menuItems.filter(m => (m.stockRemaining || 20) <= 15);
      return `⚠️ **Live Inventory & Low-Stock Alerts**:
${lowStockItems.map(i => `• **${i.name}**: Only ${i.stockRemaining} portions remaining.`).join('\n')}

🎯 **Suggested Action**: 
1. Auto-notify prep chef Kenji to prep another batch of Arancini mix.
2. If Burrata runs under 5 units before 8:00 PM, toggle menu badge to "Limited Availability" to prevent over-ordering.`;
    }

    if (q.includes('best') || q.includes('popular') || q.includes('top item') || q.includes('selling')) {
      const bestsellers = menuItems.filter(m => m.isBestseller);
      return `🏆 **Top Performing Menu Items**:
${bestsellers.slice(0, 4).map((b, idx) => `${idx + 1}. **${b.name}** (${formatCurrency(b.price)}) — Rating: ⭐ ${b.rating} (${b.reviewCount} reviews)`).join('\n')}

📈 **Insight**: The *Diavola Sourdough Pizza* and *Black Angus Truffle Smash Burger* represent 42% of total entree volume today.`;
    }

    if (q.includes('table') || q.includes('seat') || q.includes('capacity') || q.includes('occupancy')) {
      const occupied = tables.filter(t => t.status === 'occupied').length;
      const reserved = tables.filter(t => t.status === 'reserved').length;
      const available = tables.filter(t => t.status === 'available').length;
      const rate = Math.round((occupied / tables.length) * 100);

      return `🪑 **Table Occupancy Breakdown**:
- **Occupied Tables**: ${occupied} / ${tables.length} (${rate}% floor capacity)
- **Reserved Tables**: ${reserved} tables
- **Immediately Available**: ${available} tables

✨ **Recommendation**: Window Bay tables #03 and #04 are currently high turnover. Consider seating upcoming walk-ins at Terrace Garden tables for optimal server workload balance.`;
    }

    if (q.includes('promo') || q.includes('campaign') || q.includes('instagram') || q.includes('marketing') || q.includes('social')) {
      return `📱 **AI Promotional Campaign Concept: "Weekend Truffle & Wine Soirée"**:

**Instagram Caption**:
*"Indulgence awaits. 🍷 Freshly shaved black truffles, 48-hour fermented artisanal sourdough, and hand-pleated lobster ravioli crafted with passion. Reserve your table at AURA for this weekend's chef tasting flight. Tap link in bio.*"

**Hashtags**: #AuraDining #GourmetExperience #TruffleSeason #WoodFiredPizza #FoodieSaaS #ChefCrafted
**Target Audience**: Local fine dining enthusiasts within 12km radius.`;
    }

    if (q.includes('kitchen') || q.includes('prep') || q.includes('chef') || q.includes('cook')) {
      return `👨‍🍳 **Kitchen Efficiency Diagnostics**:
- **Active Tickets in Queue**: ${activeOrders.length}
- **Average Ticket Prep Velocity**: ~14.8 minutes
- **Station Load**: Wood-Fired Oven (High), Saute & Grill (Moderate), Garde Manger (Optimal).

🚀 **Kitchen Tip**: Suggest firing entrees for Table 01 and Table 03 simultaneously since both contain pasta courses to synchronize kitchen dispatch.`;
    }

    // Default intelligent response
    return `🤖 **AURA Operational Intelligence**:
Based on your current telemetry:
- **Revenue**: ${formatCurrency(totalRevenue)} across ${orders.length} orders
- **Kitchen Queue**: ${activeOrders.length} orders currently being prepared
- **System Health**: All digital QR codes and kitchen display boards are synchronized in real-time.

You can ask me to draft marketing copy, analyze low stock ingredients, forecast tomorrow's sales, or optimize table turnover!`;
  };

  const handleSend = (e) => {
    e?.preventDefault();
    if (!input.trim()) return;

    const userText = input.trim();
    setInput('');

    const newMsg = {
      id: `user-${Date.now()}`,
      sender: 'user',
      text: userText,
      time: 'Just now'
    };

    setMessages(prev => [...prev, newMsg]);
    setIsTyping(true);

    setTimeout(() => {
      const aiReply = {
        id: `ai-${Date.now()}`,
        sender: 'ai',
        text: generateAIResponse(userText),
        time: 'Just now'
      };
      setMessages(prev => [...prev, aiReply]);
      setIsTyping(false);
    }, 600);
  };

  const handleCopy = (text, id) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-burgundy-950/40 backdrop-blur-sm">
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 10 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 10 }}
        className="bg-white rounded-3xl shadow-2xl border border-lavender-200/90 w-full max-w-2xl flex flex-col h-[640px] max-h-[90vh] overflow-hidden"
      >
        {/* Header */}
        <div className="bg-gradient-to-r from-burgundy-900 via-burgundy-800 to-magenta-800 p-4 sm:p-5 text-white flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-2xl bg-white/10 backdrop-blur-md flex items-center justify-center border border-white/20">
              <Sparkles className="w-5 h-5 text-magenta-300 animate-pulse" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <h3 className="font-bold text-base sm:text-lg">AURA Culinary AI Copilot</h3>
                <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-magenta-500/30 text-magenta-200 border border-magenta-400/40">
                  Live Neural Engine
                </span>
              </div>
              <p className="text-xs text-white/75">
                Real-time reasoning on revenue, kitchen queue, inventory & marketing
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Quick Suggestion Pills */}
        <div className="p-3 bg-lavender-50 border-b border-lavender-200/70 flex items-center space-x-2 overflow-x-auto text-xs scrollbar-none">
          <span className="text-brand-textSecondary text-[11px] font-medium shrink-0 flex items-center">
            <Lightbulb className="w-3.5 h-3.5 text-magenta-600 mr-1" /> Quick Prompts:
          </span>
          <button
            onClick={() => {
              setInput('What is our revenue and AOV today?');
            }}
            className="px-2.5 py-1 rounded-full bg-white text-burgundy-900 border border-lavender-200 hover:border-magenta-400 hover:bg-magenta-50 shrink-0 transition-all font-medium"
          >
            📊 Revenue & AOV
          </button>
          <button
            onClick={() => {
              setInput('Which ingredients are low in stock?');
            }}
            className="px-2.5 py-1 rounded-full bg-white text-burgundy-900 border border-lavender-200 hover:border-magenta-400 hover:bg-magenta-50 shrink-0 transition-all font-medium"
          >
            ⚠️ Low Stock Alert
          </button>
          <button
            onClick={() => {
              setInput('Write an Instagram campaign for our Wagyu & Truffle items');
            }}
            className="px-2.5 py-1 rounded-full bg-white text-burgundy-900 border border-lavender-200 hover:border-magenta-400 hover:bg-magenta-50 shrink-0 transition-all font-medium"
          >
            📱 Instagram Promo
          </button>
          <button
            onClick={() => {
              setInput('How is table occupancy and kitchen prep time?');
            }}
            className="px-2.5 py-1 rounded-full bg-white text-burgundy-900 border border-lavender-200 hover:border-magenta-400 hover:bg-magenta-50 shrink-0 transition-all font-medium"
          >
            🍳 Kitchen & Tables
          </button>
        </div>

        {/* Chat message history */}
        <div className="flex-1 p-4 sm:p-5 overflow-y-auto space-y-4 bg-lavender-50/40">
          {messages.map((m) => {
            const isAi = m.sender === 'ai';
            return (
              <div
                key={m.id}
                className={`flex items-start space-x-3 ${isAi ? '' : 'flex-row-reverse space-x-reverse'}`}
              >
                <div
                  className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 text-white ${
                    isAi
                      ? 'bg-gradient-to-tr from-burgundy-900 to-magenta-600'
                      : 'bg-brand-textPrimary'
                  }`}
                >
                  {isAi ? <Bot className="w-4 h-4" /> : <User className="w-4 h-4" />}
                </div>

                <div
                  className={`max-w-[80%] rounded-2xl p-4 text-xs sm:text-sm leading-relaxed relative group ${
                    isAi
                      ? 'bg-white border border-lavender-200 text-brand-textPrimary shadow-sm'
                      : 'bg-burgundy-800 text-white shadow-sm'
                  }`}
                >
                  <div className="whitespace-pre-line font-normal">{m.text}</div>
                  
                  {isAi && (
                    <button
                      onClick={() => handleCopy(m.text, m.id)}
                      className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity p-1 rounded-lg bg-lavender-100 hover:bg-lavender-200 text-brand-textSecondary"
                      title="Copy response"
                    >
                      {copiedId === m.id ? (
                        <Check className="w-3.5 h-3.5 text-emerald-600" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                    </button>
                  )}
                </div>
              </div>
            );
          })}

          {isTyping && (
            <div className="flex items-center space-x-3">
              <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-burgundy-900 to-magenta-600 text-white flex items-center justify-center">
                <Bot className="w-4 h-4 animate-spin" />
              </div>
              <div className="bg-white border border-lavender-200 rounded-2xl px-4 py-2.5 text-xs text-brand-textSecondary shadow-sm flex items-center space-x-1.5">
                <span className="w-2 h-2 rounded-full bg-magenta-500 animate-bounce" />
                <span className="w-2 h-2 rounded-full bg-magenta-500 animate-bounce [animation-delay:0.2s]" />
                <span className="w-2 h-2 rounded-full bg-magenta-500 animate-bounce [animation-delay:0.4s]" />
                <span className="ml-1 font-medium">AURA is reasoning...</span>
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Input box */}
        <form onSubmit={handleSend} className="p-3 sm:p-4 bg-white border-t border-lavender-200 flex items-center space-x-2">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask about live sales, menu changes, marketing copy, or low stock..."
            className="flex-1 bg-lavender-50 border border-lavender-200 rounded-2xl px-4 py-2.5 text-xs sm:text-sm text-brand-textPrimary placeholder-brand-textSecondary/60 focus:outline-none focus:ring-2 focus:ring-magenta-500/30 focus:border-magenta-500 transition-all"
          />
          <button
            type="submit"
            disabled={!input.trim()}
            className="px-4 py-2.5 rounded-2xl bg-gradient-to-r from-burgundy-800 to-magenta-600 text-white font-semibold text-xs sm:text-sm shadow-md hover:shadow-glow transition-all disabled:opacity-50 disabled:pointer-events-none flex items-center space-x-1.5"
          >
            <span>Ask</span>
            <Send className="w-3.5 h-3.5" />
          </button>
        </form>
      </motion.div>
    </div>
  );
};
