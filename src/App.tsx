/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { onAuthStateChanged, signInWithEmailAndPassword, signInWithPopup, GoogleAuthProvider } from 'firebase/auth';
import { getAuthInstance, getDb, handleFirestoreError, OperationType } from './lib/firebase';
import { doc, getDoc, collection, onSnapshot } from 'firebase/firestore';
import { Helmet } from 'react-helmet-async';
import { 
  Home, Compass, Calendar, MessageSquare, User, MapPin, Bell, 
  ShoppingCart, Mic, Sparkles, Filter, ArrowRight, ChevronRight, 
  Star, Check, CheckCircle2, Trash2, Send, X, Heart, ShieldCheck, 
  Info, DollarSign, Gift, ExternalLink, CalendarDays, Users
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

// Data and types imports
import { Vendor, Booking, ChatMessage, ChatThread, QuickCategory, VendorServiceItem } from './types';
import { VENDORS, QUICK_CATEGORIES, HERO_PROMOS, INITIAL_CHAT_MESSAGES, CITIES, SUGGESTED_RECENT_SEARCHES, TRENDING_SEARCHES } from './data';

// Component imports
import LocationSelector from './components/LocationSelector';
import VoiceSearchModal from './components/VoiceSearchModal';
import VendorCard from './components/VendorCard';
import VendorDetailSheet from './components/VendorDetailSheet';
import SplashCarousel from './components/SplashCarousel';
import CartFloatingBar from './components/CartFloatingBar';

// Deterministic availability evaluator
export const isVendorAvailable = (vendorId: string, startDateStr: string, endDateStr?: string): boolean => {
  if (!startDateStr) return true;
  const start = new Date(startDateStr);
  const end = endDateStr ? new Date(endDateStr) : start;
  
  const current = new Date(start);
  while (current <= end) {
    const day = current.getDate();
    if (!isNaN(day)) {
      if (vendorId === 'v1' && (day % 10 === 5 || day % 10 === 0)) return false;
      if (vendorId === 'v7' && (day % 10 === 3 || day % 10 === 7)) return false;
      if (vendorId === 'v3' && day % 10 === 0) return false;
      if (vendorId === 'v4' && day % 10 === 8) return false;
      if (vendorId === 'v5' && day % 10 === 4) return false;
      if (vendorId === 'v6' && day % 10 === 9) return false;
      if (vendorId === 'v8' && day % 10 === 6) return false;
    }
    current.setDate(current.getDate() + 1);
  }
  return true;
};

export default function App() {
  // Navigation State
  const [activeTab, setActiveTab] = useState<'home' | 'explore' | 'bookings' | 'messages' | 'profile'>('home');
  const [currentCity, setCurrentCity] = useState('Kolhapur');
  const [isLocationOpen, setIsLocationOpen] = useState(false);
  const [isVoiceOpen, setIsVoiceOpen] = useState(false);

  // Splash screen tour state
  const [showSplash, setShowSplash] = useState<boolean>(() => {
    return localStorage.getItem('parva_onboarded') !== 'true';
  });

  // User State
  const [currentUser, setCurrentUser] = useState<any>(() => {
    const cached = localStorage.getItem('parva_user');
    return cached ? JSON.parse(cached) : null;
  });

  // Admin state
  const [isAdmin, setIsAdmin] = useState<boolean>(false);
  const [isMasterAdmin, setIsMasterAdmin] = useState<boolean>(false);

  // Authentication persistence
  useEffect(() => {
    const authInstance = getAuthInstance();
    const unsubscribe = onAuthStateChanged(authInstance, (user) => {
      if (user) {
        // Use onSnapshot for user profile to handle offline state gracefully and real-time updates
        const userRef = doc(getDb(), 'users', user.uid);
        const unsubProfile = onSnapshot(userRef, (userDoc) => {
          if (userDoc.exists()) {
            const userData = userDoc.data();
            setCurrentUser((prev: any) => ({ ...prev, ...user, ...userData }));
            setIsAdmin(userData.role === 'admin' || userData.role === 'master_admin');
            setIsMasterAdmin(userData.role === 'master_admin');
          } else {
            // Default user
            setCurrentUser((prev: any) => ({ ...prev, ...user, role: 'user' }));
            setIsAdmin(false);
            setIsMasterAdmin(false);
          }
        }, (error) => {
          console.warn("Profile fetch error (might be offline):", error);
          // Fallback if we have some data or just keep current state
          if (!currentUser) {
            setCurrentUser({ ...user, role: 'user' });
          }
        });

        return () => unsubProfile();
      } else {
        setCurrentUser(null);
        setIsAdmin(false);
        setIsMasterAdmin(false);
      }
    });
    return unsubscribe;
  }, []); // Run only once on mount

  // Premium status state (persisted in localStorage)
  const [isPremiumUser, setIsPremiumUser] = useState<boolean>(() => {
    return localStorage.getItem('parva_premium_status') === 'true';
  });

  // Dynamic Vendors, Categories, Promos State
  const [vendors, setVendors] = useState<Vendor[]>(() => {
    try {
      const cached = localStorage.getItem('parva_vendors_list');
      if (cached) {
        const parsed = JSON.parse(cached);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch (e) {
      console.error(e);
    }
    return VENDORS;
  });

  const [categoriesList, setCategoriesList] = useState<QuickCategory[]>(() => {
    try {
      const cached = localStorage.getItem('parva_categories_list');
      if (cached) {
        const parsed = JSON.parse(cached);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch (e) {
      console.error(e);
    }
    return QUICK_CATEGORIES;
  });

  const [promosList, setPromosList] = useState<any[]>(() => {
    try {
      const cached = localStorage.getItem('parva_promos_list');
      if (cached) {
        const parsed = JSON.parse(cached);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch (e) {
      console.error(e);
    }
    return HERO_PROMOS;
  });

  // Leads list for CSV extraction
  const [leadsList, setLeadsList] = useState<any[]>(() => {
    const cached = localStorage.getItem('parva_leads_list');
    if (cached) return JSON.parse(cached);
    // Seed initial leads so the CSV file and analytics charts look amazing!
    const initialLeads = [
      { id: 'lead-1', name: 'Rohan Malhotra', phone: '9812345678', email: 'rohan.m@gmail.com', city: 'Mumbai', vendorName: 'Royal Grand Pavilion', budget: 180000, timestamp: '2026-07-07 14:32:10' },
      { id: 'lead-2', name: 'Ananya Goel', phone: '9922334455', email: 'ananya@yahoo.com', city: 'Delhi NCR', vendorName: 'Saffron & Spice Gourmet Catering', budget: 95000, timestamp: '2026-07-08 10:15:45' }
    ];
    localStorage.setItem('parva_leads_list', JSON.stringify(initialLeads));
    return initialLeads;
  });

  // App metrics
  const [loginsCount, setLoginsCount] = useState<number>(() => {
    return Number(localStorage.getItem('parva_logins_count') || '14');
  });

  // Real-time synchronization for Vendors and Promos from Firestore
  useEffect(() => {
    const db = getDb();
    
    // Listen for Vendors collection
    const unsubscribeVendors = onSnapshot(collection(db, 'vendors'), (snapshot) => {
      if (!snapshot.empty) {
        const vendorsData = snapshot.docs.map(doc => ({ 
          id: doc.id, 
          ...doc.data() 
        } as Vendor));
        setVendors(vendorsData);
        localStorage.setItem('parva_vendors_list', JSON.stringify(vendorsData));
      }
    }, (error) => {
      console.warn("Vendors sync error (might be offline):", error);
    });

    // Listen for Promos collection
    const unsubscribePromos = onSnapshot(collection(db, 'promos'), (snapshot) => {
      if (!snapshot.empty) {
        const promosData = snapshot.docs.map(doc => ({ 
          id: doc.id, 
          ...doc.data() 
        }));
        setPromosList(promosData);
        localStorage.setItem('parva_promos_list', JSON.stringify(promosData));
      }
    }, (error) => {
      console.warn("Promos sync error (might be offline):", error);
    });

    return () => {
      unsubscribeVendors();
      unsubscribePromos();
    };
  }, []);

  // Location detection logic
  const detectLocation = () => {
    if ("geolocation" in navigator) {
      navigator.geolocation.getCurrentPosition((position) => {
        // In a real app, we would use reverse geocoding to get the city
        // For this prototype, we'll simulate finding Mumbai/Pune based on proximity
        const lat = position.coords.latitude;
        const lon = position.coords.longitude;
        
        // Simulating Mumbai detection
        if (lat > 18 && lat < 20 && lon > 72 && lon < 74) {
          setCurrentCity('Mumbai');
          showNotification('📍 Home location detected: Mumbai');
        } else {
          showNotification('📍 Location detected! Showing vendors near you.');
        }
      }, (error) => {
        console.error("Location error:", error);
        showNotification('Unable to detect location. Please select manually.');
      });
    }
  };

  useEffect(() => {
    if (localStorage.getItem('parva_location_detected') !== 'true') {
      detectLocation();
      localStorage.setItem('parva_location_detected', 'true');
    }
  }, []);
  // Search and Filter State
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedExploreCategory, setSelectedExploreCategory] = useState<string>('all');
  const [exploreOccasion, setExploreOccasion] = useState<string>('All');
  const [priceRange, setPriceRange] = useState<number>(200000);
  const [selectedServices, setSelectedServices] = useState<any[]>([]);
  const [sortBy, setSortBy] = useState<'rating' | 'trust' | 'priceAsc' | 'priceDesc'>('trust');

  // Event planning matcher states
  const [planningEventType, setPlanningEventType] = useState('Wedding');
  const [planningStartDate, setPlanningStartDate] = useState<string>(() => {
    return localStorage.getItem('parva_planning_start_date') || new Date().toISOString().split('T')[0];
  });
  const [planningEndDate, setPlanningEndDate] = useState<string>(() => {
    return localStorage.getItem('parva_planning_end_date') || new Date().toISOString().split('T')[0];
  });
  const [planningGuestSize, setPlanningGuestSize] = useState<number>(() => {
    return Number(localStorage.getItem('parva_planning_guest_size') || '100');
  });
  const [planningBudget, setPlanningBudget] = useState<number>(() => {
    return Number(localStorage.getItem('parva_planning_budget') || '500000');
  });

  // Compatibility aliases for older components
  const planningDate = planningStartDate;
  const setPlanningDate = setPlanningStartDate;

  const [minPrice, setMinPrice] = useState(0);
  const [maxPrice, setMaxPrice] = useState(200000);
  const [isPlannerActive, setIsPlannerActive] = useState(true);

  useEffect(() => {
    localStorage.setItem('parva_planning_start_date', planningStartDate);
    localStorage.setItem('parva_planning_end_date', planningEndDate);
    localStorage.setItem('parva_planning_guest_size', String(planningGuestSize));
    localStorage.setItem('parva_planning_budget', String(planningBudget));
  }, [planningStartDate, planningEndDate, planningGuestSize, planningBudget]);

  // Unified planner package slots
  const [plannerHall, setPlannerHall] = useState<Vendor | null>(() => {
    try {
      const cached = localStorage.getItem('parva_vendors_list');
      const vList = cached ? JSON.parse(cached) : VENDORS;
      return vList && vList[0] ? vList[0] : null;
    } catch (e) {
      return VENDORS[0] || null;
    }
  });
  const [plannerCatering, setPlannerCatering] = useState<Vendor | null>(() => {
    try {
      const cached = localStorage.getItem('parva_vendors_list');
      const vList = cached ? JSON.parse(cached) : VENDORS;
      return vList && vList[4] ? vList[4] : (vList && vList[0] ? vList[0] : null);
    } catch (e) {
      return VENDORS[4] || VENDORS[0] || null;
    }
  });
  const [plannerDJ, setPlannerDJ] = useState<Vendor | null>(null);
  const [plannerDecor, setPlannerDecor] = useState<Vendor | null>(() => {
    try {
      const cached = localStorage.getItem('parva_vendors_list');
      const vList = cached ? JSON.parse(cached) : VENDORS;
      return vList && vList[1] ? vList[1] : null;
    } catch (e) {
      return VENDORS[1] || null;
    }
  });
  const [plannerPhoto, setPlannerPhoto] = useState<Vendor | null>(null);
  const [plannerMakeup, setPlannerMakeup] = useState<Vendor | null>(null);
  const [plannerCake, setPlannerCake] = useState<Vendor | null>(null);
  const [plannerFun, setPlannerFun] = useState<Vendor | null>(null);

  // Sync planner slots when vendors data changes
  useEffect(() => {
    const syncSlot = (slot: Vendor | null, category: string) => {
      if (!slot) return null;
      const updatedVendor = vendors.find(v => v.id === slot.id);
      return updatedVendor || null;
    };

    setPlannerHall(syncSlot(plannerHall, 'Banquet Hall'));
    setPlannerCatering(syncSlot(plannerCatering, 'Catering'));
    setPlannerDJ(syncSlot(plannerDJ, 'DJ'));
    setPlannerDecor(syncSlot(plannerDecor, 'Decorator'));
    setPlannerPhoto(syncSlot(plannerPhoto, 'Photographer'));
    setPlannerMakeup(syncSlot(plannerMakeup, 'Makeup Artist'));
    setPlannerCake(syncSlot(plannerCake, 'Cake & Desserts'));
    setPlannerFun(syncSlot(plannerFun, 'Fun & Entertainment'));
  }, [vendors]);

  // Vendor Detail Sheet State
  const [selectedVendor, setSelectedVendor] = useState<Vendor | null>(null);

  // Wishlist state
  const [wishlist, setWishlist] = useState<string[]>(['v1', 'v3']);

  // Bundling State
  const [bundledItems, setBundledItems] = useState<{ vendor: Vendor; service: VendorServiceItem }[]>(() => {
    try {
      const cached = localStorage.getItem('parva_vendors_list');
      const vList = cached ? JSON.parse(cached) : VENDORS;
      const items: { vendor: Vendor; service: VendorServiceItem }[] = [];
      
      if (vList && vList[0] && vList[0].services && vList[0].services[0]) {
        items.push({ vendor: vList[0], service: vList[0].services[0] });
      }
      if (vList && vList[4] && vList[4].services && vList[4].services[0]) {
        items.push({ vendor: vList[4], service: vList[4].services[0] });
      }
      if (vList && vList[1] && vList[1].services && vList[1].services[0]) {
        items.push({ vendor: vList[1], service: vList[1].services[0] });
      }
      return items;
    } catch (e) {
      const items: { vendor: Vendor; service: VendorServiceItem }[] = [];
      if (VENDORS[0] && VENDORS[0].services && VENDORS[0].services[0]) {
        items.push({ vendor: VENDORS[0], service: VENDORS[0].services[0] });
      }
      if (VENDORS[4] && VENDORS[4].services && VENDORS[4].services[0]) {
        items.push({ vendor: VENDORS[4], service: VENDORS[4].services[0] });
      }
      if (VENDORS[1] && VENDORS[1].services && VENDORS[1].services[0]) {
        items.push({ vendor: VENDORS[1], service: VENDORS[1].services[0] });
      }
      return items;
    }
  });

  // Seeding initial past booking so the tab is highly visual
  const [bookings, setBookings] = useState<Booking[]>(() => {
    try {
      const cached = localStorage.getItem('parva_vendors_list');
      const vList = cached ? JSON.parse(cached) : VENDORS;
      const targetVendor = vList && vList[4] ? vList[4] : (vList && vList[0] ? vList[0] : null);
      if (targetVendor && targetVendor.services && targetVendor.services[0]) {
        return [
          {
            id: 'b-old-1',
            vendor: targetVendor,
            selectedServices: [targetVendor.services[0]],
            eventDate: '2026-05-19',
            eventType: 'Engagement',
            status: 'Completed',
            totalPrice: 120000,
            bundleDiscount: 0,
            finalPrice: 120000,
            paymentStatus: 'Paid',
            bookingIdString: 'PRV-5839-204'
          }
        ];
      }
    } catch (e) {
      console.error(e);
    }
    return [];
  });

  // Messages / Chat State
  const [chatThreads, setChatThreads] = useState<ChatThread[]>(() => {
    try {
      const cached = localStorage.getItem('parva_vendors_list');
      const vList = cached ? JSON.parse(cached) : VENDORS;
      const threads: ChatThread[] = [];
      if (vList && vList[0]) {
        threads.push({
          vendor: vList[0],
          lastMessage: INITIAL_CHAT_MESSAGES[2],
          unreadCount: 1
        });
      }
      if (vList && vList[2]) {
        threads.push({
          vendor: vList[2],
          lastMessage: INITIAL_CHAT_MESSAGES[3],
          unreadCount: 0
        });
      }
      return threads;
    } catch (e) {
      console.error(e);
    }
    return [];
  });
  const [activeChatVendorId, setActiveChatVendorId] = useState<string | null>(null);
  const [newMessageText, setNewMessageText] = useState('');
  const [isVendorTyping, setIsVendorTyping] = useState(false);

  // Success Notification state (for bundling/booking checkouts)
  const [successNotification, setSuccessNotification] = useState<string | null>(null);

  // Hero Carousel State
  const [heroIndex, setHeroIndex] = useState(0);

  // User Auth & Quick Registration Form state
  const [loginName, setLoginName] = useState('');
  const [loginPhone, setLoginPhone] = useState('');
  const [loginEmail, setLoginEmail] = useState('');
  const [loginCity, setLoginCity] = useState('Mumbai');
  const [loginIsAdminChecked, setLoginIsAdminChecked] = useState(false);
  const [loginAdminEmail, setLoginAdminEmail] = useState('');
  const [loginAdminPassword, setLoginAdminPassword] = useState('');

  // Admin Dashboard Sub-tab management
  const [adminSubTab, setAdminSubTab] = useState<'dashboard' | 'onboard' | 'categories' | 'leads'>('dashboard');
  
  // Admin Vendor Onboarding & Modification (CRUD) state
  const [editingVendorId, setEditingVendorId] = useState<string | null>(null);
  const [adminVendorName, setAdminVendorName] = useState('');
  const [adminVendorCategory, setAdminVendorCategory] = useState('Banquet Hall');
  const [adminVendorLocation, setAdminVendorLocation] = useState('Mumbai');
  const [adminVendorPrice, setAdminVendorPrice] = useState('');
  const [adminVendorRating, setAdminVendorRating] = useState('4.8');
  const [adminVendorTrust, setAdminVendorTrust] = useState('95');
  const [adminVendorVideoUrl, setAdminVendorVideoUrl] = useState('');
  const [adminVendorImage1, setAdminVendorImage1] = useState('');
  const [adminVendorImage2, setAdminVendorImage2] = useState('');
  const [adminVendorImage3, setAdminVendorImage3] = useState('');
  const [adminVendorService1Name, setAdminVendorService1Name] = useState('');
  const [adminVendorService1Price, setAdminVendorService1Price] = useState('');
  const [adminVendorService2Name, setAdminVendorService2Name] = useState('');
  const [adminVendorService2Price, setAdminVendorService2Price] = useState('');

  // Admin Marketing Banners (CRUD) state
  const [adminPromoTitle, setAdminPromoTitle] = useState('');
  const [adminPromoBadge, setAdminPromoBadge] = useState('Limited Offer');
  const [adminPromoTag, setAdminPromoTag] = useState('Wedding');
  const [adminPromoDiscount, setAdminPromoDiscount] = useState('15% Off');
  const [adminPromoImage, setAdminPromoImage] = useState('');

  // Admin Occasions Categories (CRUD) state
  const [adminCategoryName, setAdminCategoryName] = useState('');
  const [adminCategoryImage, setAdminCategoryImage] = useState('');

  // New fully editable states for Admin Vendors
  const [adminVendorTagline, setAdminVendorTagline] = useState('');
  const [adminVendorDescription, setAdminVendorDescription] = useState('');
  const [adminVendorFeatures, setAdminVendorFeatures] = useState('');
  const [adminVendorDistance, setAdminVendorDistance] = useState('1.5 km');
  const [adminVendorResponseTime, setAdminVendorResponseTime] = useState('< 15 mins');
  const [adminVendorVerified, setAdminVendorVerified] = useState(true);
  const [adminVendorPhone, setAdminVendorPhone] = useState('');
  const [adminVendorWhatsapp, setAdminVendorWhatsapp] = useState('');
  const [adminVendorInstagram, setAdminVendorInstagram] = useState('');
  const [adminVendorFounder, setAdminVendorFounder] = useState('');
  const [adminVendorExperience, setAdminVendorExperience] = useState('');

  // Razorpay payment portal simulation state
  const [isRazorpayOpen, setIsRazorpayOpen] = useState(false);
  const [razorpayAmount, setRazorpayAmount] = useState(4999);
  const [razorpayStatus, setRazorpayStatus] = useState<'idle' | 'processing' | 'success'>('idle');
  const [razorpayUpi, setRazorpayUpi] = useState('thegritfuel@okhdfcbank');
  const [razorpayMethod, setRazorpayMethod] = useState<'upi' | 'card'>('upi');
  const [razorpayPurpose, setRazorpayPurpose] = useState<'premium' | 'connection'>('premium');
  const [pendingCheckoutBooking, setPendingCheckoutBooking] = useState<any | null>(null);

  // Coupon code states
  const [couponCode, setCouponCode] = useState('');
  const [couponApplied, setCouponApplied] = useState(false);
  const [couponDiscount, setCouponDiscount] = useState(0); // flat Rs discount
  const [couponMessage, setCouponMessage] = useState('');

  // Auto-scroll hero carousel
  useEffect(() => {
    if (promosList.length === 0) return;
    const timer = setInterval(() => {
      setHeroIndex((prev) => (prev + 1) % promosList.length);
    }, 5500);
    return () => clearInterval(timer);
  }, [promosList.length]);

  // Handle Wishlist Toggle
  const handleToggleWishlist = (vendorId: string, e?: React.MouseEvent) => {
    if (e) {
      e.stopPropagation();
    }
    setWishlist((prev = []) =>
      prev.includes(vendorId) ? prev.filter((id) => id !== vendorId) : [...prev, vendorId]
    );
    showNotification('Wishlist updated!');
  };

  // Helper to show temporary notification
  const showNotification = (msg: string) => {
    setSuccessNotification(msg);
    setTimeout(() => {
      setSuccessNotification(null);
    }, 3000);
  };

  // Event Planner Slot Actions
  const handleRemoveSlot = (category: 'Banquet Hall' | 'Catering' | 'DJ' | 'Decorator' | 'Photographer' | 'Makeup Artist' | 'Cake & Desserts' | 'Fun & Entertainment') => {
    if (category === 'Banquet Hall') setPlannerHall(null);
    else if (category === 'Catering') setPlannerCatering(null);
    else if (category === 'DJ') setPlannerDJ(null);
    else if (category === 'Decorator') setPlannerDecor(null);
    else if (category === 'Photographer') setPlannerPhoto(null);
    else if (category === 'Makeup Artist') setPlannerMakeup(null);
    else if (category === 'Cake & Desserts') setPlannerCake(null);
    else if (category === 'Fun & Entertainment') setPlannerFun(null);

    // Also remove any bundled services of vendors belonging to this category
    setBundledItems((prev) => prev.filter((item) => item.vendor.category !== category));
    showNotification(`Removed ${category} from your plan`);
  };

  const handleChooseForPlanner = (vendor: Vendor, e?: any) => {
    if (e && e.stopPropagation) {
      e.stopPropagation();
    }

    // Verify availability
    if (!isVendorAvailable(vendor.id, planningDate)) {
      showNotification(`⚠️ ${vendor.name} is booked on ${planningDate}.`);
      return;
    }

    if (vendor.category === 'Banquet Hall') {
      const maxCap = vendor.id === 'v1' ? 1200 : vendor.id === 'v7' ? 450 : 1000;
      if (planningGuestSize > maxCap) {
        showNotification(`⚠️ guest count (${planningGuestSize}) exceeds max capacity (${maxCap}).`);
        return;
      }
      const isSelected = plannerHall?.id === vendor.id;
      if (isSelected) {
        setPlannerHall(null);
        setBundledItems((prev) => prev.filter((item) => item.vendor.id !== vendor.id));
        showNotification('Removed Banquet Hall from plan');
      } else {
        setPlannerHall(vendor);
        setBundledItems((prev) => {
          const alreadyIn = prev.some((item) => item.vendor.id === vendor.id);
          if (alreadyIn) return prev;
          return [...prev, { vendor, service: vendor.services[0] }];
        });
        showNotification(`Selected ${vendor.name} as Venue Hall`);
      }
    } else if (vendor.category === 'Catering') {
      const isSelected = plannerCatering?.id === vendor.id;
      if (isSelected) {
        setPlannerCatering(null);
        setBundledItems((prev) => prev.filter((item) => item.vendor.id !== vendor.id));
        showNotification('Removed Caterer from plan');
      } else {
        setPlannerCatering(vendor);
        setBundledItems((prev) => {
          const alreadyIn = prev.some((item) => item.vendor.id === vendor.id);
          if (alreadyIn) return prev;
          return [...prev, { vendor, service: vendor.services[0] }];
        });
        showNotification(`Selected ${vendor.name} as Caterer`);
      }
    } else if (vendor.category === 'DJ') {
      const isSelected = plannerDJ?.id === vendor.id;
      if (isSelected) {
        setPlannerDJ(null);
        setBundledItems((prev) => prev.filter((item) => item.vendor.id !== vendor.id));
        showNotification('Removed DJ from plan');
      } else {
        setPlannerDJ(vendor);
        setBundledItems((prev) => {
          const alreadyIn = prev.some((item) => item.vendor.id === vendor.id);
          if (alreadyIn) return prev;
          return [...prev, { vendor, service: vendor.services[0] }];
        });
        showNotification(`Selected ${vendor.name} as DJ`);
      }
    } else if (vendor.category === 'Decorator') {
      const isSelected = plannerDecor?.id === vendor.id;
      if (isSelected) {
        setPlannerDecor(null);
        setBundledItems((prev) => prev.filter((item) => item.vendor.id !== vendor.id));
        showNotification('Removed Decorator from plan');
      } else {
        setPlannerDecor(vendor);
        setBundledItems((prev) => {
          const alreadyIn = prev.some((item) => item.vendor.id === vendor.id);
          if (alreadyIn) return prev;
          return [...prev, { vendor, service: vendor.services[0] }];
        });
        showNotification(`Selected ${vendor.name} as Decorator`);
      }
    } else if (vendor.category === 'Photographer') {
      const isSelected = plannerPhoto?.id === vendor.id;
      if (isSelected) {
        setPlannerPhoto(null);
        setBundledItems((prev) => prev.filter((item) => item.vendor.id !== vendor.id));
        showNotification('Removed Photographer from plan');
      } else {
        setPlannerPhoto(vendor);
        setBundledItems((prev) => {
          const alreadyIn = prev.some((item) => item.vendor.id === vendor.id);
          if (alreadyIn) return prev;
          return [...prev, { vendor, service: vendor.services[0] }];
        });
        showNotification(`Selected ${vendor.name} as Photographer`);
      }
    } else if (vendor.category === 'Makeup Artist') {
      const isSelected = plannerMakeup?.id === vendor.id;
      if (isSelected) {
        setPlannerMakeup(null);
        setBundledItems((prev) => prev.filter((item) => item.vendor.id !== vendor.id));
        showNotification('Removed Makeup Artist from plan');
      } else {
        setPlannerMakeup(vendor);
        setBundledItems((prev) => {
          const alreadyIn = prev.some((item) => item.vendor.id === vendor.id);
          if (alreadyIn) return prev;
          return [...prev, { vendor, service: vendor.services[0] }];
        });
        showNotification(`Selected ${vendor.name} as Makeup Artist`);
      }
    } else if (vendor.category === 'Cake & Desserts') {
      const isSelected = plannerCake?.id === vendor.id;
      if (isSelected) {
        setPlannerCake(null);
        setBundledItems((prev) => prev.filter((item) => item.vendor.id !== vendor.id));
        showNotification('Removed Cake Designer from plan');
      } else {
        setPlannerCake(vendor);
        setBundledItems((prev) => {
          const alreadyIn = prev.some((item) => item.vendor.id === vendor.id);
          if (alreadyIn) return prev;
          return [...prev, { vendor, service: vendor.services[0] }];
        });
        showNotification(`Selected ${vendor.name} as Cake Designer`);
      }
    } else if (vendor.category === 'Fun & Entertainment') {
      const isSelected = plannerFun?.id === vendor.id;
      if (isSelected) {
        setPlannerFun(null);
        setBundledItems((prev) => prev.filter((item) => item.vendor.id !== vendor.id));
        showNotification('Removed Fun activity from plan');
      } else {
        setPlannerFun(vendor);
        setBundledItems((prev) => {
          const alreadyIn = prev.some((item) => item.vendor.id === vendor.id);
          if (alreadyIn) return prev;
          return [...prev, { vendor, service: vendor.services[0] }];
        });
        showNotification(`Selected ${vendor.name} as Fun Entertainer`);
      }
    }
  };

  const handleBookPlannerPackage = () => {
    const activeSlots: Vendor[] = [];
    if (plannerHall) activeSlots.push(plannerHall);
    if (plannerCatering) activeSlots.push(plannerCatering);
    if (plannerDJ) activeSlots.push(plannerDJ);
    if (plannerDecor) activeSlots.push(plannerDecor);
    if (plannerPhoto) activeSlots.push(plannerPhoto);
    if (plannerMakeup) activeSlots.push(plannerMakeup);
    if (plannerCake) activeSlots.push(plannerCake);
    if (plannerFun) activeSlots.push(plannerFun);

    if (activeSlots.length === 0) {
      showNotification('Please choose at least 1 vendor for your event plan.');
      return;
    }

    // Double check availability of all selected slots
    const unavailableSlots = activeSlots.filter(v => !isVendorAvailable(v.id, planningDate));
    if (unavailableSlots.length > 0) {
      showNotification(`⚠️ Please swap ${unavailableSlots[0].name}. It is booked on ${planningDate}.`);
      return;
    }

    // Create Booking objects
    const newBookings: Booking[] = activeSlots.map((vendor, idx) => {
      // Find the services selected for this vendor in bundledItems
      const vendorServices = bundledItems
        .filter((item) => item.vendor.id === vendor.id)
        .map((item) => item.service);

      // Fallback to default service if none selected
      const selectedServices = vendorServices.length > 0 ? vendorServices : [vendor.services[0]];

      // Calculate base price
      const price = selectedServices.reduce((total, svc) => {
        if (vendor.category === 'Catering') {
          return total + (svc.price * planningGuestSize);
        }
        return total + svc.price;
      }, 0);

      // Calculate bundle discount (e.g. 1 slot = 0%, 2 slots = 8%, 3 slots = 15%, 4 slots = 22%)
      let discountPct = 0;
      if (activeSlots.length === 2) discountPct = 8;
      else if (activeSlots.length === 3) discountPct = 15;
      else if (activeSlots.length >= 4) discountPct = 22;

      const discountAmt = Math.round((price * discountPct) / 100);
      const finalPrice = price - discountAmt;

      return {
        id: `b-plan-${Date.now()}-${idx}`,
        vendor,
        selectedServices,
        eventDate: planningDate,
        eventType: planningEventType,
        status: 'Confirmed',
        totalPrice: price,
        bundleDiscount: discountPct,
        finalPrice: finalPrice,
        paymentStatus: 'Paid',
        bookingIdString: `PRV-PLAN-${Math.floor(1000 + Math.random() * 9000)}`
      };
    });

    setBookings(prev => [...newBookings, ...prev]);
    
    // Clear slots
    setPlannerHall(null);
    setPlannerCatering(null);
    setPlannerDJ(null);
    setPlannerDecor(null);
    setPlannerPhoto(null);
    setPlannerMakeup(null);
    setPlannerCake(null);
    setPlannerFun(null);
    setBundledItems([]); // Clear active bundle items

    // Switch to Bookings Tab
    setActiveTab('bookings');
    showNotification('🎉 Your Unified Celebration Package has been booked successfully!');
  };

  // Coupon application handler
  const handleApplyCoupon = () => {
    const code = couponCode.trim().toUpperCase();
    if (code === 'WELCOME10') {
      setCouponApplied(true);
      setCouponDiscount(10);
      setCouponMessage('🎟️ Coupon "WELCOME10" applied! ₹10 flat discount on connection fee.');
      showNotification('🎟️ Coupon applied successfully!');
    } else if (code === 'FREE99' || code === 'PARVA100') {
      setCouponApplied(true);
      setCouponDiscount(99);
      setCouponMessage('🎟️ Coupon "FREE99" applied! Connection fee is now 100% FREE!');
      showNotification('🎉 Connection fee is now free!');
    } else if (code === 'PARVA50') {
      setCouponApplied(true);
      setCouponDiscount(50);
      setCouponMessage('🎟️ Coupon "PARVA50" applied! ₹50 flat discount on connection fee.');
      showNotification('🎟️ Coupon applied successfully!');
    } else {
      setCouponApplied(false);
      setCouponDiscount(0);
      setCouponMessage('❌ Invalid coupon code. Try WELCOME10, PARVA50 or FREE99!');
    }
  };

  // Bundling Actions
  const handleAddServiceToBundle = (vendor: Vendor, service: VendorServiceItem) => {
    // Check if service already added
    const alreadyAdded = bundledItems.some(
      (item) => item.vendor.id === vendor.id && item.service.name === service.name
    );
    if (alreadyAdded) return;

    setBundledItems((prev) => [...prev, { vendor, service }]);

    // Synchronize to planner slot
    if (vendor.category === 'Banquet Hall') setPlannerHall(vendor);
    else if (vendor.category === 'Catering') setPlannerCatering(vendor);
    else if (vendor.category === 'DJ') setPlannerDJ(vendor);
    else if (vendor.category === 'Decorator') setPlannerDecor(vendor);
    else if (vendor.category === 'Photographer') setPlannerPhoto(vendor);
    else if (vendor.category === 'Makeup Artist') setPlannerMakeup(vendor);
    else if (vendor.category === 'Cake & Desserts') setPlannerCake(vendor);
    else if (vendor.category === 'Fun & Entertainment') setPlannerFun(vendor);

    showNotification(`"${service.name}" added to your bundle!`);
  };

  const handleRemoveServiceFromBundle = (vendorId: string, serviceName: string) => {
    setBundledItems((prev) => {
      const updated = prev.filter((item) => !(item.vendor.id === vendorId && item.service.name === serviceName));
      
      // If no services are left for this vendor, empty the planner slot
      const hasServicesLeft = updated.some((item) => item.vendor.id === vendorId);
      if (!hasServicesLeft) {
        const vendor = VENDORS.find(v => v.id === vendorId);
        if (vendor) {
          if (vendor.category === 'Banquet Hall') setPlannerHall(null);
          else if (vendor.category === 'Catering') setPlannerCatering(null);
          else if (vendor.category === 'DJ') setPlannerDJ(null);
          else if (vendor.category === 'Decorator') setPlannerDecor(null);
          else if (vendor.category === 'Photographer') setPlannerPhoto(null);
          else if (vendor.category === 'Makeup Artist') setPlannerMakeup(null);
          else if (vendor.category === 'Cake & Desserts') setPlannerCake(null);
          else if (vendor.category === 'Fun & Entertainment') setPlannerFun(null);
        }
      }
      return updated;
    });
    showNotification('Service removed from bundle');
  };

  const handleApplyPlanToCustom = (planVendors: { [category: string]: Vendor }) => {
    // Clear existing selections and assign new ones
    setPlannerHall(planVendors['Banquet Hall'] || null);
    setPlannerCatering(planVendors['Catering'] || null);
    setPlannerDJ(planVendors['DJ'] || null);
    setPlannerDecor(planVendors['Decorator'] || null);
    setPlannerPhoto(planVendors['Photographer'] || null);
    setPlannerMakeup(planVendors['Makeup Artist'] || null);
    setPlannerCake(planVendors['Cake & Desserts'] || null);
    setPlannerFun(planVendors['Fun & Entertainment'] || null);

    // Rebuild bundled items
    const newBundled: { vendor: Vendor; service: VendorServiceItem }[] = [];
    Object.entries(planVendors).forEach(([cat, vendor]) => {
      if (vendor && vendor.services && vendor.services[0]) {
        newBundled.push({ vendor, service: vendor.services[0] });
      }
    });
    setBundledItems(newBundled);
    showNotification('AI Smart-Plan loaded into custom slots! You can now customize each selection.');
  };

  const handleBookDirectPlan = (planName: string, totalCost: number, vendors: Vendor[]) => {
    // Check if any vendor is unavailable
    const unavailable = vendors.filter(v => !isVendorAvailable(v.id, planningDate));
    if (unavailable.length > 0) {
      showNotification(`⚠️ Please swap ${unavailable[0].name}. It is booked on ${planningDate}.`);
      return;
    }

    // Build bookings
    const newBookings: Booking[] = vendors.map((vendor, idx) => {
      const selectedServices = [vendor.services[0]];
      const price = selectedServices.reduce((total, svc) => {
        if (vendor.category === 'Catering') {
          return total + (svc.price * planningGuestSize);
        }
        return total + svc.price;
      }, 0);

      let discountPct = 22; // Bulk discount
      const discountAmt = Math.round((price * discountPct) / 100);
      const finalPrice = price - discountAmt;

      return {
        id: `b-ai-${Date.now()}-${idx}`,
        vendor,
        selectedServices,
        eventDate: planningDate,
        eventType: planningEventType,
        status: 'Confirmed',
        totalPrice: price,
        bundleDiscount: discountPct,
        finalPrice: finalPrice,
        paymentStatus: 'Paid',
        bookingIdString: `PRV-AI-${Math.floor(1000 + Math.random() * 9000)}`
      };
    });

    setBookings(prev => [...newBookings, ...prev]);

    // Clear active custom selections
    setPlannerHall(null);
    setPlannerCatering(null);
    setPlannerDJ(null);
    setPlannerDecor(null);
    setPlannerPhoto(null);
    setPlannerMakeup(null);
    setPlannerCake(null);
    setPlannerFun(null);
    setBundledItems([]);

    // Go to Bookings tab
    setActiveTab('bookings');
    showNotification(`🎉 Congratulations! Your AI ${planName} has been booked!`);
  };

  // Handle Voice results
  const handleVoiceSearchResult = (result: string) => {
    setSearchQuery(result);
    setSelectedExploreCategory('all');
    setActiveTab('explore');
    showNotification(`Voice query: "${result}"`);
  };

  // Confirm booking checkout
  const handleConfirmBooking = (eventType: string) => {
    if (bundledItems.length === 0) return;

    // Calculate bundle original & discount
    const originalTotal = bundledItems.reduce((acc, item) => acc + item.service.price, 0);
    let discountPercentage = 0;
    if (bundledItems.length === 2) discountPercentage = 8;
    else if (bundledItems.length === 3) discountPercentage = 15;
    else if (bundledItems.length >= 4) discountPercentage = 22;

    const discountAmount = Math.round((originalTotal * discountPercentage) / 100);
    const finalTotal = originalTotal - discountAmount;

    // Create new Booking item
    const newBooking: Booking = {
      id: `b-new-${Date.now()}`,
      vendor: bundledItems[0].vendor, // Primary vendor (representative)
      selectedServices: bundledItems.map((item) => item.service),
      eventDate: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString().split('T')[0], // 14 days from now
      eventType,
      status: 'Pending',
      totalPrice: originalTotal,
      bundleDiscount: discountAmount,
      finalPrice: finalTotal,
      paymentStatus: 'Partially Paid',
      bookingIdString: `PRV-${Math.floor(1000 + Math.random() * 9000)}-${Math.floor(100 + Math.random() * 900)}`
    };

    setBookings((prev) => [newBooking, ...prev]);
    setBundledItems([]); // Clear active bundle console
    setActiveTab('bookings');
    showNotification('Premium Event Bundle Booked Successfully!');
  };

  // Chat/Messaging Handlers
  const handleSelectThread = (vendorId: string) => {
    setActiveChatVendorId(vendorId);
    // Mark as read
    setChatThreads((prev) =>
      prev.map((t) => (t.vendor.id === vendorId ? { ...t, unreadCount: 0 } : t))
    );
  };

  // Chat message submission with realistic simulated vendor response!
  const handleSendMessage = () => {
    if (!newMessageText.trim() || !activeChatVendorId) return;

    // Append user message
    const userMsg: ChatMessage = {
      id: `user-m-${Date.now()}`,
      vendorId: activeChatVendorId,
      sender: 'user',
      text: newMessageText,
      timestamp: new Date().toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })
    };

    // Update state
    INITIAL_CHAT_MESSAGES.push(userMsg); // Push to standard logs
    setNewMessageText('');

    // Trigger typing delay
    setIsVendorTyping(true);

    setTimeout(() => {
      setIsVendorTyping(false);
      let replyText = "Thank you for writing to us! We are checking our master schedule for the date and will revert with a formal proposal shortly. We can also provide complimentary catering testing samples.";
      
      if (activeChatVendorId === 'v1') {
        replyText = "That sounds perfect, Devansh! We can certainly lock that date with a 15% booking deposit. I have updated our sales manager to reach out to you directly.";
      } else if (activeChatVendorId === 'v3') {
        replyText = "Absolutely! We do offer a discounted rate for our high-end 4K Cinematic drone films when bundled with the catering or decorators. Let's arrange a call today!";
      }

      const vendorMsg: ChatMessage = {
        id: `vendor-m-${Date.now()}`,
        vendorId: activeChatVendorId,
        sender: 'vendor',
        text: replyText,
        timestamp: new Date().toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })
      };

      INITIAL_CHAT_MESSAGES.push(vendorMsg);

      // Update thread lastMessage
      setChatThreads((prev) =>
        prev.map((t) =>
          t.vendor.id === activeChatVendorId
            ? { ...t, lastMessage: vendorMsg, unreadCount: 0 }
            : t
        )
      );
    }, 2200);
  };

  // Determine event suitability for Zomato-style precise matching
  const isVendorSuitedForEvent = (vendor: Vendor, eventType: string): boolean => {
    const et = (eventType || '').toLowerCase();
    const cat = (vendor.category || '').toLowerCase();
    
    if (et === 'wedding' || et === 'marriage') {
      // Marriage/Wedding needs grand elements: Halls, Decorators, Photo, Cinema, Makeup, Catering, Cake, Event Planner
      return ['banquet hall', 'decorator', 'photographer', 'makeup artist', 'catering', 'cake & desserts', 'event planner'].includes(cat);
    }
    if (et === 'birthday') {
      // Birthday needs: DJ, Cakes, Fun, Catering, Decorators, Photographers, Event Planner. No grand halls or heavy bridal styling.
      if (vendor.id === 'v1') return false; // Royal grand pavilion is too large/expensive
      if (cat === 'makeup artist') return false; // No heavy bridal styling needed
      return ['dj', 'cake & desserts', 'fun & entertainment', 'catering', 'decorator', 'photographer', 'event planner'].includes(cat);
    }
    if (et === 'corporate') {
      // Corporate needs: Halls, Catering, DJ & Sound, Photo, Fun & Entertainment, Event Planner. No bridal makeup.
      if (cat === 'makeup artist') return false;
      return ['banquet hall', 'dj', 'catering', 'photographer', 'fun & entertainment', 'event planner'].includes(cat);
    }
    return true;
  };

  // Filter & Search computation
  const filteredVendors = vendors.filter((vendor) => {
    // City filter match (flexible includes for onboarding detailed locations)
    const matchesCity = (vendor.location || '').toLowerCase().includes((currentCity || '').toLowerCase());

    // Suitability check based on selected event type
    const matchesSuitability = isVendorSuitedForEvent(vendor, planningEventType);

    const matchesSearch =
      (vendor.name || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
      (vendor.category || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
      (vendor.tagline || '').toLowerCase().includes(searchQuery.toLowerCase());

    const matchesCategory =
      selectedExploreCategory === 'all' ||
      (vendor.category || '').toLowerCase() === selectedExploreCategory.toLowerCase();

    const matchesPrice = (vendor.basePrice || 0) <= priceRange;
    const matchesOccasion = exploreOccasion === 'All' || (Array.isArray(vendor.occasion) && vendor.occasion.some(o => o.toLowerCase() === exploreOccasion.toLowerCase()));

    // Filter by date availability
    const matchesAvailability = isVendorAvailable(vendor.id, planningStartDate, planningEndDate);
    
    // Filter by budget
    const matchesBudget = vendor.basePrice <= planningBudget;

    // Filter by guest size (for venues)
    const matchesGuestSize = vendor.category !== 'Banquet Hall' || 
      (!vendor.capacity || planningGuestSize <= vendor.capacity);

    return matchesCity && matchesSuitability && matchesSearch && matchesCategory && matchesPrice && matchesAvailability && matchesOccasion && matchesBudget && matchesGuestSize;
  }).sort((a, b) => {
    if (sortBy === 'rating') return b.rating - a.rating;
    if (sortBy === 'trust') return b.trustScore - a.trustScore;
    if (sortBy === 'priceAsc') return a.basePrice - b.basePrice;
    if (sortBy === 'priceDesc') return b.basePrice - a.basePrice;
    if (sortBy === 'distance') {
      const distA = parseFloat(a.distance) || 0;
      const distB = parseFloat(b.distance) || 0;
      return distA - distB;
    }
    return 0;
  });

  if (showSplash) {
    return <SplashCarousel onComplete={() => setShowSplash(false)} />;
  }

  return (
    <div className="min-h-screen bg-brand-bg flex flex-col max-w-md mx-auto shadow-2xl relative border-x border-brand-border overflow-hidden pb-24" id="parva-app-container">
      <Helmet>
        <title>{selectedExploreCategory === 'all' ? 'Explore Vendors | Parva Events' : `${selectedExploreCategory.charAt(0).toUpperCase() + selectedExploreCategory.slice(1)} Vendors | Parva Events`}</title>
        <meta name="description" content={`Find and book the best ${selectedExploreCategory === 'all' ? 'event' : selectedExploreCategory} vendors on Parva Events.`} />
      </Helmet>
      
      {/* 1. TOP APP BAR */}
      <header className="bg-white px-6 py-4 border-b border-brand-border sticky top-0 z-30 flex items-center justify-between" id="top-app-bar">
        {/* Greetings */}
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-brand-primary-light flex items-center justify-center text-brand-primary font-bold shadow-inner">
            {currentUser ? currentUser.name.charAt(0).toUpperCase() : 'G'}
          </div>
          <div>
            <h1 className="text-xs text-brand-text-secondary font-medium flex items-center gap-1">
              <span>Namaste, {currentUser ? currentUser.name.split(' ')[0] : 'Guest Planner'}</span>
              <span>👋</span>
            </h1>
            {/* Location selector trigger */}
            <button
              onClick={() => setIsLocationOpen(true)}
              className="flex items-center gap-1 text-brand-text font-bold text-sm hover:text-brand-primary transition mt-0.5"
              id="top-location-trigger"
            >
              <MapPin size={14} className="text-brand-primary" />
              <span>{currentCity}</span>
              <ChevronRight size={14} className="text-brand-primary rotate-90" />
            </button>
          </div>
        </div>

        {/* Action icons right side */}
        <div className="flex items-center gap-2">
          {/* Notifications */}
          <button
            onClick={() => showNotification('No new notifications')}
            className="p-2.5 hover:bg-gray-100 rounded-full text-brand-text transition relative"
            id="notification-bell"
          >
            <Bell size={18} />
            <span className="absolute top-1 right-1 w-2 h-2 rounded-full bg-brand-primary animate-ping" />
          </button>

          {/* Cart showing bundle count */}
          <button
            onClick={() => {
              setActiveTab('explore');
              // Smooth scroll to bundler block if any
              setTimeout(() => {
                const element = document.getElementById('bundling-console');
                if (element) {
                  element.scrollIntoView({ behavior: 'smooth' });
                }
              }, 100);
            }}
            className="p-2.5 bg-brand-primary-light text-brand-primary hover:bg-brand-primary hover:text-white rounded-full transition relative shadow-sm"
            id="cart-trigger"
          >
            <ShoppingCart size={18} />
            {bundledItems.length > 0 && (
              <span className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-brand-primary-dark text-white text-[10px] font-extrabold flex items-center justify-center border-2 border-white">
                {bundledItems.length}
              </span>
            )}
          </button>
        </div>
      </header>

      {/* SUCCESS NOTIFICATION TOAST */}
      <AnimatePresence>
        {successNotification && (
          <motion.div
            initial={{ opacity: 0, y: -50, scale: 0.9 }}
            animate={{ opacity: 1, y: 20, scale: 1 }}
            exit={{ opacity: 0, y: -20, scale: 0.9 }}
            className="fixed top-16 left-6 right-6 max-w-[340px] mx-auto bg-brand-text text-white px-4 py-3 rounded-xl shadow-xl z-50 flex items-center gap-2.5 border border-white/10"
            id="app-toast-alert"
          >
            <div className="w-5 h-5 rounded-full bg-brand-success flex items-center justify-center text-white shrink-0">
              <Check size={12} strokeWidth={3} />
            </div>
            <p className="text-sm font-semibold tracking-wide flex-1 leading-tight">{successNotification}</p>
          </motion.div>
        )}
      </AnimatePresence>

      {/* 2. DYNAMIC MAIN VIEWPORT */}
      <main className="flex-1 bg-brand-bg px-5 py-4 overflow-x-hidden">
        
        {/* ==================== TAB: HOME ==================== */}
        {activeTab === 'home' && (
          <div className="space-y-6" id="home-view-container">
            {/* Hero Auto-Scrolling Promo Carousel (Moved to Top) */}
            {promosList.length > 0 && (
              <div className="relative rounded-[24px] overflow-hidden shadow-xl border border-white/40 bg-white h-[200px] mx-[-4px]">
                <div className="absolute inset-0">
                  <img
                    src={promosList[heroIndex]?.image || 'https://images.unsplash.com/photo-1519225495810-7512c696505a?auto=format&fit=crop&q=80&w=600'}
                    alt={promosList[heroIndex]?.title}
                    className="w-full h-full object-cover"
                    referrerPolicy="no-referrer"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />
                </div>
                  {/* Promo Context */}
                  <div className="absolute inset-0 p-6 flex flex-col justify-end text-white z-10">
                    <div className="space-y-1">
                      <span className="bg-brand-primary text-[10px] font-black px-2 py-0.5 rounded uppercase tracking-widest">{promosList[heroIndex]?.badge || 'Exclusive'}</span>
                      <h2 className="text-xl font-black leading-tight drop-shadow-md">{promosList[heroIndex]?.title}</h2>
                      <p className="text-xs text-white/80 font-medium">{promosList[heroIndex]?.subtitle}</p>
                    </div>

                  {/* Index indicators */}
                  <div className="flex justify-end items-center mt-4">
                    <div className="flex gap-1.5">
                      {promosList.map((_, idx) => (
                        <button
                          key={idx}
                          onClick={() => setHeroIndex(idx)}
                          className={`w-2 h-2 rounded-full transition ${
                            heroIndex === idx ? 'bg-white w-4' : 'bg-white/45'
                          }`}
                        />
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Search area with Voice Search */}
            <div className="space-y-3">
              <div className="relative flex items-center">
                <input
                  type="text"
                  placeholder="Search for Wedding, Birthday, etc."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onFocus={() => {
                    setActiveTab('explore');
                  }}
                  className="w-full bg-white/60 backdrop-blur-md border border-white/60 hover:border-brand-primary focus:border-brand-primary focus:ring-4 focus:ring-brand-primary/10 outline-none py-4 pl-4 pr-12 rounded-[20px] text-sm font-bold text-brand-text shadow-lg shadow-black/[0.02] placeholder-gray-400 transition-all"
                  id="home-search-input"
                />
                <button
                  onClick={() => setIsVoiceOpen(true)}
                  className="absolute right-3.5 p-2 rounded-full hover:bg-gray-100 text-brand-primary transition"
                  title="Voice Search"
                  id="home-mic-btn"
                >
                  <Mic size={20} />
                </button>
              </div>

              {/* Quick trending tags */}
              <div className="flex gap-2 items-center overflow-x-auto py-1 no-scrollbar text-[11px]">
                <span className="text-brand-text-secondary font-black uppercase tracking-tighter shrink-0">Hot:</span>
                {["Luxe Wedding", "Birthday Decor", "Pool Party", "Cocktail DJ"].map((tag) => (
                  <button
                    key={tag}
                    onClick={() => {
                      setSearchQuery(tag);
                      setActiveTab('explore');
                    }}
                    className="bg-white/80 backdrop-blur-sm border border-white text-brand-text px-3.5 py-1.5 rounded-xl hover:bg-brand-primary hover:text-white hover:border-brand-primary transition shrink-0 font-bold shadow-sm"
                  >
                    {tag}
                  </button>
                ))}
              </div>
            </div>


            {/* Quick Horizontal Scroll Categories */}
            <div>
              <div className="flex justify-between items-center mb-3">
                <h3 className="font-bold text-brand-text text-base uppercase tracking-wider">Occasion Categories</h3>
                <span className="text-sm text-brand-primary font-semibold hover:underline cursor-pointer">View All</span>
              </div>
              <div className="flex gap-3 overflow-x-auto pb-2 snap-x">
                {QUICK_CATEGORIES.map((cat) => (
                  <button
                    key={cat.id}
                    onClick={() => {
                      setSelectedExploreCategory(cat.id);
                      setExploreOccasion(cat.name); // Set occasion filter too
                      setActiveTab('explore');
                    }}
                    className="flex flex-col items-center shrink-0 snap-center group"
                    id={`home-category-${cat.id}`}
                  >
                    <div className="w-16 h-16 rounded-[24px] overflow-hidden relative shadow-lg border border-white/60 group-hover:scale-110 transition-all duration-300 mb-2 bg-gray-100">
                      <img
                        src={cat.image}
                        alt={cat.name}
                        className="w-full h-full object-cover group-hover:opacity-90"
                        loading="lazy"
                        referrerPolicy="no-referrer"
                      />
                      <div className="absolute inset-0 bg-brand-primary/5 group-hover:bg-transparent transition" />
                    </div>
                    <span className="text-xs font-black text-brand-text group-hover:text-brand-primary transition uppercase tracking-tighter">
                      {cat.name}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            {/* Second Banner above Trending Vendors */}
            <div className="relative rounded-[24px] overflow-hidden shadow-xl h-[120px] bg-brand-primary group cursor-pointer" onClick={() => setActiveTab('explore')}>
              <img 
                src="https://images.unsplash.com/photo-1511795409834-ef04bbd61622?auto=format&fit=crop&q=80&w=1000" 
                className="w-full h-full object-cover opacity-60 group-hover:scale-105 transition-transform duration-700"
                alt="Banner 2"
                referrerPolicy="no-referrer"
              />
              <div className="absolute inset-0 flex flex-col justify-center p-6 text-white">
                <span className="text-[10px] font-black uppercase tracking-[0.2em] mb-1">Curated List</span>
                <h3 className="text-xl font-black italic">Verified Wedding Professionals</h3>
                <p className="text-xs font-bold text-white/80">Book with trust and zero hidden charges.</p>
              </div>
              <div className="absolute right-6 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-white/20 backdrop-blur-md flex items-center justify-center">
                <ArrowRight size={20} />
              </div>
            </div>

            {/* Trending & Featured Section */}
            <div>
              <div className="flex justify-between items-center mb-3">
                <div className="flex items-center gap-1.5">
                  <Sparkles size={16} className="text-brand-primary" />
                  <h3 className="font-extrabold text-brand-text text-sm uppercase tracking-wider">Trending Vendors</h3>
                </div>
                <span 
                  onClick={() => { setSelectedExploreCategory('all'); setActiveTab('explore'); }}
                  className="text-xs text-brand-primary font-semibold hover:underline cursor-pointer"
                >
                  See All
                </span>
              </div>
              
              {/* Horizontal list of cards */}
              <div className="flex gap-4 overflow-x-auto pb-4 pt-1 snap-x no-scrollbar">
                {VENDORS.slice(0, 3).map((vendor) => (
                  <div key={vendor.id} className="w-[280px] shrink-0 snap-center">
                    <VendorCard
                      vendor={vendor}
                      onSelect={(v) => setSelectedVendor(v)}
                      isWishlisted={(wishlist || []).includes(vendor.id)}
                      onToggleWishlist={handleToggleWishlist}
                      layout="horizontal"
                    />
                  </div>
                ))}
              </div>
            </div>

            {/* Extra Section: Top Decorators & Halls near You */}
            <div>
              <div className="flex justify-between items-center mb-3">
                <h3 className="font-bold text-brand-text text-sm uppercase tracking-wider">Top Halls & Decorators</h3>
                <span 
                  onClick={() => { setSelectedExploreCategory('Banquet Hall'); setActiveTab('explore'); }}
                  className="text-xs text-brand-primary font-semibold hover:underline cursor-pointer"
                >
                  View All
                </span>
              </div>
              <div className="grid grid-cols-1 gap-4">
                {VENDORS.filter(v => v.category === 'Banquet Hall' || v.category === 'Decorator').map((vendor) => (
                  <VendorCard
                    key={vendor.id}
                    vendor={vendor}
                    onSelect={(v) => setSelectedVendor(v)}
                    isWishlisted={(wishlist || []).includes(vendor.id)}
                    onToggleWishlist={handleToggleWishlist}
                    layout="grid"
                  />
                ))}
              </div>
            </div>
          </div>
        )}

        {/* ==================== TAB: EXPLORE ==================== */}
        {activeTab === 'explore' && (
          <div className="space-y-5" id="explore-view-container">
            {/* Unified Planning & Search Header */}
            <div className="bg-white/40 backdrop-blur-xl border border-white/60 rounded-[32px] p-4 shadow-xl shadow-brand-primary/5 space-y-4">
              <div className="relative">
                <input
                  type="text"
                  placeholder="Find Hall, DJ, Catering..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full bg-white border border-brand-border outline-none py-4 pl-4 pr-12 rounded-[20px] text-sm font-black text-brand-text shadow-sm focus:border-brand-primary focus:ring-4 focus:ring-brand-primary/10 transition-all"
                  id="explore-search-input"
                />
                <button
                  onClick={() => setIsVoiceOpen(true)}
                  className="absolute right-4 p-2 text-brand-primary"
                >
                  <Mic size={20} />
                </button>
              </div>

              {/* Advanced Planning Funnel integrated into Explore Header */}
              <div className="bg-white/80 rounded-2xl p-4 border border-white/60 shadow-inner space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-brand-primary">
                    <Calendar size={16} />
                    <h4 className="text-[10px] font-black uppercase tracking-widest">Select Event Period</h4>
                  </div>
                  <span className="text-[9px] font-bold text-brand-text-secondary">Instant Availability Check</span>
                </div>
                
                <div className="grid grid-cols-2 gap-3">
                  <div className="bg-gray-50/50 border border-brand-border rounded-xl p-2.5">
                    <p className="text-[8px] text-brand-text-secondary font-black uppercase tracking-wider mb-1">Starts</p>
                    <input 
                      type="date"
                      value={planningStartDate}
                      onChange={(e) => setPlanningStartDate(e.target.value)}
                      className="w-full bg-transparent border-none outline-none text-[11px] font-extrabold text-brand-text cursor-pointer"
                    />
                  </div>
                  <div className="bg-gray-50/50 border border-brand-border rounded-xl p-2.5">
                    <p className="text-[8px] text-brand-text-secondary font-black uppercase tracking-wider mb-1">Ends</p>
                    <input 
                      type="date"
                      value={planningEndDate}
                      onChange={(e) => setPlanningEndDate(e.target.value)}
                      className="w-full bg-transparent border-none outline-none text-[11px] font-extrabold text-brand-text cursor-pointer"
                    />
                  </div>
                </div>

                <div className="pt-2 border-t border-gray-100/60">
                  <div className="flex justify-between items-center mb-1.5">
                    <div className="flex items-center gap-1.5 text-brand-text-secondary">
                      <Users size={12} />
                      <p className="text-[9px] font-black uppercase tracking-wider">Estimated Guest Size</p>
                    </div>
                    <span className="text-xs font-black text-brand-primary">{planningGuestSize} Guests</span>
                  </div>
                  <input 
                    type="range" 
                    min="10" 
                    max="2000" 
                    step="10"
                    value={planningGuestSize}
                    onChange={(e) => setPlanningGuestSize(Number(e.target.value))}
                    className="w-full accent-brand-primary h-1.5"
                  />
                </div>

                <div className="pt-2 border-t border-gray-100/60">
                  <div className="flex justify-between items-center mb-1.5">
                    <div className="flex items-center gap-1.5 text-brand-text-secondary">
                      <DollarSign size={12} />
                      <p className="text-[9px] font-black uppercase tracking-wider">Max Budget (Base Price)</p>
                    </div>
                    <span className="text-xs font-black text-brand-primary">₹{priceRange.toLocaleString('en-IN')}</span>
                  </div>
                  <input 
                    type="range" 
                    min="1000" 
                    max="500000" 
                    step="1000"
                    value={priceRange}
                    onChange={(e) => setPriceRange(Number(e.target.value))}
                    className="w-full accent-brand-primary h-1.5"
                  />
                </div>
              </div>
            </div>

            {/* Quick Pill Categories for filtering */}
            <div className="flex gap-2 overflow-x-auto pb-1 no-scrollbar">
              <button
                onClick={() => setSelectedExploreCategory('all')}
                className={`px-4 py-2.5 rounded-xl text-xs font-semibold shrink-0 transition ${
                  selectedExploreCategory === 'all'
                    ? 'bg-brand-primary text-white shadow-md shadow-brand-primary/10'
                    : 'bg-white border border-brand-border text-brand-text hover:bg-gray-50'
                }`}
                id="cat-pill-all"
              >
                All Services
              </button>
              {['Banquet Hall', 'Decorator', 'Photographer', 'DJ', 'Catering', 'Makeup Artist', 'Cake & Desserts', 'Fun & Entertainment'].map((cat) => (
                <button
                  key={cat}
                  onClick={() => setSelectedExploreCategory(cat)}
                  className={`px-4 py-2.5 rounded-xl text-xs font-semibold shrink-0 transition ${
                    selectedExploreCategory.toLowerCase() === cat.toLowerCase()
                      ? 'bg-brand-primary text-white shadow-md shadow-brand-primary/10'
                      : 'bg-white border border-brand-border text-brand-text hover:bg-gray-50'
                  }`}
                  id={`cat-pill-${cat.toLowerCase().replace(/\s+/g, '-')}`}
                >
                  {cat}
                </button>
              ))}
            </div>
            {/* Occasion Filter Pills */}
            <div className="flex gap-2 overflow-x-auto pb-1 no-scrollbar">
              {['All', 'Wedding', 'Birthday', 'Corporate', 'Festival', 'Housewarming', 'Anniversary', 'Baby Shower'].map((occ) => (
                <button
                  key={occ}
                  onClick={() => setExploreOccasion(occ)}
                  className={`px-4 py-2 rounded-lg text-[11px] font-bold shrink-0 transition border ${
                    exploreOccasion === occ
                      ? 'bg-amber-100 text-amber-900 border-amber-300'
                      : 'bg-white border-brand-border text-brand-text hover:border-amber-200'
                  }`}
                >
                  {occ}
                </button>
              ))}
            </div>

            {/* Interactive sliders for pricing and Sort option */}
            <div className="bg-white rounded-2xl border border-brand-border p-4 space-y-3.5">
              <div className="flex justify-between items-center text-xs">
                <span className="font-semibold text-brand-text-secondary uppercase tracking-wider">Starting Price Cap</span>
                <span className="font-bold text-brand-primary">₹{priceRange >= 100000 ? `${(priceRange / 100000).toFixed(1)} Lakh` : priceRange.toLocaleString('en-IN')}</span>
              </div>
              <input
                type="range"
                min="1000"
                max="250000"
                step="5000"
                value={priceRange}
                onChange={(e) => setPriceRange(Number(e.target.value))}
                className="w-full accent-brand-primary h-1.5 bg-gray-200 rounded-lg cursor-pointer"
                id="price-range-slider"
              />

              <div className="flex justify-between items-center pt-2 border-t border-dashed border-gray-100">
                <span className="text-[11px] font-semibold text-brand-text-secondary uppercase tracking-wider">Sort by</span>
                <div className="flex gap-1.5">
                  {(['trust', 'rating', 'priceAsc'] as const).map((mode) => (
                    <button
                      key={mode}
                      onClick={() => setSortBy(mode)}
                      className={`text-[10px] font-bold py-1 px-2.5 rounded-lg border transition ${
                        sortBy === mode
                          ? 'bg-brand-primary-light border-brand-primary/20 text-brand-primary-dark'
                          : 'bg-white border-brand-border text-brand-text-secondary hover:text-brand-text'
                      }`}
                    >
                      {mode === 'trust' ? 'Trust Score' : mode === 'rating' ? 'Rating' : 'Price: Low-High'}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Search Results count & listings */}
            <div>
              <div className="flex items-center justify-between mb-3 px-1">
                <span className="text-xs font-semibold text-brand-text-secondary uppercase tracking-wider">
                  Available Matches ({filteredVendors.length})
                </span>
                <span className="text-[10px] text-brand-text-secondary">Location: {currentCity}</span>
              </div>

              {filteredVendors.length === 0 ? (
                <div className="bg-white rounded-2xl border border-brand-border p-10 text-center">
                  <p className="text-sm font-medium text-brand-text mb-1">No matching vendors found</p>
                  <p className="text-xs text-brand-text-secondary mb-4">Try clearing filter parameters or expanding search terms.</p>
                  <button
                    onClick={() => {
                      setSearchQuery('');
                      setSelectedExploreCategory('all');
                      setPriceRange(250000);
                    }}
                    className="text-xs font-bold text-brand-primary underline"
                    id="reset-filters-btn"
                  >
                    Reset All Filters
                  </button>
                </div>
              ) : (
                <div className="space-y-4">
                  {filteredVendors.map((vendor) => {
                    const isAvailable = isVendorAvailable(vendor.id, planningStartDate, planningEndDate);

                    return (
                      <VendorCard
                        key={vendor.id}
                        vendor={vendor}
                        onSelect={(v) => setSelectedVendor(v)}
                        isWishlisted={(wishlist || []).includes(vendor.id)}
                        onToggleWishlist={handleToggleWishlist}
                        layout="grid"
                        planningDate={planningStartDate}
                        isAvailable={isAvailable}
                      />
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}

        {/* ==================== TAB: BOOKINGS ==================== */}
        {activeTab === 'bookings' && (
          <div className="space-y-5" id="bookings-view-container">
            
            {/* Draft Selection Bundle (Add to Cart Bookings) */}
            {bundledItems.length > 0 && (
              <div className="bg-gradient-to-br from-[#FCFBF8] to-[#FFFBF0] border border-brand-primary/25 rounded-[24px] p-5 shadow-sm space-y-4" id="bookings-cart-section">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-xl bg-brand-primary flex items-center justify-center text-white shrink-0">
                      <ShoppingCart size={15} />
                    </div>
                    <div>
                      <h4 className="font-extrabold text-brand-text text-xs leading-tight">Draft Selection Bundle</h4>
                      <p className="text-[10px] text-brand-text-secondary mt-0.5">Ready to review & book instantly</p>
                    </div>
                  </div>
                  <span className="bg-brand-primary text-white text-[9px] font-black px-2.5 py-1 rounded-full uppercase tracking-wider">
                    {bundledItems.length} Added
                  </span>
                </div>

                <div className="space-y-2 max-h-[160px] overflow-y-auto pr-1">
                  {bundledItems.map((item, idx) => (
                    <div key={idx} className="flex justify-between items-center bg-white border border-brand-border rounded-xl p-3 text-xs shadow-sm">
                      <div className="min-w-0 pr-2">
                        <span className="font-extrabold text-brand-text truncate block">{item.service.name}</span>
                        <span className="text-[9px] text-brand-text-secondary uppercase tracking-wider block mt-0.5">{item.vendor.name} • {item.vendor.category}</span>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="font-extrabold text-brand-text">₹{item.service.price.toLocaleString('en-IN')}</span>
                        <button
                          onClick={() => handleRemoveServiceFromBundle(item.vendor.id, item.service.name)}
                          className="text-brand-primary hover:text-brand-primary-dark p-1"
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Contact information validation before paying connection fees */}
                <div className="border-t border-brand-border/40 pt-3.5 space-y-2.5">
                  <h5 className="text-[10px] font-black uppercase tracking-wider text-brand-text flex items-center gap-1">
                    <User size={12} className="text-brand-primary" />
                    <span>User Connection Details</span>
                  </h5>
                  {currentUser ? (
                    <div className="bg-emerald-50/50 border border-emerald-100 rounded-xl p-3 text-xs text-emerald-800">
                      <p className="font-extrabold">✓ Logged in as: {currentUser.name}</p>
                      <p className="text-[10px] text-emerald-700/80 mt-0.5">Phone: {currentUser.phone} | Email: {currentUser.email}</p>
                    </div>
                  ) : (
                    <div className="bg-amber-50/50 border border-amber-100 rounded-xl p-3 space-y-2">
                      <p className="text-[10px] text-amber-800 font-semibold leading-normal">
                        ⚠️ Please provide your connection details. This info is automatically shared with the vendor to connect you on WhatsApp!
                      </p>
                      <div className="grid grid-cols-1 gap-2">
                        <input
                          type="text"
                          placeholder="Your Full Name"
                          id="cart-user-name"
                          className="bg-white border border-brand-border rounded-lg px-2.5 py-1.5 text-xs outline-none focus:border-brand-primary"
                        />
                        <div className="grid grid-cols-2 gap-2">
                          <input
                            type="tel"
                            placeholder="WhatsApp Number"
                            id="cart-user-phone"
                            className="bg-white border border-brand-border rounded-lg px-2.5 py-1.5 text-xs outline-none focus:border-brand-primary"
                          />
                          <input
                            type="email"
                            placeholder="Email Address"
                            id="cart-user-email"
                            className="bg-white border border-brand-border rounded-lg px-2.5 py-1.5 text-xs outline-none focus:border-brand-primary"
                          />
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                {/* Coupon Code Integration */}
                <div className="bg-gray-50 p-3 rounded-2xl border border-gray-100 space-y-2">
                  <h5 className="text-[10px] font-black uppercase tracking-wider text-brand-text">🎟️ Have a Coupon?</h5>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      placeholder="e.g. WELCOME10, FREE99"
                      value={couponCode}
                      onChange={(e) => setCouponCode(e.target.value)}
                      className="flex-1 bg-white border border-brand-border rounded-lg px-2.5 py-1 text-xs outline-none focus:border-brand-primary font-bold uppercase tracking-wider"
                    />
                    <button
                      onClick={handleApplyCoupon}
                      className="bg-brand-primary text-white text-xs font-bold px-3 py-1 rounded-lg hover:bg-brand-primary-dark transition shrink-0"
                    >
                      Apply
                    </button>
                  </div>
                  {couponMessage && (
                    <p className={`text-[9px] font-bold ${couponApplied ? 'text-brand-success' : 'text-brand-primary'}`}>
                      {couponMessage}
                    </p>
                  )}
                </div>

                {/* Estimate checkout total and Connection Fee Details */}
                <div className="border-t border-dashed border-gray-100 pt-3 space-y-3">
                  <div className="flex justify-between items-center text-xs">
                    <div className="text-left">
                      <span className="text-[9px] text-brand-text-secondary uppercase tracking-wider block font-bold">Services Event Value</span>
                      <span className="font-extrabold text-brand-text-secondary">
                        ₹{bundledItems.reduce((sum, item) => sum + item.service.price, 0).toLocaleString('en-IN')}
                      </span>
                    </div>
                    <div className="text-right">
                      <span className="text-[9px] text-brand-text-secondary uppercase tracking-wider block font-bold">Direct Connection Fee</span>
                      <span className="font-extrabold text-brand-text">₹99.00</span>
                    </div>
                  </div>

                  {couponApplied && (
                    <div className="flex justify-between items-center text-xs text-brand-success font-bold">
                      <span>Coupon Discount:</span>
                      <span>-₹{couponDiscount}.00</span>
                    </div>
                  )}

                  <div className="flex items-center justify-between bg-brand-primary-light/30 p-3 rounded-xl border border-brand-primary/10">
                    <div>
                      <span className="text-[9px] text-brand-primary-dark uppercase tracking-wider block font-black">Total Connection Fee Due</span>
                      <span className="font-black text-brand-primary-dark text-base">
                        ₹{Math.max(0, 99 - couponDiscount)}.00
                      </span>
                    </div>

                    <button
                      onClick={() => {
                        // Gather or register current user
                        let targetUser = currentUser;
                        if (!targetUser) {
                          const nameEl = document.getElementById('cart-user-name') as HTMLInputElement;
                          const phoneEl = document.getElementById('cart-user-phone') as HTMLInputElement;
                          const emailEl = document.getElementById('cart-user-email') as HTMLInputElement;

                          if (!nameEl?.value || !phoneEl?.value || !emailEl?.value) {
                            showNotification('⚠️ Please enter all connection details to unlock direct contact! 📲');
                            return;
                          }

                          const newUserObj = {
                            name: nameEl.value,
                            phone: phoneEl.value,
                            email: emailEl.value,
                            city: currentCity
                          };
                          setCurrentUser(newUserObj);
                          localStorage.setItem('parva_user', JSON.stringify(newUserObj));
                          targetUser = newUserObj;
                        }

                        // Build pending booking
                        const totalVal = bundledItems.reduce((sum, item) => sum + item.service.price, 0);
                        const discountVal = bundledItems.length >= 4 ? Math.round(totalVal * 0.22) : bundledItems.length === 3 ? Math.round(totalVal * 0.15) : bundledItems.length === 2 ? Math.round(totalVal * 0.08) : 0;
                        const finalVal = totalVal - discountVal;

                        const newBooking: Booking = {
                          id: `b-new-${Date.now()}`,
                          vendor: bundledItems[0].vendor,
                          selectedServices: bundledItems.map(item => item.service),
                          eventDate: planningStartDate,
                          eventType: planningEventType,
                          status: 'Pending',
                          totalPrice: totalVal,
                          bundleDiscount: discountVal,
                          finalPrice: finalVal,
                          paymentStatus: 'Paid',
                          bookingIdString: `PRV-${Math.floor(1000 + Math.random() * 9000)}-${Math.floor(100 + Math.random() * 900)}`
                        };

                        const dueAmount = Math.max(0, 99 - couponDiscount);
                        if (dueAmount === 0) {
                          // Free checkout instantly!
                          setBookings([newBooking, ...bookings]);
                          setBundledItems([]);
                          setCouponCode('');
                          setCouponApplied(false);
                          setCouponDiscount(0);
                          setCouponMessage('');

                          // Automatically generate WhatsApp connect url and open
                          const vendorPhone = newBooking.vendor.whatsapp || newBooking.vendor.phone || '919999999999';
                          const servicesStr = newBooking.selectedServices.map(s => `• ${s.name} (₹${s.price.toLocaleString('en-IN')})`).join('\n');
                          const waText = `Hello ${newBooking.vendor.name},\n\nI have locked a Direct Booking with your services via Parva Celebrations (Connection Fee PAID)! 📲\n\nEvent Details:\n- Name: ${targetUser.name}\n- Contact: ${targetUser.phone}\n- Event Date: ${newBooking.eventDate}\n- Type: ${newBooking.eventType}\n\nSelected Services:\n${servicesStr}\n\nEstimated Event Value: ₹${newBooking.finalPrice.toLocaleString('en-IN')}\n\nPlease confirm availability & package customizations! Thank you!`;
                          
                          // Pre-fill modal
                          setPendingCheckoutBooking({
                            booking: newBooking,
                            waUrl: `https://wa.me/${vendorPhone}?text=${encodeURIComponent(waText)}`
                          });
                          showNotification(`🎉 Checkout Complete! Booking confirmed and connection unlocked!`);
                        } else {
                          // Open Razorpay with connection fee purpose
                          setRazorpayPurpose('connection');
                          setRazorpayAmount(dueAmount);
                          setRazorpayStatus('idle');
                          
                          // Pre-construct the booking to save on payment success
                          setPendingCheckoutBooking({
                            booking: newBooking,
                            user: targetUser
                          });
                          setIsRazorpayOpen(true);
                        }
                      }}
                      className="bg-brand-primary hover:bg-brand-primary-dark text-white font-extrabold px-5 py-3 rounded-xl text-xs shadow-md shadow-brand-primary/10 flex items-center gap-1.5 transition active:scale-95 shrink-0"
                    >
                      <span>Pay Connection Fee & Connect</span>
                      <ArrowRight size={13} />
                    </button>
                  </div>
                </div>
              </div>
            )}

            <div className="flex items-center gap-2 mb-2">
              <CalendarDays className="text-brand-primary" />
              <h3 className="font-extrabold text-brand-text text-base">Your Active Bookings</h3>
            </div>

            {bookings.length === 0 ? (
              <div className="bg-white rounded-[24px] border border-brand-border p-10 text-center shadow-sm flex flex-col items-center">
                <img 
                  src="/src/assets/images/no_bookings_illustration_1783773107501.jpg" 
                  alt="No bookings yet" 
                  className="w-48 h-48 mb-6 object-contain"
                  referrerPolicy="no-referrer"
                />
                <p className="text-sm font-semibold text-brand-text mb-1">No active bookings yet</p>
                <p className="text-xs text-brand-text-secondary mb-6 max-w-[240px] mx-auto">Add services to your bundle and book to track them live!</p>
                <button
                  onClick={() => setActiveTab('explore')}
                  className="bg-brand-primary text-white px-8 py-3 rounded-xl text-xs font-bold transition shadow-md shadow-brand-primary/15 active:scale-95"
                >
                  Explore Vendors
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                {bookings.map((b) => {
                  const isCompleted = b.status === 'Completed';
                  const isPending = b.status === 'Pending';
                  
                  return (
                    <div
                      key={b.id}
                      className="bg-white rounded-[24px] border border-brand-border p-5 shadow-sm overflow-hidden relative"
                      id={`booking-card-${b.id}`}
                    >
                      {/* Top row */}
                      <div className="flex justify-between items-start border-b border-gray-100 pb-3 mb-3">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-brand-primary-light text-brand-primary-dark">
                              {b.eventType}
                            </span>
                            <span className="text-[11px] font-mono text-brand-text-secondary">
                              ID: {b.bookingIdString}
                            </span>
                          </div>
                          <h4 className="font-bold text-brand-text text-sm mt-1">
                            {b.vendor.name}
                          </h4>
                        </div>
                        <span className={`text-[10px] font-bold px-2.5 py-1 rounded-full ${
                          isCompleted
                            ? 'bg-brand-success/10 text-brand-success'
                            : isPending
                            ? 'bg-brand-warning/10 text-brand-warning animate-pulse'
                            : 'bg-brand-primary-light text-brand-primary-dark'
                        }`}>
                          {b.status === 'Pending' ? 'Awaiting Confirmation' : b.status}
                        </span>
                      </div>

                      {/* Detailed list of services booked */}
                      <div className="space-y-2 mb-4">
                        <span className="text-[10px] font-semibold text-brand-text-secondary uppercase tracking-wider block">
                          Booked Services
                        </span>
                        {b.selectedServices.map((svc) => (
                          <div key={svc.name} className="flex justify-between items-center text-xs">
                            <span className="text-brand-text font-medium">{svc.name}</span>
                            <span className="font-bold text-brand-text">₹{svc.price.toLocaleString('en-IN')}</span>
                          </div>
                        ))}
                      </div>

                      {/* Timeline status bar */}
                      <div className="bg-gray-50 rounded-2xl p-3 border border-gray-100 mb-4">
                        <span className="text-[9px] font-semibold text-brand-text-secondary uppercase tracking-wider block mb-2.5">
                          Booking Progress Tracker
                        </span>

                        <div className="relative flex justify-between items-center px-1">
                          {/* Horizontal backing line */}
                          <div className="absolute top-1/2 left-3 right-3 h-0.5 bg-gray-200 -translate-y-1/2 z-0" />
                          <div
                            className="absolute top-1/2 left-3 h-0.5 bg-brand-success -translate-y-1/2 z-0 transition-all duration-500"
                            style={{
                              width: isCompleted ? '100%' : isPending ? '0%' : '50%'
                            }}
                          />

                          {/* Phase Steps */}
                          {[
                            { name: 'Request', active: true, done: !isPending },
                            { name: 'Vendor Match', active: !isPending, done: isCompleted },
                            { name: 'Celebration', active: isCompleted, done: isCompleted }
                          ].map((step, idx) => (
                            <div key={idx} className="relative z-10 flex flex-col items-center">
                              <div className={`w-5 h-5 rounded-full flex items-center justify-center text-[9px] font-bold ${
                                step.done 
                                  ? 'bg-brand-success text-white' 
                                  : step.active 
                                  ? 'bg-brand-primary text-white border-2 border-white' 
                                  : 'bg-white border-2 border-gray-300 text-gray-400'
                              }`}>
                                {step.done ? '✓' : idx + 1}
                              </div>
                              <span className="text-[9px] font-medium text-brand-text-secondary mt-1">
                                {step.name}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* Price and Action details */}
                      <div className="flex items-center justify-between border-t border-dashed border-gray-100 pt-3 text-xs">
                        <div>
                          <p className="text-[10px] text-brand-text-secondary">Invoice Total</p>
                          <div className="flex items-baseline gap-1 mt-0.5">
                            <span className="font-extrabold text-brand-primary-dark text-base">
                              ₹{b.finalPrice.toLocaleString('en-IN')}
                            </span>
                            {b.bundleDiscount > 0 && (
                              <span className="text-[9px] text-brand-success font-medium">
                                (Saved ₹{b.bundleDiscount.toLocaleString('en-IN')})
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="flex gap-2">
                          <button
                            onClick={() => handleSelectThread(b.vendor.id)}
                            className="border border-brand-border hover:border-brand-primary text-brand-text font-semibold py-1.5 px-3 rounded-lg hover:bg-gray-50 transition"
                            id={`contact-vendor-booking-${b.id}`}
                          >
                            Chat
                          </button>
                          <button
                            onClick={() => showNotification(`Receipt generated for booking ID ${b.bookingIdString}`)}
                            className="bg-brand-primary hover:bg-brand-primary-dark text-white font-semibold py-1.5 px-3 rounded-lg transition text-xs flex items-center gap-1"
                            id={`view-receipt-booking-${b.id}`}
                          >
                            <span>Receipt</span>
                            <ExternalLink size={10} />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* ==================== TAB: MESSAGES ==================== */}
        {activeTab === 'messages' && (
          <div className="h-[calc(100vh-140px)] flex flex-col" id="messages-view-container">
            {activeChatVendorId ? (
              /* ACTIVE INTERACTIVE CHAT SCREEN */
              (() => {
                const thread = chatThreads.find((t) => t.vendor.id === activeChatVendorId);
                if (!thread) return null;

                const messages = INITIAL_CHAT_MESSAGES.filter((m) => m.vendorId === activeChatVendorId);

                return (
                  <div className="flex-1 flex flex-col h-full bg-white rounded-3xl border border-brand-border overflow-hidden">
                    {/* Chat Header */}
                    <div className="bg-white px-4 py-3 border-b border-brand-border flex items-center justify-between">
                      <div className="flex items-center gap-2.5">
                        <button
                          onClick={() => setActiveChatVendorId(null)}
                          className="p-1 hover:bg-gray-100 rounded-full text-brand-text"
                          id="chat-back-btn"
                        >
                          <X size={18} />
                        </button>
                        <img
                          src={thread.vendor.images[0]}
                          alt={thread.vendor.name}
                          className="w-8 h-8 rounded-full object-cover"
                          referrerPolicy="no-referrer"
                        />
                        <div>
                          <h4 className="font-bold text-brand-text text-xs leading-tight">
                            {thread.vendor.name}
                          </h4>
                          <span className="text-[9px] text-brand-success font-semibold flex items-center gap-0.5">
                            <span className="w-1.5 h-1.5 rounded-full bg-brand-success animate-ping" />
                            <span>Online • Responds fast</span>
                          </span>
                        </div>
                      </div>

                      {/* View details quick launch */}
                      <button
                        onClick={() => setSelectedVendor(thread.vendor)}
                        className="text-[10px] text-brand-primary font-bold hover:underline"
                        id="chat-view-vendor-details"
                      >
                        View Info
                      </button>
                    </div>

                    {/* Chat message listing scrollpane */}
                    <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-gray-50">
                      {messages.map((m) => {
                        const isUser = m.sender === 'user';
                        return (
                          <div
                            key={m.id}
                            className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}
                          >
                            <div
                              className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-xs shadow-sm ${
                                isUser
                                  ? 'bg-brand-primary text-white rounded-tr-none'
                                  : 'bg-white text-brand-text border border-brand-border rounded-tl-none'
                              }`}
                            >
                              <p className="leading-relaxed whitespace-pre-line">{m.text}</p>
                              <span className={`text-[8px] mt-1 block text-right ${isUser ? 'text-white/70' : 'text-brand-text-secondary'}`}>
                                {m.timestamp}
                              </span>
                            </div>
                          </div>
                        );
                      })}

                      {/* Vendor typing placeholder */}
                      {isVendorTyping && (
                        <div className="flex justify-start">
                          <div className="bg-white border border-brand-border rounded-2xl rounded-tl-none px-4 py-3 text-xs shadow-sm flex items-center gap-1.5">
                            <span className="w-1.5 h-1.5 rounded-full bg-brand-primary animate-bounce delay-0" />
                            <span className="w-1.5 h-1.5 rounded-full bg-brand-primary animate-bounce delay-150" />
                            <span className="w-1.5 h-1.5 rounded-full bg-brand-primary animate-bounce delay-300" />
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Sample Suggested Quick Prompts to make it extremely interactive */}
                    <div className="bg-white p-2 border-t border-brand-border flex gap-1.5 overflow-x-auto no-scrollbar">
                      {[
                        'Can you send a full invoice?',
                        'Is our date available?',
                        'Let’s schedule a walkthrough!'
                      ].map((promptText) => (
                        <button
                          key={promptText}
                          onClick={() => setNewMessageText(promptText)}
                          className="bg-gray-100 hover:bg-brand-primary-light text-brand-text border border-gray-200/60 rounded-xl px-2.5 py-1.5 text-[10px] font-medium shrink-0 transition"
                        >
                          {promptText}
                        </button>
                      ))}
                    </div>

                    {/* Chat Input row */}
                    <div className="bg-white p-3 border-t border-brand-border flex items-center gap-2">
                      <input
                        type="text"
                        placeholder="Ask anything about packages, date availability..."
                        value={newMessageText}
                        onChange={(e) => setNewMessageText(e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && handleSendMessage()}
                        className="flex-1 bg-gray-50 border border-brand-border focus:border-brand-primary focus:ring-1 focus:ring-brand-primary outline-none py-2.5 px-3.5 rounded-xl text-xs font-medium text-brand-text"
                        id="chat-input-field"
                      />
                      <button
                        onClick={handleSendMessage}
                        className="p-2.5 bg-brand-primary hover:bg-brand-primary-dark text-white rounded-xl transition shadow-md shadow-brand-primary/25 shrink-0"
                        id="chat-send-btn"
                      >
                        <Send size={15} />
                      </button>
                    </div>
                  </div>
                );
              })()
            ) : (
              /* LIST CHAT CONVERSATIONS VIEW */
              <div className="space-y-4">
                <div className="flex justify-between items-center mb-1">
                  <h3 className="font-extrabold text-brand-text text-base">Direct Messages</h3>
                  <span className="bg-brand-primary-light text-brand-primary-dark text-[10px] font-bold px-2.5 py-1 rounded-full uppercase tracking-wider">
                    Fast Responses
                  </span>
                </div>

                <div className="space-y-2">
                  {chatThreads.map((thread) => (
                    <div
                      key={thread.vendor.id}
                      onClick={() => handleSelectThread(thread.vendor.id)}
                      className="bg-white rounded-2xl border border-brand-border p-3.5 flex items-center justify-between cursor-pointer hover:border-brand-primary/45 transition shadow-sm"
                      id={`chat-thread-${thread.vendor.id}`}
                    >
                      <div className="flex items-center gap-3 min-w-0 flex-1">
                        <div className="relative">
                          <img
                            src={thread.vendor.images[0]}
                            alt={thread.vendor.name}
                            className="w-11 h-11 rounded-full object-cover border border-gray-100"
                            referrerPolicy="no-referrer"
                          />
                          <span className="absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full bg-brand-success border-2 border-white" />
                        </div>

                        <div className="min-w-0 flex-1">
                          <div className="flex justify-between items-baseline mb-0.5">
                            <h4 className="font-bold text-brand-text text-xs truncate">
                              {thread.vendor.name}
                            </h4>
                            <span className="text-[9px] text-brand-text-secondary">
                              {thread.lastMessage.timestamp}
                            </span>
                          </div>
                          <p className="text-[11px] text-brand-text-secondary truncate pr-2">
                            {thread.lastMessage.text}
                          </p>
                        </div>
                      </div>

                      {/* Unread indicator / Actions */}
                      {thread.unreadCount > 0 && (
                        <span className="w-5 h-5 rounded-full bg-brand-primary text-white text-[10px] font-bold flex items-center justify-center shrink-0 shadow-sm">
                          {thread.unreadCount}
                        </span>
                      )}
                    </div>
                  ))}
                </div>

                <div className="bg-brand-primary-light/40 rounded-2xl p-4 border border-brand-primary/10 flex items-start gap-3">
                  <Info className="text-brand-primary mt-0.5 shrink-0" size={16} />
                  <div>
                    <h5 className="font-semibold text-brand-primary-dark text-xs">Direct Support</h5>
                    <p className="text-[11px] text-brand-text-secondary leading-relaxed mt-0.5">
                      Need custom quotes or high-volume corporate contracts? Let our master event concierges coordinate everything. Click live chat or call anytime.
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ==================== TAB: PROFILE ==================== */}
        {activeTab === 'profile' && (
          <div className="space-y-6" id="profile-view-container">
            
            {!currentUser ? (
              /* GATED ACCESS: Dynamic Registration & Admin Entry Form */
              <div className="bg-white rounded-[28px] border border-brand-border p-6 shadow-sm space-y-5 animate-in fade-in duration-300">
                <div className="text-center space-y-1.5">
                  <div className="w-14 h-14 rounded-2xl bg-brand-primary-light flex items-center justify-center text-brand-primary mx-auto shadow-inner">
                    <Sparkles size={26} className="animate-pulse" />
                  </div>
                  <h3 className="font-extrabold text-brand-text text-base">Access your PARVA Profile</h3>
                  <p className="text-xs text-brand-text-secondary">Sign up to unlock contact links, track bookings & manage plans</p>
                </div>

                <div className="space-y-4">
                  {!loginIsAdminChecked ? (
                    /* User Sign Up Form */
                    <div className="space-y-3.5">
                      {/* Google Sign-In Button */}
                      <button
                        onClick={async () => {
                          try {
                            const provider = new GoogleAuthProvider();
                            const result = await signInWithPopup(getAuthInstance(), provider);
                            const user = result.user;
                            
                            const newUser = {
                              name: user.displayName || 'User',
                              email: user.email || '',
                              phone: '',
                              city: ''
                            };
                            setCurrentUser(newUser);
                            localStorage.setItem('parva_user', JSON.stringify(newUser));
                            showNotification('🎉 Google Sign-In Successful! Welcome to PARVA.');
                          } catch (error) {
                            console.error('Error signing in:', error);
                            showNotification('Error signing in. Please try again.');
                          }
                        }}
                        className="w-full flex items-center justify-center gap-2.5 bg-white hover:bg-gray-50 border border-brand-border rounded-xl py-3 px-4 text-xs font-bold text-brand-text shadow-sm transition active:scale-[0.99]"
                        id="google-sign-in-btn"
                        type="button"
                      >
                        <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24">
                          <path
                            fill="#4285F4"
                            d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                          />
                          <path
                            fill="#34A853"
                            d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                          />
                          <path
                            fill="#FBBC05"
                            d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                          />
                          <path
                            fill="#EA4335"
                            d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                          />
                        </svg>
                        <span>Sign in with Google</span>
                      </button>

                      <div className="flex items-center gap-3 my-1">
                        <div className="h-px bg-gray-100 flex-1" />
                        <span className="text-[8px] font-bold text-brand-text-secondary uppercase tracking-widest">or register manually</span>
                        <div className="h-px bg-gray-100 flex-1" />
                      </div>

                      <div>
                        <label className="text-[10px] font-bold text-brand-text-secondary uppercase tracking-wider block mb-1">Full Name</label>
                        <input
                          type="text"
                          placeholder="Devansh Sharma"
                          value={loginName}
                          onChange={(e) => setLoginName(e.target.value)}
                          className="w-full bg-[#FCFBF8] border border-brand-border rounded-xl px-3.5 py-2.5 text-xs font-semibold outline-none focus:border-brand-primary focus:bg-white transition"
                        />
                      </div>
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="text-[10px] font-bold text-brand-text-secondary uppercase tracking-wider block mb-1">WhatsApp Phone</label>
                          <input
                            type="tel"
                            placeholder="9999912345"
                            value={loginPhone}
                            onChange={(e) => setLoginPhone(e.target.value)}
                            className="w-full bg-[#FCFBF8] border border-brand-border rounded-xl px-3.5 py-2.5 text-xs font-semibold outline-none focus:border-brand-primary focus:bg-white transition"
                          />
                        </div>
                        <div>
                          <label className="text-[10px] font-bold text-brand-text-secondary uppercase tracking-wider block mb-1">Target City</label>
                          <select
                            value={loginCity}
                            onChange={(e) => setLoginCity(e.target.value)}
                            className="w-full bg-[#FCFBF8] border border-brand-border rounded-xl px-3 py-2.5 text-xs font-semibold outline-none focus:border-brand-primary focus:bg-white transition"
                          >
                            {['Mumbai', 'Delhi NCR', 'Bangalore', 'Pune'].map(c => (
                              <option key={c} value={c}>{c}</option>
                            ))}
                          </select>
                        </div>
                      </div>
                      <div>
                        <label className="text-[10px] font-bold text-brand-text-secondary uppercase tracking-wider block mb-1">Email Address</label>
                        <input
                          type="email"
                          placeholder="devansh@parva.com"
                          value={loginEmail}
                          onChange={(e) => setLoginEmail(e.target.value)}
                          className="w-full bg-[#FCFBF8] border border-brand-border rounded-xl px-3.5 py-2.5 text-xs font-semibold outline-none focus:border-brand-primary focus:bg-white transition"
                        />
                      </div>
                    </div>
                  ) : (
                    /* Admin Master Gateway Login */
                    <div className="space-y-3.5 bg-brand-primary-light/10 p-4 rounded-2xl border border-brand-primary/10">
                      <span className="text-[9px] font-black text-brand-primary uppercase tracking-widest block">ADMIN SECURE ACCESS</span>
                      <div>
                        <label className="text-[10px] font-bold text-brand-primary block mb-1">Admin Email Address</label>
                        <input
                          type="email"
                          placeholder="admin@parva.com"
                          value={loginAdminEmail}
                          onChange={(e) => setLoginAdminEmail(e.target.value)}
                          className="w-full bg-white border border-brand-primary/20 rounded-xl px-3.5 py-2.5 text-xs font-semibold outline-none focus:border-brand-primary transition"
                        />
                      </div>
                      <div>
                        <label className="text-[10px] font-bold text-brand-primary block mb-1">Security Password</label>
                        <input
                          type="password"
                          placeholder="••••••••"
                          value={loginAdminPassword}
                          onChange={(e) => setLoginAdminPassword(e.target.value)}
                          className="w-full bg-white border border-brand-primary/20 rounded-xl px-3.5 py-2.5 text-xs font-semibold outline-none focus:border-brand-primary transition"
                        />
                        <span className="text-[9px] text-brand-text-secondary mt-1 block">💡 Default developer credentials: <b>admin@parva.com</b> / <b>admin123</b></span>
                      </div>
                    </div>
                  )}

                  {/* Switch trigger */}
                  <div className="flex items-center gap-2 py-1">
                    <input
                      type="checkbox"
                      id="isAdminChecked"
                      checked={loginIsAdminChecked}
                      onChange={(e) => setLoginIsAdminChecked(e.target.checked)}
                      className="accent-brand-primary"
                    />
                    <label htmlFor="isAdminChecked" className="text-[11px] font-semibold text-brand-text cursor-pointer select-none">
                      Launch Administrator Management Terminal
                    </label>
                  </div>

                  {/* Action login button */}
                  <button
                    onClick={() => {
                      if (loginIsAdminChecked) {
                        if (loginAdminEmail === 'admin@parva.com' && loginAdminPassword === 'admin123') {
                          setIsAdmin(true);
                          const mockAdmin = { name: 'Admin Master', email: 'admin@parva.com', phone: '9999999999', city: 'Mumbai' };
                          setCurrentUser(mockAdmin);
                          localStorage.setItem('parva_user', JSON.stringify(mockAdmin));
                          
                          const newCount = loginsCount + 1;
                          setLoginsCount(newCount);
                          localStorage.setItem('parva_logins_count', String(newCount));

                          showNotification('👑 Admin Terminal unlocked successfully!');
                        } else {
                          showNotification('❌ Invalid administrator credentials. Try admin@parva.com / admin123');
                        }
                      } else {
                        if (!loginName || !loginPhone || !loginEmail) {
                          showNotification('⚠️ Please complete all fields to sign up!');
                          return;
                        }
                        const u = { name: loginName, phone: loginPhone, email: loginEmail, city: loginCity };
                        setCurrentUser(u);
                        localStorage.setItem('parva_user', JSON.stringify(u));
                        setCurrentCity(loginCity);

                        const newCount = loginsCount + 1;
                        setLoginsCount(newCount);
                        localStorage.setItem('parva_logins_count', String(newCount));

                        showNotification(`Namaste ${loginName}! Profile created successfully.`);
                      }
                    }}
                    className="w-full bg-brand-primary hover:bg-brand-primary-dark text-white font-extrabold text-xs py-3 rounded-xl transition shadow-md shadow-brand-primary/10"
                  >
                    {loginIsAdminChecked ? 'Authenticate & Open Console' : 'Create Account & Unlock App'}
                  </button>
                </div>
              </div>
            ) : (
              /* ACCOUNT LOGGED IN VIEW */
              <div className="space-y-6">
                
                {/* User Header Info Card */}
                <div className="bg-white rounded-[24px] border border-brand-border p-5 text-center shadow-sm relative overflow-hidden">
                  <div className="absolute top-0 inset-x-0 h-16 bg-gradient-to-r from-brand-primary-light to-brand-accent/20" />
                  
                  <div className="relative pt-6 flex flex-col items-center">
                    <div className="w-18 h-18 rounded-full border-4 border-white bg-brand-primary text-white text-2xl font-extrabold flex items-center justify-center shadow-md mb-2.5">
                      {currentUser.name.charAt(0).toUpperCase()}
                    </div>
                    <h3 className="font-bold text-brand-text text-base">{currentUser.name}</h3>
                    <p className="text-xs text-brand-text-secondary">
                      {isAdmin ? 'System Administrator 👑' : `Premium Member • ${currentUser.city}`}
                    </p>
                    <span className="text-[10px] text-brand-text-secondary mt-1">{currentUser.email} • {currentUser.phone}</span>
                  </div>

                  {/* Personal metrics showcase */}
                  <div className="grid grid-cols-3 gap-2 mt-5 pt-4 border-t border-gray-100">
                    <div className="text-center">
                      <span className="text-[10px] text-brand-text-secondary uppercase tracking-wider block mb-0.5">Bookings</span>
                      <span className="font-extrabold text-brand-primary text-sm">{bookings.length} Saved</span>
                    </div>
                    <div className="text-center border-x border-gray-100">
                      <span className="text-[10px] text-brand-text-secondary uppercase tracking-wider block mb-0.5">Wishlist</span>
                      <span className="font-extrabold text-brand-text text-sm">{wishlist.length} Saved</span>
                    </div>
                    <div className="text-center">
                      <span className="text-[10px] text-brand-text-secondary uppercase tracking-wider block mb-0.5">Logins Count</span>
                      <span className="font-extrabold text-brand-success text-sm">{loginsCount} Entries</span>
                    </div>
                  </div>

                  <button
                    onClick={() => {
                      setCurrentUser(null);
                      setIsAdmin(false);
                      localStorage.removeItem('parva_user');
                      showNotification('Logged out successfully.');
                    }}
                    className="mt-4 text-xs font-bold text-brand-primary hover:underline"
                  >
                    🚪 Log Out Account
                  </button>
                </div>

                {/* 👑 PREMIUM PRICING SECTION */}
                <div className="bg-gradient-to-br from-gray-900 via-brand-text to-slate-900 text-white rounded-[24px] p-5 shadow-xl relative overflow-hidden border border-amber-500/30">
                  {/* Decorative golden glows */}
                  <div className="absolute top-0 right-0 w-32 h-32 bg-amber-500/10 rounded-full blur-2xl" />
                  <div className="absolute -bottom-6 -left-6 w-24 h-24 bg-brand-primary/15 rounded-full blur-xl" />

                  <div className="relative">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-1.5 bg-gradient-to-r from-amber-500 to-yellow-400 text-slate-900 font-black text-[9px] uppercase px-2.5 py-1 rounded-full tracking-wider shadow-md shadow-amber-500/20">
                        <Sparkles size={10} />
                        <span>PARVA Elite Premium</span>
                      </div>
                      {isPremiumUser && (
                        <span className="text-[10px] font-black text-amber-400 uppercase tracking-widest flex items-center gap-1">
                          <CheckCircle2 size={12} className="text-amber-400" />
                          <span>Active Member</span>
                        </span>
                      )}
                    </div>

                    <h4 className="font-extrabold text-base mt-3">24/7 Personal Event Concierge</h4>
                    <p className="text-[11px] text-gray-300 leading-relaxed mt-1">
                      Unlock elite privileges, instant automated site inspection trips, zero-cancellation safety assurance, and direct negotiations with top-tier verified vendors.
                    </p>

                    <div className="grid grid-cols-2 gap-3 mt-4">
                      <div className="bg-white/5 border border-white/10 rounded-xl p-2.5 text-center">
                        <span className="text-[8px] text-gray-400 uppercase font-black block">Best Value</span>
                        <span className="font-black text-amber-400 text-sm block mt-0.5">₹4,999<span className="text-[10px] font-normal text-gray-300">/yr</span></span>
                      </div>
                      <div className="bg-white/5 border border-white/10 rounded-xl p-2.5 text-center">
                        <span className="text-[8px] text-gray-400 uppercase font-black block">Direct Benefit</span>
                        <span className="font-black text-emerald-400 text-sm block mt-0.5">Save ₹35K+</span>
                      </div>
                    </div>

                    {!isPremiumUser ? (
                      <button
                        onClick={() => {
                          setRazorpayAmount(4999);
                          setRazorpayStatus('idle');
                          setIsRazorpayOpen(true);
                        }}
                        className="w-full mt-4 bg-gradient-to-r from-amber-500 to-yellow-400 hover:from-amber-600 hover:to-yellow-500 text-slate-950 font-black text-xs py-3 rounded-xl transition duration-300 shadow-lg shadow-amber-500/10 flex items-center justify-center gap-1.5"
                        id="upgrade-to-premium-btn"
                      >
                        <span>Upgrade Now for ₹4,999</span>
                        <ArrowRight size={14} />
                      </button>
                    ) : (
                      <div className="mt-4 p-3 bg-emerald-500/10 border border-emerald-500/20 rounded-xl flex items-center gap-2.5">
                        <CheckCircle2 className="text-emerald-400 shrink-0" size={16} />
                        <div>
                          <p className="text-[10px] font-extrabold text-emerald-300 uppercase tracking-wider">Premium Active</p>
                          <p className="text-[9px] text-gray-300">You have unlimited bookings and direct phone concierge support unlocked!</p>
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                {/* ==================== SYSTEM ADMIN CONSOLE CONTAINER ==================== */}
                {isAdmin && (
                  <div className="bg-[#FAF9F5] rounded-[28px] border border-brand-primary/25 p-5 space-y-4" id="admin-management-terminal">
                    <div className="flex items-center justify-between border-b border-brand-primary/10 pb-2.5">
                      <div className="flex items-center gap-1.5 text-brand-primary">
                        <Sparkles size={16} />
                        <h4 className="font-black text-xs uppercase tracking-wider text-brand-primary-dark">Admin Console</h4>
                      </div>
                      <span className="bg-brand-primary text-white text-[8px] font-bold px-2 py-0.5 rounded-full uppercase">
                        Super User
                      </span>
                    </div>

                    {/* Console Tab Toggles */}
                    <div className="grid grid-cols-4 gap-1 p-1 bg-white rounded-xl border border-brand-border text-center">
                      {[
                        { id: 'dashboard', label: 'Stats' },
                        { id: 'onboard', label: 'CRUD' },
                        { id: 'categories', label: 'Cats' },
                        { id: 'leads', label: 'Leads' }
                      ].map((t) => (
                        <button
                          key={t.id}
                          onClick={() => setAdminSubTab(t.id as any)}
                          className={`py-1.5 rounded-lg text-[10px] font-black transition ${
                            adminSubTab === t.id
                              ? 'bg-brand-primary text-white shadow-sm'
                              : 'text-brand-text-secondary hover:text-brand-text'
                          }`}
                        >
                          {t.label}
                        </button>
                      ))}
                    </div>

                    {/* SUB-TAB 1: STATS & DASHBOARD & OFFER BANNERS */}
                    {adminSubTab === 'dashboard' && (
                      <div className="space-y-4 text-xs animate-in fade-in duration-200">
                        {/* Metrics Cards */}
                        <div className="grid grid-cols-3 gap-2 text-center">
                          <div className="bg-white p-2.5 rounded-xl border border-brand-border">
                            <span className="text-[9px] text-brand-text-secondary uppercase font-bold block mb-0.5">Total Logins</span>
                            <span className="font-black text-brand-primary text-sm">{loginsCount}</span>
                          </div>
                          <div className="bg-white p-2.5 rounded-xl border border-brand-border">
                            <span className="text-[9px] text-brand-text-secondary uppercase font-bold block mb-0.5">Vendors Count</span>
                            <span className="font-black text-brand-text text-sm">{vendors.length}</span>
                          </div>
                          <div className="bg-white p-2.5 rounded-xl border border-brand-border">
                            <span className="text-[9px] text-brand-text-secondary uppercase font-bold block mb-0.5">Footprint</span>
                            <span className="font-black text-brand-success text-sm">4 Cities</span>
                          </div>
                        </div>

                        {/* Offers Creator (CRUD) */}
                        <div className="bg-white p-3 rounded-2xl border border-brand-border space-y-3">
                          <span className="text-[9px] font-black text-brand-primary uppercase tracking-widest block">Add Promo Offer Banner</span>
                          <div className="space-y-2">
                            <input
                              type="text"
                              placeholder="Offer Banner Title (e.g. Grand Venue Launch)"
                              value={adminPromoTitle}
                              onChange={(e) => setAdminPromoTitle(e.target.value)}
                              className="w-full bg-gray-50 border border-brand-border rounded-lg px-2.5 py-1.5 text-xs outline-none"
                            />
                            <div className="grid grid-cols-2 gap-2">
                              <input
                                type="text"
                                placeholder="Discount (e.g. 20% Off)"
                                value={adminPromoDiscount}
                                onChange={(e) => setAdminPromoDiscount(e.target.value)}
                                className="w-full bg-gray-50 border border-brand-border rounded-lg px-2.5 py-1.5 text-xs outline-none"
                              />
                              <input
                                type="text"
                                placeholder="Badge (e.g. Special Offer)"
                                value={adminPromoBadge}
                                onChange={(e) => setAdminPromoBadge(e.target.value)}
                                className="w-full bg-gray-50 border border-brand-border rounded-lg px-2.5 py-1.5 text-xs outline-none"
                              />
                            </div>
                            <input
                              type="text"
                              placeholder="Image URL link (Recommended: 600x400 px)"
                              value={adminPromoImage}
                              onChange={(e) => setAdminPromoImage(e.target.value)}
                              className="w-full bg-gray-50 border border-brand-border rounded-lg px-2.5 py-1.5 text-xs outline-none"
                            />
                            <button
                              onClick={() => {
                                if (!adminPromoTitle) {
                                  showNotification('Please enter promotional offer title');
                                  return;
                                }
                                const newPromo = {
                                  id: `promo-${Date.now()}`,
                                  title: adminPromoTitle,
                                  subtitle: `Claim immediate ${adminPromoDiscount} on elite booking bookings`,
                                  badge: adminPromoBadge,
                                  tag: adminPromoTag,
                                  image: adminPromoImage || 'https://images.unsplash.com/photo-1519225495810-7512c696505a?auto=format&fit=crop&q=80&w=600',
                                  gradient: 'from-pink-900/90 via-purple-900/80 to-transparent'
                                };
                                const updated = [...promosList, newPromo];
                                setPromosList(updated);
                                localStorage.setItem('parva_promos_list', JSON.stringify(updated));
                                showNotification('🎉 New marketing promo banner added!');
                                
                                // Reset fields
                                setAdminPromoTitle('');
                                setAdminPromoImage('');
                              }}
                              className="w-full bg-brand-primary hover:bg-brand-primary-dark text-white font-extrabold py-2 rounded-lg text-[10px] transition"
                            >
                              Add Marketing Offer Banner
                            </button>
                          </div>

                          {/* List of current promos to delete */}
                          <div className="space-y-1.5 pt-2 border-t border-dashed border-gray-100">
                            <span className="text-[9px] font-bold text-brand-text-secondary block">Active Promo Banners ({promosList.length})</span>
                            <div className="space-y-1 max-h-[120px] overflow-y-auto">
                              {promosList.map((p, idx) => (
                                <div key={p.id || idx} className="flex justify-between items-center bg-gray-50 p-2 rounded-lg text-[10px]">
                                  <img src={p.image} alt={p.title} className="w-10 h-10 object-cover rounded" />
                                  <span className="font-bold truncate max-w-[150px]">{p.title}</span>
                                  <button
                                    onClick={() => {
                                      const filtered = promosList.filter((_, i) => i !== idx);
                                      setPromosList(filtered);
                                      localStorage.setItem('parva_promos_list', JSON.stringify(filtered));
                                      showNotification('Promo banner deleted');
                                    }}
                                    className="text-brand-primary font-bold hover:underline"
                                  >
                                    Delete
                                  </button>
                                </div>
                              ))}
                            </div>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* SUB-TAB 2: VENDOR ONBOARDING & MODIFICATION (CRUD) */}
                    {adminSubTab === 'onboard' && (
                      <div className="bg-white p-3.5 rounded-2xl border border-brand-border space-y-4 text-xs animate-in fade-in duration-200">
                        <div className="flex justify-between items-center border-b border-gray-100 pb-1.5">
                          <span className="text-[10px] font-black text-brand-primary uppercase tracking-widest block">
                            {editingVendorId ? 'Modify Selected Vendor' : 'Onboard New Service Vendor'}
                          </span>
                          {editingVendorId && (
                            <button
                              onClick={() => {
                                setEditingVendorId(null);
                                setAdminVendorName('');
                                setAdminVendorPrice('');
                                setAdminVendorVideoUrl('');
                                setAdminVendorImage1('');
                                setAdminVendorImage2('');
                                setAdminVendorImage3('');
                              }}
                              className="text-[9px] text-brand-primary font-black hover:underline"
                            >
                              Cancel Edit
                            </button>
                          )}
                        </div>

                        {/* Onboard form fields */}
                        <div className="space-y-2.5">
                          <div>
                            <label className="text-[9px] font-bold text-brand-text-secondary uppercase">Vendor Name</label>
                            <input
                              type="text"
                              placeholder="e.g. Saffron & Spice Catering"
                              value={adminVendorName}
                              onChange={(e) => setAdminVendorName(e.target.value)}
                              className="w-full bg-gray-50 border border-brand-border rounded-lg px-2.5 py-1.5 text-xs outline-none focus:bg-white"
                            />
                          </div>

                          <div className="grid grid-cols-2 gap-2">
                            <div>
                              <label className="text-[9px] font-bold text-brand-text-secondary uppercase">Category</label>
                              <select
                                value={adminVendorCategory}
                                onChange={(e) => setAdminVendorCategory(e.target.value)}
                                className="w-full bg-gray-50 border border-brand-border rounded-lg px-2.5 py-1.5 text-xs outline-none"
                              >
                                {['Banquet Hall', 'Decorator', 'Photographer', 'DJ', 'Catering', 'Makeup Artist', 'Cake & Desserts', 'Fun & Entertainment', 'Event Planner'].map(cat => (
                                  <option key={cat} value={cat}>{cat}</option>
                                ))}
                              </select>
                            </div>
                            <div>
                              <label className="text-[9px] font-bold text-brand-text-secondary uppercase">City Location</label>
                              <select
                                value={adminVendorLocation}
                                onChange={(e) => setAdminVendorLocation(e.target.value)}
                                className="w-full bg-gray-50 border border-brand-border rounded-lg px-2.5 py-1.5 text-xs outline-none"
                              >
                                {CITIES.map(c => (
                                  <option key={c} value={c}>{c}</option>
                                ))}
                              </select>
                            </div>
                          </div>

                          <div className="grid grid-cols-3 gap-2">
                            <div>
                              <label className="text-[9px] font-bold text-brand-text-secondary uppercase">Starting Cost (₹)</label>
                              <input
                                type="number"
                                placeholder="12000"
                                value={adminVendorPrice}
                                onChange={(e) => setAdminVendorPrice(e.target.value)}
                                className="w-full bg-gray-50 border border-brand-border rounded-lg px-2 py-1.5 text-xs outline-none"
                              />
                            </div>
                            <div>
                              <label className="text-[9px] font-bold text-brand-text-secondary uppercase">Rating (0-5)</label>
                              <input
                                type="text"
                                placeholder="4.9"
                                value={adminVendorRating}
                                onChange={(e) => setAdminVendorRating(e.target.value)}
                                className="w-full bg-gray-50 border border-brand-border rounded-lg px-2 py-1.5 text-xs outline-none"
                              />
                            </div>
                            <div>
                              <label className="text-[9px] font-bold text-brand-text-secondary uppercase">Trust Score (%)</label>
                              <input
                                type="number"
                                placeholder="97"
                                value={adminVendorTrust}
                                onChange={(e) => setAdminVendorTrust(e.target.value)}
                                className="w-full bg-gray-50 border border-brand-border rounded-lg px-2 py-1.5 text-xs outline-none"
                              />
                            </div>
                          </div>

                          <div>
                            <label className="text-[9px] font-bold text-brand-text-secondary uppercase">Tagline</label>
                            <input
                              type="text"
                              placeholder="e.g. Elegant heritage catering with premium service"
                              value={adminVendorTagline}
                              onChange={(e) => setAdminVendorTagline(e.target.value)}
                              className="w-full bg-gray-50 border border-brand-border rounded-lg px-2.5 py-1.5 text-xs outline-none focus:bg-white"
                            />
                          </div>

                          <div>
                            <label className="text-[9px] font-bold text-brand-text-secondary uppercase">Professional Bio / Description</label>
                            <textarea
                              rows={2}
                              placeholder="Describe the services, heritage, capacity, background..."
                              value={adminVendorDescription}
                              onChange={(e) => setAdminVendorDescription(e.target.value)}
                              className="w-full bg-gray-50 border border-brand-border rounded-lg px-2.5 py-1.5 text-xs outline-none focus:bg-white"
                            />
                          </div>

                          <div>
                            <label className="text-[9px] font-bold text-brand-text-secondary uppercase">Amenities / Features (Comma separated)</label>
                            <input
                              type="text"
                              placeholder="e.g. Free Valet, AC, Sound System, Multi-cuisine"
                              value={adminVendorFeatures}
                              onChange={(e) => setAdminVendorFeatures(e.target.value)}
                              className="w-full bg-gray-50 border border-brand-border rounded-lg px-2.5 py-1.5 text-xs outline-none focus:bg-white"
                            />
                          </div>

                          <div className="grid grid-cols-2 gap-2">
                            <div>
                              <label className="text-[9px] font-bold text-brand-text-secondary uppercase">Distance display (e.g. 1.2 km)</label>
                              <input
                                type="text"
                                placeholder="e.g. 1.5 km"
                                value={adminVendorDistance}
                                onChange={(e) => setAdminVendorDistance(e.target.value)}
                                className="w-full bg-gray-50 border border-brand-border rounded-lg px-2 py-1.5 text-xs outline-none"
                              />
                            </div>
                            <div>
                              <label className="text-[9px] font-bold text-brand-text-secondary uppercase">Response Time (e.g. &lt; 10 mins)</label>
                              <input
                                type="text"
                                placeholder="e.g. < 15 mins"
                                value={adminVendorResponseTime}
                                onChange={(e) => setAdminVendorResponseTime(e.target.value)}
                                className="w-full bg-gray-50 border border-brand-border rounded-lg px-2 py-1.5 text-xs outline-none"
                              />
                            </div>
                          </div>

                          {/* Contact Info */}
                          <div className="grid grid-cols-3 gap-2">
                            <div>
                              <label className="text-[9px] font-bold text-brand-text-secondary uppercase">Mobile Number</label>
                              <input
                                type="text"
                                placeholder="e.g. 9876543210"
                                value={adminVendorPhone}
                                onChange={(e) => setAdminVendorPhone(e.target.value)}
                                className="w-full bg-gray-50 border border-brand-border rounded-lg px-2 py-1.5 text-xs outline-none"
                              />
                            </div>
                            <div>
                              <label className="text-[9px] font-bold text-brand-text-secondary uppercase">WhatsApp No.</label>
                              <input
                                type="text"
                                placeholder="e.g. 9876543210"
                                value={adminVendorWhatsapp}
                                onChange={(e) => setAdminVendorWhatsapp(e.target.value)}
                                className="w-full bg-gray-50 border border-brand-border rounded-lg px-2 py-1.5 text-xs outline-none"
                              />
                            </div>
                            <div>
                              <label className="text-[9px] font-bold text-brand-text-secondary uppercase">Instagram Link</label>
                              <input
                                type="text"
                                placeholder="e.g. https://instagram.com/..."
                                value={adminVendorInstagram}
                                onChange={(e) => setAdminVendorInstagram(e.target.value)}
                                className="w-full bg-gray-50 border border-brand-border rounded-lg px-2 py-1.5 text-xs outline-none"
                              />
                            </div>
                          </div>

                          {/* Event Planner Specific Fields */}
                          {adminVendorCategory === 'Event Planner' && (
                            <div className="grid grid-cols-2 gap-2 bg-indigo-50/50 p-2.5 rounded-xl border border-indigo-100 animate-in slide-in-from-top-1">
                              <div>
                                <label className="text-[9px] font-bold text-indigo-700 uppercase">Founder / Principal Planner</label>
                                <input
                                  type="text"
                                  placeholder="e.g. Aditya Deshmukh"
                                  value={adminVendorFounder}
                                  onChange={(e) => setAdminVendorFounder(e.target.value)}
                                  className="w-full bg-white border border-brand-border rounded-lg px-2 py-1.5 text-xs outline-none"
                                />
                              </div>
                              <div>
                                <label className="text-[9px] font-bold text-indigo-700 uppercase">Experience (e.g. 10 Years)</label>
                                <input
                                  type="text"
                                  placeholder="e.g. 12 Years"
                                  value={adminVendorExperience}
                                  onChange={(e) => setAdminVendorExperience(e.target.value)}
                                  className="w-full bg-white border border-brand-border rounded-lg px-2 py-1.5 text-xs outline-none"
                                />
                              </div>
                            </div>
                          )}

                          {/* Custom Services Pricing */}
                          <div className="bg-brand-primary-light/30 p-2.5 rounded-xl border border-brand-primary/10 space-y-2">
                            <span className="text-[9px] font-black text-brand-primary uppercase block">Configure Catalog Services (Optional)</span>
                            <div className="grid grid-cols-2 gap-2">
                              <div>
                                <label className="text-[8px] font-bold text-brand-text-secondary uppercase">Service 1 Name</label>
                                <input
                                  type="text"
                                  placeholder="e.g. Full Day Hall Booking"
                                  value={adminVendorService1Name}
                                  onChange={(e) => setAdminVendorService1Name(e.target.value)}
                                  className="w-full bg-white border border-brand-border rounded-lg px-2 py-1 text-xs outline-none"
                                />
                              </div>
                              <div>
                                <label className="text-[8px] font-bold text-brand-text-secondary uppercase">Service 1 Price (₹)</label>
                                <input
                                  type="number"
                                  placeholder="e.g. 120000"
                                  value={adminVendorService1Price}
                                  onChange={(e) => setAdminVendorService1Price(e.target.value)}
                                  className="w-full bg-white border border-brand-border rounded-lg px-2 py-1 text-xs outline-none"
                                />
                              </div>
                            </div>
                            <div className="grid grid-cols-2 gap-2">
                              <div>
                                <label className="text-[8px] font-bold text-brand-text-secondary uppercase">Service 2 Name</label>
                                <input
                                  type="text"
                                  placeholder="e.g. Half Day Hall Booking"
                                  value={adminVendorService2Name}
                                  onChange={(e) => setAdminVendorService2Name(e.target.value)}
                                  className="w-full bg-white border border-brand-border rounded-lg px-2 py-1 text-xs outline-none"
                                />
                              </div>
                              <div>
                                <label className="text-[8px] font-bold text-brand-text-secondary uppercase">Service 2 Price (₹)</label>
                                <input
                                  type="number"
                                  placeholder="e.g. 70000"
                                  value={adminVendorService2Price}
                                  onChange={(e) => setAdminVendorService2Price(e.target.value)}
                                  className="w-full bg-white border border-brand-border rounded-lg px-2 py-1 text-xs outline-none"
                                />
                              </div>
                            </div>
                          </div>

                          <div>
                            <label className="text-[9px] font-bold text-brand-text-secondary uppercase">Instagram Reel / YouTube Short Video Link</label>
                            <input
                              type="text"
                              placeholder="e.g. https://youtube.com/shorts/..."
                              value={adminVendorVideoUrl}
                              onChange={(e) => setAdminVendorVideoUrl(e.target.value)}
                              className="w-full bg-gray-50 border border-brand-border rounded-lg px-2.5 py-1.5 text-xs outline-none"
                            />
                          </div>

                          <div className="space-y-1">
                            <label className="text-[9px] font-bold text-brand-text-secondary uppercase block">Portfolio Image URL Links</label>
                            <input
                              type="text"
                              placeholder="Paste image URL here"
                              value={adminVendorImage1}
                              onChange={(e) => setAdminVendorImage1(e.target.value)}
                              className="w-full bg-gray-50 border border-brand-border rounded-lg px-2 py-1 text-xs outline-none"
                            />
                            <input
                              type="text"
                              placeholder="Paste image URL here"
                              value={adminVendorImage2}
                              onChange={(e) => setAdminVendorImage2(e.target.value)}
                              className="w-full bg-gray-50 border border-brand-border rounded-lg px-2 py-1 text-xs outline-none"
                            />
                            <input
                              type="text"
                              placeholder="Paste image URL here"
                              value={adminVendorImage3}
                              onChange={(e) => setAdminVendorImage3(e.target.value)}
                              className="w-full bg-gray-50 border border-brand-border rounded-lg px-2 py-1 text-xs outline-none"
                            />
                          </div>

                          {/* Submit Onboard button */}
                          <button
                            onClick={() => {
                              if (!adminVendorName || !adminVendorPrice) {
                                showNotification('Please complete vendor name and baseline price');
                                return;
                              }

                              const finalImages = [
                                adminVendorImage1 || 'https://images.unsplash.com/photo-1519225495810-7512c696505a?auto=format&fit=crop&q=80&w=600',
                                adminVendorImage2 || 'https://images.unsplash.com/photo-1511795409834-ef04bbd61622?auto=format&fit=crop&q=80&w=600',
                                adminVendorImage3 || 'https://images.unsplash.com/photo-1516450360452-9312f5e86fc7?auto=format&fit=crop&q=80&w=600'
                              ];

                              const parsedFeatures = adminVendorFeatures
                                ? adminVendorFeatures.split(',').map(f => f.trim()).filter(Boolean)
                                : ['Highly Recommended', 'Sanitized Setup', 'Transparent Pricing'];

                              const parsedServices = [];
                              if (adminVendorService1Name && adminVendorService1Price) {
                                parsedServices.push({
                                  name: adminVendorService1Name,
                                  price: Number(adminVendorService1Price),
                                  description: 'Primary verified custom selection service',
                                  unit: 'Event'
                                });
                              }
                              if (adminVendorService2Name && adminVendorService2Price) {
                                parsedServices.push({
                                  name: adminVendorService2Name,
                                  price: Number(adminVendorService2Price),
                                  description: 'Secondary optional custom selection service',
                                  unit: 'Event'
                                });
                              }
                              if (parsedServices.length === 0) {
                                parsedServices.push(
                                  { name: 'Heritage Full Package', price: Number(adminVendorPrice), description: 'Complete verified premium slot execution', unit: 'Event' },
                                  { name: 'Essential Half Session', price: Math.round(Number(adminVendorPrice) * 0.6), description: 'Hourly standard custom backup slots', unit: 'Event' }
                                );
                              }

                              if (editingVendorId) {
                                // EDIT MODE
                                const updatedList = vendors.map(v => {
                                  if (v.id === editingVendorId) {
                                    return {
                                      ...v,
                                      name: adminVendorName,
                                      category: adminVendorCategory,
                                      location: adminVendorLocation,
                                      basePrice: Number(adminVendorPrice),
                                      rating: Number(adminVendorRating) || 4.8,
                                      trustScore: Number(adminVendorTrust) || 95,
                                      videos: adminVendorVideoUrl ? [adminVendorVideoUrl] : [],
                                      images: finalImages,
                                      tagline: adminVendorTagline || 'Premier tailored service provider',
                                      description: adminVendorDescription || 'Elite verified customized booking setups with native backline production.',
                                      features: parsedFeatures,
                                      distance: adminVendorDistance || '1.5 km',
                                      responseTime: adminVendorResponseTime || '< 15 mins',
                                      phone: adminVendorPhone || '',
                                      whatsapp: adminVendorWhatsapp || '',
                                      instagram: adminVendorInstagram || '',
                                      founder: adminVendorCategory === 'Event Planner' ? (adminVendorFounder || 'Aditya Deshmukh') : undefined,
                                      experience: adminVendorCategory === 'Event Planner' ? (adminVendorExperience || '10 Years') : undefined,
                                      services: parsedServices
                                    };
                                  }
                                  return v;
                                });
                                setVendors(updatedList);
                                localStorage.setItem('parva_vendors_list', JSON.stringify(updatedList));
                                showNotification(`✅ Vendor ${adminVendorName} updated successfully.`);
                                setEditingVendorId(null);
                              } else {
                                // CREATE MODE
                                const newVendor: Vendor = {
                                  id: `v-custom-${Date.now()}`,
                                  name: adminVendorName,
                                  category: adminVendorCategory as any,
                                  location: adminVendorLocation,
                                  rating: Number(adminVendorRating) || 4.8,
                                  reviewCount: 1,
                                  trustScore: Number(adminVendorTrust) || 95,
                                  basePrice: Number(adminVendorPrice),
                                  images: finalImages,
                                  occasion: [adminVendorCategory],
                                  videos: adminVendorVideoUrl ? [adminVendorVideoUrl] : [],
                                  services: parsedServices,
                                  features: parsedFeatures,
                                  tagline: adminVendorTagline || 'Premier tailored service provider',
                                  description: adminVendorDescription || 'Elite verified customized booking setups with native backline production.',
                                  distance: adminVendorDistance || '1.5 km',
                                  responseTime: adminVendorResponseTime || '< 15 mins',
                                  verified: true,
                                  reviews: [],
                                  bookingsCount: 0,
                                  phone: adminVendorPhone || '',
                                  whatsapp: adminVendorWhatsapp || '',
                                  instagram: adminVendorInstagram || '',
                                  founderName: adminVendorCategory === 'Event Planner' ? (adminVendorFounder || 'Aditya Deshmukh') : undefined,
                                  experience: adminVendorCategory === 'Event Planner' ? (adminVendorExperience || '10 Years') : undefined
                                };
                                const updatedList = [newVendor, ...vendors];
                                setVendors(updatedList);
                                localStorage.setItem('parva_vendors_list', JSON.stringify(updatedList));
                                showNotification(`🎉 Onboarded new vendor: ${adminVendorName}!`);
                              }

                              // Reset Form
                              setAdminVendorName('');
                              setAdminVendorPrice('');
                              setAdminVendorVideoUrl('');
                              setAdminVendorImage1('');
                              setAdminVendorImage2('');
                              setAdminVendorImage3('');
                              setAdminVendorTagline('');
                              setAdminVendorDescription('');
                              setAdminVendorFeatures('');
                              setAdminVendorDistance('1.5 km');
                              setAdminVendorResponseTime('< 15 mins');
                              setAdminVendorPhone('');
                              setAdminVendorWhatsapp('');
                              setAdminVendorInstagram('');
                              setAdminVendorFounder('');
                              setAdminVendorExperience('');
                              setAdminVendorService1Name('');
                              setAdminVendorService1Price('');
                              setAdminVendorService2Name('');
                              setAdminVendorService2Price('');
                            }}
                            className="w-full bg-brand-primary hover:bg-brand-primary-dark text-white font-extrabold py-2.5 rounded-xl transition"
                          >
                            {editingVendorId ? 'Update Vendor Details' : 'Onboard & Register Vendor'}
                          </button>
                        </div>

                        {/* Onboarded lists table with Modify/Delete controls */}
                        <div className="space-y-2 pt-3 border-t border-dashed border-gray-100">
                          <span className="text-[10px] font-black text-brand-text-secondary block">Onboarded Vendors Database ({vendors.length})</span>
                          <div className="space-y-1.5 max-h-[160px] overflow-y-auto">
                            {vendors.map((v) => (
                              <div key={v.id} className="flex justify-between items-center bg-gray-50 p-2 rounded-xl text-[10px] border border-gray-100">
                                <div className="min-w-0 flex-1 pr-2">
                                  <span className="font-extrabold text-brand-text truncate block">{v.name}</span>
                                  <span className="text-[8px] text-brand-text-secondary uppercase">{v.category} • {v.location} • ₹{v.basePrice.toLocaleString('en-IN')}</span>
                                </div>
                                <div className="flex gap-2 shrink-0">
                                  <button
                                    onClick={() => {
                                      // populate form for edit
                                      setEditingVendorId(v.id);
                                      setAdminVendorName(v.name);
                                      setAdminVendorCategory(v.category);
                                      setAdminVendorLocation(v.location);
                                      setAdminVendorPrice(String(v.basePrice));
                                      setAdminVendorRating(String(v.rating));
                                      setAdminVendorTrust(String(v.trustScore));
                                      setAdminVendorVideoUrl(v.videos?.[0] || '');
                                      setAdminVendorImage1(v.images?.[0] || '');
                                      setAdminVendorImage2(v.images?.[1] || '');
                                      setAdminVendorImage3(v.images?.[2] || '');
                                      setAdminVendorTagline(v.tagline || '');
                                      setAdminVendorDescription(v.description || '');
                                      setAdminVendorFeatures(v.features ? v.features.join(', ') : '');
                                      setAdminVendorDistance(v.distance || '1.5 km');
                                      setAdminVendorResponseTime(v.responseTime || '< 15 mins');
                                      setAdminVendorPhone(v.phone || '');
                                      setAdminVendorWhatsapp(v.whatsapp || '');
                                      setAdminVendorInstagram(v.instagram || '');
                                      setAdminVendorFounder(v.founder || '');
                                      setAdminVendorExperience(v.experience || '');
                                      setAdminVendorService1Name(v.services?.[0]?.name || '');
                                      setAdminVendorService1Price(v.services?.[0]?.price ? String(v.services[0].price) : '');
                                      setAdminVendorService2Name(v.services?.[1]?.name || '');
                                      setAdminVendorService2Price(v.services?.[1]?.price ? String(v.services[1].price) : '');
                                      showNotification(`Editing details of: ${v.name}`);
                                    }}
                                    className="text-indigo-600 font-extrabold"
                                  >
                                    Edit
                                  </button>
                                  <button
                                    onClick={() => {
                                      const filtered = vendors.filter(item => item.id !== v.id);
                                      setVendors(filtered);
                                      localStorage.setItem('parva_vendors_list', JSON.stringify(filtered));
                                      showNotification('Vendor deleted from system');
                                    }}
                                    className="text-brand-primary font-extrabold"
                                  >
                                    Delete
                                  </button>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      </div>
                    )}

                    {/* SUB-TAB 3: OCCASION CATEGORIES (CRUD) */}
                    {adminSubTab === 'categories' && (
                      <div className="bg-white p-3.5 rounded-2xl border border-brand-border space-y-3.5 text-xs animate-in fade-in duration-200">
                        <span className="text-[10px] font-black text-brand-primary uppercase tracking-widest block">Add Occasions Category</span>
                        <div className="space-y-2">
                          <input
                            type="text"
                            placeholder="Occasion Category Name (e.g. Sangeet Party)"
                            value={adminCategoryName}
                            onChange={(e) => setAdminCategoryName(e.target.value)}
                            className="w-full bg-gray-50 border border-brand-border rounded-lg px-2.5 py-1.5 text-xs outline-none focus:bg-white"
                          />
                          <input
                            type="text"
                            placeholder="Cover image url link (Recommended: 300x200 px)"
                            value={adminCategoryImage}
                            onChange={(e) => setAdminCategoryImage(e.target.value)}
                            className="w-full bg-gray-50 border border-brand-border rounded-lg px-2.5 py-1.5 text-xs outline-none focus:bg-white"
                          />
                          <button
                            onClick={() => {
                              if (!adminCategoryName) {
                                showNotification('Please enter occasion category name');
                                return;
                              }
                              const newCat = {
                                id: adminCategoryName.replace(/\s+/g, '-'),
                                name: adminCategoryName,
                                image: adminCategoryImage || 'https://images.unsplash.com/photo-1511795409834-ef04bbd61622?auto=format&fit=crop&q=80&w=600'
                              };
                              const updated = [...categoriesList, newCat];
                              setCategoriesList(updated);
                              localStorage.setItem('parva_categories_list', JSON.stringify(updated));
                              showNotification(`🎉 Created category: ${adminCategoryName}`);
                              
                              // reset
                              setAdminCategoryName('');
                              setAdminCategoryImage('');
                            }}
                            className="w-full bg-brand-primary hover:bg-brand-primary-dark text-white font-extrabold py-2 rounded-lg text-[10px]"
                          >
                            Create Occasions Category
                          </button>
                        </div>

                        {/* List of categories to delete */}
                        <div className="space-y-1.5 pt-2 border-t border-dashed border-gray-100">
                          <span className="text-[9px] font-bold text-brand-text-secondary block">Active Categories ({categoriesList.length})</span>
                          <div className="space-y-1 max-h-[120px] overflow-y-auto">
                            {categoriesList.map((c, idx) => (
                              <div key={c.id || idx} className="flex justify-between items-center bg-gray-50 p-2 rounded-lg text-[10px]">
                                <img src={c.image} alt={c.name} className="w-10 h-10 object-cover rounded" />
                                <span className="font-bold truncate">{c.name}</span>
                                <button
                                  onClick={() => {
                                    const filtered = categoriesList.filter((_, i) => i !== idx);
                                    setCategoriesList(filtered);
                                    localStorage.setItem('parva_categories_list', JSON.stringify(filtered));
                                    showNotification('Category removed');
                                  }}
                                  className="text-brand-primary font-bold hover:underline"
                                >
                                  Delete
                                </button>
                              </div>
                            ))}
                          </div>
                        </div>
                      </div>
                    )}

                    {/* SUB-TAB 4: USER LEADS SHEET & CSV GENERATOR */}
                    {adminSubTab === 'leads' && (
                      <div className="bg-white p-3.5 rounded-2xl border border-brand-border space-y-3.5 text-xs animate-in fade-in duration-200">
                        <div className="flex justify-between items-center">
                          <span className="text-[10px] font-black text-brand-primary uppercase tracking-widest block">Captured Quick Forms Leads</span>
                          <span className="bg-indigo-100 text-indigo-800 text-[8px] font-bold px-2 py-0.5 rounded-full uppercase">
                            {leadsList.length} Contacts
                          </span>
                        </div>

                        {/* Captured Forms Table */}
                        <div className="space-y-1.5 max-h-[160px] overflow-y-auto">
                          {leadsList.map((lead, idx) => (
                            <div key={lead.id || idx} className="bg-gray-50 p-2.5 rounded-xl border border-gray-100 text-[10px] space-y-1">
                              <div className="flex justify-between font-extrabold">
                                <span className="text-brand-text">{lead.name}</span>
                                <span className="text-brand-primary">₹{lead.budget ? lead.budget.toLocaleString('en-IN') : 'No Limit'}</span>
                              </div>
                              <div className="text-brand-text-secondary leading-normal">
                                📞 Contact: {lead.phone} <br />
                                ✉️ Email: {lead.email} <br />
                                🏰 Target Vendor: <b>{lead.vendorName}</b> <br />
                                🕒 Captured At: {lead.timestamp || 'Just now'}
                              </div>
                            </div>
                          ))}
                        </div>

                        {/* CSV Export Button */}
                        <button
                          onClick={() => {
                            if (leadsList.length === 0) {
                              showNotification('No leads available to export yet!');
                              return;
                            }
                            
                            // Build standard CSV string
                            let csvContent = 'data:text/csv;charset=utf-8,';
                            csvContent += 'Lead ID,User Name,Phone,Email,Target Vendor,Estimated Budget,Captured Timestamp\n';
                            
                            leadsList.forEach(lead => {
                              const row = [
                                lead.id || '',
                                `"${lead.name || ''}"`,
                                lead.phone || '',
                                lead.email || '',
                                `"${lead.vendorName || ''}"`,
                                lead.budget || '',
                                lead.timestamp || '2026-07-08'
                              ].join(',');
                              csvContent += row + '\n';
                            });

                            // Trigger dynamic file download
                            const encodedUri = encodeURI(csvContent);
                            const link = document.createElement('a');
                            link.setAttribute('href', encodedUri);
                            link.setAttribute('download', `parva_wedding_leads_${Date.now()}.csv`);
                            document.body.appendChild(link);
                            link.click();
                            document.body.removeChild(link);

                            showNotification('📥 CSV leads spreadsheet downloaded successfully!');
                          }}
                          className="w-full bg-brand-success hover:bg-brand-success/90 text-white font-black py-2.5 rounded-xl text-xs transition flex items-center justify-center gap-1 shadow-sm"
                          id="admin-csv-leads-downloader"
                        >
                          <span>📥 Download Form Leads (CSV Spreadsheet)</span>
                        </button>
                      </div>
                    )}
                  </div>
                )}

                {/* Wishlist segment */}
                <div className="space-y-3">
                  <div className="flex justify-between items-center px-1">
                    <h4 className="font-extrabold text-brand-text text-sm uppercase tracking-wider flex items-center gap-1">
                      <Heart size={14} className="text-brand-primary fill-brand-primary" />
                      <span>My Wishlisted Vendors ({wishlist.length})</span>
                    </h4>
                  </div>

                  {wishlist.length === 0 ? (
                    <div className="bg-white rounded-2xl border border-brand-border p-8 text-center text-xs text-brand-text-secondary">
                      No saved vendors. Tap the heart icon on any card to wishlist them!
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 gap-4">
                      {vendors.filter((v) => (wishlist || []).includes(v.id)).map((vendor) => (
                        <VendorCard
                          key={vendor.id}
                          vendor={vendor}
                          onSelect={(v) => setSelectedVendor(v)}
                          isWishlisted={true}
                          onToggleWishlist={handleToggleWishlist}
                        />
                      ))}
                    </div>
                  )}
                </div>

                {/* Profile Settings Menu */}
                <div className="bg-white rounded-2xl border border-brand-border divide-y divide-gray-100 overflow-hidden shadow-sm">
                  {[
                    { label: 'Booking Preferences', desc: 'Default city, contact phone, GST details' },
                    { label: 'Saved Event Templates', desc: 'Pre-selected packages and vendor drafts' },
                    { label: 'Financials & Invoices', desc: 'Download tax records and transaction logs' },
                    { label: 'Replay App Walkthrough', desc: 'Watch the onboarding splash and info slides again' },
                    { label: 'About PARVA App', desc: 'Version 1.0.0 • Terms of Service & Security' }
                  ].map((item, idx) => (
                    <button
                      key={idx}
                      onClick={() => {
                        if (item.label === 'Replay App Walkthrough') {
                          setShowSplash(true);
                        } else {
                          showNotification(`${item.label} opened`);
                        }
                      }}
                      className="w-full p-4 flex items-center justify-between hover:bg-gray-50 text-left transition"
                      id={`profile-setting-row-${idx}`}
                    >
                      <div>
                        <h5 className="font-bold text-brand-text text-xs">{item.label}</h5>
                        <p className="text-[10px] text-brand-text-secondary mt-0.5">{item.desc}</p>
                      </div>
                      <ChevronRight size={16} className="text-gray-400" />
                    </button>
                  ))}
                </div>

              </div>
            )}

          </div>
        )}

      </main>

      {/* 3. FLOATING BOTTOM NAVIGATION */}
      <nav className="fixed bottom-4 inset-x-4 max-w-sm mx-auto glass-panel border border-brand-border rounded-[24px] shadow-lg py-2.5 px-4 z-40 flex items-center justify-between" id="bottom-floating-navigation">
        {[
          { id: 'home', label: 'Home', icon: Home, badge: 0 },
          { id: 'explore', label: 'Explore', icon: Compass, badge: 0 },
          { id: 'bookings', label: 'Bookings', icon: Calendar, badge: 0 },
          { id: 'profile', label: 'Profile', icon: User, badge: 0 }
        ].map((item) => {
          const IconComponent = item.icon;
          const isActive = activeTab === item.id;

          return (
            <button
              key={item.id}
              onClick={() => {
                setActiveTab(item.id as any);
                // Reset active chat thread if going to messages tab
                if (item.id === 'messages') {
                  setActiveChatVendorId(null);
                }
              }}
              className="flex flex-col items-center justify-center relative py-1 px-3.5 rounded-xl transition-all duration-300"
              id={`nav-tab-${item.id}`}
            >
              {/* Highlight Backdrop */}
              {isActive && (
                <motion.div
                  layoutId="active-nav-glow"
                  className="absolute inset-0 bg-brand-primary/15 rounded-xl -z-10"
                  transition={{ type: 'spring', stiffness: 350, damping: 25 }}
                />
              )}

              {/* Icon */}
              <div className={`transition-transform duration-300 ${isActive ? 'scale-110 text-brand-primary' : 'text-brand-text-secondary hover:text-brand-text'}`}>
                <IconComponent size={20} strokeWidth={isActive ? 3 : 2} />
              </div>

              {/* Label */}
              <span className={`text-[9px] mt-1 font-bold transition-colors ${isActive ? 'text-brand-primary font-black' : 'text-brand-text-secondary'}`}>
                {item.label}
              </span>

              {/* Active Underline Indicator */}
              {isActive && (
                <motion.div 
                  layoutId="nav-underline"
                  className="absolute -bottom-1.5 w-1 h-1 rounded-full bg-brand-primary"
                />
              )}

              {/* Unread indicators badge */}
              {item.badge && item.badge > 0 ? (
                <span className="absolute top-0 right-1.5 w-4 h-4 bg-brand-primary text-white font-black text-[8px] rounded-full flex items-center justify-center border border-white">
                  {item.badge}
                </span>
              ) : null}
            </button>
          );
        })}
      </nav>

      {/* 4. DIALOGS & MODAL DRAWER PORTALS */}
      <LocationSelector
        currentCity={currentCity}
        onSelectCity={(city) => setCurrentCity(city)}
        isOpen={isLocationOpen}
        onClose={() => setIsLocationOpen(false)}
      />

      <VoiceSearchModal
        isOpen={isVoiceOpen}
        onClose={() => setIsVoiceOpen(false)}
        onVoiceResult={handleVoiceSearchResult}
      />

      {/* 5. IMMERSIVE VENDOR DETAIL SHEET */}
      {selectedVendor && (
        <Helmet>
          <title>{selectedVendor.name} | Parva Events</title>
          <meta name="description" content={selectedVendor.description} />
        </Helmet>
      )}
      {selectedVendor && (
        <VendorDetailSheet
          vendor={selectedVendor}
          isOpen={selectedVendor !== null}
          onClose={() => setSelectedVendor(null)}
          bundledServices={bundledItems.filter(item => item.vendor.id === selectedVendor.id).map(item => item.service)}
          onAddServiceToBundle={(service) => handleAddServiceToBundle(selectedVendor, service)}
          onRemoveServiceFromBundle={(serviceName) => handleRemoveServiceFromBundle(selectedVendor.id, serviceName)}
          isWishlisted={(wishlist || []).includes(selectedVendor.id)}
          onToggleWishlist={() => handleToggleWishlist(selectedVendor.id)}
          onShowNotification={showNotification}
          currentUser={currentUser}
          onTriggerLogin={(onSuccess) => {
            const cached = localStorage.getItem('parva_user');
            if (cached) setCurrentUser(JSON.parse(cached));
            if (onSuccess) onSuccess();
          }}
          onAddLead={(leadData: any) => {
            const newLead = {
              id: `lead-${Date.now()}`,
              name: leadData.name,
              phone: leadData.phone,
              email: leadData.email,
              city: currentCity,
              vendorName: leadData.vendorName,
              budget: leadData.budget,
              timestamp: new Date().toISOString().replace('T', ' ').substring(0, 19)
            };
            const updated = [newLead, ...leadsList];
            setLeadsList(updated);
            localStorage.setItem('parva_leads_list', JSON.stringify(updated));
          }}
          planningEventType={planningEventType}
          planningStartDate={planningStartDate}
          planningEndDate={planningEndDate}
          planningGuestSize={planningGuestSize}
        />
      )}

      {/* 6. HIGH-FIDELITY SIMULATED RAZORPAY PAYMENT GATEWAY OVERLAY */}
      {isRazorpayOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4 font-sans animate-in fade-in duration-200">
          <div className="bg-white w-full max-w-sm rounded-[24px] overflow-hidden shadow-2xl border border-gray-100 flex flex-col max-h-[90vh]">
            
            {/* Razorpay Slate Header */}
            <div className="bg-[#1F2430] p-4 text-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-lg bg-blue-600 flex items-center justify-center font-black text-xs text-white">
                  R
                </div>
                <div>
                  <h4 className="font-extrabold text-[11px] leading-tight text-gray-300">PARVA CELEBRATIONS</h4>
                  <p className="text-[10px] text-gray-400 font-medium">elite concierge upgrade</p>
                </div>
              </div>
              <div className="text-right">
                <span className="text-[9px] text-gray-400 uppercase font-bold block">Amount due</span>
                <span className="font-black text-xs text-white">₹{razorpayAmount.toLocaleString('en-IN')}.00</span>
              </div>
            </div>

            {/* Merchant Details */}
            <div className="bg-gray-50 px-4 py-2 border-b border-gray-100 flex justify-between items-center text-[10px] text-brand-text-secondary">
              <span>Order Ref: PRV-ELITE-920</span>
              <span>support@parva.com</span>
            </div>

            {/* Content Portal */}
            <div className="p-5 flex-1 overflow-y-auto space-y-4">
              {razorpayStatus === 'idle' ? (
                <>
                  <div className="space-y-1">
                    <span className="text-[9px] font-black text-brand-text-secondary uppercase tracking-widest block">Choose Payment Method</span>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        onClick={() => setRazorpayMethod('upi')}
                        className={`p-3 rounded-xl border text-center font-bold text-xs transition ${
                          razorpayMethod === 'upi'
                            ? 'bg-blue-50 border-blue-500 text-blue-700 shadow-sm'
                            : 'bg-white border-brand-border text-brand-text-secondary hover:bg-gray-50'
                        }`}
                      >
                        ⚡ UPI / GPay
                      </button>
                      <button
                        onClick={() => setRazorpayMethod('card')}
                        className={`p-3 rounded-xl border text-center font-bold text-xs transition ${
                          razorpayMethod === 'card'
                            ? 'bg-blue-50 border-blue-500 text-blue-700 shadow-sm'
                            : 'bg-white border-brand-border text-brand-text-secondary hover:bg-gray-50'
                        }`}
                      >
                        💳 Credit/Debit Card
                      </button>
                    </div>
                  </div>

                  {razorpayMethod === 'upi' ? (
                    <div className="space-y-3 bg-slate-50 p-3.5 rounded-2xl border border-gray-100 animate-in fade-in duration-150">
                      <div>
                        <label className="text-[9px] font-bold text-brand-text-secondary uppercase block mb-1">Enter your UPI ID</label>
                        <input
                          type="text"
                          value={razorpayUpi}
                          onChange={(e) => setRazorpayUpi(e.target.value)}
                          placeholder="devansh@okhdfcbank"
                          className="w-full bg-white border border-brand-border rounded-xl px-3 py-2 text-xs font-semibold outline-none focus:border-blue-500"
                        />
                      </div>
                      <p className="text-[9px] text-brand-text-secondary leading-normal">
                        💡 Razorpay Secure UPI: A push notification request will be triggered instantly to your UPI app once you click Pay.
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-3 bg-slate-50 p-3.5 rounded-2xl border border-gray-100 animate-in fade-in duration-150">
                      <div>
                        <label className="text-[9px] font-bold text-brand-text-secondary uppercase block mb-1">Card Number</label>
                        <input
                          type="text"
                          placeholder="4111 2222 3333 4444"
                          defaultValue="4111 2222 3333 4444"
                          disabled
                          className="w-full bg-white border border-brand-border rounded-xl px-3 py-2 text-xs font-semibold outline-none text-gray-500"
                        />
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="text-[9px] font-bold text-brand-text-secondary uppercase block mb-1">Expiry Date</label>
                          <input
                            type="text"
                            placeholder="12/28"
                            defaultValue="12/28"
                            disabled
                            className="w-full bg-white border border-brand-border rounded-xl px-3 py-2 text-xs font-semibold outline-none text-gray-500"
                          />
                        </div>
                        <div>
                          <label className="text-[9px] font-bold text-brand-text-secondary uppercase block mb-1">CVV / Code</label>
                          <input
                            type="password"
                            placeholder="•••"
                            defaultValue="123"
                            disabled
                            className="w-full bg-white border border-brand-border rounded-xl px-3 py-2 text-xs font-semibold outline-none text-gray-500"
                          />
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Payment Lock assurance */}
                  <div className="flex items-center gap-1.5 justify-center text-gray-400 text-[9px] font-bold">
                    <ShieldCheck size={14} className="text-blue-500" />
                    <span>RAZORPAY SECURE • PCI-DSS CERTIFIED</span>
                  </div>

                  <button
                    onClick={() => {
                      setRazorpayStatus('processing');
                      setTimeout(() => {
                        setRazorpayStatus('success');
                        setTimeout(() => {
                          if (razorpayPurpose === 'premium') {
                            setIsPremiumUser(true);
                            localStorage.setItem('parva_premium_status', 'true');
                            setIsRazorpayOpen(false);
                            showNotification('👑 Welcome to PARVA Elite Premium Member club!');
                          } else if (razorpayPurpose === 'connection' && pendingCheckoutBooking) {
                            const newBookingObj = pendingCheckoutBooking.booking;
                            const targetUser = pendingCheckoutBooking.user || currentUser;

                            // Save the actual booking to state
                            setBookings((prev) => [newBookingObj, ...prev]);
                            setBundledItems([]); // clear cart
                            setCouponCode('');
                            setCouponApplied(false);
                            setCouponDiscount(0);
                            setCouponMessage('');

                            // Generate prefilled whatsapp message
                            const vendorPhone = newBookingObj.vendor.whatsapp || newBookingObj.vendor.phone || '919999999999';
                            const servicesStr = newBookingObj.selectedServices.map((s: any) => `• ${s.name} (₹${s.price.toLocaleString('en-IN')})`).join('\n');
                            const waText = `Hello ${newBookingObj.vendor.name},\n\nI have locked a Direct Booking with your services via Parva Celebrations (Connection Fee PAID)! 📲\n\nEvent Details:\n- Name: ${targetUser?.name}\n- Contact: ${targetUser?.phone}\n- Event Date: ${newBookingObj.eventDate}\n- Type: ${newBookingObj.eventType}\n\nSelected Services:\n${servicesStr}\n\nEstimated Event Value: ₹${newBookingObj.finalPrice.toLocaleString('en-IN')}\n\nPlease confirm availability & package customizations! Thank you!`;
                            const waUrl = `https://wa.me/${vendorPhone}?text=${encodeURIComponent(waText)}`;

                            // Store wafer link so user can open WhatsApp immediately
                            setPendingCheckoutBooking({
                              booking: newBookingObj,
                              waUrl
                            });

                            // Close Razorpay after a brief success delay
                            setIsRazorpayOpen(false);
                            showNotification('🎉 Payment successful! Vendor connection unlocked! 📲');
                          }
                        }, 2200);
                      }, 2000);
                    }}
                    className="w-full bg-blue-600 hover:bg-blue-700 text-white font-extrabold text-xs py-3.5 rounded-xl transition duration-300 shadow-md shadow-blue-600/10"
                  >
                    Pay ₹{razorpayAmount.toLocaleString('en-IN')}.00 Securely
                  </button>
                </>
              ) : razorpayStatus === 'processing' ? (
                <div className="py-10 text-center space-y-4 animate-in fade-in">
                  <div className="w-12 h-12 border-4 border-blue-600/20 border-t-blue-600 rounded-full animate-spin mx-auto" />
                  <div>
                    <h5 className="font-extrabold text-xs text-brand-text">Authenticating Payment Gateway</h5>
                    <p className="text-[10px] text-brand-text-secondary mt-1">Waiting for UPI bank response callback... Do not refresh</p>
                  </div>
                </div>
              ) : (
                <div className="py-10 text-center space-y-4 animate-in zoom-in duration-300">
                  <div className="w-14 h-14 rounded-full bg-emerald-100 flex items-center justify-center text-emerald-600 mx-auto shadow-inner">
                    <CheckCircle2 size={32} />
                  </div>
                  <div>
                    <h5 className="font-extrabold text-xs text-emerald-800">Payment Successfully Received!</h5>
                    <p className="text-[10px] text-brand-text-secondary mt-1">Transaction Ref: pay_RU94J31M0D3N2</p>
                    <p className="text-[10px] text-brand-text font-extrabold mt-1">
                      {razorpayPurpose === 'premium' ? 'Premium Account Activated! 👑' : 'Direct Vendor Connection Unlocked! 📲'}
                    </p>
                  </div>
                </div>
              )}
            </div>

            {/* Modal footer close */}
            <div className="bg-gray-50 p-3 text-center border-t border-gray-100">
              <button
                onClick={() => setIsRazorpayOpen(false)}
                className="text-[10px] font-bold text-brand-text-secondary hover:text-brand-text"
              >
                Cancel and return to PARVA
              </button>
            </div>

          </div>
        </div>
      )}

      {/* Persistent Bottom Selection Bar */}
      <CartFloatingBar
        itemCount={bundledItems.length}
        totalPrice={bundledItems.reduce((acc, item) => acc + item.service.price, 0)}
        onClick={() => setActiveTab('bookings')}
        isVisible={bundledItems.length > 0 && activeTab !== 'bookings' && activeTab !== 'profile' && !selectedVendor}
      />
    </div>
  );
}
