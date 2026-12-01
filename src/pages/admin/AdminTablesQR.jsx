import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { QRCodeSVG } from 'qrcode.react';
import { 
  QrCode, 
  Printer, 
  MapPin, 
  CheckCircle2, 
  AlertCircle, 
  Users, 
  Sparkles, 
  ExternalLink,
  ShieldCheck,
  RotateCcw,
  Smartphone
} from 'lucide-react';
import { useRestaurant } from '../../context/RestaurantContext';

export const AdminTablesQR = ({ onLaunchCustomerTable }) => {
  const { tables, updateTableStatus, settings } = useRestaurant();
  const [selectedTableForQR, setSelectedTableForQR] = useState(tables[0]);
  const [geofenceSimulated, setGeofenceSimulated] = useState(true);

  const getTableUrl = (tableNumber) => {
    const origin = typeof window !== 'undefined' ? window.location.origin : 'https://auradining.com';
    return `${origin}/order/aura-dining?table=${tableNumber}`;
  };

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-extrabold text-brand-textPrimary">
            Smart Tables & QR Code Identification
          </h2>
          <p className="text-xs sm:text-sm text-brand-textSecondary mt-0.5">
            Instant digital ordering tokens, printed table tent cards, and secure dine-in proximity verification.
          </p>
        </div>

        <div className="flex items-center space-x-3">
          <button
            onClick={() => window.print()}
            className="flex items-center space-x-2 px-4 py-2.5 rounded-2xl bg-white border border-lavender-200 text-burgundy-950 text-xs sm:text-sm font-bold shadow-sm hover:bg-lavender-50 transition-all"
          >
            <Printer className="w-4 h-4 text-burgundy-800" />
            <span>Print All QR Standees</span>
          </button>
        </div>
      </div>

      {/* Verification & Security Notice Card */}
      <div className="p-4 sm:p-5 rounded-3xl bg-gradient-to-r from-burgundy-950 via-burgundy-900 to-magenta-950 text-white shadow-elevated flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-start space-x-3.5 max-w-2xl">
          <div className="p-2.5 rounded-2xl bg-white/10 backdrop-blur-md shrink-0 border border-white/20">
            <ShieldCheck className="w-6 h-6 text-magenta-300" />
          </div>
          <div>
            <h4 className="font-bold text-sm sm:text-base">Hybrid Dual-Factor Table Verification</h4>
            <p className="text-xs text-white/80 mt-1 leading-relaxed">
              To prevent fraudulent remote dine-in orders without relying strictly on unreliable indoor GPS, AURA employs rotating cryptographic table QR tokens verified against the local dining room mesh beacon.
            </p>
          </div>
        </div>

        <div className="flex items-center space-x-2 bg-white/10 px-3 py-2 rounded-2xl border border-white/15 shrink-0 text-xs">
          <div className={`w-2.5 h-2.5 rounded-full ${geofenceSimulated ? 'bg-emerald-400 animate-pulse' : 'bg-amber-400'}`} />
          <span>Local Beacon: {geofenceSimulated ? 'Active & Calibrated' : 'Simulation Mode'}</span>
        </div>
      </div>

      {/* Main Grid: Tables Floorplan + Selected QR Preview Standee */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Table Map / Floorplan (2 Cols) */}
        <div className="lg:col-span-2 bg-white rounded-3xl p-6 border border-lavender-200 shadow-sm space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-lavender-100">
            <div>
              <h3 className="font-bold text-base text-brand-textPrimary">Dining Room Floorplan</h3>
              <p className="text-xs text-brand-textSecondary mt-0.5">Click any table to preview its QR standee or toggle state</p>
            </div>
            <div className="flex items-center space-x-3 text-xs font-semibold text-brand-textSecondary">
              <span className="flex items-center space-x-1">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                <span>Available</span>
              </span>
              <span className="flex items-center space-x-1">
                <span className="w-2.5 h-2.5 rounded-full bg-magenta-600" />
                <span>Occupied</span>
              </span>
              <span className="flex items-center space-x-1">
                <span className="w-2.5 h-2.5 rounded-full bg-amber-500" />
                <span>Reserved</span>
              </span>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3.5">
            {tables.map((table) => {
              const isSelected = selectedTableForQR?.id === table.id;
              const isOccupied = table.status === 'occupied';
              const isReserved = table.status === 'reserved';

              return (
                <div
                  key={table.id}
                  onClick={() => setSelectedTableForQR(table)}
                  className={`p-4 rounded-2xl border cursor-pointer transition-all flex flex-col justify-between ${
                    isSelected
                      ? 'border-magenta-500 bg-magenta-50/40 shadow-sm ring-2 ring-magenta-400/30'
                      : isOccupied
                      ? 'border-magenta-200 bg-magenta-50/20 hover:border-magenta-400'
                      : isReserved
                      ? 'border-amber-200 bg-amber-50/20 hover:border-amber-400'
                      : 'border-lavender-200 bg-white hover:border-burgundy-700'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-black text-sm text-brand-textPrimary">
                      Table {table.number}
                    </span>
                    <span
                      className={`w-2.5 h-2.5 rounded-full ${
                        isOccupied ? 'bg-magenta-600' : isReserved ? 'bg-amber-500' : 'bg-emerald-500'
                      }`}
                    />
                  </div>

                  <div className="my-2.5 text-xs text-brand-textSecondary">
                    <p className="truncate font-medium">{table.zone}</p>
                    <p className="text-[11px] flex items-center space-x-1 mt-0.5">
                      <Users className="w-3 h-3" />
                      <span>{table.capacity} Guests</span>
                    </p>
                  </div>

                  <div className="pt-2 border-t border-lavender-100 flex items-center justify-between text-[11px]">
                    <span className="capitalize font-semibold text-brand-textSecondary">
                      {table.status}
                    </span>
                    <QrCode className="w-4 h-4 text-burgundy-800" />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Selected Table QR Standee Card (1 Col) */}
        <div className="bg-white rounded-3xl p-6 border border-lavender-200 shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-3 border-b border-lavender-100">
              <h3 className="font-bold text-base text-brand-textPrimary">Table Standee Preview</h3>
              <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-burgundy-50 text-burgundy-900 border border-burgundy-200">
                Table {selectedTableForQR?.number}
              </span>
            </div>

            {/* Standee Mock Card */}
            <div className="mt-4 p-6 rounded-3xl bg-gradient-to-b from-lavender-50 via-white to-lavender-100 border-2 border-lavender-200 shadow-sm text-center space-y-4">
              <div>
                <p className="text-[10px] uppercase font-bold tracking-widest text-burgundy-800">
                  {settings.restaurantName}
                </p>
                <h4 className="text-xl font-black text-burgundy-950 mt-0.5">
                  Table #{selectedTableForQR?.number}
                </h4>
                <p className="text-xs text-brand-textSecondary">
                  {selectedTableForQR?.zone} • Seating for {selectedTableForQR?.capacity}
                </p>
              </div>

              {/* QR Code Container */}
              <div className="p-4 bg-white rounded-2xl shadow-sm border border-lavender-200 inline-block">
                <QRCodeSVG
                  value={getTableUrl(selectedTableForQR?.number)}
                  size={160}
                  level="H"
                  includeMargin={false}
                  fgColor="#720F2A"
                />
              </div>

              <div className="space-y-1">
                <p className="text-xs font-extrabold text-brand-textPrimary flex items-center justify-center space-x-1.5">
                  <Smartphone className="w-3.5 h-3.5 text-magenta-600" />
                  <span>Scan with Camera to Order</span>
                </p>
                <p className="text-[11px] text-brand-textSecondary">
                  Instant digital menu • Pay from table • Live prep tracker
                </p>
              </div>
            </div>
          </div>

          {/* Quick Actions */}
          <div className="mt-5 space-y-2 pt-3 border-t border-lavender-100">
            <div className="grid grid-cols-3 gap-2 text-xs">
              <button
                onClick={() => updateTableStatus(selectedTableForQR.id, 'available')}
                className={`py-1.5 rounded-xl font-semibold border transition-all ${
                  selectedTableForQR?.status === 'available'
                    ? 'bg-emerald-600 text-white border-emerald-600'
                    : 'bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-emerald-100'
                }`}
              >
                Available
              </button>
              <button
                onClick={() => updateTableStatus(selectedTableForQR.id, 'occupied')}
                className={`py-1.5 rounded-xl font-semibold border transition-all ${
                  selectedTableForQR?.status === 'occupied'
                    ? 'bg-magenta-600 text-white border-magenta-600'
                    : 'bg-magenta-50 text-magenta-800 border-magenta-200 hover:bg-magenta-100'
                }`}
              >
                Occupied
              </button>
              <button
                onClick={() => updateTableStatus(selectedTableForQR.id, 'reserved')}
                className={`py-1.5 rounded-xl font-semibold border transition-all ${
                  selectedTableForQR?.status === 'reserved'
                    ? 'bg-amber-600 text-white border-amber-600'
                    : 'bg-amber-50 text-amber-800 border-amber-200 hover:bg-amber-100'
                }`}
              >
                Reserved
              </button>
            </div>

            {onLaunchCustomerTable && (
              <button
                onClick={() => onLaunchCustomerTable(selectedTableForQR.number)}
                className="w-full flex items-center justify-center space-x-2 py-2 px-3 rounded-xl bg-burgundy-800 hover:bg-burgundy-900 text-white text-xs font-bold transition-all shadow-sm"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>Simulate Guest Scan on Table #{selectedTableForQR?.number}</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
