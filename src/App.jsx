import React, { useState, useEffect, useMemo, useRef } from 'react';
import { initializeApp } from 'firebase/app';
import {
  getAuth,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signInWithPopup,
  GoogleAuthProvider,
  signInAnonymously,
  signInWithCustomToken,
  signOut,
  onAuthStateChanged,
  updateProfile,
} from 'firebase/auth';
import {
  getFirestore,
  collection,
  doc,
  getDoc,
  setDoc,
  updateDoc,
  addDoc,
  onSnapshot,
  getDocs,
  serverTimestamp,
} from 'firebase/firestore';
import {
  AlertTriangle,
  ArrowUpRight,
  Bell,
  Building2,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Copy,
  CreditCard,
  Database,
  ExternalLink,
  FileCheck2,
  Gauge,
  Globe,
  History,
  Landmark,
  LayoutDashboard,
  Loader2,
  LogOut,
  MapPin,
  Menu,
  Plus,
  Printer,
  QrCode,
  Receipt,
  RefreshCw,
  Search,
  Settings,
  ShieldCheck,
  Terminal,
  Upload,
  User,
  Wrench,
  X,
  XCircle,
} from 'lucide-react';

// ============================================================================
// FIREBASE INITIALIZATION (Environment-safe, Single-File Mandate)
// ============================================================================

const resolveFirebaseConfig = () => {
  if (typeof __firebase_config !== 'undefined' && __firebase_config) {
    try {
      return typeof __firebase_config === 'string'
        ? JSON.parse(__firebase_config)
        : __firebase_config;
    } catch {
      return {};
    }
  }
  return {
    apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
    authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
    projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
    storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
    messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
    appId: import.meta.env.VITE_FIREBASE_APP_ID,
  };
};

const isPlaceholderValue = (val) =>
  !val || typeof val !== 'string' || val.trim() === '' || val.trim().startsWith('your_');

const firebaseConfig = resolveFirebaseConfig();
const missingFirebaseKeys = [
  ['VITE_FIREBASE_API_KEY', firebaseConfig?.apiKey],
  ['VITE_FIREBASE_AUTH_DOMAIN', firebaseConfig?.authDomain],
  ['VITE_FIREBASE_PROJECT_ID', firebaseConfig?.projectId],
  ['VITE_FIREBASE_APP_ID', firebaseConfig?.appId],
]
  .filter(([, val]) => isPlaceholderValue(val))
  .map(([key]) => key);

const isFirebaseConfigured =
  !isPlaceholderValue(firebaseConfig?.apiKey) && !isPlaceholderValue(firebaseConfig?.projectId);

let app = null;
let auth = null;
let db = null;
let firebaseInitError = '';

if (isFirebaseConfigured) {
  try {
    app = initializeApp(firebaseConfig);
    auth = getAuth(app);
    db = getFirestore(app);
  } catch (err) {
    firebaseInitError = err?.message || 'Failed to initialize Firebase client.';
  }
}

const appId = typeof __app_id !== 'undefined' ? __app_id : 'aquaconnect-universal';

// RULE 1: Strict public data collection & document helpers
const pubCol = (name) => collection(db, 'artifacts', appId, 'public', 'data', name);
const pubDoc = (name, id) => doc(db, 'artifacts', appId, 'public', 'data', name, id);

// Collision-safe sequence and random ID helpers
const getNextSequenceId = (items, prefix, startBase) => {
  const maxNum = items.reduce((max, item) => {
    const match = String(item?.id || '').match(/-(\d+)$/);
    if (!match) return max;
    const num = Number(match[1]);
    return Number.isFinite(num) && num > max ? num : max;
  }, startBase - 1);
  return `${prefix}${maxNum + 1}`;
};

const getUniqueSuffix = () =>
  `${Date.now().toString().slice(-6)}${Math.floor(100 + Math.random() * 900)}`;

// ============================================================================
// UNIVERSAL WHITE-LABEL PRESETS & CONSTANTS
// ============================================================================

const STAFF_ACCESS_CODE = 'CIVIC-2026';

const CURRENCIES = {
  USD: { symbol: '$', locale: 'en-US', label: 'USD ($)' },
  EUR: { symbol: '€', locale: 'de-DE', label: 'EUR (€)' },
  GBP: { symbol: '£', locale: 'en-GB', label: 'GBP (£)' },
  INR: { symbol: '₹', locale: 'en-IN', label: 'INR (₹)' },
  AUD: { symbol: 'A$', locale: 'en-AU', label: 'AUD (A$)' },
  CAD: { symbol: 'C$', locale: 'en-CA', label: 'CAD (C$)' },
};

const VOLUME_UNITS = ['m³', 'kL', 'gal'];
const CATEGORIES = ['Domestic', 'Commercial', 'Industrial'];
const PIPE_DIAMETERS = ['15mm', '20mm', '25mm'];

const STAGES = [
  'Submitted',
  'Document Verified',
  'Field Inspected',
  'Fee Paid',
  'Installed',
  'Active',
];

const ISSUE_TYPES = [
  'Pipe Leak',
  'Low Pressure',
  'Contamination',
  'Billing Dispute',
];

const PRIORITIES = ['Normal', 'High', 'Urgent'];

const FIELD_CREWS = [
  'Crew Alpha — North Sector',
  'Rapid Leak Unit — Central',
  'Crew Beta — Riverside',
  'Pressure & Valve Audit Unit',
];

const AGENCY_PRESETS = {
  metro: {
    agencyName: 'Metro Civic Water Authority',
    departmentCode: 'MCWA-01',
    jurisdiction: 'Metropolitan Service District',
    currency: 'USD',
    volumeUnit: 'm³',
    districts: [
      'District 1 — North Sector',
      'District 2 — Central Business',
      'District 3 — Riverside',
      'District 4 — East Commons',
      'District 5 — Harborview',
    ],
    feeSchedule: {
      domesticBase: 180,
      commercialBase: 420,
      industrialBase: 950,
      meter15mm: 140,
      meter20mm: 210,
      meter25mm: 340,
      roadRestoration: 160,
      processingFee: 55,
      slabRate1: 2.2,
      slabRate2: 3.8,
      slabRate3: 5.5,
      fixedMonthly: 14,
    },
  },
  thames: {
    agencyName: 'Thames Valley Water Board',
    departmentCode: 'TVWB-UK',
    jurisdiction: 'Greater Valley Region',
    currency: 'GBP',
    volumeUnit: 'm³',
    districts: [
      'Zone A — Westbridge',
      'Zone B — Market Quarter',
      'Zone C — Meadowbank',
      'Zone D — Old Mill',
      'Zone E — South Quay',
    ],
    feeSchedule: {
      domesticBase: 145,
      commercialBase: 360,
      industrialBase: 820,
      meter15mm: 115,
      meter20mm: 180,
      meter25mm: 290,
      roadRestoration: 140,
      processingFee: 45,
      slabRate1: 1.9,
      slabRate2: 3.1,
      slabRate3: 4.6,
      fixedMonthly: 11,
    },
  },
  pacific: {
    agencyName: 'Pacific Regional Utilities',
    departmentCode: 'PRU-04',
    jurisdiction: 'Coastal Basin Authority',
    currency: 'AUD',
    volumeUnit: 'kL',
    districts: [
      'Sector 1 — Bayside',
      'Sector 2 — Civic Core',
      'Sector 3 — Ridgeway',
      'Sector 4 — Portside',
      'Sector 5 — Greenvale',
    ],
    feeSchedule: {
      domesticBase: 220,
      commercialBase: 510,
      industrialBase: 1100,
      meter15mm: 165,
      meter20mm: 245,
      meter25mm: 390,
      roadRestoration: 190,
      processingFee: 65,
      slabRate1: 2.6,
      slabRate2: 4.1,
      slabRate3: 6.0,
      fixedMonthly: 18,
    },
  },
  municipal: {
    agencyName: 'Municipal Water Works',
    departmentCode: 'MWW-CIV',
    jurisdiction: 'City Municipal Corporation',
    currency: 'INR',
    volumeUnit: 'kL',
    districts: [
      'Ward 1 — North Avenue',
      'Ward 2 — Central Square',
      'Ward 3 — Riverfront',
      'Ward 4 — Garden Estate',
      'Ward 5 — Industrial Park',
    ],
    feeSchedule: {
      domesticBase: 1500,
      commercialBase: 3500,
      industrialBase: 8000,
      meter15mm: 1250,
      meter20mm: 1950,
      meter25mm: 3100,
      roadRestoration: 1600,
      processingFee: 500,
      slabRate1: 12,
      slabRate2: 22,
      slabRate3: 38,
      fixedMonthly: 75,
    },
  },
};

const DEFAULT_AUTHORITY_CONFIG = AGENCY_PRESETS.municipal;

const DEFAULT_PAYMENT_CONFIG = {
  mode: 'sandbox', // 'sandbox' | 'live'
  razorpay: {
    enabled: true,
    keyId: '',
    createOrderUrl: '',
    verifyUrl: '',
  },
  stripe: {
    enabled: true,
    publishableKey: '',
    checkoutSessionUrl: '',
    paymentLinkUrl: '',
  },
  upi: {
    enabled: true,
    vpa: 'waterauthority@civicbank',
    payeeName: 'Municipal Water Works',
    merchantCode: '4900',
  },
  bankTransfer: {
    enabled: true,
    accountHolder: 'Municipal Water Works',
    bankName: 'Civic National Bank',
    accountNumber: '004829104482',
    routingCode: 'CNBK0001420',
  },
};

const getPaymentConfig = (config) => ({
  ...DEFAULT_PAYMENT_CONFIG,
  ...(config?.paymentConfig || {}),
  razorpay: { ...DEFAULT_PAYMENT_CONFIG.razorpay, ...(config?.paymentConfig?.razorpay || {}) },
  stripe: { ...DEFAULT_PAYMENT_CONFIG.stripe, ...(config?.paymentConfig?.stripe || {}) },
  upi: {
    ...DEFAULT_PAYMENT_CONFIG.upi,
    payeeName: config?.agencyName || DEFAULT_PAYMENT_CONFIG.upi.payeeName,
    ...(config?.paymentConfig?.upi || {}),
  },
  bankTransfer: {
    ...DEFAULT_PAYMENT_CONFIG.bankTransfer,
    accountHolder: config?.agencyName || DEFAULT_PAYMENT_CONFIG.bankTransfer.accountHolder,
    ...(config?.paymentConfig?.bankTransfer || {}),
  },
});

// Dynamically load external gateway SDKs (Razorpay Checkout / Stripe.js)
const loadExternalScript = (src) =>
  new Promise((resolve, reject) => {
    const existing = document.querySelector(`script[src="${src}"]`);
    if (existing) {
      resolve(true);
      return;
    }
    const script = document.createElement('script');
    script.src = src;
    script.async = true;
    script.onload = () => resolve(true);
    script.onerror = () => reject(new Error(`Failed to load SDK: ${src}`));
    document.body.appendChild(script);
  });

// Format currency dynamically based on authorityConfig
const formatMoney = (val, currencyCode = 'INR') => {
  const cur = CURRENCIES[currencyCode] || CURRENCIES.INR;
  if (val === null || val === undefined || isNaN(val)) return `${cur.symbol}0`;
  return `${cur.symbol}${Number(val).toLocaleString(cur.locale, {
    minimumFractionDigits: currencyCode === 'INR' ? 0 : 2,
    maximumFractionDigits: currencyCode === 'INR' ? 0 : 2,
  })}`;
};

// Dynamic Fee Calculator driven by authorityConfig
const computeFeeBreakdown = (config, category, pipeDiameter, floors = 1) => {
  const fs = config?.feeSchedule || DEFAULT_AUTHORITY_CONFIG.feeSchedule;
  const securityDeposit =
    category === 'Commercial'
      ? fs.commercialBase
      : category === 'Industrial'
      ? fs.industrialBase
      : fs.domesticBase;
  const meterCost =
    pipeDiameter === '20mm'
      ? fs.meter20mm
      : pipeDiameter === '25mm'
      ? fs.meter25mm
      : fs.meter15mm;
  const roadRestoration = fs.roadRestoration;
  const processing = fs.processingFee;
  const floorCount = Number.isFinite(Number(floors)) ? Number(floors) : 1;
  const floorSurcharge = Math.max(0, floorCount - 1) * Math.round(fs.processingFee * 0.6);
  const total = securityDeposit + meterCost + roadRestoration + processing + floorSurcharge;
  return { securityDeposit, meterCost, roadRestoration, processing, floorSurcharge, total };
};

// Dynamic Slab Tariff Bill Calculator
const calculateSlabBill = (usage, category = 'Domestic', config = DEFAULT_AUTHORITY_CONFIG) => {
  const fs = config?.feeSchedule || DEFAULT_AUTHORITY_CONFIG.feeSchedule;
  const unit = config?.volumeUnit || 'kL';
  const cur = CURRENCIES[config?.currency || 'INR']?.symbol || '₹';
  const vol = Math.max(0, Number(usage) || 0);

  if (category === 'Commercial' || category === 'Industrial') {
    const rate = category === 'Commercial' ? fs.slabRate2 * 1.3 : fs.slabRate3 * 1.4;
    const fixed = fs.fixedMonthly * (category === 'Commercial' ? 2.5 : 5);
    const usageCharge = Number((vol * rate).toFixed(2));
    const infraCess = Number((usageCharge * 0.08).toFixed(2));
    return {
      slabs: [
        {
          label: `${vol.toFixed(1)} ${unit} @ ${cur}${rate.toFixed(2)}/${unit}`,
          amount: usageCharge,
        },
      ],
      fixedCharge: fixed,
      infraCess,
      total: Number((usageCharge + fixed + infraCess).toFixed(2)),
    };
  }

  const slabs = [];
  let remaining = vol;
  let usageCharge = 0;

  const s1 = Math.min(remaining, 10);
  if (s1 > 0) {
    const amt = Number((s1 * fs.slabRate1).toFixed(2));
    slabs.push({
      label: `0–10 ${unit} (${s1.toFixed(1)} ${unit} @ ${cur}${fs.slabRate1}/${unit})`,
      amount: amt,
    });
    usageCharge += amt;
    remaining -= s1;
  }
  const s2 = Math.min(remaining, 10);
  if (s2 > 0) {
    const amt = Number((s2 * fs.slabRate2).toFixed(2));
    slabs.push({
      label: `11–20 ${unit} (${s2.toFixed(1)} ${unit} @ ${cur}${fs.slabRate2}/${unit})`,
      amount: amt,
    });
    usageCharge += amt;
    remaining -= s2;
  }
  if (remaining > 0) {
    const amt = Number((remaining * fs.slabRate3).toFixed(2));
    slabs.push({
      label: `Above 20 ${unit} (${remaining.toFixed(1)} ${unit} @ ${cur}${fs.slabRate3}/${unit})`,
      amount: amt,
    });
    usageCharge += amt;
  }
  const fixedCharge = fs.fixedMonthly;
  const infraCess = Number((usageCharge * 0.05).toFixed(2));
  return {
    slabs,
    fixedCharge,
    infraCess,
    total: Number((usageCharge + fixedCharge + infraCess).toFixed(2)),
  };
};

// ============================================================================
// UNIVERSAL SAMPLE DATA SEEDER
// ============================================================================

async function seedUniversalDatabase(actorEmail = 'system@aquaconnect.gov', actorUid = 'demo-seed') {
  const cfg = DEFAULT_AUTHORITY_CONFIG;
  await setDoc(pubDoc('authorityConfig', 'primary'), cfg);

  const sampleApps = [
    {
      id: 'WC-2026-101',
      applicantUid: actorUid,
      applicantName: 'Elena Vance',
      phone: '+1 (555) 234-8891',
      district: cfg.districts[0],
      propertyTaxId: 'TAX-D01-8821',
      address: '412 Maple Crescent, North Sector',
      category: 'Domestic',
      pipeDiameter: '15mm',
      floors: 2,
      status: 'Submitted',
      submittedAt: '02 Dec 2026, 10:15',
      updatedAt: '02 Dec 2026, 10:15',
      officerRemarks: 'Application received. Pending initial document scrutiny by District 1 clerk.',
      documents: {
        ownershipDeed: { name: 'Property_Deed_412_Maple.pdf', verified: false },
        identityProof: { name: 'National_ID_Elena_Vance.pdf', verified: false },
        siteSketch: { name: 'Plot_Layout_Sketch.pdf', verified: false },
      },
      inspection: {
        gpsLat: null,
        gpsLng: null,
        mapX: null,
        mapY: null,
        distanceMeters: '',
        pressureFeasible: false,
      },
      connectionFee: computeFeeBreakdown(cfg, 'Domestic', '15mm', 2).total,
      meterSerial: null,
      initialReading: null,
      lastReading: null,
      createdAtMs: Date.now() - 86400000 * 2,
    },
    {
      id: 'WC-2026-102',
      applicantUid: actorUid,
      applicantName: 'Marcus Sterling',
      phone: '+1 (555) 609-4412',
      district: cfg.districts[1],
      propertyTaxId: 'TAX-D02-4410',
      address: 'Sterling Commerce Plaza, Suite 100, Central Business',
      category: 'Commercial',
      pipeDiameter: '20mm',
      floors: 1,
      status: 'Field Inspected',
      submittedAt: '27 Nov 2026, 14:40',
      updatedAt: '03 Dec 2026, 16:05',
      officerRemarks:
        'Field inspection passed. 200mm distribution main is 14m from property line with 2.7 bar static pressure. Connection fee assessment issued.',
      documents: {
        ownershipDeed: { name: 'Commercial_Lease_Agreement.pdf', verified: true },
        identityProof: { name: 'Business_Reg_Sterling.pdf', verified: true },
        siteSketch: { name: 'Plaza_Plumbing_Plan.pdf', verified: true },
      },
      inspection: {
        gpsLat: '51.5092',
        gpsLng: '-0.1241',
        mapX: 58,
        mapY: 42,
        distanceMeters: '14',
        pressureFeasible: true,
      },
      connectionFee: computeFeeBreakdown(cfg, 'Commercial', '20mm', 1).total,
      meterSerial: null,
      initialReading: null,
      lastReading: null,
      createdAtMs: Date.now() - 86400000 * 5,
    },
    {
      id: 'WC-2026-103',
      applicantUid: actorUid,
      applicantName: 'Priya Nair',
      phone: '+1 (555) 892-3310',
      district: cfg.districts[2],
      propertyTaxId: 'TAX-D03-1095',
      address: '88 Riverbend Terrace, Riverside',
      category: 'Domestic',
      pipeDiameter: '15mm',
      floors: 2,
      status: 'Active',
      submittedAt: '14 Oct 2026, 09:30',
      updatedAt: '22 Oct 2026, 11:20',
      officerRemarks: 'Meter MTR-CV-8841 commissioned and sealed. Regular billing cycle active.',
      documents: {
        ownershipDeed: { name: 'Property_Tax_Receipt_2026.pdf', verified: true },
        identityProof: { name: 'ID_Priya_Nair.pdf', verified: true },
        siteSketch: { name: 'Site_Sketch_D03.pdf', verified: true },
      },
      inspection: {
        gpsLat: '51.5044',
        gpsLng: '-0.1180',
        mapX: 44,
        mapY: 63,
        distanceMeters: '9',
        pressureFeasible: true,
      },
      connectionFee: computeFeeBreakdown(cfg, 'Domestic', '15mm', 2).total,
      meterSerial: 'MTR-CV-8841',
      initialReading: 102.0,
      lastReading: 214.5,
      createdAtMs: Date.now() - 86400000 * 30,
    },
  ];

  for (const a of sampleApps) {
    await setDoc(pubDoc('applications', a.id), a);
  }

  const sampleMeter = {
    id: 'MTR-CV-8841',
    applicationId: 'WC-2026-103',
    applicantUid: actorUid,
    consumerName: 'Priya Nair',
    district: cfg.districts[2],
    category: 'Domestic',
    status: 'Active',
    lastReading: 214.5,
    history: [
      { month: 'Jun', vol: 15.2 },
      { month: 'Jul', vol: 14.0 },
      { month: 'Aug', vol: 16.8 },
      { month: 'Sep', vol: 17.5 },
      { month: 'Oct', vol: 16.2 },
      { month: 'Nov', vol: 18.4 },
    ],
  };
  await setDoc(pubDoc('meters', sampleMeter.id), sampleMeter);

  const sampleBills = [
    {
      id: 'BILL-2026-8841',
      applicationId: 'WC-2026-103',
      applicantUid: actorUid,
      consumerName: 'Priya Nair',
      meterSerial: 'MTR-CV-8841',
      district: cfg.districts[2],
      category: 'Domestic',
      billingPeriod: '01 Nov 2026 – 30 Nov 2026',
      previousReading: 196.1,
      currentReading: 214.5,
      usageVol: 18.4,
      dueDate: '15 Dec 2026',
      status: 'Unpaid',
      paidAt: null,
      paymentMethod: null,
      transactionRef: null,
      createdAtMs: Date.now() - 86400000 * 3,
    },
    {
      id: 'BILL-2026-8410',
      applicationId: 'WC-2026-103',
      applicantUid: actorUid,
      consumerName: 'Priya Nair',
      meterSerial: 'MTR-CV-8841',
      district: cfg.districts[2],
      category: 'Domestic',
      billingPeriod: '01 Oct 2026 – 31 Oct 2026',
      previousReading: 179.9,
      currentReading: 196.1,
      usageVol: 16.2,
      dueDate: '15 Nov 2026',
      status: 'Paid',
      paidAt: '11 Nov 2026, 09:42',
      paymentMethod: 'Instant Digital Pay',
      transactionRef: 'TXN-63150984122',
      createdAtMs: Date.now() - 86400000 * 33,
    },
  ];
  for (const b of sampleBills) {
    await setDoc(pubDoc('bills', b.id), b);
  }

  const sampleGrievances = [
    {
      id: 'GRV-2026-201',
      applicantUid: actorUid,
      issueType: 'Pipe Leak',
      priority: 'Urgent',
      district: cfg.districts[2],
      landmark: 'Central Park Avenue, near Civic Library',
      description:
        'Burst 100mm distribution main causing continuous road flooding since 06:30. Valve isolation required immediately.',
      status: 'Open',
      slaTarget: '4 hrs',
      reportedAt: '04 Dec 2026, 07:15',
      assignedCrew: '',
      resolutionNotes: '',
      createdAtMs: Date.now() - 3600000 * 4,
    },
    {
      id: 'GRV-2026-202',
      applicantUid: actorUid,
      issueType: 'Low Pressure',
      priority: 'Normal',
      district: cfg.districts[0],
      landmark: 'Northgate Cross Road, Lane 3',
      description:
        'Noticeably weak supply pressure during the morning peak window over the last three days.',
      status: 'Dispatched',
      slaTarget: '24 hrs',
      reportedAt: '03 Dec 2026, 08:40',
      assignedCrew: FIELD_CREWS[0],
      resolutionNotes: 'Sluice valve partial blockage suspected. Crew en route with pressure gauge.',
      createdAtMs: Date.now() - 86400000,
    },
  ];
  for (const g of sampleGrievances) {
    await setDoc(pubDoc('grievances', g.id), g);
  }

  await addDoc(pubCol('auditLogs'), {
    action: 'DATABASE_SEEDED',
    targetId: 'SYSTEM',
    details: 'Initialized universal white-label civic water utility records.',
    actorEmail,
    actorRole: 'officer',
    createdAt: serverTimestamp(),
    createdAtMs: Date.now(),
  });
}

// ============================================================================
// CUSTOM CIVIC EMBLEM SVG
// ============================================================================

const CivicEmblem = () => (
  <svg
    width="28"
    height="28"
    viewBox="0 0 28 28"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    aria-hidden="true"
    className="shrink-0"
  >
    <rect x="1" y="1" width="26" height="26" rx="4" fill="#0F5C6E" />
    <path
      d="M14 6.5C14 6.5 9.25 12.1 9.25 15.6C9.25 18.22 11.38 20.35 14 20.35C16.62 20.35 18.75 18.22 18.75 15.6C18.75 12.1 14 6.5 14 6.5Z"
      stroke="#F6F5F1"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path d="M7 22.5H21" stroke="#9FD3DF" strokeWidth="1.4" strokeLinecap="round" />
  </svg>
);

// ============================================================================
// SEMANTIC STATUS BADGE
// ============================================================================

const StatusBadge = ({ status }) => {
  const map = {
    Active: 'bg-[#E8F5EC] text-[#166534] border-[#BBE2C8]',
    Paid: 'bg-[#E8F5EC] text-[#166534] border-[#BBE2C8]',
    Resolved: 'bg-[#E8F5EC] text-[#166534] border-[#BBE2C8]',
    'Fee Paid': 'bg-[#E8F5EC] text-[#166534] border-[#BBE2C8]',
    Installed: 'bg-[#E8F5EC] text-[#166534] border-[#BBE2C8]',
    'Field Inspected': 'bg-[#FEF3C7] text-[#92400E] border-[#F0D58C]',
    'Document Verified': 'bg-[#EFF6FF] text-[#1E40AF] border-[#BFDBFE]',
    Dispatched: 'bg-[#EFF6FF] text-[#1E40AF] border-[#BFDBFE]',
    Submitted: 'bg-[#ECEAE4] text-[#5A6570] border-[#DCD9D0]',
    Unpaid: 'bg-[#FDECEC] text-[#991B1B] border-[#F4C2C2]',
    Open: 'bg-[#FDECEC] text-[#991B1B] border-[#F4C2C2]',
    Urgent: 'bg-[#FDECEC] text-[#991B1B] border-[#F4C2C2]',
    High: 'bg-[#FEF3C7] text-[#92400E] border-[#F0D58C]',
    Normal: 'bg-[#ECEAE4] text-[#5A6570] border-[#DCD9D0]',
  };

  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold border tracking-tight whitespace-nowrap ${
        map[status] || 'bg-[#ECEAE4] text-[#5A6570] border-[#DCD9D0]'
      }`}
    >
      {status}
    </span>
  );
};

// ============================================================================
// 6-STAGE MILESTONE STEPPER
// ============================================================================

const MilestoneStepper = ({ currentStatus }) => {
  const currentIdx = STAGES.indexOf(currentStatus);

  return (
    <div className="w-full overflow-x-auto pb-1">
      <div className="grid grid-cols-6 min-w-[600px] border border-[#E6E4DC] rounded-md bg-[#F6F5F1] divide-x divide-[#E6E4DC]">
        {STAGES.map((stage, idx) => {
          const isComplete = idx < currentIdx || currentStatus === 'Active';
          const isCurrent = idx === currentIdx && currentStatus !== 'Active';

          return (
            <div
              key={stage}
              className={`px-3 py-2.5 flex flex-col gap-1 transition-colors ${
                isCurrent
                  ? 'bg-white border-b-2 border-b-[#0F5C6E]'
                  : isComplete
                  ? 'bg-[#EBF4F6]/60'
                  : 'bg-[#F6F5F1]'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="font-mono text-[10px] font-medium text-[#5A6570] tabular-nums">
                  0{idx + 1}
                </span>
                {isComplete ? (
                  <Check className="w-3.5 h-3.5 text-[#0F5C6E]" strokeWidth={2} />
                ) : isCurrent ? (
                  <span className="w-2 h-2 rounded-full bg-[#0F5C6E]" />
                ) : (
                  <span className="w-1.5 h-1.5 rounded-full bg-[#DCD9D0]" />
                )}
              </div>
              <span
                className={`text-[11px] leading-tight ${
                  isCurrent
                    ? 'font-semibold text-[#1C242B]'
                    : isComplete
                    ? 'font-medium text-[#0F5C6E]'
                    : 'font-normal text-[#5A6570]'
                }`}
              >
                {stage}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
};

// ============================================================================
// INTERACTIVE SVG CONSUMPTION BAR CHART
// ============================================================================

const ConsumptionChart = ({ data, meterSerial, volumeUnit = 'm³' }) => {
  const [hoveredIdx, setHoveredIdx] = useState(null);
  const safeData =
    data && data.length > 0
      ? data
      : [
          { month: 'Jun', vol: 15.2 },
          { month: 'Jul', vol: 14.0 },
          { month: 'Aug', vol: 16.8 },
          { month: 'Sep', vol: 17.5 },
          { month: 'Oct', vol: 16.2 },
          { month: 'Nov', vol: 18.4 },
        ];
  const maxVal = Math.max(...safeData.map((d) => d.vol), 20);
  const chartHeight = 140;

  return (
    <div className="bg-white border border-[#DCD9D0] rounded-md p-5">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="text-sm font-semibold text-[#1C242B] tracking-tight">
            Six-Month Metered Consumption
          </h3>
          <p className="text-xs text-[#5A6570] mt-0.5">
            Measured in {volumeUnit} • Meter{' '}
            <span className="font-mono">{meterSerial || 'MTR-CV-8841'}</span>
          </p>
        </div>
        <div className="text-right">
          <span className="font-mono text-xs text-[#5A6570] uppercase tracking-wider">6M Avg</span>
          <p className="font-mono text-sm font-semibold text-[#1C242B] tabular-nums">
            {(safeData.reduce((s, d) => s + d.vol, 0) / safeData.length).toFixed(1)} {volumeUnit}
          </p>
        </div>
      </div>

      <div className="relative pt-4">
        <svg
          viewBox={`0 0 420 ${chartHeight + 28}`}
          className="w-full h-44 overflow-visible"
          role="img"
          aria-label="Six-month water consumption bar chart"
        >
          {[0, 0.5, 1].map((ratio, i) => {
            const y = chartHeight - ratio * chartHeight;
            const val = Math.round(maxVal * ratio);
            return (
              <g key={i}>
                <line
                  x1="28"
                  y1={y}
                  x2="416"
                  y2={y}
                  stroke="#E6E4DC"
                  strokeWidth="1"
                  strokeDasharray={ratio === 0 ? '0' : '2 3'}
                />
                <text
                  x="0"
                  y={y + 3}
                  fill="#5A6570"
                  fontSize="10"
                  fontFamily="IBM Plex Mono, monospace"
                >
                  {val}
                </text>
              </g>
            );
          })}

          {safeData.map((item, idx) => {
            const barWidth = 36;
            const gap = 26;
            const x = 44 + idx * (barWidth + gap);
            const barH = Math.max(4, (item.vol / maxVal) * chartHeight);
            const y = chartHeight - barH;
            const isHovered = hoveredIdx === idx;
            const isLatest = idx === safeData.length - 1;

            return (
              <g
                key={`${item.month}-${idx}`}
                onMouseEnter={() => setHoveredIdx(idx)}
                onMouseLeave={() => setHoveredIdx(null)}
                className="cursor-pointer"
              >
                <rect
                  x={x}
                  y={y}
                  width={barWidth}
                  height={barH}
                  rx="2"
                  fill={isHovered ? '#0A4351' : isLatest ? '#0F5C6E' : '#B7D4DB'}
                  className="transition-colors duration-150"
                />
                <text
                  x={x + barWidth / 2}
                  y={chartHeight + 18}
                  textAnchor="middle"
                  fill={isHovered || isLatest ? '#1C242B' : '#5A6570'}
                  fontSize="11"
                  fontWeight={isLatest ? '600' : '400'}
                  fontFamily="IBM Plex Mono, monospace"
                >
                  {item.month}
                </text>
                {isHovered && (
                  <g>
                    <rect
                      x={x - 14}
                      y={y - 26}
                      width={barWidth + 28}
                      height="20"
                      rx="3"
                      fill="#1C242B"
                    />
                    <text
                      x={x + barWidth / 2}
                      y={y - 13}
                      textAnchor="middle"
                      fill="#FFFFFF"
                      fontSize="10"
                      fontFamily="IBM Plex Mono, monospace"
                    >
                      {item.vol.toFixed(1)} {volumeUnit}
                    </text>
                  </g>
                )}
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
};

// ============================================================================
// INTERACTIVE SVG DISTRICT PIPELINE MAP (Auto-Calculates Tapping Distance)
// ============================================================================

const DistrictPipelineMap = ({ mapX, mapY, gpsLat, gpsLng, onDropPin }) => {
  const svgRef = useRef(null);

  const handleClick = (e) => {
    if (!svgRef.current) return;
    const rect = svgRef.current.getBoundingClientRect();
    const relX = Math.max(5, Math.min(95, ((e.clientX - rect.left) / rect.width) * 100));
    const relY = Math.max(5, Math.min(95, ((e.clientY - rect.top) / rect.height) * 100));

    // Convert normalized coordinates to generic GIS Lat/Lng
    const lat = (51.52 - (relY / 100) * 0.03).toFixed(4);
    const lng = (-0.14 + (relX / 100) * 0.04).toFixed(4);

    // Auto-calculate shortest tapping distance (in meters) to nearest main line:
    // Main horizontal line at y = 77/180 (42.8%), vertical branches at x = 125/400 (31.25%) & 257/400 (64.25%)
    const pxX = (relX / 100) * 400;
    const pxY = (relY / 100) * 180;
    const dMainH = Math.abs(pxY - 77);
    const dBranch1 = Math.abs(pxX - 125);
    const dBranch2 = Math.abs(pxX - 257);
    const minPx = Math.min(dMainH, dBranch1, dBranch2);
    const distanceMeters = String(Math.max(2, Math.round(minPx * 0.45)));

    onDropPin({ mapX: relX, mapY: relY, gpsLat: lat, gpsLng: lng, distanceMeters });
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <span className="text-[11px] font-semibold uppercase tracking-wider text-[#5A6570]">
          GIS District Pipeline Map (Click to Drop Tapping Pin)
        </span>
        <span className="font-mono text-[11px] text-[#0F5C6E] tabular-nums">
          {gpsLat && gpsLng ? `${gpsLat}, ${gpsLng}` : 'No pin placed'}
        </span>
      </div>

      <div className="border border-[#DCD9D0] rounded bg-[#F6F5F1] overflow-hidden relative">
        <svg
          ref={svgRef}
          viewBox="0 0 400 180"
          onClick={handleClick}
          className="w-full h-44 cursor-crosshair block select-none"
        >
          <defs>
            <pattern id="civicGrid" width="20" height="20" patternUnits="userSpaceOnUse">
              <path d="M 20 0 L 0 0 0 20" fill="none" stroke="#E6E4DC" strokeWidth="0.75" />
            </pattern>
          </defs>
          <rect width="400" height="180" fill="url(#civicGrid)" />

          {/* Urban Parcels */}
          <rect x="24" y="18" width="90" height="46" fill="#ECEAE4" stroke="#DCD9D0" strokeWidth="1" />
          <rect x="136" y="18" width="110" height="46" fill="#ECEAE4" stroke="#DCD9D0" strokeWidth="1" />
          <rect x="268" y="18" width="108" height="46" fill="#ECEAE4" stroke="#DCD9D0" strokeWidth="1" />
          <rect x="24" y="90" width="90" height="68" fill="#ECEAE4" stroke="#DCD9D0" strokeWidth="1" />
          <rect x="136" y="90" width="110" height="68" fill="#ECEAE4" stroke="#DCD9D0" strokeWidth="1" />
          <rect x="268" y="90" width="108" height="68" fill="#ECEAE4" stroke="#DCD9D0" strokeWidth="1" />

          {/* Primary 200mm Water Main */}
          <line x1="0" y1="77" x2="400" y2="77" stroke="#0F5C6E" strokeWidth="3" />
          {/* Secondary 100mm Branch Lines */}
          <line x1="125" y1="0" x2="125" y2="180" stroke="#0F5C6E" strokeWidth="1.75" strokeDasharray="4 2" />
          <line x1="257" y1="0" x2="257" y2="180" stroke="#0F5C6E" strokeWidth="1.75" strokeDasharray="4 2" />

          {/* Sluice Valve Nodes */}
          <circle cx="125" cy="77" r="4" fill="#FFFFFF" stroke="#0F5C6E" strokeWidth="2" />
          <circle cx="257" cy="77" r="4" fill="#FFFFFF" stroke="#0F5C6E" strokeWidth="2" />

          <text x="8" y="72" fill="#0F5C6E" fontSize="8" fontFamily="IBM Plex Mono, monospace">
            200mm DISTRIBUTION MAIN
          </text>

          {mapX !== null && mapY !== null && (
            <g transform={`translate(${(mapX / 100) * 400}, ${(mapY / 100) * 180})`}>
              <circle r="10" fill="#0F5C6E" fillOpacity="0.18" />
              <circle r="4.5" fill="#991B1B" stroke="#FFFFFF" strokeWidth="1.5" />
            </g>
          )}
        </svg>
      </div>
    </div>
  );
};

// ============================================================================
// FIREBASE AUTHENTICATION GATE (Sign In / Sign Up / Demo Citizen & Officer)
// ============================================================================

function AuthGate({ authorityConfig, onAuthSuccess }) {
  const [mode, setMode] = useState('signin'); // 'signin' | 'signup'
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [roleChoice, setRoleChoice] = useState('citizen');
  const [staffCode, setStaffCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const handleEmailAuth = async (e) => {
    e.preventDefault();
    setError('');
    if (!email.trim() || !password.trim()) {
      setError('Email and password are required.');
      return;
    }
    if (mode === 'signup') {
      if (!displayName.trim()) {
        setError('Full name is required to create an account.');
        return;
      }
      if (roleChoice === 'officer' && staffCode.trim().toUpperCase() !== STAFF_ACCESS_CODE) {
        setError(`Invalid Staff Access Code. Use "${STAFF_ACCESS_CODE}" for Officer registration.`);
        return;
      }
    }

    setBusy(true);
    try {
      if (mode === 'signin') {
        await signInWithEmailAndPassword(auth, email.trim(), password);
      } else {
        const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
        await updateProfile(cred.user, { displayName: displayName.trim() });
        const profile = {
          uid: cred.user.uid,
          displayName: displayName.trim(),
          email: email.trim(),
          role: roleChoice,
          district: authorityConfig.districts[0],
          isDemo: false,
          createdAt: serverTimestamp(),
        };
        await setDoc(pubDoc('users', cred.user.uid), profile);
        onAuthSuccess(profile);
      }
    } catch (err) {
      setError(err?.message?.replace('Firebase: ', '') || 'Authentication failed.');
    } finally {
      setBusy(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setError('');
    setBusy(true);
    try {
      const provider = new GoogleAuthProvider();
      const cred = await signInWithPopup(auth, provider);
      const userRef = pubDoc('users', cred.user.uid);
      const existingSnap = await getDoc(userRef);
      const existingRole = existingSnap.exists() ? existingSnap.data()?.role : null;
      const profile = {
        uid: cred.user.uid,
        displayName: cred.user.displayName || existingSnap.data()?.displayName || 'Civic User',
        email: cred.user.email || existingSnap.data()?.email || 'user@aquaconnect.gov',
        role: existingRole || 'citizen',
        district: existingSnap.data()?.district || authorityConfig.districts[0],
        isDemo: false,
        ...(existingSnap.exists() ? {} : { createdAt: serverTimestamp() }),
      };
      await setDoc(userRef, profile, { merge: true });
      onAuthSuccess(profile);
    } catch (err) {
      setError(err?.message?.replace('Firebase: ', '') || 'Google Sign-In failed.');
    } finally {
      setBusy(false);
    }
  };

  const handleDemoAccess = async (demoRole) => {
    setError('');
    setBusy(true);
    try {
      let cred;
      if (typeof __initial_auth_token !== 'undefined' && __initial_auth_token) {
        cred = await signInWithCustomToken(auth, __initial_auth_token);
      } else {
        cred = await signInAnonymously(auth);
      }
      const profile = {
        uid: cred.user.uid,
        displayName: demoRole === 'officer' ? 'Officer Jordan Blake (Demo)' : 'Elena Vance (Demo)',
        email: demoRole === 'officer' ? 'officer.demo@aquaconnect.gov' : 'citizen.demo@aquaconnect.gov',
        role: demoRole,
        district: authorityConfig.districts[0],
        isDemo: true,
        createdAt: serverTimestamp(),
      };
      await setDoc(pubDoc('users', cred.user.uid), profile, { merge: true });
      onAuthSuccess(profile);
    } catch (err) {
      setError(err?.message?.replace('Firebase: ', '') || 'Demo sign-in failed.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F6F5F1] text-[#1C242B] flex flex-col">
      <header className="h-14 bg-white border-b border-[#DCD9D0] px-5 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <CivicEmblem />
          <div className="flex items-center gap-2">
            <span className="font-bold text-[15px] tracking-[-0.025em]">AquaConnect</span>
            <span className="text-[#DCD9D0]">|</span>
            <span className="text-xs font-medium text-[#5A6570]">{authorityConfig.agencyName}</span>
          </div>
        </div>
        <span className="font-mono text-[11px] text-[#0F5C6E] bg-[#EBF4F6] px-2.5 py-1 rounded border border-[#0F5C6E]/20">
          Cloud Firestore Backend
        </span>
      </header>

      <div className="flex-1 flex items-center justify-center p-4 sm:p-8">
        <div className="w-full max-w-4xl grid grid-cols-1 lg:grid-cols-12 bg-white border border-[#DCD9D0] rounded-md overflow-hidden">
          {/* Left Editorial Civic Panel */}
          <div className="lg:col-span-5 bg-[#F6F5F1] border-b lg:border-b-0 lg:border-r border-[#DCD9D0] p-6 sm:p-8 flex flex-col justify-between space-y-6">
            <div className="space-y-4">
              <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#0F5C6E]">
                {authorityConfig.departmentCode} • {authorityConfig.jurisdiction}
              </span>
              <h1 className="text-2xl font-bold tracking-[-0.025em] text-[#1C242B] leading-snug">
                Universal Civic Water Utility & Connection Portal
              </h1>
              <p className="text-xs text-[#5A6570] leading-relaxed">
                Manage new water connections, GIS field inspections, metered billing, and leak
                dispatch with real-time cloud synchronization and role-based access control.
              </p>
            </div>

            <div className="space-y-3 pt-4 border-t border-[#DCD9D0]">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#5A6570]">
                Instant Reviewer Access (Anonymous Auth)
              </p>
              <div className="grid grid-cols-1 gap-2">
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => handleDemoAccess('citizen')}
                  className="w-full flex items-center justify-between px-3.5 py-2.5 rounded bg-white border border-[#DCD9D0] hover:border-[#0F5C6E] text-xs font-semibold text-[#1C242B] transition-colors"
                >
                  <span className="flex items-center gap-2">
                    <User className="w-4 h-4 text-[#0F5C6E]" strokeWidth={1.6} />
                    Continue as Demo Citizen
                  </span>
                  <ChevronRight className="w-4 h-4 text-[#5A6570]" />
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => handleDemoAccess('officer')}
                  className="w-full flex items-center justify-between px-3.5 py-2.5 rounded bg-[#0F5C6E] hover:bg-[#0A4351] text-xs font-semibold text-white transition-colors"
                >
                  <span className="flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4" strokeWidth={1.6} />
                    Continue as Demo Officer
                  </span>
                  <ChevronRight className="w-4 h-4 text-white/80" />
                </button>
              </div>
            </div>
          </div>

          {/* Right Sign In / Sign Up Form */}
          <div className="lg:col-span-7 p-6 sm:p-8 space-y-5">
            <div className="flex items-center gap-1 bg-[#ECEAE4] p-1 rounded border border-[#DCD9D0]">
              <button
                type="button"
                onClick={() => {
                  setMode('signin');
                  setError('');
                }}
                className={`flex-1 py-1.5 rounded text-xs font-semibold transition-colors ${
                  mode === 'signin' ? 'bg-white text-[#1C242B]' : 'text-[#5A6570]'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('signup');
                  setError('');
                }}
                className={`flex-1 py-1.5 rounded text-xs font-semibold transition-colors ${
                  mode === 'signup' ? 'bg-white text-[#1C242B]' : 'text-[#5A6570]'
                }`}
              >
                Create Account
              </button>
            </div>

            {error && (
              <div className="p-3 rounded bg-[#FDECEC] border border-[#F4C2C2] text-xs text-[#991B1B]">
                {error}
              </div>
            )}

            <form onSubmit={handleEmailAuth} className="space-y-3.5">
              {mode === 'signup' && (
                <div>
                  <label className="block text-xs font-semibold text-[#1C242B] mb-1">
                    Full Name
                  </label>
                  <input
                    type="text"
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="e.g., Jordan Blake"
                    className="w-full px-3 py-2 rounded border border-[#DCD9D0] text-xs focus:outline-none focus:border-[#0F5C6E]"
                  />
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-[#1C242B] mb-1">
                  Email Address
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@domain.org"
                  className="w-full px-3 py-2 rounded border border-[#DCD9D0] text-xs focus:outline-none focus:border-[#0F5C6E]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#1C242B] mb-1">
                  Password
                </label>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimum 6 characters"
                  className="w-full px-3 py-2 rounded border border-[#DCD9D0] text-xs focus:outline-none focus:border-[#0F5C6E]"
                />
              </div>

              {mode === 'signup' && (
                <div className="space-y-3 pt-1">
                  <div>
                    <label className="block text-xs font-semibold text-[#1C242B] mb-1.5">
                      Account Type
                    </label>
                    <div className="grid grid-cols-2 gap-2">
                      {['citizen', 'officer'].map((r) => (
                        <button
                          type="button"
                          key={r}
                          onClick={() => setRoleChoice(r)}
                          className={`py-2 px-3 rounded border text-xs font-semibold capitalize ${
                            roleChoice === r
                              ? 'border-[#0F5C6E] bg-[#EBF4F6] text-[#0F5C6E]'
                              : 'border-[#DCD9D0] bg-white text-[#5A6570]'
                          }`}
                        >
                          {r === 'citizen' ? 'Citizen Account' : 'Municipal Officer'}
                        </button>
                      ))}
                    </div>
                  </div>

                  {roleChoice === 'officer' && (
                    <div>
                      <label className="block text-xs font-semibold text-[#1C242B] mb-1">
                        Staff Access Code{' '}
                        <span className="font-mono text-[10px] text-[#0F5C6E]">
                          (Hint: {STAFF_ACCESS_CODE})
                        </span>
                      </label>
                      <input
                        type="text"
                        value={staffCode}
                        onChange={(e) => setStaffCode(e.target.value)}
                        placeholder={STAFF_ACCESS_CODE}
                        className="w-full px-3 py-2 rounded border border-[#DCD9D0] font-mono text-xs uppercase focus:outline-none focus:border-[#0F5C6E]"
                      />
                    </div>
                  )}
                </div>
              )}

              <button
                type="submit"
                disabled={busy}
                className="w-full py-2.5 rounded bg-[#0F5C6E] hover:bg-[#0A4351] text-white text-xs font-semibold flex items-center justify-center gap-2 transition-colors"
              >
                {busy && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                {mode === 'signin' ? 'Sign In to Portal' : 'Create Account'}
              </button>
            </form>

            <div className="relative flex items-center py-1">
              <div className="flex-grow border-t border-[#E6E4DC]" />
              <span className="px-3 text-[11px] text-[#5A6570]">or</span>
              <div className="flex-grow border-t border-[#E6E4DC]" />
            </div>

            <button
              type="button"
              disabled={busy}
              onClick={handleGoogleSignIn}
              className="w-full py-2 rounded border border-[#DCD9D0] bg-white hover:bg-[#F6F5F1] text-xs font-semibold text-[#1C242B] transition-colors"
            >
              Continue with Google
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// MAIN APPLICATION
// ============================================================================

export default function App() {
  // Auth & User Profile State
  const [authReady, setAuthReady] = useState(!auth);
  const [user, setUser] = useState(null);
  const [userProfile, setUserProfile] = useState(null);
  const [activePortal, setActivePortal] = useState('citizen'); // 'citizen' | 'officer'
  const portalRoleSyncedUidRef = useRef(null);
  const stripeReconciledRef = useRef(false);

  // Real-Time Firestore Collections
  const [authorityConfig, setAuthorityConfig] = useState(DEFAULT_AUTHORITY_CONFIG);
  const [applications, setApplications] = useState([]);
  const [bills, setBills] = useState([]);
  const [grievances, setGrievances] = useState([]);
  const [meters, setMeters] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);
  const [syncStatus, setSyncStatus] = useState('connecting'); // 'connecting' | 'connected' | 'error'
  const [dbError, setDbError] = useState('');

  // Navigation & UI State
  const [citizenTab, setCitizenTab] = useState('overview');
  const [officerTab, setOfficerTab] = useState('operations');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [serverStatusOpen, setServerStatusOpen] = useState(false);

  // Modals & Drawers
  const [paymentModal, setPaymentModal] = useState(null);
  const [receiptModal, setReceiptModal] = useState(null);
  const [selectedAppId, setSelectedAppId] = useState(null);
  const [auditModalMeter, setAuditModalMeter] = useState(null);
  const [toasts, setToasts] = useState([]);

  const pushToast = (message) => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev, { id, message }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3800);
  };

  // Global Escape Key Handler
  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        setSelectedAppId(null);
        setPaymentModal(null);
        setReceiptModal(null);
        setAuditModalMeter(null);
        setNotifOpen(false);
        setServerStatusOpen(false);
        setMobileNavOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // 1. Firebase Auth State Listener
  useEffect(() => {
    if (!auth) {
      setAuthReady(true);
      return undefined;
    }
    const unsubscribe = onAuthStateChanged(auth, (fbUser) => {
      setUser(fbUser);
      setAuthReady(true);
      if (!fbUser) {
        setUserProfile(null);
        portalRoleSyncedUidRef.current = null;
      }
    });
    return () => unsubscribe();
  }, []);

  // 2. Real-Time Firestore Subscriptions (Guarded by `if (!user || !db) return;`)
  useEffect(() => {
    if (!user || !db) return;

    setSyncStatus('connecting');
    setDbError('');

    const onErr = (err) => {
      console.error('Firestore sync error:', err);
      setSyncStatus('error');
      setDbError('Real-time database connection interrupted. Check network or permissions.');
    };

    // Auto-seed if applications collection is empty
    const checkAndSeed = async () => {
      try {
        const snap = await getDocs(pubCol('applications'));
        if (snap.empty) {
          await seedUniversalDatabase(user.email || 'demo@aquaconnect.gov', user.uid);
        }
      } catch (err) {
        console.error('Seed check failed:', err);
      }
    };
    checkAndSeed();

    // User profile listener
    const unsubProfile = onSnapshot(
      pubDoc('users', user.uid),
      (snap) => {
        if (snap.exists()) {
          const data = snap.data();
          setUserProfile(data);
          if (!data.isDemo && portalRoleSyncedUidRef.current !== user.uid) {
            portalRoleSyncedUidRef.current = user.uid;
            setActivePortal(data.role || 'citizen');
          }
        } else {
          const fallback = {
            uid: user.uid,
            displayName: user.displayName || 'Civic User',
            email: user.email || 'demo@aquaconnect.gov',
            role: 'citizen',
            isDemo: user.isAnonymous,
          };
          setUserProfile(fallback);
        }
      },
      onErr
    );

    // Authority Config
    const unsubConfig = onSnapshot(
      pubDoc('authorityConfig', 'primary'),
      (snap) => {
        if (snap.exists()) {
          const data = snap.data();
          if (!data.userConfigured && data.currency !== 'INR') {
            const migrated = {
              ...DEFAULT_AUTHORITY_CONFIG,
              paymentConfig: data.paymentConfig || DEFAULT_PAYMENT_CONFIG,
              userConfigured: true,
            };
            setDoc(pubDoc('authorityConfig', 'primary'), migrated, { merge: true }).catch(() => {});
            setAuthorityConfig(migrated);
          } else {
            setAuthorityConfig(data);
          }
        }
        setSyncStatus('connected');
      },
      onErr
    );

    // Applications (RULE 2: Simple collection query, sort in memory)
    const unsubApps = onSnapshot(
      pubCol('applications'),
      (snap) => {
        const list = snap.docs
          .map((d) => ({ id: d.id, ...d.data() }))
          .sort((a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0));
        setApplications(list);
      },
      onErr
    );

    // Bills
    const unsubBills = onSnapshot(
      pubCol('bills'),
      (snap) => {
        const list = snap.docs
          .map((d) => ({ id: d.id, ...d.data() }))
          .sort((a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0));
        setBills(list);
      },
      onErr
    );

    // Grievances
    const unsubGrievances = onSnapshot(
      pubCol('grievances'),
      (snap) => {
        const list = snap.docs
          .map((d) => ({ id: d.id, ...d.data() }))
          .sort((a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0));
        setGrievances(list);
      },
      onErr
    );

    // Meters
    const unsubMeters = onSnapshot(
      pubCol('meters'),
      (snap) => {
        setMeters(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
      },
      onErr
    );

    // Payment Transactions (Real Gateways & Manual Settlement Queue)
    const unsubTransactions = onSnapshot(
      pubCol('transactions'),
      (snap) => {
        const list = snap.docs
          .map((d) => ({ id: d.id, ...d.data() }))
          .sort((a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0));
        setTransactions(list);
      },
      onErr
    );

    // Audit Logs
    const unsubLogs = onSnapshot(
      pubCol('auditLogs'),
      (snap) => {
        const list = snap.docs
          .map((d) => ({ id: d.id, ...d.data() }))
          .sort((a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0));
        setAuditLogs(list);
      },
      onErr
    );

    return () => {
      unsubProfile();
      unsubConfig();
      unsubApps();
      unsubBills();
      unsubGrievances();
      unsubMeters();
      unsubTransactions();
      unsubLogs();
    };
  }, [user]);

  // 3. Reconcile Stripe Checkout Return URL Parameters (?payment_status=success&session_id=...&ref=...)
  useEffect(() => {
    if (!user || syncStatus !== 'connected' || stripeReconciledRef.current) return;
    const params = new URLSearchParams(window.location.search);
    if (params.get('payment_status') === 'success' && params.get('ref')) {
      stripeReconciledRef.current = true;
      const refId = params.get('ref');
      const sessionId = params.get('session_id') || `cs_${Date.now()}`;
      const payType = params.get('type') === 'fee' ? 'fee' : 'bill';
      const parsedAmount = Number(params.get('amount'));
      const amount = Number.isFinite(parsedAmount) ? parsedAmount : 0;

      const cleanUrl = `${window.location.origin}${window.location.pathname.replace(/\/$/, '') || '/'}`;
      window.history.replaceState({}, document.title, cleanUrl);

      handleCompletePayment({
        type: payType,
        targetId: refId,
        amount,
        method: 'Stripe Checkout',
        gateway: 'stripe',
        gatewayPaymentId: sessionId,
        settlementStatus: 'Verified · Settled',
      }).catch((err) => {
        setDbError(err?.message || 'Failed to record Stripe Checkout payment.');
      });
    }
  }, [user, syncStatus]);

  // Audit Log Helper
  const logAudit = async (action, targetId, details) => {
    if (!user) return;
    try {
      await addDoc(pubCol('auditLogs'), {
        action,
        targetId,
        details,
        actorEmail: userProfile?.email || user.email || 'user@aquaconnect.gov',
        actorRole: activePortal,
        createdAt: serverTimestamp(),
        createdAtMs: Date.now(),
      });
    } catch (err) {
      console.error('Audit log error:', err);
    }
  };

  // 2. Payment completion (Real Gateways: Razorpay, Stripe, UPI UTR, Bank Wire, or Sandbox Test)
  const handleCompletePayment = async ({
    type,
    targetId,
    amount,
    method,
    gateway = 'sandbox',
    gatewayPaymentId = '',
    gatewayOrderId = '',
    utrReference = '',
    transferDate = '',
    settlementStatus = 'Verified · Settled',
  }) => {
    if (!user) return;
    const txId = `TXN-${getUniqueSuffix()}`;
    const txRef = gatewayPaymentId || utrReference || `TXN-${Math.floor(100000000 + Math.random() * 899999999)}`;
    const paidAt = new Date().toLocaleString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    });

    const isPending = settlementStatus === 'Pending Verification';

    const txRecord = {
      id: txId,
      type,
      targetId,
      amount: Number(amount),
      currency: authorityConfig.currency,
      method,
      gateway,
      gatewayPaymentId: gatewayPaymentId || null,
      gatewayOrderId: gatewayOrderId || null,
      utrReference: utrReference || null,
      transferDate: transferDate || null,
      transactionRef: txRef,
      status: settlementStatus,
      payerEmail: userProfile?.email || user.email || 'citizen@aquaconnect.gov',
      payerName: userProfile?.displayName || 'Citizen',
      paidAt,
      createdAtMs: Date.now(),
    };

    await setDoc(pubDoc('transactions', txId), txRecord);

    if (isPending) {
      if (type === 'fee') {
        await updateDoc(pubDoc('applications', targetId), {
          paymentStatus: 'Pending Verification',
          pendingTxId: txId,
          updatedAt: paidAt,
          officerRemarks: `${method} reference (${txRef}) submitted by citizen. Awaiting officer settlement verification.`,
        });
      } else {
        await updateDoc(pubDoc('bills', targetId), {
          paymentStatus: 'Pending Verification',
          pendingTxId: txId,
          paymentMethod: method,
          transactionRef: txRef,
        });
      }
      await logAudit(
        'PAYMENT_SUBMITTED_FOR_VERIFICATION',
        targetId,
        `${method} ref ${txRef} (${formatMoney(amount, authorityConfig.currency)}) queued for settlement.`
      );
      setPaymentModal(null);
      pushToast(`Reference ${txRef} submitted. Pending Officer settlement verification.`);
      return;
    }

    if (type === 'fee') {
      await updateDoc(pubDoc('applications', targetId), {
        status: 'Fee Paid',
        paymentStatus: 'Verified · Settled',
        updatedAt: paidAt,
        officerRemarks: `Connection fee ${formatMoney(amount, authorityConfig.currency)} verified via ${method} (${txRef}). Queued for meter installation.`,
      });
      await logAudit(
        'CONNECTION_FEE_PAID',
        targetId,
        `Verified ${formatMoney(amount, authorityConfig.currency)} via ${method} (${txRef}).`
      );
      pushToast(`Connection fee settled for ${targetId}.`);
    } else {
      await updateDoc(pubDoc('bills', targetId), {
        status: 'Paid',
        paymentStatus: 'Verified · Settled',
        paidAt,
        paymentMethod: method,
        transactionRef: txRef,
      });
      await logAudit(
        'UTILITY_BILL_PAID',
        targetId,
        `Bill settled (${formatMoney(amount, authorityConfig.currency)}) via ${method} (${txRef}).`
      );
      pushToast(`Bill ${targetId} paid and verified.`);
    }

    setPaymentModal(null);
    setReceiptModal({
      receiptNo: `RCPT-${Math.floor(100000 + Math.random() * 899999)}`,
      referenceId: targetId,
      description: type === 'fee' ? 'New Water Connection Fee' : 'Monthly Water Utility Bill',
      amount,
      method,
      txRef,
      paidAt,
    });
  };

  // Officer approves or rejects a Pending Verification payment (UPI UTR / Bank Wire)
  const handleSettleTransaction = async (tx, approve, rejectReason = '') => {
    if (!user) return;
    const nowStr = new Date().toLocaleString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    });

    if (approve) {
      await updateDoc(pubDoc('transactions', tx.id), {
        status: 'Verified · Settled',
        verifiedBy: userProfile?.email || user.email,
        verifiedAt: nowStr,
      });

      if (tx.type === 'fee') {
        await updateDoc(pubDoc('applications', tx.targetId), {
          status: 'Fee Paid',
          paymentStatus: 'Verified · Settled',
          updatedAt: nowStr,
          officerRemarks: `Manual ${tx.method} (${tx.transactionRef}) verified and settled by officer.`,
        });
      } else {
        await updateDoc(pubDoc('bills', tx.targetId), {
          status: 'Paid',
          paymentStatus: 'Verified · Settled',
          paidAt: nowStr,
          paymentMethod: tx.method,
          transactionRef: tx.transactionRef,
        });
      }

      await logAudit(
        'PAYMENT_SETTLED',
        tx.targetId,
        `Approved ${tx.method} ref ${tx.transactionRef} (${formatMoney(tx.amount, tx.currency || authorityConfig.currency)}).`
      );
      pushToast(`Transaction ${tx.id} verified and settled.`);
    } else {
      await updateDoc(pubDoc('transactions', tx.id), {
        status: 'Rejected',
        rejectionReason: rejectReason || 'UTR / Reference could not be matched in bank statement.',
        verifiedBy: userProfile?.email || user.email,
        verifiedAt: nowStr,
      });

      if (tx.type === 'fee') {
        await updateDoc(pubDoc('applications', tx.targetId), {
          paymentStatus: 'Rejected',
          officerRemarks: `Payment ref ${tx.transactionRef} rejected: ${rejectReason || 'Unmatched UTR.'}`,
        });
      } else {
        await updateDoc(pubDoc('bills', tx.targetId), {
          paymentStatus: 'Rejected',
        });
      }

      await logAudit(
        'PAYMENT_REJECTED',
        tx.targetId,
        `Rejected ${tx.method} ref ${tx.transactionRef}: ${rejectReason || 'Unmatched reference'}`
      );
      pushToast(`Transaction ${tx.id} rejected.`);
    }
  };

  const handleSignOut = async () => {
    await signOut(auth);
    setSelectedAppId(null);
    setPaymentModal(null);
    setReceiptModal(null);
  };

  // 1. Citizen submits new connection application
  const handleCreateApplication = async (form) => {
    if (!user) return;
    const id = getNextSequenceId(applications, `WC-${new Date().getFullYear()}-`, 101);
    const fee = computeFeeBreakdown(authorityConfig, form.category, form.pipeDiameter, form.floors).total;
    const nowStr = new Date().toLocaleDateString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });

    const newApp = {
      id,
      applicantUid: user.uid,
      applicantName: form.applicantName.trim(),
      phone: form.phone.trim(),
      district: form.district,
      propertyTaxId: form.propertyTaxId.trim().toUpperCase(),
      address: form.address.trim(),
      category: form.category,
      pipeDiameter: form.pipeDiameter,
      floors: Number(form.floors),
      status: 'Submitted',
      submittedAt: nowStr,
      updatedAt: nowStr,
      officerRemarks: 'Application submitted via Citizen Portal. Awaiting document verification.',
      documents: {
        ownershipDeed: { name: form.ownershipFile || 'Ownership_Deed.pdf', verified: false },
        identityProof: { name: form.identityFile || 'Identity_Proof.pdf', verified: false },
        siteSketch: { name: form.sketchFile || 'Site_Layout.pdf', verified: false },
      },
      inspection: {
        gpsLat: null,
        gpsLng: null,
        mapX: null,
        mapY: null,
        distanceMeters: '',
        pressureFeasible: false,
      },
      connectionFee: fee,
      meterSerial: null,
      initialReading: null,
      lastReading: null,
      createdAtMs: Date.now(),
    };

    await setDoc(pubDoc('applications', id), newApp);
    await logAudit('APPLICATION_SUBMITTED', id, `${newApp.applicantName} applied in ${newApp.district}.`);
    pushToast(`Application ${id} saved to Cloud Firestore.`);
    setCitizenTab('overview');
  };

  // 3. Citizen submits Self-Meter Reading
  const handleSelfMeterReading = async (meter, readingVal) => {
    if (!user || !meter) return;
    const prevRead = Number(meter.lastReading || 0);
    const newRead = Number(readingVal);
    if (newRead <= prevRead) return;

    const usage = Number((newRead - prevRead).toFixed(1));
    const currentMonth = new Date().toLocaleString('en-US', { month: 'short' });
    const billId = `BILL-${new Date().getFullYear()}-${getUniqueSuffix()}`;

    const newBill = {
      id: billId,
      applicationId: meter.applicationId,
      applicantUid: user.uid,
      consumerName: meter.consumerName,
      meterSerial: meter.id,
      district: meter.district,
      category: meter.category,
      billingPeriod: `Self-Read Cycle (${currentMonth} ${new Date().getFullYear()})`,
      previousReading: prevRead,
      currentReading: newRead,
      usageVol: usage,
      dueDate: '28 Dec 2026',
      status: 'Unpaid',
      paidAt: null,
      paymentMethod: null,
      transactionRef: null,
      createdAtMs: Date.now(),
    };

    const nextHistory = [...(meter.history || []).slice(-5), { month: currentMonth, vol: usage }];
    await updateDoc(pubDoc('meters', meter.id), { lastReading: newRead, history: nextHistory });
    await setDoc(pubDoc('bills', billId), newBill);
    await logAudit('SELF_METER_READ', meter.id, `Logged ${newRead} ${authorityConfig.volumeUnit} (+${usage}). Generated ${billId}.`);
    pushToast(`Meter reading ${newRead} ${authorityConfig.volumeUnit} recorded. Bill ${billId} issued.`);
  };

  // 4. Citizen reports grievance
  const handleCreateGrievance = async (form) => {
    if (!user) return;
    const id = getNextSequenceId(grievances, `GRV-${new Date().getFullYear()}-`, 201);
    const newTicket = {
      id,
      applicantUid: user.uid,
      issueType: form.issueType,
      priority: form.priority,
      district: form.district,
      landmark: form.landmark.trim(),
      description: form.description.trim(),
      status: 'Open',
      slaTarget: form.priority === 'Urgent' ? '4 hrs' : form.priority === 'High' ? '12 hrs' : '24 hrs',
      reportedAt: new Date().toLocaleString('en-GB', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        hour12: false,
      }),
      assignedCrew: '',
      resolutionNotes: '',
      createdAtMs: Date.now(),
    };

    await setDoc(pubDoc('grievances', id), newTicket);
    await logAudit('GRIEVANCE_REPORTED', id, `${form.priority} ${form.issueType} in ${form.district}.`);
    pushToast(`Ticket ${id} registered in Firestore.`);
  };

  // 5. Officer approves documents
  const handleApproveDocs = async (appId, docs, remarks) => {
    const nowStr = new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
    await updateDoc(pubDoc('applications', appId), {
      status: 'Document Verified',
      documents: docs,
      officerRemarks: remarks || 'All submitted documents verified against municipal records.',
      updatedAt: nowStr,
    });
    await logAudit('DOCS_VERIFIED', appId, 'Officer approved all statutory documents.');
    pushToast(`Documents verified for ${appId}.`);
  };

  // 6. Officer passes field inspection
  const handlePassFeasibility = async (appId, inspectionData, fee, remarks) => {
    const nowStr = new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
    await updateDoc(pubDoc('applications', appId), {
      status: 'Field Inspected',
      inspection: inspectionData,
      connectionFee: Number(fee),
      officerRemarks:
        remarks ||
        `Field inspection passed (${inspectionData.distanceMeters}m from main). Fee ${formatMoney(
          fee,
          authorityConfig.currency
        )} issued.`,
      updatedAt: nowStr,
    });
    await logAudit(
      'FIELD_INSPECTED',
      appId,
      `GPS (${inspectionData.gpsLat}, ${inspectionData.gpsLng}), ${inspectionData.distanceMeters}m from main.`
    );
    pushToast(`Feasibility passed for ${appId}.`);
  };

  // 7. Officer installs meter & activates supply
  const handleActivateMeter = async (app, meterSerial, initialReading) => {
    const nowStr = new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
    const serial = meterSerial.trim().toUpperCase();
    const initRead = Number(initialReading);

    await updateDoc(pubDoc('applications', app.id), {
      status: 'Active',
      meterSerial: serial,
      initialReading: initRead,
      lastReading: initRead,
      officerRemarks: `Meter ${serial} installed and water supply activated.`,
      updatedAt: nowStr,
    });

    await setDoc(pubDoc('meters', serial), {
      id: serial,
      applicationId: app.id,
      applicantUid: app.applicantUid || user.uid,
      consumerName: app.applicantName,
      district: app.district,
      category: app.category,
      status: 'Active',
      lastReading: initRead,
      history: [{ month: new Date().toLocaleString('en-US', { month: 'short' }), vol: 0 }],
    });

    await logAudit('METER_ACTIVATED', app.id, `Commissioned meter ${serial} (initial: ${initRead}).`);
    pushToast(`Connection ${app.id} activated with meter ${serial}.`);
    setSelectedAppId(null);
  };

  // 8. Officer updates grievance
  const handleUpdateGrievance = async (ticketId, updates) => {
    await updateDoc(pubDoc('grievances', ticketId), updates);
    await logAudit(
      'GRIEVANCE_UPDATED',
      ticketId,
      `Status: ${updates.status}${updates.assignedCrew ? ` • Crew: ${updates.assignedCrew}` : ''}`
    );
    pushToast(`Grievance ${ticketId} updated to ${updates.status}.`);
  };

  // 9. Officer logs audit reading & generates bill
  const handleGenerateAuditBill = async (meter, newReading) => {
    const prevRead = Number(meter.lastReading || 0);
    const nextRead = Number(newReading);
    const usage = Number((nextRead - prevRead).toFixed(1));
    const currentMonth = new Date().toLocaleString('en-US', { month: 'short' });
    const billId = `BILL-${new Date().getFullYear()}-${getUniqueSuffix()}`;

    const newBill = {
      id: billId,
      applicationId: meter.applicationId,
      applicantUid: meter.applicantUid || user.uid,
      consumerName: meter.consumerName,
      meterSerial: meter.id,
      district: meter.district,
      category: meter.category,
      billingPeriod: `Officer Audit Cycle (${currentMonth} ${new Date().getFullYear()})`,
      previousReading: prevRead,
      currentReading: nextRead,
      usageVol: usage,
      dueDate: '30 Dec 2026',
      status: 'Unpaid',
      paidAt: null,
      paymentMethod: null,
      transactionRef: null,
      createdAtMs: Date.now(),
    };

    const nextHistory = [...(meter.history || []).slice(-5), { month: currentMonth, vol: usage }];
    await updateDoc(pubDoc('meters', meter.id), { lastReading: nextRead, history: nextHistory });
    await setDoc(pubDoc('bills', billId), newBill);
    await logAudit('AUDIT_BILL_GENERATED', billId, `Meter ${meter.id} audited at ${nextRead} ${authorityConfig.volumeUnit}.`);
    setAuditModalMeter(null);
    pushToast(`Audit reading logged. Bill ${billId} issued.`);
  };

  // 10. Officer saves White-Label Authority Config
  const handleSaveAuthorityConfig = async (nextConfig) => {
    await setDoc(pubDoc('authorityConfig', 'primary'), { ...nextConfig, userConfigured: true });
    await logAudit('AUTHORITY_CONFIG_UPDATED', 'primary', `Updated agency to ${nextConfig.agencyName} (${nextConfig.currency}).`);
    pushToast(`Authority configuration saved for ${nextConfig.agencyName}.`);
  };

  // ==========================================================================
  // RENDER MISSING CONFIG, AUTH LOADING OR AUTH GATE
  // ==========================================================================

  if (!isFirebaseConfigured || firebaseInitError || !auth || !db) {
    return (
      <div className="min-h-screen bg-[#F6F5F1] text-[#1C242B] flex flex-col">
        <header className="h-14 bg-white border-b border-[#DCD9D0] px-5 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <CivicEmblem />
            <div className="flex items-center gap-2">
              <span className="font-bold text-[15px] tracking-[-0.025em]">AquaConnect</span>
              <span className="text-[#DCD9D0]">|</span>
              <span className="text-xs font-medium text-[#5A6570]">{authorityConfig.agencyName}</span>
            </div>
          </div>
          <span className="font-mono text-[11px] text-[#991B1B] bg-[#FDECEC] px-2.5 py-1 rounded border border-[#F4C2C2]">
            Firebase Config Missing
          </span>
        </header>
        <div className="flex-1 flex items-center justify-center p-4 sm:p-8">
          <div className="w-full max-w-xl bg-white border border-[#DCD9D0] rounded-md p-6 sm:p-8 space-y-4">
            <div className="space-y-1">
              <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#0F5C6E]">
                Environment Configuration Required
              </p>
              <h1 className="text-xl font-bold tracking-[-0.025em] text-[#1C242B]">
                Connect Your Firebase Web App Credentials
              </h1>
            </div>
            <p className="text-xs text-[#5A6570] leading-relaxed">
              {firebaseInitError
                ? firebaseInitError
                : 'Firebase environment variables were not provided at build time. Configure your Firebase credentials in .env (locally) or in your deployment build environment and rebuild.'}
            </p>
            {missingFirebaseKeys.length > 0 && (
              <div className="p-3.5 rounded bg-[#F6F5F1] border border-[#E6E4DC] space-y-1.5">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#5A6570]">
                  Missing Required Variables
                </p>
                <ul className="font-mono text-xs text-[#991B1B] space-y-0.5">
                  {missingFirebaseKeys.map((k) => (
                    <li key={k}>{k}</li>
                  ))}
                </ul>
              </div>
            )}
            <p className="text-[11px] text-[#5A6570]">
              See <span className="font-mono font-semibold text-[#1C242B]">.env.example</span> in the repository for all six{' '}
              <span className="font-mono">VITE_FIREBASE_*</span> variables.
            </p>
          </div>
        </div>
      </div>
    );
  }

  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#F6F5F1] flex items-center justify-center">
        <div className="flex items-center gap-2.5 text-xs font-semibold text-[#5A6570]">
          <Loader2 className="w-4 h-4 animate-spin text-[#0F5C6E]" />
          Initializing AquaConnect Session...
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <AuthGate
        authorityConfig={authorityConfig}
        onAuthSuccess={(profile) => {
          setUserProfile(profile);
          setActivePortal(profile.role || 'citizen');
        }}
      />
    );
  }

  // ==========================================================================
  // NAVIGATION & ROLE PERMISSIONS
  // ==========================================================================

  const canSwitchPortals = userProfile?.isDemo || userProfile?.role === 'officer';
  const unpaidBillsCount = bills.filter((b) => b.status === 'Unpaid').length;
  const openGrievancesCount = grievances.filter((g) => g.status !== 'Resolved').length;
  const pendingAppsCount = applications.filter((a) => a.status !== 'Active').length;
  const pendingSettlementsCount = transactions.filter((t) => t.status === 'Pending Verification').length;

  const citizenNav = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard, count: null },
    { id: 'apply', label: 'Apply for Connection', icon: Plus, count: null },
    { id: 'billing', label: 'Billing & Metering', icon: Receipt, count: unpaidBillsCount || null },
    { id: 'grievances', label: 'Grievances & Leaks', icon: AlertTriangle, count: openGrievancesCount || null },
  ];

  const officerNav = [
    { id: 'operations', label: 'Operations Dashboard', icon: LayoutDashboard, count: pendingAppsCount || null },
    { id: 'payments', label: 'Payments & Settlement', icon: CreditCard, count: pendingSettlementsCount || null },
    { id: 'grievances', label: 'Grievance Dispatch', icon: Wrench, count: openGrievancesCount || null },
    { id: 'registry', label: 'Meter Registry & Audit', icon: Gauge, count: meters.length || null },
    { id: 'audit', label: 'Live Audit Log', icon: History, count: auditLogs.length || null },
    { id: 'setup', label: 'Authority Setup', icon: Settings, count: null },
  ];

  const navItems = activePortal === 'citizen' ? citizenNav : officerNav;
  const activeTab = activePortal === 'citizen' ? citizenTab : officerTab;
  const setActiveTab = activePortal === 'citizen' ? setCitizenTab : setOfficerTab;
  const selectedApp = applications.find((a) => a.id === selectedAppId) || null;

  return (
    <div className="min-h-screen bg-[#F6F5F1] text-[#1C242B] flex flex-col selection:bg-[#EBF4F6] selection:text-[#0F5C6E]">
      {/* ====================================================================
          TOP UTILITY BAR (56px)
      ==================================================================== */}
      <header className="sticky top-0 z-30 h-14 bg-white border-b border-[#DCD9D0]">
        <div className="h-full px-4 lg:px-5 flex items-center justify-between gap-3">
          {/* Left: Mobile Menu + Brand */}
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setMobileNavOpen(true)}
              className="lg:hidden p-1.5 rounded text-[#5A6570] hover:bg-[#ECEAE4]"
              aria-label="Open navigation menu"
            >
              <Menu className="w-5 h-5" strokeWidth={1.6} />
            </button>

            <div className="flex items-center gap-2.5 min-w-0">
              <CivicEmblem />
              <div className="leading-tight truncate">
                <div className="flex items-center gap-2">
                  <span className="font-bold text-[15px] tracking-[-0.025em] text-[#1C242B]">
                    AquaConnect
                  </span>
                  <span className="hidden sm:inline-block text-[#DCD9D0]">|</span>
                  <span className="hidden sm:inline-block text-xs font-medium text-[#5A6570] truncate">
                    {authorityConfig.agencyName}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Right: Live Sync + Role Switcher + User Profile + Sign Out */}
          <div className="flex items-center gap-2.5 sm:gap-3">
            {/* Live Firestore Sync Indicator & Server Verification Popover */}
            <div className="relative hidden sm:block">
              <button
                type="button"
                onClick={() => setServerStatusOpen(!serverStatusOpen)}
                className="flex items-center gap-1.5 px-2.5 py-1 rounded border border-[#E6E4DC] bg-[#F6F5F1] hover:border-[#0F5C6E] text-[11px] font-medium text-[#5A6570] transition-colors"
                title="Click to verify live server & payment gateway status"
              >
                <span
                  className={`w-2 h-2 rounded-full ${
                    syncStatus === 'connected'
                      ? 'bg-[#166534]'
                      : syncStatus === 'error'
                      ? 'bg-[#991B1B]'
                      : 'bg-[#92400E] animate-pulse'
                  }`}
                />
                {syncStatus === 'connected'
                  ? `Connected · ${authorityConfig.currency}`
                  : syncStatus === 'error'
                  ? 'Sync Error'
                  : 'Connecting...'}
              </button>

              {serverStatusOpen && (
                <>
                  <div className="fixed inset-0 z-30" onClick={() => setServerStatusOpen(false)} />
                  <div className="absolute right-0 mt-2 w-80 bg-white border border-[#DCD9D0] rounded-md shadow-lg z-40 overflow-hidden text-xs">
                    <div className="px-4 py-2.5 border-b border-[#E6E4DC] bg-[#F6F5F1] flex items-center justify-between">
                      <span className="text-[11px] font-semibold uppercase tracking-wider text-[#0F5C6E]">
                        Live Server & Gateway Verification
                      </span>
                      <button onClick={() => setServerStatusOpen(false)}>
                        <X className="w-3.5 h-3.5 text-[#5A6570]" />
                      </button>
                    </div>
                    <div className="p-4 space-y-2.5">
                      <div className="flex justify-between">
                        <span className="text-[#5A6570]">Cloud Firestore</span>
                        <span className="font-mono font-semibold text-[#166534]">
                          {syncStatus === 'connected' ? 'Live Sync Active' : syncStatus}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-[#5A6570]">Firebase Auth</span>
                        <span className="font-mono text-[#1C242B]">
                          Verified ({user.uid.slice(0, 8)}…)
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-[#5A6570]">Active Currency</span>
                        <span className="font-mono font-semibold text-[#0F5C6E]">
                          {authorityConfig.currency} ({CURRENCIES[authorityConfig.currency]?.symbol || '₹'})
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-[#5A6570]">Synced Records</span>
                        <span className="font-mono text-[#1C242B]">
                          {applications.length} apps · {bills.length} bills · {transactions.length} txns
                        </span>
                      </div>
                      <div className="pt-2 border-t border-[#E6E4DC] space-y-1.5">
                        <p className="text-[10px] font-semibold uppercase tracking-wider text-[#5A6570]">
                          Payment Gateways
                        </p>
                        <div className="flex justify-between">
                          <span className="text-[#5A6570]">UPI QR / Bank Wire</span>
                          <span className="font-mono text-[#166534]">Active (Direct)</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-[#5A6570]">Razorpay / Stripe</span>
                          <span className="font-mono text-[#92400E]">
                            {getPaymentConfig(authorityConfig).razorpay.keyId ||
                            getPaymentConfig(authorityConfig).stripe.publishableKey
                              ? 'API Keys Configured'
                              : 'Sandbox (Add Keys in Setup)'}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                </>
              )}
            </div>

            {/* Role Switcher (for Demo / Officer accounts) */}
            {canSwitchPortals && (
              <div
                role="tablist"
                aria-label="Portal View Switcher"
                className="inline-flex items-center bg-[#ECEAE4] p-0.5 rounded border border-[#DCD9D0]"
              >
                <button
                  role="tab"
                  aria-selected={activePortal === 'citizen'}
                  onClick={() => {
                    setActivePortal('citizen');
                    setSelectedAppId(null);
                  }}
                  className={`px-2.5 py-1 rounded text-xs font-semibold transition-colors ${
                    activePortal === 'citizen'
                      ? 'bg-white text-[#1C242B]'
                      : 'text-[#5A6570] hover:text-[#1C242B]'
                  }`}
                >
                  Citizen
                </button>
                <button
                  role="tab"
                  aria-selected={activePortal === 'officer'}
                  onClick={() => setActivePortal('officer')}
                  className={`px-2.5 py-1 rounded text-xs font-semibold transition-colors ${
                    activePortal === 'officer'
                      ? 'bg-[#0F5C6E] text-white'
                      : 'text-[#5A6570] hover:text-[#1C242B]'
                  }`}
                >
                  Officer
                </button>
              </div>
            )}

            {/* Notification Bell (Latest Audit Events) */}
            <div className="relative">
              <button
                onClick={() => setNotifOpen(!notifOpen)}
                aria-label="Recent Activity"
                className="p-2 rounded border border-transparent hover:border-[#DCD9D0] hover:bg-[#F6F5F1] text-[#5A6570]"
              >
                <Bell className="w-4 h-4" strokeWidth={1.6} />
              </button>
              {notifOpen && (
                <>
                  <div className="fixed inset-0 z-30" onClick={() => setNotifOpen(false)} />
                  <div className="absolute right-0 mt-2 w-80 bg-white border border-[#DCD9D0] rounded-md shadow-lg z-40 overflow-hidden">
                    <div className="px-4 py-2.5 border-b border-[#E6E4DC] bg-[#F6F5F1] flex items-center justify-between">
                      <span className="text-[11px] font-semibold uppercase tracking-wider text-[#5A6570]">
                        Live Cloud Activity
                      </span>
                      <button onClick={() => setNotifOpen(false)}>
                        <X className="w-3.5 h-3.5 text-[#5A6570]" />
                      </button>
                    </div>
                    <div className="max-h-72 overflow-y-auto divide-y divide-[#E6E4DC]">
                      {auditLogs.slice(0, 6).map((log) => (
                        <div key={log.id} className="px-4 py-2.5 text-xs">
                          <p className="font-semibold text-[#1C242B]">{log.action.replace(/_/g, ' ')}</p>
                          <p className="text-[#5A6570] mt-0.5">{log.details}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                </>
              )}
            </div>

            {/* User Session Pill + Sign Out */}
            <div className="hidden md:flex items-center gap-2 pl-2 border-l border-[#E6E4DC]">
              <div className="text-right leading-tight">
                <p className="text-xs font-semibold text-[#1C242B] max-w-[140px] truncate">
                  {userProfile?.displayName || user.email}
                </p>
                <p className="font-mono text-[10px] text-[#5A6570] uppercase">
                  {userProfile?.role || 'citizen'}
                </p>
              </div>
              <button
                onClick={handleSignOut}
                title="Sign Out"
                className="p-1.5 rounded border border-[#DCD9D0] hover:bg-[#F6F5F1] text-[#5A6570] hover:text-[#991B1B]"
              >
                <LogOut className="w-3.5 h-3.5" strokeWidth={1.6} />
              </button>
            </div>
          </div>
        </div>
      </header>

      {dbError && (
        <div className="bg-[#FDECEC] border-b border-[#F4C2C2] px-5 py-2 text-xs text-[#991B1B] flex items-center justify-between">
          <span>{dbError}</span>
          <button onClick={() => setDbError('')} className="underline font-semibold">
            Dismiss
          </button>
        </div>
      )}

      {/* ====================================================================
          WORKSPACE SHELL: SIDEBAR + MAIN CANVAS
      ==================================================================== */}
      <div className="flex-1 flex min-h-0">
        {/* Desktop Sidebar */}
        <aside className="hidden lg:flex flex-col w-[236px] shrink-0 bg-white border-r border-[#DCD9D0]">
          <div className="px-4 pt-5 pb-3">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#5A6570]">
              {activePortal === 'citizen' ? 'Citizen Self-Service' : 'Officer Operations Desk'}
            </p>
            <p className="font-mono text-[10px] text-[#0F5C6E] mt-0.5 truncate">
              {authorityConfig.departmentCode} • {authorityConfig.currency}
            </p>
          </div>

          <nav className="flex-1 space-y-0.5 px-2">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveTab(item.id)}
                  className={`w-full flex items-center justify-between px-3 py-2 rounded text-[13px] transition-colors ${
                    isActive
                      ? 'bg-[#EBF4F6] text-[#0F5C6E] font-semibold border-l-2 border-[#0F5C6E] rounded-l-none'
                      : 'text-[#5A6570] hover:bg-[#F6F5F1] hover:text-[#1C242B] font-medium'
                  }`}
                >
                  <span className="flex items-center gap-2.5 truncate">
                    <Icon className="w-4 h-4 shrink-0" strokeWidth={1.6} />
                    <span className="truncate">{item.label}</span>
                  </span>
                  {item.count !== null && (
                    <span
                      className={`font-mono text-[11px] px-1.5 py-0.5 rounded tabular-nums ${
                        isActive ? 'bg-[#0F5C6E] text-white' : 'bg-[#ECEAE4] text-[#5A6570]'
                      }`}
                    >
                      {item.count}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          <div className="p-4 border-t border-[#E6E4DC] space-y-2 text-[11px] text-[#5A6570]">
            <p className="font-mono truncate">{userProfile?.email || user.email}</p>
            <button
              onClick={handleSignOut}
              className="w-full flex items-center justify-center gap-1.5 px-3 py-1.5 rounded border border-[#DCD9D0] bg-[#F6F5F1] hover:bg-[#ECEAE4] text-xs font-medium text-[#1C242B]"
            >
              <LogOut className="w-3.5 h-3.5" strokeWidth={1.6} />
              Sign Out
            </button>
          </div>
        </aside>

        {/* Mobile Drawer */}
        {mobileNavOpen && (
          <div className="fixed inset-0 z-50 lg:hidden flex">
            <div className="fixed inset-0 bg-[#1C242B]/40" onClick={() => setMobileNavOpen(false)} />
            <div className="relative w-[260px] bg-white h-full border-r border-[#DCD9D0] flex flex-col z-10">
              <div className="h-14 px-4 border-b border-[#E6E4DC] flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-[#5A6570]">
                  {activePortal === 'citizen' ? 'Citizen Portal' : 'Officer Desk'}
                </span>
                <button onClick={() => setMobileNavOpen(false)}>
                  <X className="w-5 h-5 text-[#5A6570]" />
                </button>
              </div>
              <nav className="flex-1 p-2 space-y-0.5">
                {navItems.map((item) => {
                  const Icon = item.icon;
                  const isActive = activeTab === item.id;
                  return (
                    <button
                      key={item.id}
                      onClick={() => {
                        setActiveTab(item.id);
                        setMobileNavOpen(false);
                      }}
                      className={`w-full flex items-center justify-between px-3 py-2.5 rounded text-sm ${
                        isActive
                          ? 'bg-[#EBF4F6] text-[#0F5C6E] font-semibold border-l-2 border-[#0F5C6E] rounded-l-none'
                          : 'text-[#5A6570]'
                      }`}
                    >
                      <span className="flex items-center gap-2.5">
                        <Icon className="w-4 h-4" strokeWidth={1.6} />
                        {item.label}
                      </span>
                    </button>
                  );
                })}
              </nav>
              <div className="p-4 border-t border-[#E6E4DC]">
                <button
                  onClick={handleSignOut}
                  className="w-full py-2 rounded border border-[#DCD9D0] bg-[#F6F5F1] text-xs font-semibold text-[#1C242B]"
                >
                  Sign Out
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Main Content Canvas */}
        <main className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8 max-w-[1280px] mx-auto w-full">
          {activePortal === 'citizen' ? (
            <>
              {citizenTab === 'overview' && (
                <CitizenOverview
                  config={authorityConfig}
                  applications={applications}
                  bills={bills}
                  meters={meters}
                  onNavigate={setCitizenTab}
                  onOpenPayment={setPaymentModal}
                />
              )}
              {citizenTab === 'apply' && (
                <ApplyConnectionWizard config={authorityConfig} onSubmit={handleCreateApplication} />
              )}
              {citizenTab === 'billing' && (
                <CitizenBilling
                  config={authorityConfig}
                  meters={meters}
                  bills={bills}
                  onOpenPayment={setPaymentModal}
                  onOpenReceipt={setReceiptModal}
                  onSubmitSelfRead={handleSelfMeterReading}
                />
              )}
              {citizenTab === 'grievances' && (
                <CitizenGrievances
                  config={authorityConfig}
                  grievances={grievances}
                  onCreateGrievance={handleCreateGrievance}
                />
              )}
            </>
          ) : (
            <>
              {officerTab === 'operations' && (
                <OfficerOperations
                  config={authorityConfig}
                  applications={applications}
                  grievances={grievances}
                  bills={bills}
                  onSelectApp={setSelectedAppId}
                />
              )}
              {officerTab === 'payments' && (
                <OfficerPaymentsSettlement
                  config={authorityConfig}
                  transactions={transactions}
                  onSettle={handleSettleTransaction}
                />
              )}
              {officerTab === 'grievances' && (
                <OfficerGrievanceDispatch
                  grievances={grievances}
                  onUpdateGrievance={handleUpdateGrievance}
                />
              )}
              {officerTab === 'registry' && (
                <OfficerMeterRegistry
                  config={authorityConfig}
                  meters={meters}
                  onOpenAuditModal={setAuditModalMeter}
                />
              )}
              {officerTab === 'audit' && <OfficerAuditLog auditLogs={auditLogs} />}
              {officerTab === 'setup' && (
                <AuthoritySetup
                  config={authorityConfig}
                  onSave={handleSaveAuthorityConfig}
                  onSeedDatabase={async () => {
                    await seedUniversalDatabase(userProfile?.email || user.email, user.uid);
                    pushToast('Universal sample data seeded into Cloud Firestore.');
                  }}
                />
              )}
            </>
          )}
        </main>
      </div>

      {/* ====================================================================
          MODALS, SLIDE-OVER DRAWER & TOASTS
      ==================================================================== */}
      {selectedApp && (
        <OfficerInspectionDrawer
          config={authorityConfig}
          app={selectedApp}
          onClose={() => setSelectedAppId(null)}
          onApproveDocs={handleApproveDocs}
          onPassFeasibility={handlePassFeasibility}
          onActivateMeter={handleActivateMeter}
          onSwitchToCitizen={() => {
            setSelectedAppId(null);
            setActivePortal('citizen');
            setCitizenTab('overview');
          }}
        />
      )}

      {paymentModal && (
        <PaymentModal
          config={authorityConfig}
          payment={paymentModal}
          userProfile={userProfile}
          onClose={() => setPaymentModal(null)}
          onConfirm={handleCompletePayment}
        />
      )}

      {receiptModal && (
        <ReceiptModal
          config={authorityConfig}
          receipt={receiptModal}
          onClose={() => setReceiptModal(null)}
        />
      )}

      {auditModalMeter && (
        <AuditReadingModal
          config={authorityConfig}
          meter={auditModalMeter}
          onClose={() => setAuditModalMeter(null)}
          onSubmit={handleGenerateAuditBill}
        />
      )}

      {/* Toast Stack */}
      <div className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 max-w-sm w-[calc(100%-2rem)] pointer-events-none">
        {toasts.map((t) => (
          <div
            key={t.id}
            className="pointer-events-auto bg-[#1C242B] text-white px-4 py-3 rounded shadow-md border border-[#2C3540] flex items-center justify-between gap-3 text-xs font-medium"
          >
            <span>{t.message}</span>
            <button onClick={() => setToasts((prev) => prev.filter((x) => x.id !== t.id))}>
              <X className="w-3.5 h-3.5 text-[#9AA3AF]" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

// ============================================================================
// CITIZEN PORTAL: OVERVIEW
// ============================================================================

function CitizenOverview({ config, applications, bills, meters, onNavigate, onOpenPayment }) {
  const [trackedId, setTrackedId] = useState('');
  const trackedApp =
    applications.find((a) => a.id === trackedId) ||
    applications.find((a) => a.status === 'Field Inspected') ||
    applications[0] ||
    null;

  const activeMeter = meters[0] || null;
  const unpaidBills = bills.filter((b) => b.status === 'Unpaid');
  const totalUnpaid = unpaidBills.reduce(
    (sum, b) => sum + calculateSlabBill(b.usageVol, b.category, config).total,
    0
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 pb-4 border-b border-[#DCD9D0]">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[#0F5C6E]">
            Citizen Account Hub • {config.jurisdiction}
          </p>
          <h1 className="text-2xl font-bold tracking-[-0.025em] text-[#1C242B] mt-0.5">
            Water Supply & Connection Overview
          </h1>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => onNavigate('apply')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded bg-[#0F5C6E] hover:bg-[#0A4351] text-white text-xs font-semibold"
          >
            <Plus className="w-3.5 h-3.5" strokeWidth={2} />
            New Connection
          </button>
          <button
            onClick={() => onNavigate('grievances')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded border border-[#DCD9D0] bg-white hover:bg-[#ECEAE4] text-[#1C242B] text-xs font-semibold"
          >
            <AlertTriangle className="w-3.5 h-3.5 text-[#991B1B]" strokeWidth={1.6} />
            Report Leak
          </button>
        </div>
      </div>

      {/* Horizontal KPI Ledger Strip */}
      <div className="bg-white border border-[#DCD9D0] rounded-md grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 divide-x divide-[#E6E4DC]">
        <div className="p-4">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-[#5A6570]">
            Active Meter Serial
          </span>
          <p className="font-mono text-lg font-semibold text-[#1C242B] mt-1">
            {activeMeter?.id || 'Pending'}
          </p>
          <p className="text-[11px] text-[#5A6570] mt-0.5 truncate">
            {activeMeter?.district || 'No active meter'}
          </p>
        </div>
        <div className="p-4">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-[#5A6570]">
            Current Balance Due
          </span>
          <p
            className={`font-mono text-lg font-semibold mt-1 tabular-nums ${
              totalUnpaid > 0 ? 'text-[#991B1B]' : 'text-[#166534]'
            }`}
          >
            {formatMoney(totalUnpaid, config.currency)}
          </p>
          <button
            onClick={() => onNavigate('billing')}
            className="text-[11px] font-semibold text-[#0F5C6E] hover:underline mt-0.5 inline-flex items-center gap-0.5"
          >
            {unpaidBills.length > 0 ? `${unpaidBills.length} unpaid statement` : 'All dues cleared'}
            <ArrowUpRight className="w-3 h-3" />
          </button>
        </div>
        <div className="p-4">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-[#5A6570]">
            Latest Meter Reading
          </span>
          <p className="font-mono text-lg font-semibold text-[#1C242B] mt-1 tabular-nums">
            {activeMeter ? `${Number(activeMeter.lastReading).toFixed(1)} ${config.volumeUnit}` : '—'}
          </p>
          <p className="text-[11px] text-[#5A6570] mt-0.5">Synced with Firestore</p>
        </div>
        <div className="p-4">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-[#5A6570]">
            Supply Pressure
          </span>
          <p className="font-mono text-lg font-semibold text-[#1C242B] mt-1">2.6 bar</p>
          <p className="text-[11px] text-[#5A6570] mt-0.5">Optimal • 24h Distribution</p>
        </div>
      </div>

      {/* Asymmetrical 8 / 4 Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 space-y-6">
          {trackedApp && (
            <section className="bg-white border border-[#DCD9D0] rounded-md p-5 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-[#5A6570]">
                      Application Tracker
                    </span>
                    <StatusBadge status={trackedApp.status} />
                  </div>
                  <h2 className="text-base font-bold text-[#1C242B] mt-1 flex items-center gap-2">
                    <span className="font-mono">{trackedApp.id}</span>
                    <span className="text-[#DCD9D0]">•</span>
                    <span>{trackedApp.applicantName}</span>
                  </h2>
                </div>

                <select
                  value={trackedApp.id}
                  onChange={(e) => setTrackedId(e.target.value)}
                  className="px-2.5 py-1.5 rounded border border-[#DCD9D0] bg-[#F6F5F1] text-xs font-mono text-[#1C242B]"
                >
                  {applications.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.id} — {a.applicantName} ({a.status})
                    </option>
                  ))}
                </select>
              </div>

              <MilestoneStepper currentStatus={trackedApp.status} />

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1 text-xs border-t border-[#E6E4DC]">
                <div>
                  <span className="text-[#5A6570] block">District & Category</span>
                  <span className="font-medium text-[#1C242B]">
                    {trackedApp.district} • {trackedApp.category} ({trackedApp.pipeDiameter})
                  </span>
                </div>
                <div>
                  <span className="text-[#5A6570] block">Last Updated</span>
                  <span className="font-mono text-[#1C242B]">{trackedApp.updatedAt}</span>
                </div>
                <div>
                  <span className="text-[#5A6570] block">Assessed Fee</span>
                  <span className="font-mono font-semibold text-[#1C242B]">
                    {formatMoney(trackedApp.connectionFee, config.currency)}
                  </span>
                </div>
              </div>

              <div className="p-3 rounded bg-[#F6F5F1] border border-[#E6E4DC] text-xs text-[#5A6570]">
                <span className="font-semibold text-[#1C242B]">Officer Remarks: </span>
                {trackedApp.officerRemarks}
              </div>

              {trackedApp.status === 'Field Inspected' && (
                <div className="p-3.5 rounded bg-[#FEF3C7]/60 border border-[#F0D58C] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <p className="text-xs font-semibold text-[#92400E]">
                      {trackedApp.paymentStatus === 'Pending Verification'
                        ? 'Payment Submitted: Pending Officer Settlement Verification'
                        : 'Action Required: Connection Fee Assessment Ready'}
                    </p>
                    <p className="text-[11px] text-[#92400E]/90 mt-0.5">
                      {trackedApp.paymentStatus === 'Pending Verification'
                        ? 'Your UTR / Bank Reference is in the Officer Settlement Queue.'
                        : 'Clear the assessed fee to schedule physical meter installation.'}
                    </p>
                  </div>
                  {trackedApp.paymentStatus === 'Pending Verification' ? (
                    <StatusBadge status="Pending Verification" />
                  ) : (
                    <button
                      onClick={() =>
                        onOpenPayment({
                          type: 'fee',
                          targetId: trackedApp.id,
                          amount: trackedApp.connectionFee,
                          title: `Connection Fee — ${trackedApp.id}`,
                          subtitle: `${trackedApp.applicantName} • ${trackedApp.district}`,
                        })
                      }
                      className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded bg-[#0F5C6E] hover:bg-[#0A4351] text-white text-xs font-semibold shrink-0"
                    >
                      <CreditCard className="w-3.5 h-3.5" strokeWidth={1.6} />
                      Pay {formatMoney(trackedApp.connectionFee, config.currency)}
                    </button>
                  )}
                </div>
              )}
            </section>
          )}

          <ConsumptionChart
            data={activeMeter?.history}
            meterSerial={activeMeter?.id}
            volumeUnit={config.volumeUnit}
          />
        </div>

        <aside className="lg:col-span-4 space-y-5">
          <div className="bg-white border border-[#DCD9D0] rounded-md p-5 space-y-3">
            <div className="flex items-center justify-between border-b border-[#E6E4DC] pb-3">
              <div>
                <span className="text-[11px] font-semibold uppercase tracking-wider text-[#5A6570]">
                  Service Standards
                </span>
                <h3 className="text-sm font-bold text-[#1C242B] mt-0.5">{config.agencyName}</h3>
              </div>
              <Clock className="w-4 h-4 text-[#0F5C6E]" strokeWidth={1.6} />
            </div>
            <div className="space-y-2.5 text-xs">
              <div className="flex justify-between py-1 border-b border-[#E6E4DC]">
                <span className="text-[#5A6570]">Document Review SLA</span>
                <span className="font-mono font-semibold text-[#1C242B]">2 Business Days</span>
              </div>
              <div className="flex justify-between py-1 border-b border-[#E6E4DC]">
                <span className="text-[#5A6570]">Field Inspection SLA</span>
                <span className="font-mono font-semibold text-[#1C242B]">5 Business Days</span>
              </div>
              <div className="flex justify-between py-1">
                <span className="text-[#5A6570]">Emergency Leak SLA</span>
                <span className="font-mono font-semibold text-[#0F5C6E]">4 Hours</span>
              </div>
            </div>
          </div>

          <div className="bg-[#ECEAE4] border border-[#DCD9D0] rounded-md p-5 space-y-2.5">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[#5A6570]">
              Quick Actions
            </h3>
            <button
              onClick={() => onNavigate('billing')}
              className="w-full flex items-center justify-between px-3.5 py-2.5 rounded bg-white border border-[#DCD9D0] hover:border-[#0F5C6E] text-xs font-semibold text-[#1C242B]"
            >
              <span>Submit Self-Meter Reading</span>
              <ChevronRight className="w-4 h-4 text-[#5A6570]" />
            </button>
            <button
              onClick={() => onNavigate('grievances')}
              className="w-full flex items-center justify-between px-3.5 py-2.5 rounded bg-white border border-[#DCD9D0] hover:border-[#0F5C6E] text-xs font-semibold text-[#1C242B]"
            >
              <span>Track Leak & Service Tickets</span>
              <ChevronRight className="w-4 h-4 text-[#5A6570]" />
            </button>
          </div>
        </aside>
      </div>
    </div>
  );
}

// ============================================================================
// CITIZEN PORTAL: 3-STEP CONNECTION WIZARD
// ============================================================================

function ApplyConnectionWizard({ config, onSubmit }) {
  const [step, setStep] = useState(1);
  const [submitting, setSubmitting] = useState(false);
  const [errors, setErrors] = useState({});
  const [form, setForm] = useState({
    applicantName: '',
    phone: '',
    district: config.districts?.[0] || '',
    propertyTaxId: '',
    address: '',
    category: 'Domestic',
    pipeDiameter: '15mm',
    floors: 1,
    ownershipChecked: true,
    identityChecked: true,
    sketchChecked: true,
    ownershipFile: 'Property_Ownership_Deed.pdf',
    identityFile: 'Government_ID_Copy.pdf',
    sketchFile: 'Premises_Site_Sketch.pdf',
  });

  useEffect(() => {
    if (config.districts?.length && !config.districts.includes(form.district)) {
      setForm((prev) => ({ ...prev, district: config.districts[0] }));
    }
  }, [config.districts, form.district]);

  const fee = useMemo(
    () => computeFeeBreakdown(config, form.category, form.pipeDiameter, form.floors),
    [config, form.category, form.pipeDiameter, form.floors]
  );

  const validateStep = (s) => {
    const next = {};
    if (s === 1) {
      if (!form.applicantName.trim()) next.applicantName = 'Applicant name is required.';
      if (!form.phone.trim()) next.phone = 'Contact phone is required.';
      if (!form.propertyTaxId.trim()) next.propertyTaxId = 'Property Tax / Parcel ID is required.';
      if (!form.address.trim()) next.address = 'Premises address is required.';
    }
    if (s === 3 && (!form.ownershipChecked || !form.identityChecked || !form.sketchChecked)) {
      next.docs = 'All three statutory documents must be confirmed.';
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleFinalSubmit = async (e) => {
    e.preventDefault();
    if (!validateStep(3)) return;
    setSubmitting(true);
    try {
      await onSubmit(form);
    } catch (err) {
      setErrors((prev) => ({
        ...prev,
        submit: err?.message || 'Could not submit application. Please try again.',
      }));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="pb-4 border-b border-[#DCD9D0]">
        <p className="text-[11px] font-semibold uppercase tracking-wider text-[#0F5C6E]">
          Form W-01 • {config.departmentCode}
        </p>
        <h1 className="text-2xl font-bold tracking-[-0.025em] text-[#1C242B] mt-0.5">
          Apply for New Water Connection
        </h1>
      </div>

      <div className="grid grid-cols-3 border border-[#DCD9D0] rounded-md bg-white divide-x divide-[#E6E4DC]">
        {[
          { num: 1, label: 'Applicant & Property' },
          { num: 2, label: 'Connection Specs' },
          { num: 3, label: 'Documents & Review' },
        ].map((item) => (
          <div
            key={item.num}
            className={`px-4 py-3 flex items-center gap-2.5 ${
              step === item.num ? 'bg-[#EBF4F6]/60 border-b-2 border-b-[#0F5C6E]' : 'bg-white'
            }`}
          >
            <span
              className={`font-mono text-xs font-semibold w-5 h-5 rounded flex items-center justify-center ${
                step === item.num
                  ? 'bg-[#0F5C6E] text-white'
                  : step > item.num
                  ? 'bg-[#166534] text-white'
                  : 'bg-[#ECEAE4] text-[#5A6570]'
              }`}
            >
              {step > item.num ? <Check className="w-3 h-3" /> : item.num}
            </span>
            <span className="text-xs font-semibold truncate">{item.label}</span>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <form
          onSubmit={handleFinalSubmit}
          className="lg:col-span-8 bg-white border border-[#DCD9D0] rounded-md p-6 space-y-5"
        >
          {errors.submit && (
            <div className="p-3 rounded bg-[#FDECEC] border border-[#F4C2C2] text-xs text-[#991B1B]">
              {errors.submit}
            </div>
          )}
          {step === 1 && (
            <div className="space-y-4">
              <h2 className="text-base font-bold text-[#1C242B]">
                1. Applicant & Property Identification
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-[#1C242B] mb-1">
                    Applicant Full Name *
                  </label>
                  <input
                    type="text"
                    value={form.applicantName}
                    onChange={(e) => setForm({ ...form, applicantName: e.target.value })}
                    placeholder="e.g., Clara Lindqvist"
                    className="w-full px-3 py-2 rounded border border-[#DCD9D0] text-sm focus:outline-none focus:border-[#0F5C6E]"
                  />
                  {errors.applicantName && (
                    <p className="text-[11px] text-[#991B1B] mt-1">{errors.applicantName}</p>
                  )}
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#1C242B] mb-1">
                    Contact Phone *
                  </label>
                  <input
                    type="tel"
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    placeholder="+1 (555) 019-2834"
                    className="w-full px-3 py-2 rounded border border-[#DCD9D0] font-mono text-sm focus:outline-none focus:border-[#0F5C6E]"
                  />
                  {errors.phone && <p className="text-[11px] text-[#991B1B] mt-1">{errors.phone}</p>}
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#1C242B] mb-1">
                    Service District / Zone *
                  </label>
                  <select
                    value={form.district}
                    onChange={(e) => setForm({ ...form, district: e.target.value })}
                    className="w-full px-3 py-2 rounded border border-[#DCD9D0] text-sm bg-white"
                  >
                    {config.districts.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#1C242B] mb-1">
                    Property Tax / Parcel ID *
                  </label>
                  <input
                    type="text"
                    value={form.propertyTaxId}
                    onChange={(e) => setForm({ ...form, propertyTaxId: e.target.value })}
                    placeholder="e.g., TAX-D01-9120"
                    className="w-full px-3 py-2 rounded border border-[#DCD9D0] font-mono text-sm uppercase focus:outline-none focus:border-[#0F5C6E]"
                  />
                  {errors.propertyTaxId && (
                    <p className="text-[11px] text-[#991B1B] mt-1">{errors.propertyTaxId}</p>
                  )}
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#1C242B] mb-1">
                  Premises Street Address *
                </label>
                <textarea
                  rows={3}
                  value={form.address}
                  onChange={(e) => setForm({ ...form, address: e.target.value })}
                  placeholder="Building number, street name, postal code..."
                  className="w-full px-3 py-2 rounded border border-[#DCD9D0] text-sm focus:outline-none focus:border-[#0F5C6E]"
                />
                {errors.address && <p className="text-[11px] text-[#991B1B] mt-1">{errors.address}</p>}
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-5">
              <h2 className="text-base font-bold text-[#1C242B]">2. Technical Specifications</h2>
              <div>
                <label className="block text-xs font-semibold text-[#1C242B] mb-2">
                  Connection Category
                </label>
                <div className="grid grid-cols-3 gap-3">
                  {CATEGORIES.map((cat) => (
                    <button
                      type="button"
                      key={cat}
                      onClick={() => setForm({ ...form, category: cat })}
                      className={`p-3 rounded border text-left ${
                        form.category === cat
                          ? 'border-[#0F5C6E] bg-[#EBF4F6] text-[#0F5C6E]'
                          : 'border-[#DCD9D0] bg-white text-[#5A6570]'
                      }`}
                    >
                      <p className="text-xs font-bold">{cat}</p>
                    </button>
                  ))}
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-[#1C242B] mb-1.5">
                    Service Pipe Diameter
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {PIPE_DIAMETERS.map((d) => (
                      <button
                        type="button"
                        key={d}
                        onClick={() => setForm({ ...form, pipeDiameter: d })}
                        className={`py-2 rounded border font-mono text-xs font-semibold ${
                          form.pipeDiameter === d
                            ? 'border-[#0F5C6E] bg-[#0F5C6E] text-white'
                            : 'border-[#DCD9D0] bg-white text-[#1C242B]'
                        }`}
                      >
                        {d}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#1C242B] mb-1.5">
                    Number of Floors
                  </label>
                  <input
                    type="number"
                    min="1"
                    max="30"
                    value={form.floors}
                    onChange={(e) => setForm({ ...form, floors: Math.max(1, Number(e.target.value)) })}
                    className="w-full px-3 py-2 rounded border border-[#DCD9D0] font-mono text-sm"
                  />
                </div>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-4">
              <h2 className="text-base font-bold text-[#1C242B]">3. Statutory Document Checklist</h2>
              {errors.docs && (
                <div className="p-3 rounded bg-[#FDECEC] border border-[#F4C2C2] text-xs text-[#991B1B]">
                  {errors.docs}
                </div>
              )}
              <div className="divide-y divide-[#E6E4DC] border border-[#DCD9D0] rounded">
                {[
                  { key: 'ownershipChecked', title: 'Property Ownership Deed / Tax Receipt', file: form.ownershipFile },
                  { key: 'identityChecked', title: 'Government Issued Identity Proof', file: form.identityFile },
                  { key: 'sketchChecked', title: 'Premises Site Sketch & Meter Location', file: form.sketchFile },
                ].map((docItem) => (
                  <label
                    key={docItem.key}
                    className="flex items-center justify-between gap-3 p-3.5 hover:bg-[#F6F5F1] cursor-pointer"
                  >
                    <div className="flex items-center gap-3">
                      <input
                        type="checkbox"
                        checked={form[docItem.key]}
                        onChange={(e) => setForm({ ...form, [docItem.key]: e.target.checked })}
                        className="rounded border-[#DCD9D0] text-[#0F5C6E]"
                      />
                      <div>
                        <p className="text-xs font-semibold text-[#1C242B]">{docItem.title}</p>
                        <p className="font-mono text-[11px] text-[#5A6570]">{docItem.file}</p>
                      </div>
                    </div>
                    <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#0F5C6E]">
                      <Upload className="w-3.5 h-3.5" /> Attached
                    </span>
                  </label>
                ))}
              </div>
            </div>
          )}

          <div className="pt-4 border-t border-[#E6E4DC] flex items-center justify-between">
            {step > 1 ? (
              <button
                type="button"
                onClick={() => setStep((s) => s - 1)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded border border-[#DCD9D0] bg-white text-xs font-semibold"
              >
                <ChevronLeft className="w-4 h-4" /> Back
              </button>
            ) : (
              <span className="text-[11px] text-[#5A6570]">Step {step} of 3</span>
            )}
            {step < 3 ? (
              <button
                type="button"
                onClick={() => validateStep(step) && setStep((s) => s + 1)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded bg-[#0F5C6E] hover:bg-[#0A4351] text-white text-xs font-semibold"
              >
                Continue <ChevronRight className="w-4 h-4" />
              </button>
            ) : (
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center gap-1.5 px-5 py-2 rounded bg-[#0F5C6E] hover:bg-[#0A4351] text-white text-xs font-semibold"
              >
                {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <FileCheck2 className="w-4 h-4" />}
                Submit Application
              </button>
            )}
          </div>
        </form>

        {/* Sticky Fee Estimate Ledger */}
        <aside className="lg:col-span-4 lg:sticky lg:top-20 bg-white border border-[#DCD9D0] rounded-md overflow-hidden">
          <div className="px-5 py-3.5 bg-[#ECEAE4] border-b border-[#DCD9D0]">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#5A6570]">
              Live Fee Estimate Ledger
            </p>
            <p className="text-xs text-[#5A6570] mt-0.5">
              {form.category} • {form.pipeDiameter} • {form.floors} Floor(s)
            </p>
          </div>
          <div className="p-5 space-y-2.5 text-xs">
            <div className="flex justify-between text-[#5A6570]">
              <span>Security Deposit</span>
              <span className="font-mono text-[#1C242B]">{formatMoney(fee.securityDeposit, config.currency)}</span>
            </div>
            <div className="flex justify-between text-[#5A6570]">
              <span>Road Restoration</span>
              <span className="font-mono text-[#1C242B]">{formatMoney(fee.roadRestoration, config.currency)}</span>
            </div>
            <div className="flex justify-between text-[#5A6570]">
              <span>Water Meter & Fittings</span>
              <span className="font-mono text-[#1C242B]">{formatMoney(fee.meterCost, config.currency)}</span>
            </div>
            <div className="flex justify-between text-[#5A6570]">
              <span>Processing Fee</span>
              <span className="font-mono text-[#1C242B]">{formatMoney(fee.processing, config.currency)}</span>
            </div>
            {fee.floorSurcharge > 0 && (
              <div className="flex justify-between text-[#5A6570]">
                <span>Multi-Floor Surcharge</span>
                <span className="font-mono text-[#1C242B]">{formatMoney(fee.floorSurcharge, config.currency)}</span>
              </div>
            )}
            <div className="pt-3 mt-2 border-t border-[#DCD9D0] flex items-baseline justify-between">
              <span className="font-bold text-[#1C242B]">Estimated Total</span>
              <span className="font-mono text-lg font-bold text-[#0F5C6E]">
                {formatMoney(fee.total, config.currency)}
              </span>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}

// ============================================================================
// CITIZEN PORTAL: BILLING & SELF-METER READING
// ============================================================================

function CitizenBilling({ config, meters, bills, onOpenPayment, onOpenReceipt, onSubmitSelfRead }) {
  const activeMeter = meters[0] || null;
  const [newReading, setNewReading] = useState('');
  const [readError, setReadError] = useState('');
  const [busy, setBusy] = useState(false);

  const handleSelfRead = async (e) => {
    e.preventDefault();
    const prev = Number(activeMeter?.lastReading || 0);
    if (!newReading || Number(newReading) <= prev) {
      setReadError(`Reading must exceed last recorded value (${prev.toFixed(1)} ${config.volumeUnit}).`);
      return;
    }
    setReadError('');
    setBusy(true);
    try {
      await onSubmitSelfRead(activeMeter, newReading);
      setNewReading('');
    } catch (err) {
      setReadError(err?.message || 'Failed to record meter reading.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="pb-4 border-b border-[#DCD9D0]">
        <p className="text-[11px] font-semibold uppercase tracking-wider text-[#0F5C6E]">
          Utility Statements & Metering
        </p>
        <h1 className="text-2xl font-bold tracking-[-0.025em] text-[#1C242B] mt-0.5">
          Billing & Self-Meter Reading
        </h1>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 space-y-5">
          {bills.length === 0 && (
            <div className="bg-white border border-[#DCD9D0] rounded-md p-8 text-center text-xs text-[#5A6570]">
              No utility statements issued yet.
            </div>
          )}
          {bills.map((bill) => {
            const calc = calculateSlabBill(bill.usageVol, bill.category, config);
            return (
              <article key={bill.id} className="bg-white border border-[#DCD9D0] rounded-md overflow-hidden">
                <div className="px-5 py-3.5 bg-[#F6F5F1] border-b border-[#E6E4DC] flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <span className="font-mono text-sm font-bold text-[#1C242B]">{bill.id}</span>
                    <StatusBadge status={bill.status} />
                  </div>
                  <span className="font-mono text-xs text-[#5A6570]">{bill.billingPeriod}</span>
                </div>
                <div className="p-5 space-y-4">
                  <div className="grid grid-cols-3 gap-3 p-3 rounded bg-[#F6F5F1] border border-[#E6E4DC] text-xs">
                    <div>
                      <span className="text-[#5A6570] block">Previous</span>
                      <span className="font-mono font-semibold">
                        {Number(bill.previousReading).toFixed(1)} {config.volumeUnit}
                      </span>
                    </div>
                    <div>
                      <span className="text-[#5A6570] block">Current</span>
                      <span className="font-mono font-semibold">
                        {Number(bill.currentReading).toFixed(1)} {config.volumeUnit}
                      </span>
                    </div>
                    <div>
                      <span className="text-[#5A6570] block">Consumption</span>
                      <span className="font-mono font-bold text-[#0F5C6E]">
                        {Number(bill.usageVol).toFixed(1)} {config.volumeUnit}
                      </span>
                    </div>
                  </div>

                  <div className="space-y-1.5 text-xs">
                    {calc.slabs.map((s) => (
                      <div key={s.label} className="flex justify-between text-[#5A6570]">
                        <span>{s.label}</span>
                        <span className="font-mono text-[#1C242B]">{formatMoney(s.amount, config.currency)}</span>
                      </div>
                    ))}
                    <div className="flex justify-between text-[#5A6570]">
                      <span>Fixed Meter Maintenance</span>
                      <span className="font-mono text-[#1C242B]">{formatMoney(calc.fixedCharge, config.currency)}</span>
                    </div>
                    <div className="flex justify-between text-[#5A6570]">
                      <span>Infrastructure & Sewerage Cess</span>
                      <span className="font-mono text-[#1C242B]">{formatMoney(calc.infraCess, config.currency)}</span>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-[#E6E4DC] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <span className="text-[11px] uppercase tracking-wider text-[#5A6570] block">
                        {bill.status === 'Paid'
                          ? `Paid on ${bill.paidAt}`
                          : bill.paymentStatus === 'Pending Verification'
                          ? `UTR Submitted (${bill.transactionRef || 'Pending'})`
                          : `Due Date: ${bill.dueDate}`}
                      </span>
                      <span className="font-mono text-xl font-bold text-[#1C242B]">
                        {formatMoney(calc.total, config.currency)}
                      </span>
                    </div>
                    {bill.status === 'Unpaid' && bill.paymentStatus === 'Pending Verification' ? (
                      <span className="inline-flex items-center px-2.5 py-1 rounded text-[11px] font-semibold bg-[#FEF3C7] text-[#92400E] border border-[#F0D58C]">
                        Pending Verification
                      </span>
                    ) : bill.status === 'Unpaid' ? (
                      <button
                        onClick={() =>
                          onOpenPayment({
                            type: 'bill',
                            targetId: bill.id,
                            amount: calc.total,
                            title: `Water Utility Bill — ${bill.id}`,
                            subtitle: `Meter ${bill.meterSerial} • ${bill.billingPeriod}`,
                          })
                        }
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded bg-[#0F5C6E] hover:bg-[#0A4351] text-white text-xs font-semibold"
                      >
                        <CreditCard className="w-3.5 h-3.5" /> Pay Now
                      </button>
                    ) : (
                      <button
                        onClick={() =>
                          onOpenReceipt({
                            receiptNo: `RCPT-${bill.id.slice(-4)}`,
                            referenceId: bill.id,
                            description: `Water Utility Bill (${bill.billingPeriod})`,
                            amount: calc.total,
                            method: bill.paymentMethod || 'Instant Digital Pay',
                            txRef: bill.transactionRef || 'TXN-VERIFIED',
                            paidAt: bill.paidAt,
                          })
                        }
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded border border-[#DCD9D0] bg-white hover:bg-[#F6F5F1] text-xs font-semibold"
                      >
                        <Printer className="w-3.5 h-3.5" /> Official Receipt
                      </button>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>

        <aside className="lg:col-span-4 bg-white border border-[#DCD9D0] rounded-md p-5 space-y-4">
          <div className="border-b border-[#E6E4DC] pb-3">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[#0F5C6E]">
              Consumer Self-Read
            </span>
            <h3 className="text-sm font-bold text-[#1C242B] mt-0.5">Submit Meter Reading</h3>
          </div>
          {activeMeter ? (
            <form onSubmit={handleSelfRead} className="space-y-3.5">
              <div className="p-3 rounded bg-[#F6F5F1] border border-[#E6E4DC] text-xs space-y-1">
                <div className="flex justify-between">
                  <span className="text-[#5A6570]">Meter Serial</span>
                  <span className="font-mono font-semibold">{activeMeter.id}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#5A6570]">Last Recorded</span>
                  <span className="font-mono font-semibold">
                    {Number(activeMeter.lastReading).toFixed(1)} {config.volumeUnit}
                  </span>
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#1C242B] mb-1">
                  New Reading ({config.volumeUnit}) *
                </label>
                <input
                  type="number"
                  step="0.1"
                  value={newReading}
                  onChange={(e) => setNewReading(e.target.value)}
                  placeholder={`> ${Number(activeMeter.lastReading).toFixed(1)}`}
                  className="w-full px-3 py-2 rounded border border-[#DCD9D0] font-mono text-sm"
                />
                {readError && <p className="text-[11px] text-[#991B1B] mt-1">{readError}</p>}
              </div>
              <button
                type="submit"
                disabled={busy}
                className="w-full py-2 rounded bg-[#0F5C6E] hover:bg-[#0A4351] text-white text-xs font-semibold flex items-center justify-center gap-2"
              >
                {busy && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                Log Reading & Generate Bill
              </button>
            </form>
          ) : (
            <p className="text-xs text-[#5A6570]">No active meter registered.</p>
          )}
        </aside>
      </div>
    </div>
  );
}

// ============================================================================
// CITIZEN PORTAL: GRIEVANCES & LEAK REPORTING
// ============================================================================

function CitizenGrievances({ config, grievances, onCreateGrievance }) {
  const [form, setForm] = useState({
    issueType: ISSUE_TYPES[0],
    priority: 'Normal',
    district: config.districts?.[0] || '',
    landmark: '',
    description: '',
  });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (config.districts?.length && !config.districts.includes(form.district)) {
      setForm((prev) => ({ ...prev, district: config.districts[0] }));
    }
  }, [config.districts, form.district]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.landmark.trim() || !form.description.trim()) {
      setError('Landmark and issue description are required.');
      return;
    }
    setError('');
    setSubmitting(true);
    try {
      await onCreateGrievance(form);
      setForm((prev) => ({
        ...prev,
        landmark: '',
        description: '',
      }));
    } catch (err) {
      setError(err?.message || 'Failed to submit service ticket.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="pb-4 border-b border-[#DCD9D0]">
        <p className="text-[11px] font-semibold uppercase tracking-wider text-[#0F5C6E]">
          Rapid Response & Public Service Desk
        </p>
        <h1 className="text-2xl font-bold tracking-[-0.025em] text-[#1C242B] mt-0.5">
          Grievances & Pipe Leak Reporting
        </h1>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-5 bg-white border border-[#DCD9D0] rounded-md p-5 space-y-4"
        >
          <h2 className="text-sm font-bold text-[#1C242B] border-b border-[#E6E4DC] pb-2.5">
            Log New Service Ticket
          </h2>
          {error && (
            <div className="p-2.5 rounded bg-[#FDECEC] border border-[#F4C2C2] text-xs text-[#991B1B]">
              {error}
            </div>
          )}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1">Issue Category</label>
              <select
                value={form.issueType}
                onChange={(e) => setForm({ ...form, issueType: e.target.value })}
                className="w-full px-3 py-2 rounded border border-[#DCD9D0] text-xs bg-white"
              >
                {ISSUE_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Priority Level</label>
              <select
                value={form.priority}
                onChange={(e) => setForm({ ...form, priority: e.target.value })}
                className="w-full px-3 py-2 rounded border border-[#DCD9D0] text-xs bg-white"
              >
                {PRIORITIES.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1">Service District / Zone</label>
            <select
              value={form.district}
              onChange={(e) => setForm({ ...form, district: e.target.value })}
              className="w-full px-3 py-2 rounded border border-[#DCD9D0] text-xs bg-white"
            >
              {config.districts.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1">Street / Nearest Landmark *</label>
            <input
              type="text"
              value={form.landmark}
              onChange={(e) => setForm({ ...form, landmark: e.target.value })}
              placeholder="e.g., Corner of 4th Ave & Elm St"
              className="w-full px-3 py-2 rounded border border-[#DCD9D0] text-xs"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1">Detailed Description *</label>
            <textarea
              rows={3}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="Describe the leak severity, pressure drop, or billing issue..."
              className="w-full px-3 py-2 rounded border border-[#DCD9D0] text-xs"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-2.5 rounded bg-[#0F5C6E] hover:bg-[#0A4351] text-white text-xs font-semibold flex items-center justify-center gap-2"
          >
            {submitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
            Submit Ticket to Dispatch
          </button>
        </form>

        <div className="lg:col-span-7 space-y-3">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-[#5A6570]">
            Active & Historical Tickets ({grievances.length})
          </h2>
          {grievances.length === 0 && (
            <div className="bg-white border border-[#DCD9D0] rounded-md p-8 text-center text-xs text-[#5A6570]">
              No service tickets logged yet.
            </div>
          )}
          {grievances.map((g) => (
            <div key={g.id} className="bg-white border border-[#DCD9D0] rounded-md p-4 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs font-bold text-[#1C242B]">{g.id}</span>
                  <StatusBadge status={g.status} />
                  <StatusBadge status={g.priority} />
                </div>
                <span className="font-mono text-[11px] text-[#5A6570]">SLA: {g.slaTarget}</span>
              </div>
              <div>
                <p className="text-xs font-bold text-[#1C242B]">
                  {g.issueType} — {g.landmark}
                </p>
                <p className="text-xs text-[#5A6570] mt-0.5">{g.description}</p>
              </div>
              <div className="pt-2 border-t border-[#E6E4DC] flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#5A6570]">
                <span>{g.district}</span>
                <span>
                  {g.assignedCrew ? `Assigned: ${g.assignedCrew}` : 'Awaiting crew dispatch'}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// OFFICER DESK: OPERATIONS DASHBOARD
// ============================================================================

function OfficerOperations({ config, applications, grievances, bills, onSelectApp }) {
  const [search, setSearch] = useState('');
  const [stageFilter, setStageFilter] = useState('All');

  const filteredApps = applications.filter((a) => {
    const matchStage = stageFilter === 'All' || a.status === stageFilter;
    const q = search.trim().toLowerCase();
    const matchQuery =
      !q ||
      (a.id || '').toLowerCase().includes(q) ||
      (a.applicantName || '').toLowerCase().includes(q) ||
      (a.district || '').toLowerCase().includes(q);
    return matchStage && matchQuery;
  });

  const pendingReview = applications.filter(
    (a) => a.status === 'Submitted' || a.status === 'Document Verified'
  ).length;
  const readyToInstall = applications.filter((a) => a.status === 'Fee Paid').length;
  const openTickets = grievances.filter((g) => g.status !== 'Resolved').length;
  const collectedRevenue = bills
    .filter((b) => b.status === 'Paid')
    .reduce((sum, b) => sum + calculateSlabBill(b.usageVol, b.category, config).total, 0);

  return (
    <div className="space-y-6">
      <div className="pb-4 border-b border-[#DCD9D0]">
        <p className="text-[11px] font-semibold uppercase tracking-wider text-[#0F5C6E]">
          {config.agencyName} • {config.departmentCode}
        </p>
        <h1 className="text-2xl font-bold tracking-[-0.025em] text-[#1C242B] mt-0.5">
          Municipal Operations & Connection Queue
        </h1>
      </div>

      {/* KPI Ledger */}
      <div className="bg-white border border-[#DCD9D0] rounded-md grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 divide-x divide-[#E6E4DC]">
        <div className="p-4">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-[#5A6570]">
            Pending Scrutiny / GIS
          </span>
          <p className="font-mono text-2xl font-bold text-[#92400E] mt-1">{pendingReview}</p>
        </div>
        <div className="p-4">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-[#5A6570]">
            Ready for Meter Install
          </span>
          <p className="font-mono text-2xl font-bold text-[#0F5C6E] mt-1">{readyToInstall}</p>
        </div>
        <div className="p-4">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-[#5A6570]">
            Active Leak / Service Tickets
          </span>
          <p className="font-mono text-2xl font-bold text-[#991B1B] mt-1">{openTickets}</p>
        </div>
        <div className="p-4">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-[#5A6570]">
            Settled Bill Revenue
          </span>
          <p className="font-mono text-2xl font-bold text-[#166534] mt-1">
            {formatMoney(collectedRevenue, config.currency)}
          </p>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="w-4 h-4 text-[#5A6570] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by Application ID, Name, or District..."
            className="w-full pl-9 pr-3 py-2 rounded border border-[#DCD9D0] bg-white text-xs"
          />
        </div>
        <div className="flex items-center gap-1.5 flex-wrap">
          {['All', ...STAGES].map((st) => (
            <button
              key={st}
              onClick={() => setStageFilter(st)}
              className={`px-2.5 py-1.5 rounded text-[11px] font-semibold ${
                stageFilter === st
                  ? 'bg-[#1C242B] text-white'
                  : 'bg-white border border-[#DCD9D0] text-[#5A6570]'
              }`}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      {/* Applications Table */}
      <div className="bg-white border border-[#DCD9D0] rounded-md overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#F6F5F1] border-b border-[#DCD9D0] text-[11px] font-semibold uppercase tracking-wider text-[#5A6570]">
                <th className="px-4 py-3">Application ID</th>
                <th className="px-4 py-3">Applicant & District</th>
                <th className="px-4 py-3">Spec</th>
                <th className="px-4 py-3">Assessed Fee</th>
                <th className="px-4 py-3">Stage</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E6E4DC] text-xs">
              {filteredApps.map((app) => (
                <tr key={app.id} className="hover:bg-[#F6F5F1]/60">
                  <td className="px-4 py-3 font-mono font-semibold text-[#1C242B]">{app.id}</td>
                  <td className="px-4 py-3">
                    <p className="font-semibold text-[#1C242B]">{app.applicantName}</p>
                    <p className="text-[11px] text-[#5A6570]">{app.district}</p>
                  </td>
                  <td className="px-4 py-3 font-mono text-[#5A6570]">
                    {app.category} • {app.pipeDiameter}
                  </td>
                  <td className="px-4 py-3 font-mono font-semibold">
                    {formatMoney(app.connectionFee, config.currency)}
                  </td>
                  <td className="px-4 py-3">
                    <StatusBadge status={app.status} />
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      onClick={() => onSelectApp(app.id)}
                      className="px-3 py-1.5 rounded bg-[#0F5C6E] hover:bg-[#0A4351] text-white text-[11px] font-semibold"
                    >
                      Inspect / Process
                    </button>
                  </td>
                </tr>
              ))}
              {filteredApps.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-[#5A6570]">
                    No applications match the selected filter.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// OFFICER DESK: PAYMENTS & SETTLEMENT VERIFICATION QUEUE
// ============================================================================

function OfficerPaymentsSettlement({ config, transactions, onSettle }) {
  const [filter, setFilter] = useState('All');
  const [rejectReasons, setRejectReasons] = useState({});
  const [busyId, setBusyId] = useState(null);

  const [settleError, setSettleError] = useState('');

  const pendingList = transactions.filter((t) => t.status === 'Pending Verification');
  const settledList = transactions.filter((t) => t.status === 'Verified · Settled');
  const settledVolume = settledList.reduce((sum, t) => sum + Number(t.amount || 0), 0);

  const filtered = transactions.filter((t) => filter === 'All' || t.status === filter);

  const runSettle = async (tx, approve) => {
    setSettleError('');
    setBusyId(tx.id);
    try {
      await onSettle(tx, approve, rejectReasons[tx.id] || '');
    } catch (err) {
      setSettleError(err?.message || 'Failed to update transaction settlement status.');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 pb-4 border-b border-[#DCD9D0]">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[#0F5C6E]">
            Treasury & Gateway Reconciliation
          </p>
          <h1 className="text-2xl font-bold tracking-[-0.025em] text-[#1C242B] mt-0.5">
            Payments & Settlement Queue
          </h1>
        </div>
        <div className="flex items-center gap-1.5 flex-wrap">
          {['All', 'Pending Verification', 'Verified · Settled', 'Rejected'].map((tab) => (
            <button
              key={tab}
              onClick={() => setFilter(tab)}
              className={`px-3 py-1.5 rounded text-xs font-semibold ${
                filter === tab
                  ? 'bg-[#1C242B] text-white'
                  : 'bg-white border border-[#DCD9D0] text-[#5A6570]'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      {/* KPI Strip */}
      <div className="bg-white border border-[#DCD9D0] rounded-md grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-[#E6E4DC]">
        <div className="p-4">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-[#5A6570]">
            Pending UTR / Wire Verification
          </span>
          <p className="font-mono text-2xl font-bold text-[#92400E] mt-1">{pendingList.length}</p>
        </div>
        <div className="p-4">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-[#5A6570]">
            Verified Transactions
          </span>
          <p className="font-mono text-2xl font-bold text-[#166534] mt-1">{settledList.length}</p>
        </div>
        <div className="p-4">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-[#5A6570]">
            Settled Volume
          </span>
          <p className="font-mono text-2xl font-bold text-[#0F5C6E] mt-1">
            {formatMoney(settledVolume, config.currency)}
          </p>
        </div>
      </div>

      {/* Transactions Ledger */}
      {settleError && (
        <div className="p-3 rounded bg-[#FDECEC] border border-[#F4C2C2] text-xs text-[#991B1B]">
          {settleError}
        </div>
      )}
      <div className="space-y-3">
        {filtered.length === 0 ? (
          <div className="bg-white border border-[#DCD9D0] rounded-md p-10 text-center text-xs text-[#5A6570]">
            No payment transactions found for this filter.
          </div>
        ) : (
          filtered.map((tx) => (
            <div key={tx.id} className="bg-white border border-[#DCD9D0] rounded-md p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-mono text-xs font-bold text-[#1C242B]">{tx.id}</span>
                  <span
                    className={`inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold border ${
                      tx.status === 'Verified · Settled'
                        ? 'bg-[#E8F5EC] text-[#166534] border-[#BBE2C8]'
                        : tx.status === 'Pending Verification'
                        ? 'bg-[#FEF3C7] text-[#92400E] border-[#F0D58C]'
                        : 'bg-[#FDECEC] text-[#991B1B] border-[#F4C2C2]'
                    }`}
                  >
                    {tx.status}
                  </span>
                  <span className="font-mono text-[11px] text-[#0F5C6E] bg-[#EBF4F6] px-2 py-0.5 rounded">
                    {tx.method}
                  </span>
                </div>
                <span className="font-mono text-sm font-bold text-[#1C242B]">
                  {formatMoney(tx.amount, tx.currency || config.currency)}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-4 gap-2 text-xs bg-[#F6F5F1] p-3 rounded border border-[#E6E4DC]">
                <div>
                  <span className="text-[#5A6570] block">Reference Target</span>
                  <span className="font-mono font-semibold">
                    {tx.targetId} ({tx.type === 'fee' ? 'Connection Fee' : 'Water Bill'})
                  </span>
                </div>
                <div>
                  <span className="text-[#5A6570] block">Gateway / UTR Ref</span>
                  <span className="font-mono font-semibold text-[#0F5C6E] break-all">
                    {tx.transactionRef}
                  </span>
                </div>
                <div>
                  <span className="text-[#5A6570] block">Payer</span>
                  <span className="truncate block">{tx.payerEmail}</span>
                </div>
                <div>
                  <span className="text-[#5A6570] block">Timestamp</span>
                  <span className="font-mono">{tx.paidAt}</span>
                </div>
              </div>

              {tx.status === 'Pending Verification' && (
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2 pt-2 border-t border-[#E6E4DC]">
                  <input
                    type="text"
                    value={rejectReasons[tx.id] || ''}
                    onChange={(e) => setRejectReasons({ ...rejectReasons, [tx.id]: e.target.value })}
                    placeholder="Optional rejection reason (if UTR does not match bank statement)..."
                    className="flex-1 px-3 py-1.5 rounded border border-[#DCD9D0] text-xs"
                  />
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      disabled={busyId === tx.id}
                      onClick={() => runSettle(tx, false)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded border border-[#F4C2C2] bg-[#FDECEC] text-[#991B1B] text-xs font-semibold"
                    >
                      <XCircle className="w-3.5 h-3.5" /> Reject
                    </button>
                    <button
                      disabled={busyId === tx.id}
                      onClick={() => runSettle(tx, true)}
                      className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded bg-[#166534] hover:bg-[#14532D] text-white text-xs font-semibold"
                    >
                      {busyId === tx.id ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Check className="w-3.5 h-3.5" />
                      )}
                      Approve & Settle
                    </button>
                  </div>
                </div>
              )}

              {tx.status === 'Rejected' && tx.rejectionReason && (
                <p className="text-xs text-[#991B1B]">Rejection Note: {tx.rejectionReason}</p>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}

function AuthoritySetup({ config, onSave, onSeedDatabase }) {
  const [draft, setDraft] = useState(config);
  const [payDraft, setPayDraft] = useState(getPaymentConfig(config));
  const [districtsText, setDistrictsText] = useState((config.districts || []).join('\n'));
  const [saving, setSaving] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [backendModalOpen, setBackendModalOpen] = useState(false);
  const [setupError, setSetupError] = useState('');

  useEffect(() => {
    setDraft(config);
    setPayDraft(getPaymentConfig(config));
    setDistrictsText((config.districts || []).join('\n'));
  }, [config]);

  const applyPreset = (key) => {
    const p = AGENCY_PRESETS[key];
    setDraft(p);
    setDistrictsText(p.districts.join('\n'));
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSetupError('');
    setSaving(true);
    try {
      const cleanedDistricts = districtsText
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean);
      await onSave({
        ...draft,
        districts: cleanedDistricts.length ? cleanedDistricts : config.districts,
        paymentConfig: payDraft,
      });
    } catch (err) {
      setSetupError(err?.message || 'Failed to save authority configuration.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 pb-4 border-b border-[#DCD9D0]">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[#0F5C6E]">
            White-Label Platform Configuration
          </p>
          <h1 className="text-2xl font-bold tracking-[-0.025em] text-[#1C242B] mt-0.5">
            Authority Setup & Database Seeding
          </h1>
        </div>
        <button
          type="button"
          disabled={seeding}
          onClick={async () => {
            setSetupError('');
            setSeeding(true);
            try {
              await onSeedDatabase();
            } catch (err) {
              setSetupError(err?.message || 'Failed to seed sample data.');
            } finally {
              setSeeding(false);
            }
          }}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded border border-[#DCD9D0] bg-white hover:bg-[#ECEAE4] text-xs font-semibold"
        >
          {seeding ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Database className="w-3.5 h-3.5 text-[#0F5C6E]" />}
          Seed Sample Data
        </button>
      </div>

      {setupError && (
        <div className="p-3 rounded bg-[#FDECEC] border border-[#F4C2C2] text-xs text-[#991B1B]">
          {setupError}
        </div>
      )}

      {/* One-Click Presets */}
      <div className="space-y-2">
        <p className="text-xs font-semibold uppercase tracking-wider text-[#5A6570]">
          One-Click Public Body Presets
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {Object.entries(AGENCY_PRESETS).map(([key, p]) => (
            <button
              key={key}
              type="button"
              onClick={() => applyPreset(key)}
              className="p-3.5 rounded border border-[#DCD9D0] bg-white hover:border-[#0F5C6E] text-left transition-colors"
            >
              <p className="text-xs font-bold text-[#1C242B]">{p.agencyName}</p>
              <p className="font-mono text-[11px] text-[#0F5C6E] mt-1">
                {p.currency} • {p.volumeUnit} • {p.departmentCode}
              </p>
            </button>
          ))}
        </div>
      </div>

      <form onSubmit={handleSave} className="bg-white border border-[#DCD9D0] rounded-md p-6 space-y-5">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold mb-1">Agency / Authority Name</label>
            <input
              type="text"
              value={draft.agencyName}
              onChange={(e) => setDraft({ ...draft, agencyName: e.target.value })}
              className="w-full px-3 py-2 rounded border border-[#DCD9D0] text-xs"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Department Code</label>
            <input
              type="text"
              value={draft.departmentCode}
              onChange={(e) => setDraft({ ...draft, departmentCode: e.target.value })}
              className="w-full px-3 py-2 rounded border border-[#DCD9D0] font-mono text-xs"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Jurisdiction</label>
            <input
              type="text"
              value={draft.jurisdiction}
              onChange={(e) => setDraft({ ...draft, jurisdiction: e.target.value })}
              className="w-full px-3 py-2 rounded border border-[#DCD9D0] text-xs"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold mb-1">Currency</label>
            <select
              value={draft.currency}
              onChange={(e) => setDraft({ ...draft, currency: e.target.value })}
              className="w-full px-3 py-2 rounded border border-[#DCD9D0] text-xs bg-white"
            >
              {Object.entries(CURRENCIES).map(([code, c]) => (
                <option key={code} value={code}>{c.label}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Volume Unit</label>
            <select
              value={draft.volumeUnit}
              onChange={(e) => setDraft({ ...draft, volumeUnit: e.target.value })}
              className="w-full px-3 py-2 rounded border border-[#DCD9D0] text-xs bg-white"
            >
              {VOLUME_UNITS.map((u) => (
                <option key={u} value={u}>{u}</option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold mb-1">Service Districts / Zones (one per line)</label>
          <textarea
            rows={4}
            value={districtsText}
            onChange={(e) => setDistrictsText(e.target.value)}
            className="w-full px-3 py-2 rounded border border-[#DCD9D0] font-mono text-xs"
          />
        </div>

        {/* ================================================================
            REAL PAYMENT GATEWAYS CONFIGURATION
        ================================================================ */}
        <div className="pt-5 border-t border-[#DCD9D0] space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#0F5C6E]">
                Merchant Credentials & Settlement
              </p>
              <h2 className="text-base font-bold text-[#1C242B]">Payment Gateways Configuration</h2>
            </div>
            <div className="flex items-center gap-2">
              <div className="inline-flex bg-[#ECEAE4] p-0.5 rounded border border-[#DCD9D0]">
                {['sandbox', 'live'].map((m) => (
                  <button
                    type="button"
                    key={m}
                    onClick={() => setPayDraft({ ...payDraft, mode: m })}
                    className={`px-2.5 py-1 rounded text-[11px] font-semibold capitalize ${
                      payDraft.mode === m
                        ? m === 'live'
                          ? 'bg-[#166534] text-white'
                          : 'bg-white text-[#1C242B]'
                        : 'text-[#5A6570]'
                    }`}
                  >
                    {m === 'live' ? 'Live / Production' : 'Test / Sandbox'}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() => setBackendModalOpen(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded border border-[#DCD9D0] bg-[#F6F5F1] hover:bg-[#ECEAE4] text-xs font-semibold text-[#1C242B]"
              >
                <Terminal className="w-3.5 h-3.5 text-[#0F5C6E]" />
                Backend Setup Guide
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {/* Razorpay */}
            <div className="p-4 rounded border border-[#DCD9D0] bg-[#F6F5F1] space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-[#1C242B]">Razorpay Checkout</span>
                <label className="inline-flex items-center gap-1.5 text-xs cursor-pointer">
                  <input
                    type="checkbox"
                    checked={payDraft.razorpay.enabled}
                    onChange={(e) =>
                      setPayDraft({
                        ...payDraft,
                        razorpay: { ...payDraft.razorpay, enabled: e.target.checked },
                      })
                    }
                  />
                  Enabled
                </label>
              </div>
              <div className="space-y-2">
                <input
                  type="text"
                  value={payDraft.razorpay.keyId}
                  onChange={(e) =>
                    setPayDraft({
                      ...payDraft,
                      razorpay: { ...payDraft.razorpay, keyId: e.target.value },
                    })
                  }
                  placeholder="Razorpay Key ID (e.g., rzp_test_... or rzp_live_...)"
                  className="w-full px-3 py-1.5 rounded border border-[#DCD9D0] bg-white font-mono text-xs"
                />
                <input
                  type="text"
                  value={payDraft.razorpay.createOrderUrl}
                  onChange={(e) =>
                    setPayDraft({
                      ...payDraft,
                      razorpay: { ...payDraft.razorpay, createOrderUrl: e.target.value },
                    })
                  }
                  placeholder="Optional Backend Order API URL (/api/razorpay/create-order)"
                  className="w-full px-3 py-1.5 rounded border border-[#DCD9D0] bg-white font-mono text-xs"
                />
                <input
                  type="text"
                  value={payDraft.razorpay.verifyUrl}
                  onChange={(e) =>
                    setPayDraft({
                      ...payDraft,
                      razorpay: { ...payDraft.razorpay, verifyUrl: e.target.value },
                    })
                  }
                  placeholder="Optional Verification API URL (/api/razorpay/verify)"
                  className="w-full px-3 py-1.5 rounded border border-[#DCD9D0] bg-white font-mono text-xs"
                />
              </div>
            </div>

            {/* Stripe */}
            <div className="p-4 rounded border border-[#DCD9D0] bg-[#F6F5F1] space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-[#1C242B]">Stripe Checkout</span>
                <label className="inline-flex items-center gap-1.5 text-xs cursor-pointer">
                  <input
                    type="checkbox"
                    checked={payDraft.stripe.enabled}
                    onChange={(e) =>
                      setPayDraft({
                        ...payDraft,
                        stripe: { ...payDraft.stripe, enabled: e.target.checked },
                      })
                    }
                  />
                  Enabled
                </label>
              </div>
              <div className="space-y-2">
                <input
                  type="text"
                  value={payDraft.stripe.publishableKey}
                  onChange={(e) =>
                    setPayDraft({
                      ...payDraft,
                      stripe: { ...payDraft.stripe, publishableKey: e.target.value },
                    })
                  }
                  placeholder="Stripe Publishable Key (pk_test_... or pk_live_...)"
                  className="w-full px-3 py-1.5 rounded border border-[#DCD9D0] bg-white font-mono text-xs"
                />
                <input
                  type="text"
                  value={payDraft.stripe.checkoutSessionUrl}
                  onChange={(e) =>
                    setPayDraft({
                      ...payDraft,
                      stripe: { ...payDraft.stripe, checkoutSessionUrl: e.target.value },
                    })
                  }
                  placeholder="Backend Checkout Session URL (/api/stripe/create-checkout-session)"
                  className="w-full px-3 py-1.5 rounded border border-[#DCD9D0] bg-white font-mono text-xs"
                />
                <input
                  type="text"
                  value={payDraft.stripe.paymentLinkUrl}
                  onChange={(e) =>
                    setPayDraft({
                      ...payDraft,
                      stripe: { ...payDraft.stripe, paymentLinkUrl: e.target.value },
                    })
                  }
                  placeholder="Or Direct Stripe Payment Link URL (https://buy.stripe.com/...)"
                  className="w-full px-3 py-1.5 rounded border border-[#DCD9D0] bg-white font-mono text-xs"
                />
              </div>
            </div>

            {/* Direct UPI / NPCI QR */}
            <div className="p-4 rounded border border-[#DCD9D0] bg-[#F6F5F1] space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-[#1C242B]">Direct UPI / Instant Bank QR (NPCI)</span>
                <label className="inline-flex items-center gap-1.5 text-xs cursor-pointer">
                  <input
                    type="checkbox"
                    checked={payDraft.upi.enabled}
                    onChange={(e) =>
                      setPayDraft({
                        ...payDraft,
                        upi: { ...payDraft.upi, enabled: e.target.checked },
                      })
                    }
                  />
                  Enabled
                </label>
              </div>
              <div className="space-y-2">
                <input
                  type="text"
                  value={payDraft.upi.vpa}
                  onChange={(e) =>
                    setPayDraft({ ...payDraft, upi: { ...payDraft.upi, vpa: e.target.value } })
                  }
                  placeholder="Authority UPI VPA (e.g., waterauthority@sbi)"
                  className="w-full px-3 py-1.5 rounded border border-[#DCD9D0] bg-white font-mono text-xs"
                />
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    value={payDraft.upi.payeeName}
                    onChange={(e) =>
                      setPayDraft({
                        ...payDraft,
                        upi: { ...payDraft.upi, payeeName: e.target.value },
                      })
                    }
                    placeholder="Payee Name"
                    className="w-full px-3 py-1.5 rounded border border-[#DCD9D0] bg-white text-xs"
                  />
                  <input
                    type="text"
                    value={payDraft.upi.merchantCode}
                    onChange={(e) =>
                      setPayDraft({
                        ...payDraft,
                        upi: { ...payDraft.upi, merchantCode: e.target.value },
                      })
                    }
                    placeholder="Merchant Code (e.g., 4900)"
                    className="w-full px-3 py-1.5 rounded border border-[#DCD9D0] bg-white font-mono text-xs"
                  />
                </div>
              </div>
            </div>

            {/* Official Bank Transfer */}
            <div className="p-4 rounded border border-[#DCD9D0] bg-[#F6F5F1] space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-[#1C242B]">Official Bank Wire / NEFT / ACH / SEPA</span>
                <label className="inline-flex items-center gap-1.5 text-xs cursor-pointer">
                  <input
                    type="checkbox"
                    checked={payDraft.bankTransfer.enabled}
                    onChange={(e) =>
                      setPayDraft({
                        ...payDraft,
                        bankTransfer: { ...payDraft.bankTransfer, enabled: e.target.checked },
                      })
                    }
                  />
                  Enabled
                </label>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  value={payDraft.bankTransfer.accountHolder}
                  onChange={(e) =>
                    setPayDraft({
                      ...payDraft,
                      bankTransfer: { ...payDraft.bankTransfer, accountHolder: e.target.value },
                    })
                  }
                  placeholder="Account Holder Name"
                  className="w-full px-3 py-1.5 rounded border border-[#DCD9D0] bg-white text-xs"
                />
                <input
                  type="text"
                  value={payDraft.bankTransfer.bankName}
                  onChange={(e) =>
                    setPayDraft({
                      ...payDraft,
                      bankTransfer: { ...payDraft.bankTransfer, bankName: e.target.value },
                    })
                  }
                  placeholder="Bank Name"
                  className="w-full px-3 py-1.5 rounded border border-[#DCD9D0] bg-white text-xs"
                />
                <input
                  type="text"
                  value={payDraft.bankTransfer.accountNumber}
                  onChange={(e) =>
                    setPayDraft({
                      ...payDraft,
                      bankTransfer: { ...payDraft.bankTransfer, accountNumber: e.target.value },
                    })
                  }
                  placeholder="Account Number / IBAN"
                  className="w-full px-3 py-1.5 rounded border border-[#DCD9D0] bg-white font-mono text-xs"
                />
                <input
                  type="text"
                  value={payDraft.bankTransfer.routingCode}
                  onChange={(e) =>
                    setPayDraft({
                      ...payDraft,
                      bankTransfer: { ...payDraft.bankTransfer, routingCode: e.target.value },
                    })
                  }
                  placeholder="IFSC / Routing / SWIFT"
                  className="w-full px-3 py-1.5 rounded border border-[#DCD9D0] bg-white font-mono text-xs"
                />
              </div>
            </div>
          </div>
        </div>

        <div className="pt-3 border-t border-[#E6E4DC] flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 px-5 py-2 rounded bg-[#0F5C6E] hover:bg-[#0A4351] text-white text-xs font-semibold"
          >
            {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
            Save Authority & Gateway Configuration
          </button>
        </div>
      </form>

      {backendModalOpen && <BackendSetupModal onClose={() => setBackendModalOpen(false)} />}
    </div>
  );
}

// ============================================================================
// BACKEND SETUP REFERENCE MODAL (Node.js / Firebase Cloud Functions)
// ============================================================================

function BackendSetupModal({ onClose }) {
  const [copied, setCopied] = useState(false);

  const backendCode = `// Firebase Cloud Functions / Node.js Express Backend for Real Payments
// Install: npm install razorpay stripe crypto
const Razorpay = require('razorpay');
const Stripe = require('stripe');
const crypto = require('crypto');

const razorpay = new Razorpay({
  key_id: process.env.RAZORPAY_KEY_ID,
  key_secret: process.env.RAZORPAY_KEY_SECRET,
});
const stripe = Stripe(process.env.STRIPE_SECRET_KEY);

// 1. POST /api/razorpay/create-order
exports.createRazorpayOrder = async (req, res) => {
  const { amount, currency, receipt } = req.body;
  const order = await razorpay.orders.create({
    amount: Math.round(amount * 100), // subunits (paise/cents)
    currency: currency || 'INR',
    receipt,
  });
  res.json({ order_id: order.id, amount: order.amount, currency: order.currency });
};

// 2. POST /api/razorpay/verify (HMAC-SHA256 Signature Verification)
exports.verifyRazorpayPayment = (req, res) => {
  const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body;
  const expected = crypto
    .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
    .update(razorpay_order_id + '|' + razorpay_payment_id)
    .digest('hex');
  if (expected === razorpay_signature) {
    return res.json({ verified: true, paymentId: razorpay_payment_id });
  }
  return res.status(400).json({ verified: false, error: 'Invalid signature' });
};

// 3. POST /api/stripe/create-checkout-session
exports.createStripeSession = async (req, res) => {
  const { amount, currency, targetId, type, title, origin } = req.body;
  const session = await stripe.checkout.sessions.create({
    payment_method_types: ['card'],
    mode: 'payment',
    client_reference_id: targetId,
    line_items: [{
      price_data: {
        currency: (currency || 'usd').toLowerCase(),
        product_data: { name: title },
        unit_amount: Math.round(amount * 100),
      },
      quantity: 1,
    }],
    success_url: \`\${origin.replace(/\\/$/, '')}/?payment_status=success&session_id={CHECKOUT_SESSION_ID}&ref=\${targetId}&type=\${type}&amount=\${amount}\`,
    cancel_url: \`\${origin.replace(/\\/$/, '')}/?payment_status=cancelled\`,
  });
  res.json({ sessionId: session.id, url: session.url });
};`;

  const handleCopy = () => {
    navigator.clipboard?.writeText(backendCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#1C242B]/45">
      <div className="bg-white border border-[#DCD9D0] rounded-md max-w-2xl w-full overflow-hidden shadow-xl flex flex-col max-h-[85vh]">
        <div className="px-5 py-3.5 bg-[#F6F5F1] border-b border-[#E6E4DC] flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Terminal className="w-4 h-4 text-[#0F5C6E]" />
            <h3 className="text-sm font-bold text-[#1C242B]">
              Server-Side Payment Verification Endpoints (Node.js / Cloud Functions)
            </h3>
          </div>
          <button onClick={onClose}>
            <X className="w-4 h-4 text-[#5A6570]" />
          </button>
        </div>
        <div className="p-5 overflow-y-auto space-y-3">
          <p className="text-xs text-[#5A6570]">
            Keep your <span className="font-mono">RAZORPAY_KEY_SECRET</span> and{' '}
            <span className="font-mono">STRIPE_SECRET_KEY</span> strictly on your server. Deploy
            these endpoints and paste their URLs into the Payment Gateways form.
          </p>
          <pre className="p-4 rounded bg-[#1C242B] text-[#E6E4DC] font-mono text-[11px] overflow-x-auto leading-relaxed">
            {backendCode}
          </pre>
        </div>
        <div className="px-5 py-3 border-t border-[#E6E4DC] bg-[#F6F5F1] flex justify-end gap-2">
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded border border-[#DCD9D0] bg-white text-xs font-semibold"
          >
            <Copy className="w-3.5 h-3.5" />
            {copied ? 'Copied!' : 'Copy Server Code'}
          </button>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 rounded bg-[#1C242B] text-white text-xs font-semibold"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// OFFICER DESK: GRIEVANCE CREW DISPATCH
// ============================================================================

function OfficerGrievanceDispatch({ grievances, onUpdateGrievance }) {
  const [selectedCrews, setSelectedCrews] = useState({});
  const [notes, setNotes] = useState({});
  const [dispatchError, setDispatchError] = useState('');

  const updateTicket = async (id, updates) => {
    setDispatchError('');
    try {
      await onUpdateGrievance(id, updates);
    } catch (err) {
      setDispatchError(err?.message || 'Failed to update grievance ticket.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="pb-4 border-b border-[#DCD9D0]">
        <p className="text-[11px] font-semibold uppercase tracking-wider text-[#0F5C6E]">
          Field Maintenance & SLA Control
        </p>
        <h1 className="text-2xl font-bold tracking-[-0.025em] text-[#1C242B] mt-0.5">
          Grievance & Leak Crew Dispatch
        </h1>
      </div>

      {dispatchError && (
        <div className="p-3 rounded bg-[#FDECEC] border border-[#F4C2C2] text-xs text-[#991B1B]">
          {dispatchError}
        </div>
      )}

      <div className="space-y-4">
        {grievances.length === 0 && (
          <div className="bg-white border border-[#DCD9D0] rounded-md p-8 text-center text-xs text-[#5A6570]">
            No grievance tickets logged yet.
          </div>
        )}
        {grievances.map((g) => (
          <div key={g.id} className="bg-white border border-[#DCD9D0] rounded-md p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="font-mono text-sm font-bold text-[#1C242B]">{g.id}</span>
                <StatusBadge status={g.status} />
                <StatusBadge status={g.priority} />
              </div>
              <span className="font-mono text-xs text-[#5A6570]">
                Reported: {g.reportedAt} • SLA {g.slaTarget}
              </span>
            </div>

            <div>
              <p className="text-sm font-bold text-[#1C242B]">
                {g.issueType} — {g.landmark} ({g.district})
              </p>
              <p className="text-xs text-[#5A6570] mt-1">{g.description}</p>
            </div>

            {g.status !== 'Resolved' ? (
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 pt-3 border-t border-[#E6E4DC]">
                <select
                  value={selectedCrews[g.id] || g.assignedCrew || FIELD_CREWS[0]}
                  onChange={(e) => setSelectedCrews({ ...selectedCrews, [g.id]: e.target.value })}
                  className="sm:col-span-4 px-3 py-2 rounded border border-[#DCD9D0] text-xs bg-white"
                >
                  {FIELD_CREWS.map((crew) => (
                    <option key={crew} value={crew}>
                      {crew}
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  value={notes[g.id] ?? g.resolutionNotes ?? ''}
                  onChange={(e) => setNotes({ ...notes, [g.id]: e.target.value })}
                  placeholder="Field crew instructions or resolution notes..."
                  className="sm:col-span-5 px-3 py-2 rounded border border-[#DCD9D0] text-xs"
                />
                <div className="sm:col-span-3 flex items-center gap-2">
                  <button
                    onClick={() =>
                      updateTicket(g.id, {
                        status: 'Dispatched',
                        assignedCrew: selectedCrews[g.id] || g.assignedCrew || FIELD_CREWS[0],
                        resolutionNotes: notes[g.id] ?? g.resolutionNotes ?? '',
                      })
                    }
                    className="flex-1 py-2 rounded bg-[#0F5C6E] hover:bg-[#0A4351] text-white text-xs font-semibold"
                  >
                    Dispatch
                  </button>
                  <button
                    onClick={() =>
                      updateTicket(g.id, {
                        status: 'Resolved',
                        assignedCrew: selectedCrews[g.id] || g.assignedCrew || FIELD_CREWS[0],
                        resolutionNotes:
                          notes[g.id] || g.resolutionNotes || 'Issue resolved and verified on site.',
                      })
                    }
                    className="flex-1 py-2 rounded bg-[#166534] hover:bg-[#14532D] text-white text-xs font-semibold"
                  >
                    Resolve
                  </button>
                </div>
              </div>
            ) : (
              <div className="p-3 rounded bg-[#E8F5EC] border border-[#BBE2C8] text-xs text-[#166534]">
                Resolved by {g.assignedCrew || 'Field Unit'}: {g.resolutionNotes}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

// ============================================================================
// OFFICER DESK: METER REGISTRY & AUDIT
// ============================================================================

function OfficerMeterRegistry({ config, meters, onOpenAuditModal }) {
  return (
    <div className="space-y-6">
      <div className="pb-4 border-b border-[#DCD9D0]">
        <p className="text-[11px] font-semibold uppercase tracking-wider text-[#0F5C6E]">
          Active Supply Assets
        </p>
        <h1 className="text-2xl font-bold tracking-[-0.025em] text-[#1C242B] mt-0.5">
          Meter Registry & Field Audits
        </h1>
      </div>

      <div className="bg-white border border-[#DCD9D0] rounded-md overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#F6F5F1] border-b border-[#DCD9D0] text-[11px] font-semibold uppercase tracking-wider text-[#5A6570]">
                <th className="px-4 py-3">Meter Serial</th>
                <th className="px-4 py-3">Consumer & Application</th>
                <th className="px-4 py-3">District</th>
                <th className="px-4 py-3">Category</th>
                <th className="px-4 py-3">Last Reading</th>
                <th className="px-4 py-3 text-right">Audit Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E6E4DC] text-xs">
              {meters.map((m) => (
                <tr key={m.id} className="hover:bg-[#F6F5F1]/60">
                  <td className="px-4 py-3 font-mono font-bold text-[#0F5C6E]">{m.id}</td>
                  <td className="px-4 py-3">
                    <p className="font-semibold text-[#1C242B]">{m.consumerName}</p>
                    <p className="font-mono text-[11px] text-[#5A6570]">{m.applicationId}</p>
                  </td>
                  <td className="px-4 py-3 text-[#5A6570]">{m.district}</td>
                  <td className="px-4 py-3">{m.category}</td>
                  <td className="px-4 py-3 font-mono font-semibold">
                    {Number(m.lastReading).toFixed(1)} {config.volumeUnit}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      onClick={() => onOpenAuditModal(m)}
                      className="px-3 py-1.5 rounded bg-[#0F5C6E] hover:bg-[#0A4351] text-white text-[11px] font-semibold"
                    >
                      Log Audit & Bill
                    </button>
                  </td>
                </tr>
              ))}
              {meters.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-[#5A6570]">
                    No active meters registered yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// OFFICER DESK: LIVE AUDIT LOG
// ============================================================================

function OfficerAuditLog({ auditLogs }) {
  return (
    <div className="space-y-6">
      <div className="pb-4 border-b border-[#DCD9D0]">
        <p className="text-[11px] font-semibold uppercase tracking-wider text-[#0F5C6E]">
          Immutable Cloud Trail
        </p>
        <h1 className="text-2xl font-bold tracking-[-0.025em] text-[#1C242B] mt-0.5">
          Live Audit Log
        </h1>
      </div>

      <div className="bg-white border border-[#DCD9D0] rounded-md divide-y divide-[#E6E4DC]">
        {auditLogs.map((log) => (
          <div key={log.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
            <div>
              <div className="flex items-center gap-2">
                <span className="font-mono font-bold text-[#0F5C6E]">{log.action}</span>
                <span className="font-mono text-[11px] px-1.5 py-0.5 rounded bg-[#ECEAE4] text-[#5A6570]">
                  {log.targetId}
                </span>
              </div>
              <p className="text-[#1C242B] mt-1">{log.details}</p>
            </div>
            <div className="text-right font-mono text-[11px] text-[#5A6570]">
              <p>{log.actorEmail}</p>
              <p className="uppercase">{log.actorRole}</p>
            </div>
          </div>
        ))}
        {auditLogs.length === 0 && (
          <div className="p-8 text-center text-xs text-[#5A6570]">No audit events recorded yet.</div>
        )}
      </div>
    </div>
  );
}

// ============================================================================
// OFFICER SLIDE-OVER INSPECTION & ACTIVATION DRAWER
// ============================================================================

function OfficerInspectionDrawer({
  config,
  app,
  onClose,
  onApproveDocs,
  onPassFeasibility,
  onActivateMeter,
  onSwitchToCitizen,
}) {
  const [docs, setDocs] = useState(app.documents || {});
  const [inspection, setInspection] = useState(
    app.inspection || {
      gpsLat: null,
      gpsLng: null,
      mapX: null,
      mapY: null,
      distanceMeters: '',
      pressureFeasible: true,
    }
  );
  const [fee, setFee] = useState(app.connectionFee || 0);
  const [remarks, setRemarks] = useState(app.officerRemarks || '');
  const [meterSerial, setMeterSerial] = useState(`MTR-CV-${Math.floor(1000 + Math.random() * 8999)}`);
  const [initialReading, setInitialReading] = useState('0.0');
  const [busy, setBusy] = useState(false);
  const [drawerError, setDrawerError] = useState('');

  useEffect(() => {
    setDocs(app.documents || {});
    setInspection(
      app.inspection || {
        gpsLat: null,
        gpsLng: null,
        mapX: null,
        mapY: null,
        distanceMeters: '',
        pressureFeasible: true,
      }
    );
    setFee(app.connectionFee || 0);
    setRemarks(app.officerRemarks || '');
    setMeterSerial(`MTR-CV-${Math.floor(1000 + Math.random() * 8999)}`);
    setInitialReading('0.0');
    setDrawerError('');
  }, [app]);

  const toggleDoc = (key) => {
    setDocs((prev) => ({
      ...prev,
      [key]: { ...prev[key], verified: !prev[key]?.verified },
    }));
  };

  const allDocsVerified = Object.values(docs).every((d) => d?.verified);

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-[#1C242B]/40">
      <div className="fixed inset-0" onClick={onClose} />
      <div className="relative z-10 w-full max-w-xl bg-white h-full border-l border-[#DCD9D0] flex flex-col shadow-2xl">
        <div className="px-5 py-4 bg-[#F6F5F1] border-b border-[#DCD9D0] flex items-center justify-between">
          <div>
            <div className="flex items-center gap-2">
              <span className="font-mono text-sm font-bold text-[#1C242B]">{app.id}</span>
              <StatusBadge status={app.status} />
            </div>
            <p className="text-xs text-[#5A6570] mt-0.5">
              {app.applicantName} • {app.district}
            </p>
          </div>
          <button onClick={onClose}>
            <X className="w-5 h-5 text-[#5A6570]" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-6">
          {drawerError && (
            <div className="p-3 rounded bg-[#FDECEC] border border-[#F4C2C2] text-xs text-[#991B1B]">
              {drawerError}
            </div>
          )}
          <MilestoneStepper currentStatus={app.status} />

          {/* Applicant Summary */}
          <div className="grid grid-cols-2 gap-3 p-3.5 rounded bg-[#F6F5F1] border border-[#E6E4DC] text-xs">
            <div>
              <span className="text-[#5A6570] block">Property Tax ID</span>
              <span className="font-mono font-semibold">{app.propertyTaxId}</span>
            </div>
            <div>
              <span className="text-[#5A6570] block">Specification</span>
              <span className="font-semibold">
                {app.category} • {app.pipeDiameter} • {app.floors}F
              </span>
            </div>
            <div className="col-span-2">
              <span className="text-[#5A6570] block">Premises Address</span>
              <span className="font-medium text-[#1C242B]">{app.address}</span>
            </div>
          </div>

          {/* Stage 1: Document Verification */}
          {app.status === 'Submitted' && (
            <div className="space-y-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#0F5C6E]">
                Step 1: Verify Statutory Documents
              </h3>
              <div className="divide-y divide-[#E6E4DC] border border-[#DCD9D0] rounded">
                {Object.entries(docs).map(([key, docObj]) => (
                  <label
                    key={key}
                    className="flex items-center justify-between p-3 text-xs cursor-pointer hover:bg-[#F6F5F1]"
                  >
                    <div>
                      <p className="font-semibold capitalize">{key.replace(/([A-Z])/g, ' $1')}</p>
                      <p className="font-mono text-[11px] text-[#5A6570]">{docObj.name}</p>
                    </div>
                    <input
                      type="checkbox"
                      checked={!!docObj.verified}
                      onChange={() => toggleDoc(key)}
                      className="rounded border-[#DCD9D0] text-[#0F5C6E]"
                    />
                  </label>
                ))}
              </div>
              <textarea
                rows={2}
                value={remarks}
                onChange={(e) => setRemarks(e.target.value)}
                placeholder="Scrutiny remarks..."
                className="w-full px-3 py-2 rounded border border-[#DCD9D0] text-xs"
              />
              <button
                disabled={!allDocsVerified || busy}
                onClick={async () => {
                  setDrawerError('');
                  setBusy(true);
                  try {
                    await onApproveDocs(app.id, docs, remarks);
                  } catch (err) {
                    setDrawerError(err?.message || 'Failed to approve documents.');
                  } finally {
                    setBusy(false);
                  }
                }}
                className="w-full py-2.5 rounded bg-[#0F5C6E] disabled:opacity-50 hover:bg-[#0A4351] text-white text-xs font-semibold"
              >
                {allDocsVerified
                  ? 'Approve Documents & Move to Field Inspection'
                  : 'Check all 3 documents to approve'}
              </button>
            </div>
          )}

          {/* Stage 2: GIS Field Inspection */}
          {app.status === 'Document Verified' && (
            <div className="space-y-4">
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#0F5C6E]">
                Step 2: GIS Field Inspection & Fee Assessment
              </h3>
              <DistrictPipelineMap
                mapX={inspection.mapX}
                mapY={inspection.mapY}
                gpsLat={inspection.gpsLat}
                gpsLng={inspection.gpsLng}
                onDropPin={(pin) => setInspection((prev) => ({ ...prev, ...pin }))}
              />
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">Distance to Main (m)</label>
                  <input
                    type="number"
                    value={inspection.distanceMeters}
                    onChange={(e) =>
                      setInspection({ ...inspection, distanceMeters: e.target.value })
                    }
                    className="w-full px-3 py-2 rounded border border-[#DCD9D0] font-mono text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    Assessed Fee ({config.currency})
                  </label>
                  <input
                    type="number"
                    value={fee}
                    onChange={(e) => setFee(e.target.value)}
                    className="w-full px-3 py-2 rounded border border-[#DCD9D0] font-mono text-xs"
                  />
                </div>
              </div>
              <label className="flex items-center gap-2 text-xs font-medium">
                <input
                  type="checkbox"
                  checked={!!inspection.pressureFeasible}
                  onChange={(e) =>
                    setInspection({ ...inspection, pressureFeasible: e.target.checked })
                  }
                />
                Static line pressure verified (&ge; 2.0 bar) & tapping feasible
              </label>
              <button
                disabled={!inspection.gpsLat || busy}
                onClick={async () => {
                  setDrawerError('');
                  setBusy(true);
                  try {
                    await onPassFeasibility(app.id, inspection, fee, remarks);
                  } catch (err) {
                    setDrawerError(err?.message || 'Failed to record field inspection.');
                  } finally {
                    setBusy(false);
                  }
                }}
                className="w-full py-2.5 rounded bg-[#0F5C6E] disabled:opacity-50 hover:bg-[#0A4351] text-white text-xs font-semibold"
              >
                {inspection.gpsLat
                  ? 'Pass Field Inspection & Issue Fee Notice'
                  : 'Click the District Map above to drop a GPS pin first'}
              </button>
            </div>
          )}

          {/* Stage 3: Waiting for Citizen Payment */}
          {app.status === 'Field Inspected' && (
            <div className="p-4 rounded bg-[#FEF3C7]/60 border border-[#F0D58C] space-y-3 text-xs">
              <p className="font-bold text-[#92400E]">Awaiting Citizen Fee Payment</p>
              <p className="text-[#92400E]/90">
                Assessed fee of {formatMoney(app.connectionFee, config.currency)} has been issued.
                Once settled, meter commissioning will unlock.
              </p>
              <button
                onClick={onSwitchToCitizen}
                className="px-3.5 py-2 rounded bg-[#1C242B] text-white text-xs font-semibold"
              >
                Switch to Citizen Portal to Pay
              </button>
            </div>
          )}

          {/* Stage 4: Meter Installation & Activation */}
          {app.status === 'Fee Paid' && (
            <div className="space-y-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#0F5C6E]">
                Step 4: Commission Meter & Activate Supply
              </h3>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">Meter Serial Number</label>
                  <input
                    type="text"
                    value={meterSerial}
                    onChange={(e) => setMeterSerial(e.target.value)}
                    className="w-full px-3 py-2 rounded border border-[#DCD9D0] font-mono text-xs uppercase"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    Initial Reading ({config.volumeUnit})
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    value={initialReading}
                    onChange={(e) => setInitialReading(e.target.value)}
                    className="w-full px-3 py-2 rounded border border-[#DCD9D0] font-mono text-xs"
                  />
                </div>
              </div>
              <button
                disabled={!meterSerial.trim() || busy}
                onClick={async () => {
                  setDrawerError('');
                  setBusy(true);
                  try {
                    await onActivateMeter(app, meterSerial, initialReading);
                  } catch (err) {
                    setDrawerError(err?.message || 'Failed to activate water meter.');
                  } finally {
                    setBusy(false);
                  }
                }}
                className="w-full py-2.5 rounded bg-[#166534] hover:bg-[#14532D] text-white text-xs font-semibold"
              >
                Install Meter & Activate Water Connection
              </button>
            </div>
          )}

          {app.status === 'Active' && (
            <div className="p-4 rounded bg-[#E8F5EC] border border-[#BBE2C8] text-xs text-[#166534] space-y-1">
              <p className="font-bold flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4" /> Supply Active
              </p>
              <p>
                Meter <span className="font-mono font-semibold">{app.meterSerial}</span> is active
                and synced with the Billing Registry.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// MODALS: REAL PAYMENT GATEWAY EXECUTION, OFFICIAL RECEIPT & AUDIT READING
// ============================================================================

function PaymentModal({ config, payment, userProfile, onClose, onConfirm }) {
  const payCfg = useMemo(() => getPaymentConfig(config), [config]);
  const availableTabs = useMemo(() => {
    const tabs = [];
    if (payCfg.razorpay.enabled) tabs.push({ id: 'razorpay', label: 'Razorpay' });
    if (payCfg.stripe.enabled) tabs.push({ id: 'stripe', label: 'Stripe' });
    if (payCfg.upi.enabled) tabs.push({ id: 'upi', label: 'UPI / QR' });
    if (payCfg.bankTransfer.enabled) tabs.push({ id: 'bank', label: 'Bank Wire' });
    return tabs.length ? tabs : [{ id: 'upi', label: 'UPI / QR' }];
  }, [payCfg]);

  const [activeGateway, setActiveGateway] = useState(availableTabs[0].id);
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState('');
  const [utrInput, setUtrInput] = useState('');
  const [bankRefInput, setBankRefInput] = useState('');
  const [bankDateInput, setBankDateInput] = useState(new Date().toISOString().slice(0, 10));
  const [copiedField, setCopiedField] = useState('');

  const copyText = (label, text) => {
    navigator.clipboard?.writeText(text);
    setCopiedField(label);
    setTimeout(() => setCopiedField(''), 1800);
  };

  // Real NPCI UPI Deep Link & Scannable QR Code (NPCI UPI standard uses INR)
  const upiUri = `upi://pay?pa=${encodeURIComponent(payCfg.upi.vpa)}&pn=${encodeURIComponent(
    payCfg.upi.payeeName || config.agencyName
  )}&am=${Number(payment.amount).toFixed(2)}&cu=INR&tn=${encodeURIComponent(payment.targetId)}${
    payCfg.upi.merchantCode ? `&mc=${encodeURIComponent(payCfg.upi.merchantCode)}` : ''
  }`;
  const qrImageUrl = `https://api.qrserver.com/v1/create-qr-code/?size=190x190&margin=6&data=${encodeURIComponent(
    upiUri
  )}`;

  // 1. Real Razorpay Checkout Execution
  const handleRazorpayPay = async () => {
    setError('');
    setProcessing(true);
    try {
      await loadExternalScript('https://checkout.razorpay.com/v1/checkout.js');
      if (!window.Razorpay) throw new Error('Razorpay Checkout SDK unavailable.');

      let orderId = undefined;
      if (payCfg.razorpay.createOrderUrl?.trim()) {
        const res = await fetch(payCfg.razorpay.createOrderUrl.trim(), {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            amount: payment.amount,
            currency: config.currency,
            receipt: payment.targetId,
          }),
        });
        const data = await res.json();
        if (data.order_id) orderId = data.order_id;
      }

      const options = {
        key: payCfg.razorpay.keyId.trim(),
        amount: Math.round(Number(payment.amount) * 100),
        currency: config.currency,
        name: config.agencyName,
        description: payment.title,
        order_id: orderId,
        prefill: {
          name: userProfile?.displayName || 'Citizen',
          email: userProfile?.email || '',
        },
        notes: { referenceId: payment.targetId, type: payment.type },
        theme: { color: '#0F5C6E' },
        handler: async (response) => {
          try {
            if (payCfg.razorpay.verifyUrl?.trim()) {
              const vRes = await fetch(payCfg.razorpay.verifyUrl.trim(), {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(response),
              });
              const vData = await vRes.json();
              if (!vData.verified) throw new Error('Payment signature verification failed.');
            }
            await onConfirm({
              type: payment.type,
              targetId: payment.targetId,
              amount: payment.amount,
              method: 'Razorpay Checkout',
              gateway: 'razorpay',
              gatewayPaymentId: response.razorpay_payment_id,
              gatewayOrderId: response.razorpay_order_id || orderId || '',
              settlementStatus: 'Verified · Settled',
            });
          } catch (err) {
            setError(err.message || 'Verification failed.');
          } finally {
            setProcessing(false);
          }
        },
        modal: {
          ondismiss: () => setProcessing(false),
        },
      };

      const rzp = new window.Razorpay(options);
      rzp.on('payment.failed', (resp) => {
        setError(resp?.error?.description || 'Razorpay payment failed.');
        setProcessing(false);
      });
      rzp.open();
    } catch (err) {
      setError(err.message || 'Could not initialize Razorpay.');
      setProcessing(false);
    }
  };

  // 2. Real Stripe Checkout / Payment Link Execution
  const handleStripePay = async () => {
    setError('');
    setProcessing(true);
    try {
      if (payCfg.stripe.checkoutSessionUrl?.trim() && payCfg.stripe.publishableKey?.trim()) {
        await loadExternalScript('https://js.stripe.com/v3/');
        const stripe = window.Stripe(payCfg.stripe.publishableKey.trim());
        const res = await fetch(payCfg.stripe.checkoutSessionUrl.trim(), {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            amount: payment.amount,
            currency: config.currency,
            targetId: payment.targetId,
            type: payment.type,
            title: payment.title,
            origin: window.location.origin + window.location.pathname.replace(/\/$/, ''),
          }),
        });
        const data = await res.json();
        if (data.url) {
          window.location.href = data.url;
          return;
        }
        if (data.sessionId) {
          const { error: stripeErr } = await stripe.redirectToCheckout({
            sessionId: data.sessionId,
          });
          if (stripeErr) throw new Error(stripeErr.message);
          return;
        }
        throw new Error('Backend did not return a Stripe sessionId or url.');
      }

      if (payCfg.stripe.paymentLinkUrl?.trim()) {
        const url = new URL(payCfg.stripe.paymentLinkUrl.trim());
        url.searchParams.set('client_reference_id', payment.targetId);
        if (userProfile?.email) url.searchParams.set('prefilled_email', userProfile.email);
        window.open(url.toString(), '_blank', 'noopener,noreferrer');
        setProcessing(false);
        return;
      }

      throw new Error('Configure Stripe Publishable Key + Session URL or Payment Link first.');
    } catch (err) {
      setError(err.message || 'Stripe Checkout failed.');
      setProcessing(false);
    }
  };

  // 3. Sandbox Test Payment (Instant End-to-End Test)
  const handleSandboxTestPay = async (gatewayLabel, gatewayKey) => {
    setError('');
    setProcessing(true);
    try {
      await onConfirm({
        type: payment.type,
        targetId: payment.targetId,
        amount: payment.amount,
        method: `${gatewayLabel} (Sandbox Test)`,
        gateway: `${gatewayKey}_sandbox`,
        gatewayPaymentId: `${gatewayKey === 'razorpay' ? 'pay_test_' : 'cs_test_'}${Math.floor(
          10000000 + Math.random() * 89999999
        )}`,
        settlementStatus: 'Verified · Settled',
      });
    } catch (err) {
      setError(err?.message || 'Failed to record sandbox payment.');
    } finally {
      setProcessing(false);
    }
  };

  // 4. UPI UTR Submission (Enters Officer Settlement Queue)
  const handleUpiSubmit = async (e) => {
    e.preventDefault();
    if (!utrInput.trim() || utrInput.trim().length < 8) {
      setError('Enter a valid 12-digit UPI UTR / Reference Number.');
      return;
    }
    setError('');
    setProcessing(true);
    try {
      await onConfirm({
        type: payment.type,
        targetId: payment.targetId,
        amount: payment.amount,
        method: 'Direct UPI / QR',
        gateway: 'upi',
        utrReference: utrInput.trim().toUpperCase(),
        settlementStatus: 'Pending Verification',
      });
    } catch (err) {
      setError(err?.message || 'Failed to submit UPI reference.');
    } finally {
      setProcessing(false);
    }
  };

  // 5. Bank Transfer Submission (Enters Officer Settlement Queue)
  const handleBankSubmit = async (e) => {
    e.preventDefault();
    if (!bankRefInput.trim()) {
      setError('Enter your Bank Transfer Reference / UTR Number.');
      return;
    }
    setError('');
    setProcessing(true);
    try {
      await onConfirm({
        type: payment.type,
        targetId: payment.targetId,
        amount: payment.amount,
        method: 'Bank Transfer (NEFT/ACH/Wire)',
        gateway: 'bank_transfer',
        utrReference: bankRefInput.trim().toUpperCase(),
        transferDate: bankDateInput,
        settlementStatus: 'Pending Verification',
      });
    } catch (err) {
      setError(err?.message || 'Failed to submit bank transfer reference.');
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#1C242B]/45">
      <div className="bg-white border border-[#DCD9D0] rounded-md max-w-lg w-full overflow-hidden shadow-xl max-h-[92vh] flex flex-col">
        {/* Header */}
        <div className="px-5 py-4 bg-[#F6F5F1] border-b border-[#E6E4DC] flex items-center justify-between">
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-sm font-bold text-[#1C242B]">{payment.title}</h3>
              <span
                className={`font-mono text-[10px] px-1.5 py-0.5 rounded uppercase font-semibold ${
                  payCfg.mode === 'live'
                    ? 'bg-[#E8F5EC] text-[#166534]'
                    : 'bg-[#FEF3C7] text-[#92400E]'
                }`}
              >
                {payCfg.mode}
              </span>
            </div>
            <p className="text-xs text-[#5A6570] mt-0.5">{payment.subtitle}</p>
          </div>
          <button onClick={onClose}>
            <X className="w-4 h-4 text-[#5A6570]" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 space-y-4 overflow-y-auto">
          <div className="p-3.5 rounded bg-[#EBF4F6] border border-[#0F5C6E]/20 flex items-baseline justify-between">
            <span className="text-xs font-semibold text-[#0F5C6E]">Payable Amount</span>
            <span className="font-mono text-xl font-bold text-[#1C242B]">
              {formatMoney(payment.amount, config.currency)}
            </span>
          </div>

          {/* Gateway Tabs */}
          <div className="grid grid-cols-4 gap-1 bg-[#ECEAE4] p-1 rounded border border-[#DCD9D0]">
            {availableTabs.map((t) => (
              <button
                type="button"
                key={t.id}
                onClick={() => {
                  setActiveGateway(t.id);
                  setError('');
                }}
                className={`py-1.5 px-1 rounded text-[11px] font-semibold transition-colors ${
                  activeGateway === t.id ? 'bg-white text-[#1C242B]' : 'text-[#5A6570]'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {error && (
            <div className="p-2.5 rounded bg-[#FDECEC] border border-[#F4C2C2] text-xs text-[#991B1B]">
              {error}
            </div>
          )}

          {/* RAZORPAY TAB */}
          {activeGateway === 'razorpay' && (
            <div className="space-y-3">
              {payCfg.razorpay.keyId?.trim() ? (
                <>
                  <div className="p-3 rounded bg-[#F6F5F1] border border-[#E6E4DC] text-xs space-y-1">
                    <p className="font-semibold text-[#1C242B]">Razorpay Live/Test Checkout Ready</p>
                    <p className="font-mono text-[11px] text-[#5A6570]">
                      Key: {payCfg.razorpay.keyId.slice(0, 14)}••••
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={processing}
                    onClick={handleRazorpayPay}
                    className="w-full py-2.5 rounded bg-[#0F5C6E] hover:bg-[#0A4351] text-white text-xs font-semibold flex items-center justify-center gap-2"
                  >
                    {processing ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <CreditCard className="w-4 h-4" />
                    )}
                    Pay {formatMoney(payment.amount, config.currency)} with Razorpay
                  </button>
                </>
              ) : (
                <div className="space-y-3">
                  <div className="p-3.5 rounded bg-[#FEF3C7]/60 border border-[#F0D58C] text-xs text-[#92400E] space-y-1">
                    <p className="font-semibold">Razorpay Key ID Not Configured</p>
                    <p className="text-[11px]">
                      To accept real Razorpay payments, add your Key ID in{' '}
                      <span className="font-semibold">Officer Desk → Authority Setup → Payment Gateways</span>.
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={processing}
                    onClick={() => handleSandboxTestPay('Razorpay', 'razorpay')}
                    className="w-full py-2.5 rounded bg-[#1C242B] hover:bg-[#0F5C6E] text-white text-xs font-semibold flex items-center justify-center gap-2"
                  >
                    {processing && <Loader2 className="w-4 h-4 animate-spin" />}
                    Sandbox Test Payment ({formatMoney(payment.amount, config.currency)})
                  </button>
                </div>
              )}
            </div>
          )}

          {/* STRIPE TAB */}
          {activeGateway === 'stripe' && (
            <div className="space-y-3">
              {payCfg.stripe.checkoutSessionUrl?.trim() || payCfg.stripe.paymentLinkUrl?.trim() ? (
                <>
                  <div className="p-3 rounded bg-[#F6F5F1] border border-[#E6E4DC] text-xs space-y-1">
                    <p className="font-semibold text-[#1C242B]">Stripe Hosted Checkout Configured</p>
                    <p className="text-[11px] text-[#5A6570]">
                      You will be redirected to Stripe to complete your payment securely.
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={processing}
                    onClick={handleStripePay}
                    className="w-full py-2.5 rounded bg-[#0F5C6E] hover:bg-[#0A4351] text-white text-xs font-semibold flex items-center justify-center gap-2"
                  >
                    {processing ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <ExternalLink className="w-4 h-4" />
                    )}
                    Continue to Stripe Checkout
                  </button>
                </>
              ) : (
                <div className="space-y-3">
                  <div className="p-3.5 rounded bg-[#FEF3C7]/60 border border-[#F0D58C] text-xs text-[#92400E] space-y-1">
                    <p className="font-semibold">Stripe Credentials Not Configured</p>
                    <p className="text-[11px]">
                      Enter your Stripe Publishable Key & Checkout Session URL (or Payment Link) in{' '}
                      <span className="font-semibold">Officer Desk → Authority Setup → Payment Gateways</span>.
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={processing}
                    onClick={() => handleSandboxTestPay('Stripe', 'stripe')}
                    className="w-full py-2.5 rounded bg-[#1C242B] hover:bg-[#0F5C6E] text-white text-xs font-semibold flex items-center justify-center gap-2"
                  >
                    {processing && <Loader2 className="w-4 h-4 animate-spin" />}
                    Sandbox Test Payment ({formatMoney(payment.amount, config.currency)})
                  </button>
                </div>
              )}
            </div>
          )}

          {/* DIRECT UPI / QR TAB */}
          {activeGateway === 'upi' && (
            <form onSubmit={handleUpiSubmit} className="space-y-4">
              <div className="flex flex-col sm:flex-row items-center gap-4 p-4 rounded bg-[#F6F5F1] border border-[#E6E4DC]">
                <div className="bg-white p-2 rounded border border-[#DCD9D0] shrink-0">
                  <img
                    src={qrImageUrl}
                    alt="Scannable NPCI UPI QR Code"
                    className="w-36 h-36 block"
                  />
                </div>
                <div className="space-y-2 text-xs min-w-0 flex-1">
                  <p className="font-bold text-[#1C242B]">Scan with any UPI App</p>
                  <p className="text-[11px] text-[#5A6570]">
                    GPay, PhonePe, Paytm, BHIM — amount & reference are pre-filled.
                  </p>
                  <div className="flex items-center justify-between gap-2 bg-white px-2.5 py-1.5 rounded border border-[#DCD9D0]">
                    <span className="font-mono text-[11px] truncate">{payCfg.upi.vpa}</span>
                    <button
                      type="button"
                      onClick={() => copyText('vpa', payCfg.upi.vpa)}
                      className="text-[#0F5C6E] font-semibold text-[11px] shrink-0"
                    >
                      {copiedField === 'vpa' ? 'Copied' : 'Copy'}
                    </button>
                  </div>
                  <a
                    href={upiUri}
                    className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#0F5C6E] hover:underline"
                  >
                    <QrCode className="w-3.5 h-3.5" />
                    Open UPI App on Mobile
                  </a>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#1C242B] mb-1">
                  Enter 12-Digit UPI UTR / Reference Number *
                </label>
                <input
                  type="text"
                  value={utrInput}
                  onChange={(e) => setUtrInput(e.target.value)}
                  placeholder="e.g., 433918274610"
                  className="w-full px-3 py-2 rounded border border-[#DCD9D0] font-mono text-xs"
                />
              </div>

              <button
                type="submit"
                disabled={processing}
                className="w-full py-2.5 rounded bg-[#0F5C6E] hover:bg-[#0A4351] text-white text-xs font-semibold flex items-center justify-center gap-2"
              >
                {processing && <Loader2 className="w-4 h-4 animate-spin" />}
                Submit UTR for Verification
              </button>
            </form>
          )}

          {/* OFFICIAL BANK TRANSFER TAB */}
          {activeGateway === 'bank' && (
            <form onSubmit={handleBankSubmit} className="space-y-4">
              <div className="p-3.5 rounded bg-[#F6F5F1] border border-[#E6E4DC] space-y-2 text-xs">
                <div className="flex items-center gap-1.5 font-bold text-[#1C242B]">
                  <Landmark className="w-3.5 h-3.5 text-[#0F5C6E]" />
                  Official Treasury Bank Coordinates
                </div>
                {[
                  { label: 'Account Holder', val: payCfg.bankTransfer.accountHolder },
                  { label: 'Bank Name', val: payCfg.bankTransfer.bankName },
                  { label: 'Account / IBAN', val: payCfg.bankTransfer.accountNumber },
                  { label: 'IFSC / Routing / SWIFT', val: payCfg.bankTransfer.routingCode },
                ].map((row) => (
                  <div key={row.label} className="flex items-center justify-between gap-2">
                    <span className="text-[#5A6570]">{row.label}</span>
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-semibold text-[#1C242B]">{row.val}</span>
                      <button
                        type="button"
                        onClick={() => copyText(row.label, row.val)}
                        className="text-[10px] font-semibold text-[#0F5C6E]"
                      >
                        {copiedField === row.label ? 'Copied' : 'Copy'}
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    Bank Transfer Ref / UTR *
                  </label>
                  <input
                    type="text"
                    value={bankRefInput}
                    onChange={(e) => setBankRefInput(e.target.value)}
                    placeholder="e.g., NEFT2612049981"
                    className="w-full px-3 py-2 rounded border border-[#DCD9D0] font-mono text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Transfer Date</label>
                  <input
                    type="date"
                    value={bankDateInput}
                    onChange={(e) => setBankDateInput(e.target.value)}
                    className="w-full px-3 py-2 rounded border border-[#DCD9D0] font-mono text-xs"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={processing}
                className="w-full py-2.5 rounded bg-[#0F5C6E] hover:bg-[#0A4351] text-white text-xs font-semibold flex items-center justify-center gap-2"
              >
                {processing && <Loader2 className="w-4 h-4 animate-spin" />}
                Submit Bank Reference for Settlement
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}

function ReceiptModal({ config, receipt, onClose }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#1C242B]/45">
      <div className="bg-white border border-[#DCD9D0] rounded-md max-w-md w-full overflow-hidden shadow-xl">
        <div className="px-5 py-4 bg-[#0F5C6E] text-white flex items-center justify-between">
          <div>
            <p className="font-mono text-[10px] uppercase tracking-wider text-[#9FD3DF]">
              {config.departmentCode} • Official Payment Receipt
            </p>
            <h3 className="text-sm font-bold mt-0.5">{config.agencyName}</h3>
          </div>
          <button onClick={onClose}>
            <X className="w-4 h-4 text-white/80" />
          </button>
        </div>

        <div className="p-5 space-y-4 text-xs">
          <div className="flex items-center justify-between pb-3 border-b border-[#E6E4DC]">
            <span className="text-[#5A6570]">Receipt Number</span>
            <span className="font-mono font-bold text-[#1C242B]">{receipt.receiptNo}</span>
          </div>
          <div className="space-y-2">
            <div className="flex justify-between">
              <span className="text-[#5A6570]">Reference ID</span>
              <span className="font-mono font-semibold">{receipt.referenceId}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#5A6570]">Description</span>
              <span className="font-medium text-right">{receipt.description}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#5A6570]">Payment Method</span>
              <span className="font-medium">{receipt.method}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#5A6570]">Transaction Ref</span>
              <span className="font-mono text-[#0F5C6E]">{receipt.txRef}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#5A6570]">Timestamp</span>
              <span className="font-mono">{receipt.paidAt}</span>
            </div>
          </div>

          <div className="p-3.5 rounded bg-[#E8F5EC] border border-[#BBE2C8] flex items-baseline justify-between">
            <span className="font-bold text-[#166534]">Amount Settled</span>
            <span className="font-mono text-lg font-bold text-[#166534]">
              {formatMoney(receipt.amount, config.currency)}
            </span>
          </div>

          <div className="flex items-center gap-2 pt-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="flex-1 py-2 rounded border border-[#DCD9D0] bg-white hover:bg-[#F6F5F1] text-xs font-semibold inline-flex items-center justify-center gap-1.5"
            >
              <Printer className="w-3.5 h-3.5" /> Print Receipt
            </button>
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-2 rounded bg-[#1C242B] text-white text-xs font-semibold"
            >
              Done
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function AuditReadingModal({ config, meter, onClose, onSubmit }) {
  const [reading, setReading] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const prev = Number(meter.lastReading || 0);
    if (!reading || Number(reading) <= prev) {
      setError(`Audit reading must exceed previous reading (${prev.toFixed(1)} ${config.volumeUnit}).`);
      return;
    }
    setError('');
    setBusy(true);
    try {
      await onSubmit(meter, reading);
    } catch (err) {
      setError(err?.message || 'Failed to record audit reading.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#1C242B]/40">
      <div className="bg-white border border-[#DCD9D0] rounded-md max-w-sm w-full overflow-hidden shadow-xl">
        <div className="px-5 py-3.5 bg-[#F6F5F1] border-b border-[#E6E4DC] flex items-center justify-between">
          <h3 className="text-sm font-bold">Log Audit Reading</h3>
          <button onClick={onClose}>
            <X className="w-4 h-4 text-[#5A6570]" />
          </button>
        </div>
        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div className="text-xs space-y-1 bg-[#F6F5F1] p-3 rounded border border-[#E6E4DC]">
            <p className="font-mono font-bold text-[#0F5C6E]">{meter.id}</p>
            <p className="font-medium">{meter.consumerName}</p>
            <p className="text-[#5A6570]">
              Last Recorded: <span className="font-mono">{Number(meter.lastReading).toFixed(1)} {config.volumeUnit}</span>
            </p>
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">
              Audited Meter Reading ({config.volumeUnit}) *
            </label>
            <input
              type="number"
              step="0.1"
              value={reading}
              onChange={(e) => setReading(e.target.value)}
              placeholder={`> ${Number(meter.lastReading).toFixed(1)}`}
              className="w-full px-3 py-2 rounded border border-[#DCD9D0] font-mono text-sm"
            />
            {error && <p className="text-[11px] text-[#991B1B] mt-1">{error}</p>}
          </div>
          <button
            type="submit"
            disabled={busy}
            className="w-full py-2 rounded bg-[#0F5C6E] hover:bg-[#0A4351] text-white text-xs font-semibold"
          >
            {busy ? 'Saving...' : 'Record Reading & Issue Bill'}
          </button>
        </form>
      </div>
    </div>
  );
}
