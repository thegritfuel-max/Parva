/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { 
  X, Star, ShieldCheck, MapPin, Sparkles, Clock, Calendar, Check,
  CheckCircle2, ArrowRight, User, ThumbsUp, CalendarIcon, Heart,
  ChevronLeft, ChevronRight, Instagram, Phone, MessageCircle, Lock, Play, Video
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Vendor, VendorServiceItem } from '../types';
import MiniMapView from './MiniMapView';

function getEmbedUrl(url: string) {
  if (!url) return '';
  if (url.includes('youtube.com/shorts/') || url.includes('youtu.be/')) {
    const id = url.split('/shorts/')[1] || url.split('.be/')[1];
    if (id) {
      const cleanId = id.split('?')[0].split('&')[0];
      return `https://www.youtube.com/embed/${cleanId}`;
    }
  }
  if (url.includes('youtube.com/watch')) {
    const parts = url.split('v=');
    if (parts[1]) {
      const cleanId = parts[1].split('&')[0];
      return `https://www.youtube.com/embed/${cleanId}`;
    }
  }
  if (url.includes('instagram.com/reel/') || url.includes('instagram.com/p/')) {
    const id = url.split('/reel/')[1]?.split('/')[0] || url.split('/p/')[1]?.split('/')[0];
    if (id) {
      return `https://www.instagram.com/p/${id}/embed`;
    }
  }
  return url;
}

interface VendorDetailSheetProps {
  vendor: Vendor;
  isOpen: boolean;
  onClose: () => void;
  bundledServices: VendorServiceItem[];
  onAddServiceToBundle: (service: VendorServiceItem) => void;
  onRemoveServiceFromBundle: (serviceName: string) => void;
  isWishlisted: boolean;
  onToggleWishlist: () => void;
  onShowNotification?: (msg: string) => void;
  currentUser: { name: string; phone: string; email: string; city: string } | null;
  onTriggerLogin: (onSuccess: () => void) => void;
  onAddLead: (leadData: { name: string; phone: string; email: string; city: string; budget: number }) => void;
  planningGuestSize: number;
  isAdmin?: boolean;
  onUpdateVendor?: (updatedVendor: Vendor) => void;
}

export default function VendorDetailSheet({
  vendor,
  isOpen,
  onClose,
  bundledServices,
  onAddServiceToBundle,
  onRemoveServiceFromBundle,
  isWishlisted,
  onToggleWishlist,
  onShowNotification,
  currentUser,
  onTriggerLogin,
  onAddLead,
  planningGuestSize,
  isAdmin = false,
  onUpdateVendor
}: VendorDetailSheetProps) {
  const [activeTab, setActiveTab] = useState<'services' | 'showcase' | 'about' | 'reviews'>('services');
  const [selectedDate, setSelectedDate] = useState<string>('');
  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [isGalleryOpen, setIsGalleryOpen] = useState(false);

  // In-place editing states for Admins
  const [isEditingTagline, setIsEditingTagline] = useState(false);
  const [editedTagline, setEditedTagline] = useState(vendor.tagline);

  const [isEditingDescription, setIsEditingDescription] = useState(false);
  const [editedDescription, setEditedDescription] = useState(vendor.description);

  const [isEditingFeatures, setIsEditingFeatures] = useState(false);
  const [editedFeatures, setEditedFeatures] = useState(vendor.features ? vendor.features.join(', ') : '');

  const [isEditingBasePrice, setIsEditingBasePrice] = useState(false);
  const [editedBasePrice, setEditedBasePrice] = useState(String(vendor.basePrice));

  const [editingServiceIndex, setEditingServiceIndex] = useState<number | null>(null);
  const [editedServiceName, setEditedServiceName] = useState('');
  const [editedServicePrice, setEditedServicePrice] = useState('');

  useEffect(() => {
    setEditedTagline(vendor.tagline || '');
    setEditedDescription(vendor.description || '');
    setEditedFeatures(vendor.features ? vendor.features.join(', ') : '');
    setEditedBasePrice(String(vendor.basePrice));
    setIsEditingTagline(false);
    setIsEditingDescription(false);
    setIsEditingFeatures(false);
    setIsEditingBasePrice(false);
    setEditingServiceIndex(null);
  }, [vendor]);

  const handleSaveTagline = () => {
    setIsEditingTagline(false);
    onUpdateVendor?.({ ...vendor, tagline: editedTagline });
    if (onShowNotification) onShowNotification("Tagline updated successfully!");
  };

  const handleSaveDescription = () => {
    setIsEditingDescription(false);
    onUpdateVendor?.({ ...vendor, description: editedDescription });
    if (onShowNotification) onShowNotification("Professional bio updated successfully!");
  };

  const handleSaveFeatures = () => {
    setIsEditingFeatures(false);
    const parsedFeatures = editedFeatures.split(',').map(f => f.trim()).filter(Boolean);
    onUpdateVendor?.({ ...vendor, features: parsedFeatures });
    if (onShowNotification) onShowNotification("Amenities updated successfully!");
  };

  const handleSaveBasePrice = () => {
    setIsEditingBasePrice(false);
    const priceVal = Number(editedBasePrice);
    onUpdateVendor?.({ ...vendor, basePrice: isNaN(priceVal) ? vendor.basePrice : priceVal });
    if (onShowNotification) onShowNotification("Base price updated successfully!");
  };

  const handleSaveService = (index: number) => {
    const updatedServices = [...(vendor.services || [])];
    if (updatedServices[index]) {
      updatedServices[index] = {
        ...updatedServices[index],
        name: editedServiceName,
        price: Number(editedServicePrice) || updatedServices[index].price
      };
      onUpdateVendor?.({ ...vendor, services: updatedServices });
      setEditingServiceIndex(null);
      if (onShowNotification) onShowNotification("Service updated successfully!");
    }
  };
  const [galleryIndex, setGalleryIndex] = useState(0);

  // Sync gallery index with active index when gallery is opened or closed
  useEffect(() => {
    if (isGalleryOpen) {
      setGalleryIndex(activeImageIndex);
    }
  }, [isGalleryOpen, activeImageIndex]);

  // Keyboard navigation for the full-screen gallery
  useEffect(() => {
    if (!isGalleryOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') {
        const nextIndex = (galleryIndex + 1) % vendor.images.length;
        setGalleryIndex(nextIndex);
        setActiveImageIndex(nextIndex);
      } else if (e.key === 'ArrowLeft') {
        const prevIndex = (galleryIndex - 1 + vendor.images.length) % vendor.images.length;
        setGalleryIndex(prevIndex);
        setActiveImageIndex(prevIndex);
      } else if (e.key === 'Escape') {
        setIsGalleryOpen(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isGalleryOpen, galleryIndex, vendor.images.length]);

  // Generate simple next 7 days dates for interactive calendar selector
  const today = new Date();
  const availableDates = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(today);
    d.setDate(today.getDate() + i + 2); // Start from day after tomorrow
    return {
      dateString: d.toISOString().split('T')[0],
      dayName: d.toLocaleDateString('en-US', { weekday: 'short' }),
      dayNum: d.getDate(),
      monthName: d.toLocaleDateString('en-US', { month: 'short' }),
      available: i !== 3 && i !== 5 // Simulate couple of booked dates
    };
  });

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 0.5 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black z-40"
            id="detail-backdrop"
          />

          {/* Sliding Sheet */}
          <motion.div
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', damping: 26, stiffness: 220 }}
            className="fixed inset-y-0 right-0 w-full max-w-md bg-brand-bg shadow-2xl z-50 flex flex-col overflow-hidden"
            id="detail-sheet"
          >
            {/* Scrollable container for contents */}
            <div className="flex-1 overflow-y-auto pb-24">
              
              {/* Photo Hero Showcase */}
              <div 
                onClick={() => {
                  setGalleryIndex(activeImageIndex);
                  setIsGalleryOpen(true);
                }}
                className="relative aspect-[16/10] bg-gray-200 cursor-pointer group overflow-hidden"
                id="vendor-hero-image-container"
              >
                <img
                  src={vendor.images[activeImageIndex]}
                  alt={vendor.name}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
                  referrerPolicy="no-referrer"
                />

                {/* Cover Gradient Overlay */}
                <div className="absolute inset-0 bg-gradient-to-b from-black/40 via-transparent to-black/70" />

                {/* Tap to view gallery badge */}
                <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-black/60 backdrop-blur-md text-white text-[11px] font-semibold px-3.5 py-1.5 rounded-full opacity-0 group-hover:opacity-100 transition-all duration-300 flex items-center gap-1.5 shadow-lg pointer-events-none scale-95 group-hover:scale-100">
                  <Sparkles size={12} className="text-brand-primary animate-pulse" />
                  <span>Tap to view gallery</span>
                </div>

                {/* Top Sticky Bar Actions */}
                <div className="absolute top-4 inset-x-4 flex justify-between items-center">
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onClose();
                    }}
                    className="p-2.5 rounded-full bg-black/40 backdrop-blur-md text-white hover:bg-black/60 transition"
                    id="detail-close-btn"
                  >
                    <X size={20} />
                  </button>
                  <div className="flex gap-2">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onToggleWishlist();
                      }}
                      className="p-2.5 rounded-full bg-black/40 backdrop-blur-md text-white hover:bg-black/60 transition"
                      id="detail-wishlist-btn"
                    >
                      <Heart size={20} className={isWishlisted ? 'fill-brand-primary text-brand-primary' : ''} />
                    </button>
                  </div>
                </div>

                {/* Image Index Indicators */}
                <div className="absolute bottom-4 right-4 flex gap-1">
                  {vendor.images.map((_, idx) => (
                    <button
                      key={idx}
                      onClick={(e) => {
                        e.stopPropagation();
                        setActiveImageIndex(idx);
                      }}
                      className={`w-2.5 h-2.5 rounded-full transition-all ${
                        activeImageIndex === idx ? 'bg-brand-primary w-5' : 'bg-white/60'
                      }`}
                    />
                  ))}
                </div>

                {/* Vendor Category Overlay */}
                <span className="absolute bottom-4 left-4 bg-brand-primary text-white text-[10px] font-bold px-3 py-1 rounded-lg tracking-wider uppercase">
                  {vendor.category}
                </span>
              </div>

              {/* Core Information Section */}
              <div className="bg-white p-6 border-b border-brand-border">
                <div className="flex justify-between items-start gap-2 mb-2">
                  <h2 className="text-xl font-bold text-brand-text leading-tight">
                    {vendor.name}
                  </h2>
                  {vendor.verified && (
                    <div className="flex items-center gap-1 text-[10px] bg-brand-primary-light text-brand-primary-dark px-2.5 py-1 rounded-lg font-bold shrink-0">
                      <ShieldCheck size={13} />
                      <span>TRUSTED</span>
                    </div>
                  )}
                </div>

                {isAdmin ? (
                  <div className="mb-4 bg-gray-50 p-2.5 rounded-xl border border-dashed border-brand-primary/30">
                    {isEditingTagline ? (
                      <div className="space-y-1.5">
                        <label className="text-[9px] font-black uppercase text-brand-primary block">Edit Tagline</label>
                        <input
                          type="text"
                          value={editedTagline}
                          onChange={(e) => setEditedTagline(e.target.value)}
                          className="w-full bg-white border border-brand-border rounded-lg p-1.5 text-xs outline-none focus:border-brand-primary"
                        />
                        <div className="flex justify-end gap-1.5 text-[10px]">
                          <button onClick={() => setIsEditingTagline(false)} className="px-2 py-0.5 rounded bg-gray-200 text-gray-700 font-bold">Cancel</button>
                          <button onClick={handleSaveTagline} className="px-2 py-0.5 rounded bg-brand-primary text-white font-bold">Save</button>
                        </div>
                      </div>
                    ) : (
                      <div className="flex justify-between items-center gap-2">
                        <p className="text-xs text-brand-text-secondary italic">"{vendor.tagline}"</p>
                        <button
                          onClick={() => setIsEditingTagline(true)}
                          className="text-[9px] font-extrabold text-brand-primary shrink-0 underline decoration-dotted"
                        >
                          Change Tagline
                        </button>
                      </div>
                    )}
                  </div>
                ) : (
                  <p className="text-sm text-brand-text-secondary italic mb-4 leading-relaxed">
                    "{vendor.tagline}"
                  </p>
                )}

                {/* Micro metrics grid */}
                <div className="grid grid-cols-4 gap-2 bg-gray-50 p-3.5 rounded-2xl border border-gray-100">
                  <div className="text-center">
                    <span className="text-[10px] text-brand-text-secondary uppercase tracking-wider block mb-1">Score</span>
                    <div className="flex items-center justify-center gap-0.5 text-brand-success font-bold text-sm">
                      <Sparkles size={13} />
                      <span>{vendor.trustScore}%</span>
                    </div>
                  </div>
                  <div className="text-center border-l border-gray-200">
                    <span className="text-[10px] text-brand-text-secondary uppercase tracking-wider block mb-1">Distance</span>
                    <span className="font-semibold text-brand-text text-sm">{vendor.distance}</span>
                  </div>
                  <div className="text-center border-l border-gray-200">
                    <span className="text-[10px] text-brand-text-secondary uppercase tracking-wider block mb-1">Response</span>
                    <div className="flex items-center justify-center gap-0.5 text-brand-primary font-semibold text-[11px] leading-tight">
                      <Clock size={11} />
                      <span>{vendor.responseTime}</span>
                    </div>
                  </div>
                  <div className="text-center border-l border-gray-200">
                    <span className="text-[10px] text-brand-text-secondary uppercase tracking-wider block mb-1">Bookings</span>
                    <span className="font-semibold text-brand-text text-sm">{vendor.bookingsCount}+</span>
                  </div>
                </div>
              </div>

              {/* Dynamic Interactive Calendar Slot */}
              <div className="bg-white px-6 py-5 border-b border-brand-border">
                <div className="flex items-center gap-1.5 mb-3">
                  <Calendar size={16} className="text-brand-primary" />
                  <h4 className="text-xs font-semibold text-brand-text uppercase tracking-wider">
                    Check Date Availability
                  </h4>
                </div>
                
                {/* Scrollable Calendar Row */}
                <div className="flex gap-2 overflow-x-auto pb-2 snap-x">
                  {availableDates.map((item) => {
                    const isSelected = selectedDate === item.dateString;
                    return (
                      <button
                        key={item.dateString}
                        onClick={() => item.available && setSelectedDate(item.dateString)}
                        disabled={!item.available}
                        className={`flex flex-col items-center p-3 rounded-xl min-w-[58px] snap-center border transition-all ${
                          !item.available
                            ? 'bg-gray-100 border-gray-100 text-gray-400 cursor-not-allowed opacity-50'
                            : isSelected
                            ? 'bg-brand-primary border-brand-primary text-white shadow-md shadow-brand-primary/20 scale-105'
                            : 'bg-white border-brand-border hover:border-brand-primary text-brand-text'
                        }`}
                        id={`calendar-date-${item.dateString}`}
                      >
                        <span className="text-[10px] uppercase font-bold tracking-wider mb-1">
                          {item.dayName}
                        </span>
                        <span className="text-base font-extrabold mb-0.5">
                          {item.dayNum}
                        </span>
                        <span className="text-[9px] font-medium uppercase opacity-80">
                          {item.available ? item.monthName : 'Booked'}
                        </span>
                      </button>
                    );
                  })}
                </div>
                {selectedDate && (
                  <p className="text-xs text-brand-success font-semibold flex items-center gap-1 mt-2.5">
                    <CheckCircle2 size={13} />
                    <span>Vendor is fully available for booking on {selectedDate}!</span>
                  </p>
                )}
              </div>

              {/* Segmented Tabs Control */}
              <div className="bg-white border-b border-brand-border flex overflow-x-auto scrollbar-none">
                {(['services', 'showcase', 'about', 'reviews'] as const).map((tab) => (
                  <button
                    key={tab}
                    onClick={() => setActiveTab(tab)}
                    className={`flex-grow shrink-0 text-center py-3 px-2.5 text-xs font-bold capitalize border-b-2 transition-all ${
                      activeTab === tab
                        ? 'border-brand-primary text-brand-primary'
                        : 'border-transparent text-brand-text-secondary hover:text-brand-text'
                    }`}
                    id={`vendor-tab-${tab}`}
                  >
                    {tab === 'services' 
                      ? 'Services' 
                      : tab === 'showcase' 
                      ? 'Reels & Pricing'
                      : tab === 'reviews' 
                      ? `Reviews (${vendor.reviewCount})` 
                      : 'About'}
                  </button>
                ))}
              </div>

              {/* Tab Contents */}
              <div className="p-6">
                
                {/* Services Tab */}
                {activeTab === 'services' && (
                  <div className="space-y-4">
                    <p className="text-xs text-brand-text-secondary mb-2 font-medium">
                      Select specific services below to instantly add them to your custom event bundle:
                    </p>
                    
                    {vendor.services.map((svc, index) => {
                      const isAdded = bundledServices.some((s) => s.name === svc.name);
                      const isEditingSvc = editingServiceIndex === index;

                      return (
                        <div
                          key={svc.name}
                          className={`p-4 rounded-2xl border bg-white transition-all ${
                            isAdded ? 'border-brand-primary bg-brand-primary-light/10 shadow-sm' : 'border-brand-border'
                          }`}
                          id={`service-card-${svc.name.toLowerCase().replace(/\s+/g, '-')}`}
                        >
                          {isEditingSvc ? (
                            <div className="space-y-2 bg-gray-50 p-2 rounded-xl border border-dashed border-brand-primary/20">
                              <span className="text-[9px] font-black uppercase text-brand-primary block">Modify Service Option</span>
                              <div className="space-y-1">
                                <label className="text-[8px] font-bold text-gray-500 uppercase">Service Name</label>
                                <input
                                  type="text"
                                  value={editedServiceName}
                                  onChange={(e) => setEditedServiceName(e.target.value)}
                                  className="w-full bg-white border border-brand-border rounded-lg p-1.5 text-xs outline-none focus:border-brand-primary"
                                />
                              </div>
                              <div className="space-y-1">
                                <label className="text-[8px] font-bold text-gray-500 uppercase">Price (₹)</label>
                                <input
                                  type="number"
                                  value={editedServicePrice}
                                  onChange={(e) => setEditedServicePrice(e.target.value)}
                                  className="w-full bg-white border border-brand-border rounded-lg p-1.5 text-xs outline-none focus:border-brand-primary"
                                />
                              </div>
                              <div className="flex justify-end gap-1.5 text-[10px]">
                                <button onClick={() => setEditingServiceIndex(null)} className="px-2.5 py-1 rounded bg-gray-200 text-gray-700 font-bold">Cancel</button>
                                <button onClick={() => handleSaveService(index)} className="px-2.5 py-1 rounded bg-brand-primary text-white font-bold">Save Changes</button>
                              </div>
                            </div>
                          ) : (
                            <>
                              <div className="flex justify-between items-start gap-4 mb-2">
                                <div>
                                  <div className="flex items-center gap-2">
                                    <h5 className="font-semibold text-brand-text text-sm leading-snug">
                                      {svc.name}
                                    </h5>
                                    {isAdmin && (
                                      <button
                                        onClick={() => {
                                          setEditingServiceIndex(index);
                                          setEditedServiceName(svc.name);
                                          setEditedServicePrice(String(svc.price));
                                        }}
                                        className="text-[9px] font-black text-brand-primary underline shrink-0 hover:text-brand-primary-dark"
                                      >
                                        Edit Service
                                      </button>
                                    )}
                                  </div>
                                  <p className="text-[11px] text-brand-text-secondary mt-1">
                                    {svc.description}
                                  </p>
                                </div>
                                <span className="text-base font-extrabold text-brand-text shrink-0">
                                  ₹{svc.price.toLocaleString('en-IN')}
                                </span>
                              </div>

                              <div className="flex items-center justify-between mt-3 pt-3 border-t border-gray-100">
                                <span className="text-[10px] text-brand-text-secondary font-medium uppercase tracking-wider">
                                  Per {svc.unit}
                                </span>
                                
                                {isAdded ? (
                                  <button
                                    onClick={() => onRemoveServiceFromBundle(svc.name)}
                                    className="bg-brand-primary text-white text-xs font-semibold py-1.5 px-3 rounded-lg hover:bg-brand-primary-dark transition flex items-center gap-1"
                                    id={`remove-svc-btn-${svc.name.toLowerCase().replace(/\s+/g, '-')}`}
                                  >
                                    <Check size={12} />
                                    <span>Added to Bundle</span>
                                  </button>
                                ) : (
                                  <button
                                    onClick={() => onAddServiceToBundle(svc)}
                                    className="border border-brand-primary text-brand-primary hover:bg-brand-primary hover:text-white text-xs font-semibold py-1.5 px-3.5 rounded-lg transition"
                                    id={`add-svc-btn-${svc.name.toLowerCase().replace(/\s+/g, '-')}`}
                                  >
                                    + Add to Bundle
                                  </button>
                                )}
                              </div>
                            </>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* Showcase & Reels Tab */}
                {activeTab === 'showcase' && (
                  <div className="space-y-6" id="vendor-showcase-panel">
                    
                    {/* Part A: Locked / Unlocked Direct Contacts */}
                    <div className="bg-white p-5 rounded-2xl border border-brand-border shadow-sm space-y-4">
                      <h4 className="text-xs font-extrabold text-brand-text uppercase tracking-wider flex items-center gap-1.5">
                        <Phone size={13} className="text-brand-primary" />
                        <span>Direct Contact Channels</span>
                      </h4>
                      
                      {currentUser ? (
                        <div className="space-y-3">
                          <p className="text-xs text-brand-success font-semibold flex items-center gap-1">
                            <CheckCircle2 size={13} />
                            <span>Contact unlocked! Reach out directly to verified staff:</span>
                          </p>
                          <div className="grid grid-cols-3 gap-2">
                            {/* WhatsApp Direct */}
                            <a
                              href={`https://wa.me/${vendor.whatsapp || '919999999999'}?text=${encodeURIComponent(
                                `Hello ${vendor.name}, I am planning a ${vendor.category} booking via Parva Celebrations!\n\nPlanning Details:\n- Name: ${currentUser.name}\n- Date Requested: ${selectedDate || 'Upcoming'}\n- Guest Size: ${planningGuestSize || 'Not set'}\n- Target Budget Base: ₹${vendor.basePrice.toLocaleString('en-IN')}\n\nPlease share your packages & latest availability!`
                              )}`}
                              target="_blank"
                              rel="noreferrer"
                              onClick={() => {
                                onAddLead({
                                  name: currentUser.name,
                                  phone: currentUser.phone,
                                  email: currentUser.email,
                                  city: currentUser.city,
                                  budget: vendor.basePrice
                                });
                                if (onShowNotification) onShowNotification("Redirecting to WhatsApp with pre-filled event details! 📲");
                              }}
                              className="flex flex-col items-center justify-center p-3 rounded-xl border border-emerald-100 bg-emerald-50/50 hover:bg-emerald-50 text-emerald-800 transition active:scale-95"
                              id="direct-whatsapp-link"
                            >
                              <MessageCircle size={18} className="text-emerald-600 mb-1" />
                              <span className="text-[10px] font-bold">WhatsApp</span>
                            </a>

                            {/* Instagram Direct */}
                            <a
                              href={vendor.instagram || "https://instagram.com/parva_events"}
                              target="_blank"
                              rel="noreferrer"
                              onClick={() => {
                                onAddLead({
                                  name: currentUser.name,
                                  phone: currentUser.phone,
                                  email: currentUser.email,
                                  city: currentUser.city,
                                  budget: vendor.basePrice
                                });
                                if (onShowNotification) onShowNotification("Redirecting to Instagram Profile! 📸");
                              }}
                              className="flex flex-col items-center justify-center p-3 rounded-xl border border-pink-100 bg-pink-50/50 hover:bg-pink-50 text-pink-800 transition active:scale-95"
                              id="direct-instagram-link"
                            >
                              <Instagram size={18} className="text-pink-600 mb-1" />
                              <span className="text-[10px] font-bold">Instagram</span>
                            </a>

                            {/* Direct Call */}
                            <a
                              href={`tel:${vendor.phone || '+919999999999'}`}
                              onClick={() => {
                                onAddLead({
                                  name: currentUser.name,
                                  phone: currentUser.phone,
                                  email: currentUser.email,
                                  city: currentUser.city,
                                  budget: vendor.basePrice
                                });
                                if (onShowNotification) onShowNotification("Initiating Direct Call! 📞");
                              }}
                              className="flex flex-col items-center justify-center p-3 rounded-xl border border-brand-primary/10 bg-brand-primary-light/30 hover:bg-brand-primary-light/60 text-brand-primary-dark transition active:scale-95"
                              id="direct-call-link"
                            >
                              <Phone size={18} className="text-brand-primary mb-1" />
                              <span className="text-[10px] font-bold">Direct Call</span>
                            </a>
                          </div>
                        </div>
                      ) : (
                        <div className="space-y-4">
                          <div className="flex items-start gap-2.5 bg-brand-primary-light/50 p-3.5 rounded-xl border border-brand-primary/10">
                            <Lock size={16} className="text-brand-primary shrink-0 mt-0.5" />
                            <div className="space-y-0.5">
                              <span className="text-[10px] font-extrabold text-brand-primary-dark uppercase tracking-wider">Contacts Locked</span>
                              <p className="text-[11px] text-brand-text-secondary leading-normal">
                                Direct call, WhatsApp pre-fills, and Instagram links are restricted. Fill in your contact info to instantly unlock them!
                              </p>
                            </div>
                          </div>
                          
                          {/* Built-in quick registration contact form */}
                          <div className="space-y-2.5 bg-[#FCFBF8] p-3.5 rounded-xl border border-brand-border">
                            <p className="text-[11px] font-bold text-brand-text uppercase tracking-wider mb-1">
                              ⚡ Quick Form to Unlock Directly
                            </p>
                            <input
                              type="text"
                              placeholder="Your Full Name"
                              id="quick-lead-name"
                              className="w-full bg-white border border-brand-border rounded-lg px-2.5 py-1.5 text-xs outline-none focus:border-brand-primary transition"
                            />
                            <input
                              type="tel"
                              placeholder="WhatsApp / Phone Number"
                              id="quick-lead-phone"
                              className="w-full bg-white border border-brand-border rounded-lg px-2.5 py-1.5 text-xs outline-none focus:border-brand-primary transition"
                            />
                            <input
                              type="email"
                              placeholder="Email Address"
                              id="quick-lead-email"
                              className="w-full bg-white border border-brand-border rounded-lg px-2.5 py-1.5 text-xs outline-none focus:border-brand-primary transition"
                            />
                            <button
                              onClick={() => {
                                const nameInput = document.getElementById('quick-lead-name') as HTMLInputElement;
                                const phoneInput = document.getElementById('quick-lead-phone') as HTMLInputElement;
                                const emailInput = document.getElementById('quick-lead-email') as HTMLInputElement;
                                
                                if (!nameInput?.value || !phoneInput?.value || !emailInput?.value) {
                                  if (onShowNotification) onShowNotification("Please fill all contact fields to unlock verified info! 🔒");
                                  return;
                                }
                                
                                // Call callback to trigger login
                                const info = {
                                  name: nameInput.value,
                                  phone: phoneInput.value,
                                  email: emailInput.value,
                                  city: vendor.location
                                };
                                
                                // Save locally
                                localStorage.setItem('parva_user', JSON.stringify(info));
                                onAddLead({
                                  ...info,
                                  vendorId: vendor.id,
                                  vendorName: vendor.name,
                                  budget: vendor.basePrice,
                                  timestamp: new Date().toLocaleString()
                                } as any);
                                
                                // Trigger state synchronization in parent
                                onTriggerLogin(() => {
                                  if (onShowNotification) onShowNotification("Successfully Unlocked! Tap any channel to connect. 🎉");
                                });
                              }}
                              className="w-full bg-brand-primary hover:bg-brand-primary-dark text-white font-extrabold text-[11px] py-2 px-3 rounded-lg transition shadow-md shadow-brand-primary/10 flex items-center justify-center gap-1"
                              id="submit-unlock-btn"
                            >
                              <span>Submit & Unlock Contacts</span>
                              <ArrowRight size={12} />
                            </button>
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Part B: Real-Time Precision Budget Breakdown */}
                    <div className="bg-[#FCFBF8] p-5 rounded-2xl border border-brand-border space-y-4">
                      <div className="flex justify-between items-center border-b border-gray-100 pb-2">
                        <h4 className="text-xs font-extrabold text-brand-text uppercase tracking-wider">
                          📊 Budget Breakdown Consideration
                        </h4>
                        <span className="text-[10px] font-bold bg-brand-primary-light text-brand-primary-dark px-2 py-0.5 rounded-full">
                          {vendor.category} Price Plan
                        </span>
                      </div>
                      
                      <div className="space-y-2.5 text-xs">
                        <div className="flex justify-between items-center text-brand-text-secondary">
                          <span>Base Vendor Charge ({vendor.category === 'Catering' ? 'Per Plate' : 'Daily flat'}):</span>
                          <span className="font-semibold text-brand-text">₹{vendor.basePrice.toLocaleString('en-IN')}</span>
                        </div>
                        
                        {vendor.category === 'Catering' && (
                          <div className="flex justify-between items-center text-brand-text-secondary">
                            <span>Guest Volume Multiplier ({planningGuestSize} Guests):</span>
                            <span className="font-semibold text-brand-text">₹{(vendor.basePrice * planningGuestSize).toLocaleString('en-IN')}</span>
                          </div>
                        )}
                        
                        <div className="flex justify-between items-center text-brand-text-secondary border-t border-gray-100/60 pt-2">
                          <span>Services Coordination Setup Fee:</span>
                          <span className="font-semibold text-brand-text">₹2,500</span>
                        </div>

                        <div className="flex justify-between items-center text-brand-text-secondary">
                          <span>Taxes & GST Consideration (18%):</span>
                          <span className="font-semibold text-brand-text">
                            ₹{Math.round(
                              ((vendor.category === 'Catering' ? vendor.basePrice * planningGuestSize : vendor.basePrice) + 2500) * 0.18
                            ).toLocaleString('en-IN')}
                          </span>
                        </div>

                        <div className="flex justify-between items-center text-brand-success font-semibold border-t border-dashed border-gray-200 pt-2.5">
                          <span>Parva Bundle Discount Savings:</span>
                          <span>-₹3,500</span>
                        </div>

                        <div className="flex justify-between items-center text-sm font-extrabold text-brand-primary-dark pt-2.5 border-t border-brand-border">
                          <span>Estimated Total Cost:</span>
                          <span>
                            ₹{Math.round(
                              (vendor.category === 'Catering' ? vendor.basePrice * planningGuestSize : vendor.basePrice) + 
                              2500 + 
                              (((vendor.category === 'Catering' ? vendor.basePrice * planningGuestSize : vendor.basePrice) + 2500) * 0.18) - 
                              3500
                            ).toLocaleString('en-IN')}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Part C: Reels & Video Shorts Showcase */}
                    <div className="space-y-3">
                      <div className="flex justify-between items-center">
                        <h4 className="text-xs font-extrabold text-brand-text uppercase tracking-wider flex items-center gap-1">
                          <Video size={13} className="text-brand-primary" />
                          <span>🎬 Verified Reels & Video Shorts</span>
                        </h4>
                        <span className="text-[10px] text-brand-text-secondary font-medium">Aspect 9:16 Format</span>
                      </div>
                      
                      {/* Responsive video columns */}
                      <div className="grid grid-cols-2 gap-3">
                        {(vendor.videos && vendor.videos.length > 0 ? vendor.videos : [
                          vendor.category === 'Banquet Hall' ? "https://www.youtube.com/shorts/q2Z4FmX1Cg4" : "https://www.youtube.com/shorts/36_8p_GPhWc",
                          vendor.category === 'DJ' ? "https://www.youtube.com/shorts/r6nB64lC3h0" : "https://www.youtube.com/shorts/O46Aorl7b7Y"
                        ]).map((videoUrl, index) => {
                          const embedUrl = getEmbedUrl(videoUrl);
                          const isDirectMp4 = videoUrl.endsWith('.mp4');
                          
                          return (
                            <div 
                              key={index}
                              className="bg-black rounded-2xl overflow-hidden aspect-[9/16] relative shadow-md border border-brand-border flex flex-col group"
                            >
                              {embedUrl ? (
                                <iframe
                                  src={embedUrl}
                                  title={`Reel ${index + 1}`}
                                  className="w-full h-full border-0 absolute inset-0"
                                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                                  allowFullScreen
                                />
                              ) : isDirectMp4 ? (
                                <video
                                  src={videoUrl}
                                  controls
                                  playsInline
                                  loop
                                  className="w-full h-full object-cover"
                                />
                              ) : (
                                <div className="flex-1 flex flex-col items-center justify-center p-4 text-center text-white/60">
                                  <Play size={24} className="text-brand-primary animate-pulse mb-2" />
                                  <span className="text-[10px] font-bold">Standard Reel Link</span>
                                  <a href={videoUrl} target="_blank" rel="noreferrer" className="text-[9px] text-brand-accent underline mt-1 break-all">
                                    Watch External
                                  </a>
                                </div>
                              )}
                              
                              {/* Dark subtle overlay on hover */}
                              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 to-transparent p-2 opacity-0 group-hover:opacity-100 transition duration-300 pointer-events-none">
                                <span className="text-[9px] text-white font-extrabold uppercase tracking-wide">
                                  {vendor.category} Reel #{index + 1}
                                </span>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                    
                  </div>
                )}

                {/* About Tab */}
                {activeTab === 'about' && (
                  <div className="space-y-5">
                    <div className="space-y-5 bg-white p-5 rounded-2xl border border-brand-border">
                      {/* Description / Bio Section */}
                      <div>
                        <div className="flex justify-between items-center mb-2">
                          <h4 className="text-xs font-semibold text-brand-text uppercase tracking-wider">
                            Professional Bio
                          </h4>
                          {isAdmin && !isEditingDescription && (
                            <button
                              onClick={() => setIsEditingDescription(true)}
                              className="text-[9px] font-bold text-brand-primary underline"
                            >
                              Edit Bio
                            </button>
                          )}
                        </div>
                        {isEditingDescription ? (
                          <div className="space-y-2 bg-gray-50 p-2.5 rounded-xl border border-brand-border">
                            <textarea
                              value={editedDescription}
                              onChange={(e) => setEditedDescription(e.target.value)}
                              rows={4}
                              className="w-full bg-white border border-brand-border rounded-lg p-2 text-xs outline-none focus:border-brand-primary leading-relaxed"
                            />
                            <div className="flex justify-end gap-1.5 text-[10px]">
                              <button onClick={() => setIsEditingDescription(false)} className="px-2 py-0.5 rounded bg-gray-200 text-gray-700 font-bold">Cancel</button>
                              <button onClick={handleSaveDescription} className="px-2 py-0.5 rounded bg-brand-primary text-white font-bold">Save</button>
                            </div>
                          </div>
                        ) : (
                          <p className="text-xs text-brand-text-secondary leading-relaxed">
                            {vendor.description}
                          </p>
                        )}
                      </div>

                      {/* Amenities & Features Section */}
                      <div>
                        <div className="flex justify-between items-center mb-2.5">
                          <h4 className="text-xs font-semibold text-brand-text uppercase tracking-wider">
                            Key Amenities & Features
                          </h4>
                          {isAdmin && !isEditingFeatures && (
                            <button
                              onClick={() => setIsEditingFeatures(true)}
                              className="text-[9px] font-bold text-brand-primary underline"
                            >
                              Edit Amenities
                            </button>
                          )}
                        </div>
                        {isEditingFeatures ? (
                          <div className="space-y-2 bg-gray-50 p-2.5 rounded-xl border border-brand-border">
                            <span className="text-[8px] font-bold text-gray-400 block uppercase">Comma-separated list:</span>
                            <input
                              type="text"
                              value={editedFeatures}
                              onChange={(e) => setEditedFeatures(e.target.value)}
                              className="w-full bg-white border border-brand-border rounded-lg p-1.5 text-xs outline-none focus:border-brand-primary"
                              placeholder="e.g. Free Wifi, AC, Valet Parking"
                            />
                            <div className="flex justify-end gap-1.5 text-[10px]">
                              <button onClick={() => setIsEditingFeatures(false)} className="px-2 py-0.5 rounded bg-gray-200 text-gray-700 font-bold">Cancel</button>
                              <button onClick={handleSaveFeatures} className="px-2 py-0.5 rounded bg-brand-primary text-white font-bold">Save</button>
                            </div>
                          </div>
                        ) : (
                          <div className="flex flex-wrap gap-2">
                            {vendor.features && vendor.features.length > 0 ? (
                              vendor.features.map((feature) => (
                                <span
                                  key={feature}
                                  className="bg-gray-100 text-brand-text text-[11px] font-medium py-1 px-2.5 rounded-lg border border-gray-200/50 flex items-center gap-1"
                                >
                                  <span className="w-1.5 h-1.5 rounded-full bg-brand-primary shrink-0" />
                                  <span>{feature}</span>
                                </span>
                              ))
                            ) : (
                              <span className="text-xs text-brand-text-secondary italic">No features listed</span>
                            )}
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Integrated Mini Map Placeholder */}
                    <MiniMapView vendor={vendor} onShowNotification={onShowNotification} />
                  </div>
                )}

                {/* Reviews Tab */}
                {activeTab === 'reviews' && (
                  <div className="space-y-4">
                    {/* Summary row */}
                    <div className="flex items-center gap-4 bg-white p-4 rounded-2xl border border-brand-border mb-4">
                      <div className="text-center shrink-0">
                        <span className="text-3xl font-extrabold text-brand-text">{vendor.rating}</span>
                        <div className="flex items-center gap-0.5 mt-1 justify-center">
                          {[...Array(5)].map((_, i) => (
                            <Star
                              key={i}
                              size={12}
                              className={i < Math.floor(vendor.rating) ? 'text-brand-warning fill-brand-warning' : 'text-gray-200'}
                            />
                          ))}
                        </div>
                        <p className="text-[10px] text-brand-text-secondary mt-1">{vendor.reviewCount} Ratings</p>
                      </div>
                      <div className="text-xs text-brand-text-secondary flex-1 leading-relaxed">
                        98% of users recommended this vendor, noting exceptional communication and punctuality on the big day.
                      </div>
                    </div>

                    {vendor.reviews.map((rev) => (
                      <div key={rev.id} className="bg-white p-4 rounded-2xl border border-brand-border space-y-2">
                        <div className="flex justify-between items-start">
                          <div className="flex items-center gap-2">
                            <img
                              src={rev.userAvatar}
                              alt={rev.userName}
                              className="w-8 h-8 rounded-full object-cover"
                              referrerPolicy="no-referrer"
                            />
                            <div>
                              <h5 className="font-semibold text-brand-text text-xs">{rev.userName}</h5>
                              <span className="text-[9px] text-brand-text-secondary">{rev.date}</span>
                            </div>
                          </div>
                          <div className="flex items-center gap-0.5 bg-brand-primary-light px-1.5 py-0.5 rounded text-[10px] font-bold text-brand-primary-dark">
                            <span>{rev.rating}</span>
                            <Star size={9} className="fill-brand-primary-dark" />
                          </div>
                        </div>
                        <p className="text-xs text-brand-text-secondary leading-relaxed pl-1">
                          "{rev.comment}"
                        </p>
                        <div className="flex justify-end gap-1.5 items-center text-[10px] text-brand-text-secondary pt-1">
                          <ThumbsUp size={11} className="text-gray-400 cursor-pointer hover:text-brand-primary" />
                          <span>Helpful</span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

              </div>
            </div>

            {/* Bottom Sticky Action Bar */}
            <div className="absolute bottom-0 inset-x-0 bg-white border-t border-brand-border p-4 shadow-xl flex items-center justify-between gap-4">
              <div>
                <p className="text-[10px] text-brand-text-secondary uppercase tracking-wider font-semibold">
                  Selected Price
                </p>
                <div className="flex items-baseline gap-1">
                  <span className="font-extrabold text-lg text-brand-primary-dark">
                    ₹{vendor.basePrice.toLocaleString('en-IN')}
                  </span>
                  <span className="text-[10px] text-brand-text-secondary">base</span>
                </div>
              </div>

              {/* Dynamic Add All to Bundle */}
              <button
                onClick={() => {
                  // Add first service as representative or trigger bundle closure
                  if (vendor.services.length > 0) {
                    const firstService = vendor.services[0];
                    if (!bundledServices.some((s) => s.name === firstService.name)) {
                      onAddServiceToBundle(firstService);
                    }
                  }
                  onClose();
                }}
                className="flex-1 bg-brand-primary hover:bg-brand-primary-dark text-white text-sm font-semibold py-3 px-4 rounded-xl transition shadow-md shadow-brand-primary/20 flex items-center justify-center gap-1.5"
                id="sticky-bundle-add-btn"
              >
                <span>Add & View Bundle Console</span>
                <ArrowRight size={15} />
              </button>
            </div>
          </motion.div>

          {/* Full-Screen Swipeable Gallery overlay */}
          <AnimatePresence>
            {isGalleryOpen && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="fixed inset-0 bg-black/95 backdrop-blur-md z-[100] flex flex-col justify-between select-none"
                id="full-screen-gallery"
              >
                {/* Top header bar */}
                <div className="p-4 flex justify-between items-center bg-gradient-to-b from-black/85 via-black/40 to-transparent text-white z-10">
                  <div className="flex flex-col">
                    <span className="text-xs text-white/60 uppercase font-semibold tracking-wider">
                      {vendor.name}
                    </span>
                    <span className="text-sm font-bold tracking-wider mt-0.5">
                      {galleryIndex + 1} / {vendor.images.length}
                    </span>
                  </div>
                  <button
                    onClick={() => setIsGalleryOpen(false)}
                    className="p-3 rounded-full bg-white/10 hover:bg-white/20 active:scale-90 transition text-white"
                    id="gallery-close-btn"
                  >
                    <X size={20} />
                  </button>
                </div>

                {/* Main Swipeable Stage */}
                <div className="relative flex-1 flex items-center justify-center overflow-hidden px-4">
                  {/* Left Navigation Arrow */}
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      const prevIndex = (galleryIndex - 1 + vendor.images.length) % vendor.images.length;
                      setGalleryIndex(prevIndex);
                      setActiveImageIndex(prevIndex);
                    }}
                    className="absolute left-6 p-4 rounded-full bg-black/50 hover:bg-black/75 text-white border border-white/10 hover:border-white/20 z-10 transition-all hidden md:flex active:scale-95 shadow-lg"
                    id="gallery-prev-btn"
                  >
                    <ChevronLeft size={24} />
                  </button>

                  {/* Swipeable main content area */}
                  <div className="w-full max-w-4xl max-h-[70vh] relative flex items-center justify-center">
                    <AnimatePresence mode="wait">
                      <motion.img
                        key={galleryIndex}
                        src={vendor.images[galleryIndex]}
                        alt={`${vendor.name} gallery image ${galleryIndex + 1}`}
                        initial={{ opacity: 0, scale: 0.95 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.95 }}
                        transition={{ duration: 0.2 }}
                        drag="x"
                        dragConstraints={{ left: 0, right: 0 }}
                        onDragEnd={(event, info) => {
                          const swipeThreshold = 50;
                          if (info.offset.x < -swipeThreshold) {
                            // Swiped left -> next
                            const nextIndex = (galleryIndex + 1) % vendor.images.length;
                            setGalleryIndex(nextIndex);
                            setActiveImageIndex(nextIndex);
                          } else if (info.offset.x > swipeThreshold) {
                            // Swiped right -> prev
                            const prevIndex = (galleryIndex - 1 + vendor.images.length) % vendor.images.length;
                            setGalleryIndex(prevIndex);
                            setActiveImageIndex(prevIndex);
                          }
                        }}
                        className="max-w-full max-h-[70vh] object-contain rounded-2xl cursor-grab active:cursor-grabbing shadow-2xl border border-white/5 select-none"
                        referrerPolicy="no-referrer"
                      />
                    </AnimatePresence>
                  </div>

                  {/* Right Navigation Arrow */}
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      const nextIndex = (galleryIndex + 1) % vendor.images.length;
                      setGalleryIndex(nextIndex);
                      setActiveImageIndex(nextIndex);
                    }}
                    className="absolute right-6 p-4 rounded-full bg-black/50 hover:bg-black/75 text-white border border-white/10 hover:border-white/20 z-10 transition-all hidden md:flex active:scale-95 shadow-lg"
                    id="gallery-next-btn"
                  >
                    <ChevronRight size={24} />
                  </button>
                </div>

                {/* Bottom Bar: Thumbnails and Swipe Instructions */}
                <div className="p-6 bg-gradient-to-t from-black/90 via-black/50 to-transparent flex flex-col items-center gap-4 z-10">
                  <p className="text-white/40 text-[11px] font-medium md:hidden tracking-wider flex items-center gap-1.5 animate-pulse">
                    <span>← Swipe left or right to browse →</span>
                  </p>

                  {/* Thumbnail Row */}
                  <div className="flex gap-3 overflow-x-auto max-w-full py-2 px-4 scrollbar-none justify-center">
                    {vendor.images.map((img, idx) => (
                      <button
                        key={idx}
                        onClick={() => {
                          setGalleryIndex(idx);
                          setActiveImageIndex(idx);
                        }}
                        className={`relative rounded-xl overflow-hidden border-2 transition-all shrink-0 aspect-[4/3] w-16 md:w-20 ${
                          galleryIndex === idx 
                            ? 'border-brand-primary scale-110 shadow-lg shadow-brand-primary/30 ring-2 ring-brand-primary/20' 
                            : 'border-white/10 opacity-40 hover:opacity-80 hover:scale-105'
                        }`}
                        id={`gallery-thumb-${idx}`}
                      >
                        <img
                          src={img}
                          alt={`thumbnail ${idx + 1}`}
                          className="w-full h-full object-cover select-none pointer-events-none"
                          referrerPolicy="no-referrer"
                        />
                      </button>
                    ))}
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </>
      )}
    </AnimatePresence>
  );
}
