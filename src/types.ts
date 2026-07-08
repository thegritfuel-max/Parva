/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface Review {
  id: string;
  userName: string;
  userAvatar: string;
  rating: number;
  date: string;
  comment: string;
}

export interface VendorServiceItem {
  name: string;
  price: number;
  description: string;
  unit: string;
}

export interface Vendor {
  id: string;
  name: string;
  category: string; // e.g. "Banquet Hall", "Decorator", "Photographer"
  tagline: string;
  description: string;
  rating: number;
  reviewCount: number;
  trustScore: number; // e.g. 98
  distance: string; // e.g. "1.8 km"
  responseTime: string; // e.g. "< 15 mins"
  verified: boolean;
  basePrice: number;
  images: string[];
  location: string; // e.g. "Mumbai", "Bangalore"
  features: string[]; // e.g. ["AC", "Ample Parking", "Power Backup"]
  services: VendorServiceItem[];
  reviews: Review[];
  bookingsCount: number;
  isTrending?: boolean;
  instagram?: string;
  whatsapp?: string;
  phone?: string;
  videos?: string[];
  founder?: string;
  experience?: string;
}

export interface Booking {
  id: string;
  vendor: Vendor;
  selectedServices: VendorServiceItem[];
  eventDate: string;
  eventType: string; // e.g. "Wedding", "Birthday"
  status: 'Pending' | 'Confirmed' | 'Vendor Assigned' | 'In Progress' | 'Completed';
  totalPrice: number;
  bundleDiscount: number;
  finalPrice: number;
  paymentStatus: 'Paid' | 'Partially Paid' | 'Unpaid';
  bookingIdString: string; // e.g. "PRV-8293-948"
}

export interface ChatMessage {
  id: string;
  vendorId: string;
  sender: 'user' | 'vendor';
  text: string;
  timestamp: string; // e.g. "10:30 AM"
}

export interface ChatThread {
  vendor: Vendor;
  lastMessage: ChatMessage;
  unreadCount: number;
}

export interface QuickCategory {
  id: string;
  name: string;
  iconName: string; // Lucide icon identifier
  image: string; // Nice imagery
}

export interface HeroPromo {
  id: string;
  title: string;
  subtitle: string;
  badge: string;
  image: string;
  gradient: string;
  tag: string;
}

