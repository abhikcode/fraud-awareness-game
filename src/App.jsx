import React, { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

// ============================================================
// SIGNAL VOCABULARY — what the game teaches
// Each scenario is tagged with the signals that apply. After
// each decision we show these pills so the user builds a mental
// pattern library instead of just guessing.
// ============================================================
const SIGNALS = {
  NEW_LOCATION: { label: 'New location', color: '#f59e0b' },
  UNUSUAL_TIME: { label: 'Unusual time', color: '#f59e0b' },
  HIGH_AMOUNT: { label: 'High amount', color: '#ef4444' },
  UNKNOWN_MERCHANT: { label: 'Unknown merchant', color: '#ef4444' },
  CARD_NOT_PRESENT: { label: 'Card-not-present', color: '#f59e0b' },
  HIGH_RISK_CATEGORY: { label: 'High-risk category', color: '#ef4444' },
  VELOCITY: { label: 'Impossible velocity', color: '#ef4444' },
  LOOKALIKE_NAME: { label: 'Lookalike merchant', color: '#ef4444' },
  DUPLICATE: { label: 'Duplicate charge', color: '#ef4444' },
  TEST_CHARGE: { label: 'Micro test-charge', color: '#ef4444' },
  IMPOSSIBLE_HOURS: { label: 'Merchant closed', color: '#ef4444' },
  FOREIGN_WIRE: { label: 'Foreign wire', color: '#ef4444' },
  RECURRING: { label: 'Recurring charge', color: '#10b981' },
  KNOWN_MERCHANT: { label: 'Known merchant', color: '#10b981' },
  LOCAL: { label: 'Local', color: '#10b981' },
  NORMAL_HOURS: { label: 'Normal hours', color: '#10b981' },
  SMALL_AMOUNT: { label: 'Small amount', color: '#10b981' },
  TRAVEL_CONTEXT: { label: 'Travel context', color: '#f59e0b' },
  PRE_AUTH: { label: 'Pre-authorization', color: '#10b981' },
  REFUND: { label: 'Refund', color: '#10b981' },
};

// ============================================================
// 50 SCENARIOS with realism + difficulty + teaching signals
// ============================================================
const SCENARIOS = [
  // ---------- EASY (obvious tells) ----------
  {
    id: 1,
    merchant: 'Shell Gas Station',
    amount: 125.5,
    location: 'Las Vegas, NV',
    time: '2:14 AM',
    category: 'Fuel',
    method: 'swipe',
    network: 'visa',
    cardLast4: '4821',
    isFraud: true,
    difficulty: 'easy',
    signals: ['NEW_LOCATION', 'UNUSUAL_TIME', 'HIGH_AMOUNT'],
    explanation:
      "Three red flags stacked: you're not in Vegas, it's 2 AM, and $125 of fuel is far above a normal fill-up. Classic skimmed-card pattern.",
  },
  {
    id: 2,
    merchant: 'Western Union',
    amount: 1800.0,
    location: 'Lagos, Nigeria',
    time: '3:47 AM',
    category: 'Wire Transfer',
    method: 'online',
    network: 'visa',
    cardLast4: '4821',
    isFraud: true,
    difficulty: 'easy',
    signals: [
      'FOREIGN_WIRE',
      'UNUSUAL_TIME',
      'HIGH_AMOUNT',
      'HIGH_RISK_CATEGORY',
    ],
    explanation:
      "International wire to a high-risk region at 3 AM. Wires are irreversible — fraudsters' favorite exit.",
  },
  {
    id: 3,
    merchant: 'Apple.com',
    amount: 2499.0,
    location: 'Online',
    time: '4:22 AM',
    category: 'Electronics',
    method: 'online',
    network: 'mastercard',
    cardLast4: '6677',
    isFraud: true,
    difficulty: 'easy',
    signals: ['HIGH_AMOUNT', 'UNUSUAL_TIME', 'HIGH_RISK_CATEGORY'],
    explanation:
      '$2,499 of easily-resold electronics at 4 AM. Even from a legit merchant, the hour and amount are the tell.',
  },
  {
    id: 4,
    merchant: 'ATM Withdrawal',
    amount: 500.0,
    location: 'Kiev, Ukraine',
    time: '4:12 AM',
    category: 'Cash',
    method: 'atm',
    network: 'visa',
    cardLast4: '4821',
    isFraud: true,
    difficulty: 'easy',
    signals: ['NEW_LOCATION', 'UNUSUAL_TIME', 'FOREIGN_WIRE'],
    explanation:
      "Card-present ATM withdrawal abroad when you're home. Someone has a cloned card and your PIN.",
  },
  {
    id: 5,
    merchant: 'Unknown Casino Online',
    amount: 500.0,
    location: 'Online',
    time: '2:45 AM',
    category: 'Gambling',
    method: 'online',
    network: 'visa',
    cardLast4: '4821',
    isFraud: true,
    difficulty: 'easy',
    signals: [
      'HIGH_RISK_CATEGORY',
      'UNUSUAL_TIME',
      'UNKNOWN_MERCHANT',
      'CARD_NOT_PRESENT',
    ],
    explanation:
      'Offshore gambling at 2:45 AM. Gambling sites let fraudsters cash winnings out to a different account — a top-3 exit route.',
  },
  {
    id: 6,
    merchant: 'Starbucks',
    amount: 6.45,
    location: 'Los Angeles, CA',
    time: '8:12 AM',
    category: 'Coffee',
    method: 'tap',
    network: 'visa',
    cardLast4: '4821',
    isFraud: false,
    difficulty: 'easy',
    signals: ['SMALL_AMOUNT', 'LOCAL', 'NORMAL_HOURS', 'KNOWN_MERCHANT'],
    explanation:
      'Small, local, morning, familiar merchant. Every signal is green.',
  },
  {
    id: 7,
    merchant: 'Whole Foods',
    amount: 84.27,
    location: 'Los Angeles, CA',
    time: '6:30 PM',
    category: 'Grocery',
    method: 'chip',
    network: 'mastercard',
    cardLast4: '6677',
    isFraud: false,
    difficulty: 'easy',
    signals: ['LOCAL', 'NORMAL_HOURS', 'KNOWN_MERCHANT'],
    explanation:
      'Chip-read groceries at dinner time in your home city. Baseline legit behavior.',
  },
  {
    id: 8,
    merchant: 'Target',
    amount: 67.89,
    location: 'Los Angeles, CA',
    time: '2:30 PM',
    category: 'Retail',
    method: 'chip',
    network: 'visa',
    cardLast4: '4821',
    isFraud: false,
    difficulty: 'easy',
    signals: ['LOCAL', 'NORMAL_HOURS', 'KNOWN_MERCHANT'],
    explanation:
      'In-person afternoon purchase at a familiar retailer. Nothing anomalous.',
  },
  {
    id: 9,
    merchant: 'Shell Gas Station',
    amount: 42.8,
    location: 'Los Angeles, CA',
    time: '5:45 PM',
    category: 'Fuel',
    method: 'chip',
    network: 'visa',
    cardLast4: '4821',
    isFraud: false,
    difficulty: 'easy',
    signals: ['LOCAL', 'NORMAL_HOURS', 'KNOWN_MERCHANT'],
    explanation:
      'Normal fill-up amount on your commute home. Compare to scenario #1 — same merchant, totally different context.',
  },
  {
    id: 10,
    merchant: 'CVS Pharmacy',
    amount: 23.15,
    location: 'Los Angeles, CA',
    time: '10:30 AM',
    category: 'Pharmacy',
    method: 'chip',
    network: 'mastercard',
    cardLast4: '6677',
    isFraud: false,
    difficulty: 'easy',
    signals: ['SMALL_AMOUNT', 'LOCAL', 'NORMAL_HOURS', 'KNOWN_MERCHANT'],
    explanation: 'Routine morning pharmacy stop. Textbook legit.',
  },
  {
    id: 11,
    merchant: 'Crypto Exchange XYZ',
    amount: 3500.0,
    location: 'Online',
    time: '3:30 AM',
    category: 'Crypto',
    method: 'online',
    network: 'visa',
    cardLast4: '4821',
    isFraud: true,
    difficulty: 'easy',
    signals: [
      'HIGH_AMOUNT',
      'UNUSUAL_TIME',
      'UNKNOWN_MERCHANT',
      'HIGH_RISK_CATEGORY',
    ],
    explanation:
      'Large crypto buy on an unknown exchange at 3 AM. Crypto is irreversible — once it clears, the money is gone.',
  },
  {
    id: 12,
    merchant: "McDonald's",
    amount: 12.45,
    location: 'Moscow, Russia',
    time: '2:30 PM local',
    category: 'Fast Food',
    method: 'chip',
    network: 'visa',
    cardLast4: '4821',
    isFraud: true,
    difficulty: 'easy',
    signals: ['NEW_LOCATION', 'VELOCITY'],
    explanation:
      "Chip transaction in Moscow when you're in LA and haven't traveled. The physical card has been cloned.",
  },
  {
    id: 13,
    merchant: 'Amazon',
    amount: 45.99,
    location: 'Online',
    time: '11:30 AM',
    category: 'Retail',
    method: 'online',
    network: 'visa',
    cardLast4: '4821',
    isFraud: false,
    difficulty: 'easy',
    signals: ['NORMAL_HOURS', 'KNOWN_MERCHANT'],
    explanation:
      'Online order at a normal hour from a major retailer. Unremarkable.',
  },
  {
    id: 14,
    merchant: 'Subway',
    amount: 14.2,
    location: 'Los Angeles, CA',
    time: '12:35 PM',
    category: 'Fast Food',
    method: 'tap',
    network: 'mastercard',
    cardLast4: '6677',
    isFraud: false,
    difficulty: 'easy',
    signals: ['SMALL_AMOUNT', 'LOCAL', 'NORMAL_HOURS', 'KNOWN_MERCHANT'],
    explanation: "Lunch tap at a local quick-serve. Couldn't be more ordinary.",
  },
  {
    id: 15,
    merchant: 'Walmart',
    amount: 156.78,
    location: 'Dallas, TX',
    time: '7:22 PM',
    category: 'Retail',
    method: 'chip',
    network: 'visa',
    cardLast4: '4821',
    isFraud: true,
    difficulty: 'easy',
    signals: ['NEW_LOCATION', 'VELOCITY'],
    explanation:
      'Chip transaction in Dallas, but your previous charge was in LA only minutes earlier. Physically impossible — cloned card.',
  },

  // ---------- MEDIUM (travel + normal merchant ambiguity) ----------
  {
    id: 16,
    merchant: 'Hilton Hotels',
    amount: 312.0,
    location: 'Tokyo, Japan',
    time: '9:15 AM local',
    category: 'Hotel',
    method: 'chip',
    network: 'amex',
    cardLast4: '1003',
    isFraud: false,
    difficulty: 'medium',
    signals: ['NEW_LOCATION', 'TRAVEL_CONTEXT', 'KNOWN_MERCHANT'],
    explanation:
      "International, but chip-read at a known hotel chain during business hours. If you've notified your bank of travel, this is the kind of charge you'd expect.",
  },
  {
    id: 17,
    merchant: 'Uber',
    amount: 18.4,
    location: 'Paris, France',
    time: '7:20 PM local',
    category: 'Rideshare',
    method: 'online',
    network: 'visa',
    cardLast4: '4821',
    isFraud: false,
    difficulty: 'medium',
    signals: [
      'NEW_LOCATION',
      'TRAVEL_CONTEXT',
      'KNOWN_MERCHANT',
      'SMALL_AMOUNT',
    ],
    explanation:
      "Small rideshare charge in Paris early evening — fits a traveler's first-day-arriving pattern. Uber recognizes your account across cities.",
  },
  {
    id: 18,
    merchant: 'Delta Airlines',
    amount: 1240.0,
    location: 'Online',
    time: '11:30 AM',
    category: 'Airline',
    method: 'online',
    network: 'visa',
    cardLast4: '4821',
    isFraud: false,
    difficulty: 'medium',
    signals: ['HIGH_AMOUNT', 'KNOWN_MERCHANT', 'NORMAL_HOURS'],
    explanation:
      'High amount, but flights are expected to be expensive. Booked directly with the airline during business hours is low-risk.',
  },
  {
    id: 19,
    merchant: 'Hotel Booking',
    amount: 1800.0,
    location: 'Bangkok, Thailand',
    time: '3:45 AM',
    category: 'Hotel',
    method: 'online',
    network: 'visa',
    cardLast4: '4821',
    isFraud: true,
    difficulty: 'medium',
    signals: [
      'NEW_LOCATION',
      'UNUSUAL_TIME',
      'HIGH_AMOUNT',
      'UNKNOWN_MERCHANT',
      'CARD_NOT_PRESENT',
    ],
    explanation:
      "Looks travel-related, but the merchant name is vague, it's card-not-present from a high-risk region, and the hour is wrong. Fraudsters prepay hotels to cash out later.",
  },
  {
    id: 20,
    merchant: 'Hertz Car Rental',
    amount: 445.0,
    location: 'Miami, FL',
    time: '10:15 AM',
    category: 'Car Rental',
    method: 'chip',
    network: 'mastercard',
    cardLast4: '6677',
    isFraud: false,
    difficulty: 'medium',
    signals: ['TRAVEL_CONTEXT', 'KNOWN_MERCHANT', 'NORMAL_HOURS'],
    explanation:
      'Out-of-state but a known rental agency at check-in hours. Plausible for a traveler.',
  },
  {
    id: 21,
    merchant: 'Airport Duty Free',
    amount: 89.0,
    location: 'Dubai, UAE',
    time: '11:45 PM local',
    category: 'Retail',
    method: 'chip',
    network: 'visa',
    cardLast4: '4821',
    isFraud: false,
    difficulty: 'medium',
    signals: ['NEW_LOCATION', 'TRAVEL_CONTEXT', 'UNKNOWN_MERCHANT'],
    explanation:
      "Unknown merchant name, but it's chip-present in an airport at a layover-friendly hour. Real traveler behavior.",
  },
  {
    id: 22,
    merchant: 'Netflix',
    amount: 15.49,
    location: 'Online',
    time: '12:00 AM',
    category: 'Subscription',
    method: 'recurring',
    network: 'visa',
    cardLast4: '4821',
    isFraud: false,
    difficulty: 'medium',
    signals: ['RECURRING', 'KNOWN_MERCHANT'],
    explanation:
      "Subscriptions typically bill at midnight. Amount and merchant match Netflix's standard plan.",
  },
  {
    id: 23,
    merchant: 'Spotify',
    amount: 10.99,
    location: 'Online',
    time: '12:00 AM',
    category: 'Subscription',
    method: 'recurring',
    network: 'mastercard',
    cardLast4: '6677',
    isFraud: false,
    difficulty: 'medium',
    signals: ['RECURRING', 'KNOWN_MERCHANT'],
    explanation:
      'Midnight renewal, known vendor, Premium plan amount. Textbook legit subscription.',
  },
  {
    id: 24,
    merchant: 'DoorDash',
    amount: 34.12,
    location: 'Online',
    time: '7:30 PM',
    category: 'Food Delivery',
    method: 'online',
    network: 'visa',
    cardLast4: '4821',
    isFraud: false,
    difficulty: 'medium',
    signals: ['CARD_NOT_PRESENT', 'KNOWN_MERCHANT', 'NORMAL_HOURS'],
    explanation:
      'Card-not-present, yes — but a known merchant at peak delivery hours for a normal amount.',
  },
  {
    id: 25,
    merchant: 'Walmart.com',
    amount: 45.99,
    location: 'Online',
    time: '11:30 AM',
    category: 'Retail',
    method: 'online',
    network: 'visa',
    cardLast4: '4821',
    isFraud: false,
    difficulty: 'medium',
    signals: ['CARD_NOT_PRESENT', 'KNOWN_MERCHANT', 'NORMAL_HOURS'],
    explanation: 'Routine online order during the day from a major retailer.',
  },
  {
    id: 26,
    merchant: 'Home Depot',
    amount: 428.67,
    location: 'Los Angeles, CA',
    time: '3:42 AM',
    category: 'Home Improvement',
    method: 'chip',
    network: 'visa',
    cardLast4: '4821',
    isFraud: true,
    difficulty: 'medium',
    signals: ['UNUSUAL_TIME', 'IMPOSSIBLE_HOURS'],
    explanation:
      "Home Depot isn't open at 3:42 AM. A chip-read charge at an impossible hour means the terminal or timestamp is compromised.",
  },
  {
    id: 27,
    merchant: 'Walgreens',
    amount: 18.9,
    location: 'Los Angeles, CA',
    time: '11:15 PM',
    category: 'Pharmacy',
    method: 'chip',
    network: 'mastercard',
    cardLast4: '6677',
    isFraud: false,
    difficulty: 'medium',
    signals: ['LOCAL', 'SMALL_AMOUNT', 'KNOWN_MERCHANT'],
    explanation:
      '24-hour pharmacy, small amount, local. Late but entirely plausible — unlike scenario #26, Walgreens is actually open.',
  },
  {
    id: 28,
    merchant: 'Olive Garden',
    amount: 87.4,
    location: 'Los Angeles, CA',
    time: '7:45 PM',
    category: 'Dining',
    method: 'chip',
    network: 'visa',
    cardLast4: '4821',
    isFraud: false,
    difficulty: 'medium',
    signals: ['LOCAL', 'NORMAL_HOURS', 'KNOWN_MERCHANT'],
    explanation:
      'Family dinner amount at a known chain in your city during dinner hours.',
  },
  {
    id: 29,
    merchant: 'Restaurant Depot',
    amount: 212.0,
    location: 'Los Angeles, CA',
    time: '6:05 PM',
    category: 'Dining',
    method: 'chip',
    network: 'visa',
    cardLast4: '4821',
    isFraud: false,
    difficulty: 'medium',
    signals: ['LOCAL', 'NORMAL_HOURS', 'UNKNOWN_MERCHANT'],
    explanation:
      "You don't know this merchant, but it's chip-present locally at dinner hour. Plenty of legit businesses are new to you — don't confuse unfamiliar with suspicious.",
  },
  {
    id: 30,
    merchant: 'Coinbase',
    amount: 250.0,
    location: 'Online',
    time: '2:15 PM',
    category: 'Crypto',
    method: 'online',
    network: 'visa',
    cardLast4: '4821',
    isFraud: false,
    difficulty: 'medium',
    signals: ['HIGH_RISK_CATEGORY', 'KNOWN_MERCHANT', 'NORMAL_HOURS'],
    explanation:
      'Crypto is high-risk as a category, but modest amount on a legit exchange at 2 PM. Not every crypto transaction is fraud.',
  },
  {
    id: 31,
    merchant: '7-Eleven',
    amount: 8.45,
    location: 'Los Angeles, CA',
    time: '7:02 PM',
    category: 'Convenience',
    method: 'tap',
    network: 'visa',
    cardLast4: '4821',
    isFraud: false,
    difficulty: 'medium',
    signals: ['SMALL_AMOUNT', 'LOCAL', 'NORMAL_HOURS', 'KNOWN_MERCHANT'],
    explanation: 'Baseline legit: local tap, small amount, normal hour.',
  },
  {
    id: 32,
    merchant: 'Chase ATM',
    amount: 100.0,
    location: 'Los Angeles, CA',
    time: '5:15 PM',
    category: 'Cash',
    method: 'atm',
    network: 'visa',
    cardLast4: '4821',
    isFraud: false,
    difficulty: 'medium',
    signals: ['LOCAL', 'NORMAL_HOURS', 'KNOWN_MERCHANT'],
    explanation:
      "Your own bank's ATM, local, normal hour. Compare to scenario #4.",
  },

  // ---------- HARD (test charges, lookalikes, duplicates, subscription confusion) ----------
  {
    id: 33,
    merchant: 'Best Buy',
    amount: 0.99,
    location: 'Online',
    time: '11:02 PM',
    category: 'Electronics',
    method: 'online',
    network: 'visa',
    cardLast4: '4821',
    isFraud: true,
    difficulty: 'hard',
    signals: ['TEST_CHARGE', 'SMALL_AMOUNT', 'CARD_NOT_PRESENT'],
    explanation:
      'Tiny amounts from real merchants are the ultimate disguise. Fraudsters validate stolen cards with sub-dollar charges before the real hit. Small ≠ safe.',
  },
  {
    id: 34,
    merchant: 'Random Online Store',
    amount: 1.11,
    location: 'Online',
    time: '4:03 AM',
    category: 'Retail',
    method: 'online',
    network: 'visa',
    cardLast4: '4821',
    isFraud: true,
    difficulty: 'hard',
    signals: [
      'TEST_CHARGE',
      'UNUSUAL_TIME',
      'UNKNOWN_MERCHANT',
      'CARD_NOT_PRESENT',
    ],
    explanation:
      'Odd micro-amount, 4 AM, unknown merchant. The fraudster is checking if your card is live. The next charge will not be $1.11.',
  },
  {
    id: 35,
    merchant: 'Donation Site',
    amount: 0.5,
    location: 'Online',
    time: '3:17 AM',
    category: 'Charity',
    method: 'online',
    network: 'visa',
    cardLast4: '4821',
    isFraud: true,
    difficulty: 'hard',
    signals: ['TEST_CHARGE', 'UNUSUAL_TIME', 'UNKNOWN_MERCHANT'],
    explanation:
      "Micro-donations to no-name 'charities' are a known card-validation technique. Small enough to slip past both you and automated rules.",
  },
  {
    id: 36,
    merchant: 'PayPal',
    amount: 1.0,
    location: 'Online',
    time: '5:22 PM',
    category: 'Verification',
    method: 'online',
    network: 'visa',
    cardLast4: '4821',
    isFraud: false,
    difficulty: 'hard',
    signals: ['SMALL_AMOUNT', 'KNOWN_MERCHANT', 'NORMAL_HOURS'],
    explanation:
      "Not every $1 charge is a test. PayPal verifies new linked cards with a small temporary charge at normal hours — it's legit when you initiated it.",
  },
  {
    id: 37,
    merchant: 'Gas Station #412',
    amount: 1.0,
    location: 'Houston, TX',
    time: '11:52 PM',
    category: 'Fuel',
    method: 'chip',
    network: 'visa',
    cardLast4: '4821',
    isFraud: false,
    difficulty: 'hard',
    signals: ['PRE_AUTH', 'SMALL_AMOUNT'],
    explanation:
      "$1 pre-auth holds at gas pumps are standard — they confirm the card before fueling. Don't decline these reflexively.",
  },
  {
    id: 38,
    merchant: 'Gas Station #412',
    amount: 1.0,
    location: 'Houston, TX',
    time: '11:54 PM',
    category: 'Fuel',
    method: 'online',
    network: 'visa',
    cardLast4: '4821',
    isFraud: true,
    difficulty: 'hard',
    signals: ['TEST_CHARGE', 'DUPLICATE', 'CARD_NOT_PRESENT'],
    explanation:
      'Same amount, two minutes after a legit chip pre-auth — but now card-not-present. Your card data was skimmed at the pump and is being tested remotely.',
  },
  {
    id: 39,
    merchant: 'Amazon',
    amount: 67.23,
    location: 'Online',
    time: '3:15 PM',
    category: 'Retail',
    method: 'online',
    network: 'visa',
    cardLast4: '4821',
    isFraud: false,
    difficulty: 'hard',
    signals: ['KNOWN_MERCHANT', 'NORMAL_HOURS'],
    explanation:
      "First of two near-identical charges. Split shipments and pre-auths legitimately duplicate — one charge alone isn't enough to call fraud.",
  },
  {
    id: 40,
    merchant: 'Amazon',
    amount: 67.23,
    location: 'Online',
    time: '3:16 PM',
    category: 'Retail',
    method: 'online',
    network: 'visa',
    cardLast4: '4821',
    isFraud: true,
    difficulty: 'hard',
    signals: ['DUPLICATE'],
    explanation:
      'Exact duplicate one minute later. Either a glitch or a fraudster re-running a captured charge. The second copy is the one to decline.',
  },
  {
    id: 41,
    merchant: 'NetflixAccount-Billing',
    amount: 15.49,
    location: 'Online',
    time: '3:22 AM',
    category: 'Subscription',
    method: 'online',
    network: 'visa',
    cardLast4: '4821',
    isFraud: true,
    difficulty: 'hard',
    signals: ['LOOKALIKE_NAME', 'UNUSUAL_TIME', 'UNKNOWN_MERCHANT'],
    explanation:
      "Looks like Netflix. Isn't Netflix. Real Netflix bills as 'Netflix' — lookalike names are designed to slip past a quick glance.",
  },
  {
    id: 42,
    merchant: 'FreeTrial-Conversion',
    amount: 79.99,
    location: 'Online',
    time: '12:00 AM',
    category: 'Subscription',
    method: 'recurring',
    network: 'visa',
    cardLast4: '4821',
    isFraud: true,
    difficulty: 'hard',
    signals: ['UNKNOWN_MERCHANT', 'HIGH_AMOUNT', 'LOOKALIKE_NAME'],
    explanation:
      "A 'recurring charge' doesn't make it legit. Vague merchant name, high monthly rate — classic free-trial-to-paid dark pattern. These come from harvested card data.",
  },
  {
    id: 43,
    merchant: 'Amazon Prime',
    amount: 14.99,
    location: 'Online',
    time: '12:00 AM',
    category: 'Subscription',
    method: 'recurring',
    network: 'visa',
    cardLast4: '4821',
    isFraud: false,
    difficulty: 'hard',
    signals: ['RECURRING', 'KNOWN_MERCHANT'],
    explanation:
      "Legit recurring charge at expected renewal time, standard Prime price. Don't overcorrect and decline real subscriptions.",
  },
  {
    id: 44,
    merchant: 'Refund-Service.co',
    amount: 250.0,
    location: 'Online',
    time: '2:00 AM',
    category: 'Service',
    method: 'online',
    network: 'visa',
    cardLast4: '4821',
    isFraud: true,
    difficulty: 'hard',
    signals: ['UNKNOWN_MERCHANT', 'UNUSUAL_TIME', 'LOOKALIKE_NAME'],
    explanation:
      "Any merchant with 'refund' in its name is a scam. Real refunds come from the original merchant, never a third-party 'refund service'.",
  },
  {
    id: 45,
    merchant: 'Apple',
    amount: -4.99,
    location: 'Online',
    time: '2:15 PM',
    category: 'Refund',
    method: 'online',
    network: 'mastercard',
    cardLast4: '6677',
    isFraud: false,
    difficulty: 'hard',
    signals: ['REFUND', 'KNOWN_MERCHANT', 'NORMAL_HOURS'],
    explanation:
      'Negative amount = money coming back. Genuine refund from a known merchant at a normal hour.',
  },
  {
    id: 46,
    merchant: 'Tech Support Solutions',
    amount: 399.0,
    location: 'Online',
    time: '6:30 PM',
    category: 'Service',
    method: 'online',
    network: 'visa',
    cardLast4: '4821',
    isFraud: true,
    difficulty: 'hard',
    signals: ['UNKNOWN_MERCHANT', 'HIGH_AMOUNT', 'HIGH_RISK_CATEGORY'],
    explanation:
      "'Tech support' charges from unknown vendors are almost always scams. Microsoft and Apple don't cold-call and don't charge $399 for a fix.",
  },
  {
    id: 47,
    merchant: 'Cash App',
    amount: 500.0,
    location: 'Online',
    time: '1:18 AM',
    category: 'P2P Transfer',
    method: 'online',
    network: 'visa',
    cardLast4: '4821',
    isFraud: true,
    difficulty: 'hard',
    signals: ['UNUSUAL_TIME', 'HIGH_AMOUNT', 'HIGH_RISK_CATEGORY'],
    explanation:
      'P2P transfers at 1 AM to unknown recipients frequently signal account takeover. Real Cash App usage at this hour is rare.',
  },
  {
    id: 48,
    merchant: 'Your Utility Co',
    amount: 142.5,
    location: 'Online',
    time: '8:00 AM',
    category: 'Utilities',
    method: 'recurring',
    network: 'visa',
    cardLast4: '4821',
    isFraud: false,
    difficulty: 'hard',
    signals: ['RECURRING', 'KNOWN_MERCHANT', 'NORMAL_HOURS'],
    explanation:
      'Monthly utility autopay. Reflexively declining recurring bills causes service interruptions — recognize the billing pattern.',
  },
  {
    id: 49,
    merchant: 'iCloud+',
    amount: 9.99,
    location: 'Online',
    time: '12:00 AM',
    category: 'Subscription',
    method: 'recurring',
    network: 'visa',
    cardLast4: '4821',
    isFraud: false,
    difficulty: 'hard',
    signals: ['RECURRING', 'KNOWN_MERCHANT', 'SMALL_AMOUNT'],
    explanation:
      'Standard monthly storage charge at expected billing hour. Easy to miss among the fraud noise.',
  },
  {
    id: 50,
    merchant: 'Electronics Wholesale',
    amount: 899.0,
    location: 'Online',
    time: '4:18 AM',
    category: 'Electronics',
    method: 'online',
    network: 'visa',
    cardLast4: '4821',
    isFraud: true,
    difficulty: 'hard',
    signals: [
      'HIGH_AMOUNT',
      'UNUSUAL_TIME',
      'UNKNOWN_MERCHANT',
      'CARD_NOT_PRESENT',
      'HIGH_RISK_CATEGORY',
    ],
    explanation:
      'Unknown electronics site at 4 AM for nearly $900 — high-resale items, card-not-present, anomalous hour. Every dial pointed at fraud.',
  },
];

const CLASSIC_ROUNDS = 10;
const SPEED_DURATION = 60; // seconds

// ============================================================
// Helpers
// ============================================================
const shuffle = (arr) => {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

const poolFor = (difficulty) =>
  difficulty === 'all'
    ? SCENARIOS
    : SCENARIOS.filter((s) => s.difficulty === difficulty);

const pickClassic = (difficulty) =>
  shuffle(poolFor(difficulty)).slice(0, CLASSIC_ROUNDS);

const nextSpeedScenario = (difficulty, exclude) => {
  const pool = poolFor(difficulty);
  const remaining = pool.filter((s) => !exclude.includes(s.id));
  if (remaining.length === 0) return shuffle(pool)[0]; // cycle if exhausted
  return shuffle(remaining)[0];
};

// ============================================================
// Visual atoms
// ============================================================
const BlinkDot = ({ color = '#ef4444' }) => (
  <motion.span
    className="inline-block w-2 h-2 rounded-full"
    style={{ backgroundColor: color, boxShadow: `0 0 8px ${color}` }}
    animate={{ opacity: [1, 0.3, 1] }}
    transition={{ duration: 1.2, repeat: Infinity }}
  />
);

const NetworkLogo = ({ network }) => {
  if (network === 'visa') {
    return (
      <span
        className="italic font-black text-[#1a1f71] bg-white px-2 py-0.5 tracking-tighter text-sm leading-none"
        style={{ fontFamily: "'Fraunces', serif" }}
      >
        VISA
      </span>
    );
  }
  if (network === 'mastercard') {
    return (
      <span className="flex items-center gap-0 bg-white px-2 py-0.5">
        <span className="w-4 h-4 rounded-full bg-[#eb001b] -mr-1.5" />
        <span className="w-4 h-4 rounded-full bg-[#f79e1b]" />
      </span>
    );
  }
  if (network === 'amex') {
    return (
      <span
        className="font-black text-white bg-[#006fcf] px-2 py-0.5 tracking-widest text-[10px] leading-none"
        style={{ fontFamily: "'JetBrains Mono', monospace" }}
      >
        AMEX
      </span>
    );
  }
  return null;
};

const MethodBadge = ({ method }) => {
  const map = {
    chip: {
      label: 'Chip Transaction',
      color: 'bg-emerald-950/60 text-emerald-300 border-emerald-500/40',
      icon: '▣',
    },
    tap: {
      label: 'Contactless',
      color: 'bg-emerald-950/60 text-emerald-300 border-emerald-500/40',
      icon: ')))',
    },
    swipe: {
      label: 'Magnetic Swipe',
      color: 'bg-amber-950/60 text-amber-300 border-amber-500/40',
      icon: '≋',
    },
    online: {
      label: 'Online / Card-Not-Present',
      color: 'bg-amber-950/60 text-amber-300 border-amber-500/40',
      icon: '⌘',
    },
    'pre-auth': {
      label: 'Pre-Authorization',
      color: 'bg-blue-950/60 text-blue-300 border-blue-500/40',
      icon: '◎',
    },
    recurring: {
      label: 'Recurring Charge',
      color: 'bg-blue-950/60 text-blue-300 border-blue-500/40',
      icon: '↻',
    },
    atm: {
      label: 'ATM Withdrawal',
      color: 'bg-stone-950/60 text-stone-300 border-stone-500/40',
      icon: '$',
    },
  };
  const m = map[method] || map.online;
  return (
    <span
      className={`inline-flex items-center gap-1.5 border px-2 py-1 text-[10px] uppercase tracking-[0.15em] ${m.color}`}
      style={{ fontFamily: "'JetBrains Mono', monospace" }}
    >
      <span className="text-sm leading-none">{m.icon}</span>
      {m.label}
    </span>
  );
};

const SignalPill = ({ signalKey }) => {
  const s = SIGNALS[signalKey];
  if (!s) return null;
  return (
    <span
      className="inline-flex items-center gap-1.5 border px-2 py-1 text-[10px] uppercase tracking-[0.12em]"
      style={{
        borderColor: `${s.color}60`,
        color: s.color,
        backgroundColor: `${s.color}15`,
        fontFamily: "'JetBrains Mono', monospace",
      }}
    >
      <span
        className="w-1 h-1 rounded-full"
        style={{ backgroundColor: s.color }}
      />
      {s.label}
    </span>
  );
};

// ============================================================
// Main app
// ============================================================
export default function FraudSimulator() {
  const [phase, setPhase] = useState('intro');
  const [mode, setMode] = useState(null); // "classic" | "speed"
  const [difficulty, setDifficulty] = useState(null);

  // Classic state
  const [round, setRound] = useState([]);
  const [index, setIndex] = useState(0);
  const [choice, setChoice] = useState(null);
  const [history, setHistory] = useState([]);

  // Speed state
  const [speedCurrent, setSpeedCurrent] = useState(null);
  const [speedSeen, setSpeedSeen] = useState([]);
  const [speedScore, setSpeedScore] = useState(0);
  const [speedTime, setSpeedTime] = useState(SPEED_DURATION);
  const [speedFlash, setSpeedFlash] = useState(null);
  const speedTimerRef = useRef(null);

  const current = round[index];

  // Load Google Fonts once
  useEffect(() => {
    const id = 'fraud-sim-fonts';
    if (document.getElementById(id)) return;
    const link = document.createElement('link');
    link.id = id;
    link.rel = 'stylesheet';
    link.href =
      'https://fonts.googleapis.com/css2?family=Fraunces:ital,wght@0,400;0,600;0,700;0,900;1,700;1,900&family=JetBrains+Mono:wght@400;500;600;700&display=swap';
    document.head.appendChild(link);
  }, []);

  // Speed timer
  useEffect(() => {
    if (mode !== 'speed' || phase !== 'playing') return;
    speedTimerRef.current = setInterval(() => {
      setSpeedTime((t) => {
        if (t <= 1) {
          clearInterval(speedTimerRef.current);
          setPhase('summary');
          return 0;
        }
        return t - 1;
      });
    }, 1000);
    return () => clearInterval(speedTimerRef.current);
  }, [mode, phase]);

  const startClassic = (diff) => {
    setMode('classic');
    setDifficulty(diff);
    setRound(pickClassic(diff));
    setIndex(0);
    setChoice(null);
    setHistory([]);
    setPhase('playing');
  };

  const startSpeed = (diff) => {
    setMode('speed');
    setDifficulty(diff);
    const first = nextSpeedScenario(diff, []);
    setSpeedCurrent(first);
    setSpeedSeen([first.id]);
    setSpeedScore(0);
    setSpeedTime(SPEED_DURATION);
    setSpeedFlash(null);
    setHistory([]);
    setPhase('playing');
  };

  const decideClassic = (c) => {
    const correct =
      (c === 'decline' && current.isFraud) ||
      (c === 'approve' && !current.isFraud);
    setChoice(c);
    setHistory((h) => [...h, { scenario: current, choice: c, correct }]);
    setPhase('result');
  };

  const decideSpeed = useCallback(
    (c) => {
      if (!speedCurrent || phase !== 'playing' || speedFlash) return;
      const correct =
        (c === 'decline' && speedCurrent.isFraud) ||
        (c === 'approve' && !speedCurrent.isFraud);
      const delta = correct ? 2 : -1;
      setSpeedScore((s) => s + delta);
      setHistory((h) => [...h, { scenario: speedCurrent, choice: c, correct }]);
      setSpeedFlash({ correct, delta });

      setTimeout(() => {
        const newSeen = [...speedSeen, speedCurrent.id];
        const next = nextSpeedScenario(difficulty, newSeen);
        setSpeedCurrent(next);
        const poolSize = poolFor(difficulty).length;
        setSpeedSeen(
          newSeen.length >= poolSize ? [next.id] : [...newSeen, next.id]
        );
        setSpeedFlash(null);
      }, 650);
    },
    [speedCurrent, phase, speedSeen, difficulty, speedFlash]
  );

  const nextClassic = () => {
    if (index + 1 >= CLASSIC_ROUNDS) {
      setPhase('summary');
    } else {
      setIndex(index + 1);
      setChoice(null);
      setPhase('playing');
    }
  };

  const goMenu = () => {
    setPhase('modeSelect');
    setMode(null);
    setDifficulty(null);
  };

  const classicScore = history.filter((h) => h.correct).length;

  // ----- PHASES -----

  if (phase === 'intro') {
    return (
      <Shell>
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="max-w-2xl mx-auto px-6 py-16 text-center"
        >
          <div className="flex items-center justify-center gap-3 mb-6">
            <BlinkDot />
            <span
              className="text-[10px] tracking-[0.3em] text-red-400 uppercase"
              style={{ fontFamily: "'JetBrains Mono', monospace" }}
            >
              Fraud Operations Center // Training Mode
            </span>
            <BlinkDot />
          </div>

          <h1
            className="text-6xl md:text-7xl font-black text-white mb-3 leading-[0.95] tracking-tight"
            style={{ fontFamily: "'Fraunces', serif" }}
          >
            Spot the
            <br />
            <span className="italic text-amber-300">Fraud.</span>
          </h1>

          <p
            className="text-stone-400 mb-10 max-w-md mx-auto leading-relaxed"
            style={{ fontFamily: "'Fraunces', serif" }}
          >
            A transaction pings your phone at 2 AM. You have seconds to decide.
            Learn the patterns fraudsters hope you'll miss.
          </p>

          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={() => setPhase('modeSelect')}
            className="px-10 py-4 bg-amber-300 text-stone-950 font-bold tracking-wider uppercase text-sm hover:bg-amber-200 transition-colors"
            style={{ fontFamily: "'JetBrains Mono', monospace" }}
          >
            Clock In →
          </motion.button>
        </motion.div>
      </Shell>
    );
  }

  if (phase === 'modeSelect') {
    return (
      <Shell>
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="max-w-2xl mx-auto px-6 py-16"
        >
          <div
            className="text-[10px] tracking-[0.3em] text-stone-500 uppercase mb-3 text-center"
            style={{ fontFamily: "'JetBrains Mono', monospace" }}
          >
            // Step 1 of 2 — Mode
          </div>
          <h2
            className="text-4xl md:text-5xl font-black text-white mb-10 text-center"
            style={{ fontFamily: "'Fraunces', serif" }}
          >
            Pick your <span className="italic text-amber-300">shift.</span>
          </h2>

          <div className="grid md:grid-cols-2 gap-4">
            <ModeCard
              title="Classic"
              subtitle="10 transactions, take your time"
              desc="Read each alert, make your call, study the why. Built for learning."
              meta="~3 min · 1 pt correct"
              accent="#fcd34d"
              onClick={() => {
                setMode('classic');
                setPhase('difficultySelect');
              }}
            />
            <ModeCard
              title="Speed"
              subtitle="60 seconds, as many as you can"
              desc="No time to second-guess. +2 correct, −1 wrong. Trust the patterns you've learned."
              meta="60s · +2 / −1"
              accent="#ef4444"
              onClick={() => {
                setMode('speed');
                setPhase('difficultySelect');
              }}
            />
          </div>

          <button
            onClick={() => setPhase('intro')}
            className="block mx-auto mt-8 text-[10px] tracking-[0.25em] uppercase text-stone-500 hover:text-stone-300"
            style={{ fontFamily: "'JetBrains Mono', monospace" }}
          >
            ← Back
          </button>
        </motion.div>
      </Shell>
    );
  }

  if (phase === 'difficultySelect') {
    const startFn = mode === 'speed' ? startSpeed : startClassic;
    return (
      <Shell>
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="max-w-3xl mx-auto px-6 py-16"
        >
          <div
            className="text-[10px] tracking-[0.3em] text-stone-500 uppercase mb-3 text-center"
            style={{ fontFamily: "'JetBrains Mono', monospace" }}
          >
            // Step 2 of 2 — Difficulty ·{' '}
            {mode === 'speed' ? 'Speed Mode' : 'Classic Mode'}
          </div>
          <h2
            className="text-4xl md:text-5xl font-black text-white mb-2 text-center"
            style={{ fontFamily: "'Fraunces', serif" }}
          >
            How <span className="italic text-amber-300">tough</span> a shift?
          </h2>
          <p
            className="text-stone-500 text-sm text-center mb-10"
            style={{ fontFamily: "'Fraunces', serif" }}
          >
            {mode === 'speed'
              ? '60 seconds. Every point counts.'
              : '10 transactions. Accuracy wins.'}
          </p>

          <div className="grid md:grid-cols-3 gap-3">
            <DifficultyCard
              level="Easy"
              tag="Rookie"
              desc="Obvious red flags. Weird location, big amount, impossible hour."
              examples={[
                'Vegas gas at 2 AM',
                'Wire to Lagos',
                "Card abroad when you're home",
              ]}
              accent="#10b981"
              onClick={() => startFn('easy')}
            />
            <DifficultyCard
              level="Medium"
              tag="Analyst"
              desc="Travel + normal merchants. You'll need to weigh signals."
              examples={[
                'Hotel abroad at 9 AM',
                'Paris Uber in the evening',
                'Late-night pharmacy',
              ]}
              accent="#f59e0b"
              onClick={() => startFn('medium')}
            />
            <DifficultyCard
              level="Hard"
              tag="Senior Desk"
              desc="Micro tests, duplicates, lookalikes, subscription traps."
              examples={[
                '$0.99 card-test',
                'Duplicate Amazon',
                "'NetflixAccount-Billing'",
              ]}
              accent="#ef4444"
              onClick={() => startFn('hard')}
            />
          </div>

          <div className="mt-3">
            <DifficultyCard
              level="Mixed"
              tag="Full Shift"
              desc="All 50 scenarios, unfiltered. Real-world chaos."
              examples={null}
              accent="#fcd34d"
              onClick={() => startFn('all')}
              wide
            />
          </div>

          <button
            onClick={() => setPhase('modeSelect')}
            className="block mx-auto mt-8 text-[10px] tracking-[0.25em] uppercase text-stone-500 hover:text-stone-300"
            style={{ fontFamily: "'JetBrains Mono', monospace" }}
          >
            ← Back
          </button>
        </motion.div>
      </Shell>
    );
  }

  if (phase === 'playing' && mode === 'classic' && current) {
    return (
      <Shell>
        <div className="max-w-xl mx-auto px-5 py-8">
          <ClassicHeader
            index={index}
            score={classicScore}
            difficulty={difficulty}
          />
          <AnimatePresence mode="wait">
            <motion.div
              key={current.id}
              initial={{ opacity: 0, y: 30, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -30 }}
              transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
            >
              <TransactionCard scenario={current} />
            </motion.div>
          </AnimatePresence>
          <DecisionButtons
            onDecline={() => decideClassic('decline')}
            onApprove={() => decideClassic('approve')}
          />
          <p
            className="text-center text-[10px] tracking-[0.2em] uppercase text-stone-600 mt-6"
            style={{ fontFamily: "'JetBrains Mono', monospace" }}
          >
            Trust your instincts. Read every detail.
          </p>
        </div>
      </Shell>
    );
  }

  if (phase === 'playing' && mode === 'speed' && speedCurrent) {
    const pct = (speedTime / SPEED_DURATION) * 100;
    const timerColor =
      speedTime > 20 ? '#fcd34d' : speedTime > 10 ? '#f59e0b' : '#ef4444';
    return (
      <Shell>
        <div className="max-w-xl mx-auto px-5 py-6">
          <div className="mb-5">
            <div
              className="flex justify-between items-center text-[10px] tracking-[0.25em] uppercase text-stone-500 mb-2"
              style={{ fontFamily: "'JetBrains Mono', monospace" }}
            >
              <span>
                Time Left{' '}
                <span
                  className="text-lg font-black tabular-nums"
                  style={{ color: timerColor }}
                >
                  :{String(speedTime).padStart(2, '0')}
                </span>
              </span>
              <span>
                Score{' '}
                <span
                  className={`text-lg font-black tabular-nums ${
                    speedScore >= 0 ? 'text-emerald-300' : 'text-red-300'
                  }`}
                >
                  {speedScore >= 0 ? `+${speedScore}` : speedScore}
                </span>
              </span>
            </div>
            <div className="h-1 bg-stone-800 relative overflow-hidden">
              <motion.div
                className="h-full"
                style={{ backgroundColor: timerColor }}
                initial={{ width: '100%' }}
                animate={{ width: `${pct}%` }}
                transition={{ duration: 0.5, ease: 'linear' }}
              />
            </div>
          </div>

          <AnimatePresence mode="wait">
            <motion.div
              key={speedCurrent.id}
              initial={{ opacity: 0, x: 60 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -60 }}
              transition={{ duration: 0.25 }}
            >
              <TransactionCard scenario={speedCurrent} compact />
            </motion.div>
          </AnimatePresence>

          <DecisionButtons
            onDecline={() => decideSpeed('decline')}
            onApprove={() => decideSpeed('approve')}
            disabled={!!speedFlash}
          />

          <AnimatePresence>
            {speedFlash && (
              <motion.div
                initial={{ opacity: 0, y: 10, scale: 0.9 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, scale: 0.9 }}
                className="fixed inset-x-0 top-1/3 flex justify-center pointer-events-none z-50"
              >
                <div
                  className={`px-8 py-4 border-2 backdrop-blur-md ${
                    speedFlash.correct
                      ? 'border-emerald-400 bg-emerald-950/80 text-emerald-200'
                      : 'border-red-400 bg-red-950/80 text-red-200'
                  }`}
                  style={{ fontFamily: "'Fraunces', serif" }}
                >
                  <div
                    className="text-[10px] uppercase tracking-[0.3em] mb-1"
                    style={{ fontFamily: "'JetBrains Mono', monospace" }}
                  >
                    {speedFlash.correct ? 'Correct' : 'Missed'}
                  </div>
                  <div className="text-3xl font-black tabular-nums">
                    {speedFlash.delta > 0
                      ? `+${speedFlash.delta}`
                      : speedFlash.delta}
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </Shell>
    );
  }

  if (phase === 'result' && current) {
    const correct =
      (choice === 'decline' && current.isFraud) ||
      (choice === 'approve' && !current.isFraud);
    return (
      <Shell>
        <div className="max-w-xl mx-auto px-5 py-8">
          <ClassicHeader
            index={index}
            score={classicScore}
            difficulty={difficulty}
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.4 }}
            className={`border-2 ${
              correct
                ? 'border-emerald-500/60 bg-emerald-950/20'
                : 'border-red-500/60 bg-red-950/20'
            } p-6`}
          >
            <div className="flex items-start gap-3 mb-4">
              <div
                className={`w-12 h-12 flex-shrink-0 flex items-center justify-center border-2 ${
                  correct
                    ? 'border-emerald-400 text-emerald-300'
                    : 'border-red-400 text-red-300'
                } text-2xl font-black`}
                style={{ fontFamily: "'JetBrains Mono', monospace" }}
              >
                {correct ? '✓' : '✕'}
              </div>
              <div className="flex-1">
                <div
                  className={`text-xs uppercase tracking-[0.3em] ${
                    correct ? 'text-emerald-400' : 'text-red-400'
                  }`}
                  style={{ fontFamily: "'JetBrains Mono', monospace" }}
                >
                  {correct
                    ? current.isFraud
                      ? 'Caught the fraud'
                      : 'Correctly approved'
                    : current.isFraud
                    ? 'You approved a fraudulent charge'
                    : 'You declined a legitimate charge'}
                </div>
                <div
                  className="text-2xl font-black text-white mt-1"
                  style={{ fontFamily: "'Fraunces', serif" }}
                >
                  This was{' '}
                  {current.isFraud ? (
                    <span className="italic text-red-300">fraud.</span>
                  ) : (
                    <span className="italic text-emerald-300">legit.</span>
                  )}
                </div>
              </div>
            </div>

            <div className="border-t border-stone-800 pt-4 mt-4">
              <div
                className="text-[10px] uppercase tracking-[0.25em] text-stone-500 mb-3"
                style={{ fontFamily: "'JetBrains Mono', monospace" }}
              >
                Signal Analysis
              </div>
              <div className="flex flex-wrap gap-1.5 mb-4">
                {current.signals.map((s) => (
                  <SignalPill key={s} signalKey={s} />
                ))}
              </div>
              <p
                className="text-stone-200 leading-relaxed"
                style={{ fontFamily: "'Fraunces', serif" }}
              >
                {current.explanation}
              </p>
            </div>
          </motion.div>

          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.96 }}
            onClick={nextClassic}
            className="w-full mt-5 py-4 bg-amber-300 text-stone-950 font-bold tracking-[0.2em] uppercase text-xs hover:bg-amber-200 transition-colors"
            style={{ fontFamily: "'JetBrains Mono', monospace" }}
          >
            {index + 1 >= CLASSIC_ROUNDS
              ? 'See Results →'
              : 'Next Transaction →'}
          </motion.button>
        </div>
      </Shell>
    );
  }

  if (phase === 'summary') {
    return (
      <SummaryScreen
        mode={mode}
        difficulty={difficulty}
        history={history}
        classicScore={classicScore}
        speedScore={speedScore}
        onReplay={() =>
          mode === 'speed' ? startSpeed(difficulty) : startClassic(difficulty)
        }
        onMenu={goMenu}
      />
    );
  }

  return null;
}

// ============================================================
// Components
// ============================================================

function Shell({ children }) {
  return (
    <div
      className="min-h-screen w-full relative overflow-hidden"
      style={{ background: '#000' }}
    >
      <div className="relative z-10">{children}</div>
    </div>
  );
}

function ClassicHeader({ index, score, difficulty }) {
  return (
    <div className="mb-6">
      <div
        className="flex justify-between items-center text-[10px] tracking-[0.25em] uppercase text-stone-500 mb-2"
        style={{ fontFamily: "'JetBrains Mono', monospace" }}
      >
        <span>
          Txn{' '}
          <span className="text-amber-300">
            {String(index + 1).padStart(2, '0')}
          </span>{' '}
          / {CLASSIC_ROUNDS}
        </span>
        <span className="flex items-center gap-3">
          <span className="text-stone-600">Difficulty: {difficulty}</span>
          <span>
            Score <span className="text-emerald-300">{score}</span>
          </span>
        </span>
      </div>
      <div className="flex gap-1">
        {Array.from({ length: CLASSIC_ROUNDS }).map((_, i) => (
          <div
            key={i}
            className={`h-1 flex-1 ${
              i < index
                ? 'bg-amber-300'
                : i === index
                ? 'bg-stone-500'
                : 'bg-stone-800'
            }`}
          />
        ))}
      </div>
    </div>
  );
}

function DecisionButtons({ onDecline, onApprove, disabled }) {
  return (
    <div className="grid grid-cols-2 gap-3 mt-6">
      <motion.button
        whileHover={disabled ? {} : { scale: 1.02 }}
        whileTap={disabled ? {} : { scale: 0.96 }}
        onClick={onDecline}
        disabled={disabled}
        className="py-5 border-2 border-red-500/60 bg-red-950/30 text-red-300 font-bold tracking-widest uppercase text-xs hover:bg-red-900/50 hover:border-red-400 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
        style={{ fontFamily: "'JetBrains Mono', monospace" }}
      >
        ✕ Decline
      </motion.button>
      <motion.button
        whileHover={disabled ? {} : { scale: 1.02 }}
        whileTap={disabled ? {} : { scale: 0.96 }}
        onClick={onApprove}
        disabled={disabled}
        className="py-5 border-2 border-emerald-500/60 bg-emerald-950/30 text-emerald-300 font-bold tracking-widest uppercase text-xs hover:bg-emerald-900/50 hover:border-emerald-400 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
        style={{ fontFamily: "'JetBrains Mono', monospace" }}
      >
        ✓ Approve
      </motion.button>
    </div>
  );
}

function TransactionCard({ scenario, compact }) {
  const showPreAuthTag =
    scenario.category === 'Hotel' && scenario.method === 'chip';
  return (
    <div
      className="border border-stone-700 bg-stone-950/80 backdrop-blur relative overflow-hidden"
      style={{
        boxShadow:
          '0 30px 80px -20px rgba(239,68,68,0.15), 0 0 0 1px rgba(255,255,255,0.02) inset',
      }}
    >
      {/* Top strip */}
      <div
        className="flex items-center justify-between px-5 py-2.5 bg-red-950/40 border-b border-red-500/30"
        style={{ fontFamily: "'JetBrains Mono', monospace" }}
      >
        <div className="flex items-center gap-2">
          <BlinkDot />
          <span className="text-[10px] tracking-[0.3em] uppercase text-red-300 font-semibold">
            Transaction Alert
          </span>
        </div>
        <span className="text-[10px] tracking-wider text-stone-500">
          REF #{String(scenario.id).padStart(6, '0')}
        </span>
      </div>

      {/* Card strip */}
      <div
        className="flex items-center justify-between px-5 py-3 border-b border-stone-800 bg-stone-950/60"
        style={{ fontFamily: "'JetBrains Mono', monospace" }}
      >
        <div className="flex items-center gap-2.5">
          <NetworkLogo network={scenario.network} />
          <span className="text-[11px] text-stone-400 tracking-wider">
            •••• •••• ••••{' '}
            <span className="text-white">{scenario.cardLast4}</span>
          </span>
        </div>
        <MethodBadge method={scenario.method} />
      </div>

      {/* Amount hero */}
      <div
        className={`px-6 ${
          compact ? 'pt-5 pb-4' : 'pt-7 pb-5'
        } text-center border-b border-stone-800`}
      >
        <div
          className="text-[10px] uppercase tracking-[0.3em] text-stone-500 mb-2 flex items-center justify-center gap-2"
          style={{ fontFamily: "'JetBrains Mono', monospace" }}
        >
          {scenario.amount < 0 ? 'Refund Pending' : 'Pending Authorization'}
          {showPreAuthTag && (
            <span className="text-blue-300 border border-blue-500/40 bg-blue-950/40 px-1.5 py-0.5 text-[9px]">
              PRE-AUTH
            </span>
          )}
        </div>
        <div
          className={`${
            compact ? 'text-5xl' : 'text-6xl md:text-7xl'
          } font-black tabular-nums leading-none ${
            scenario.amount < 0 ? 'text-emerald-300' : 'text-white'
          }`}
          style={{ fontFamily: "'Fraunces', serif" }}
        >
          <span className="text-stone-500 text-4xl align-top mr-1">
            {scenario.amount < 0 ? '-$' : '$'}
          </span>
          {Math.abs(scenario.amount).toFixed(2)}
        </div>
      </div>

      {/* Merchant */}
      <div
        className={`px-6 ${
          compact ? 'py-3' : 'py-5'
        } border-b border-stone-800`}
      >
        <div
          className="text-[10px] uppercase tracking-[0.25em] text-stone-500 mb-1"
          style={{ fontFamily: "'JetBrains Mono', monospace" }}
        >
          Merchant
        </div>
        <div
          className={`${
            compact ? 'text-xl' : 'text-2xl'
          } text-white font-semibold`}
          style={{ fontFamily: "'Fraunces', serif" }}
        >
          {scenario.merchant}
        </div>
        <div
          className="text-xs text-stone-500 mt-1 tracking-wider uppercase"
          style={{ fontFamily: "'JetBrains Mono', monospace" }}
        >
          {scenario.category}
        </div>
      </div>

      {/* Location / time */}
      <div
        className="grid grid-cols-2 divide-x divide-stone-800"
        style={{ fontFamily: "'JetBrains Mono', monospace" }}
      >
        <div className="px-6 py-4">
          <div className="text-[10px] uppercase tracking-[0.25em] text-stone-500 mb-1">
            Location
          </div>
          <div className="text-white text-sm">{scenario.location}</div>
        </div>
        <div className="px-6 py-4">
          <div className="text-[10px] uppercase tracking-[0.25em] text-stone-500 mb-1">
            Time
          </div>
          <div className="text-white text-sm">{scenario.time}</div>
        </div>
      </div>
    </div>
  );
}

function ModeCard({ title, subtitle, desc, meta, onClick, accent }) {
  return (
    <motion.button
      whileHover={{ y: -4 }}
      onClick={onClick}
      className="text-left border border-stone-700 bg-stone-950/80 p-6 hover:border-stone-500 transition-colors relative overflow-hidden"
    >
      <div
        className="absolute top-0 left-0 w-full h-1"
        style={{ backgroundColor: accent }}
      />
      <div
        className="text-[10px] tracking-[0.3em] uppercase mb-1"
        style={{ color: accent, fontFamily: "'JetBrains Mono', monospace" }}
      >
        {meta}
      </div>
      <h3
        className="text-3xl font-black text-white mb-1"
        style={{ fontFamily: "'Fraunces', serif" }}
      >
        {title}
      </h3>
      <div
        className="text-sm italic text-stone-400 mb-3"
        style={{ fontFamily: "'Fraunces', serif" }}
      >
        {subtitle}
      </div>
      <p className="text-sm text-stone-400 leading-relaxed">{desc}</p>
    </motion.button>
  );
}

function DifficultyCard({ level, tag, desc, examples, accent, onClick, wide }) {
  return (
    <motion.button
      whileHover={{ y: -3 }}
      whileTap={{ scale: 0.98 }}
      onClick={onClick}
      className={`text-left border border-stone-700 bg-stone-950/80 p-5 hover:border-stone-500 transition-colors relative overflow-hidden ${
        wide ? 'w-full' : ''
      }`}
    >
      <div
        className="absolute top-0 left-0 w-full h-0.5"
        style={{ backgroundColor: accent }}
      />
      <div className="flex items-baseline justify-between mb-2">
        <h4
          className="text-2xl font-black text-white"
          style={{ fontFamily: "'Fraunces', serif" }}
        >
          {level}
        </h4>
        <span
          className="text-[9px] tracking-[0.25em] uppercase"
          style={{ color: accent, fontFamily: "'JetBrains Mono', monospace" }}
        >
          {tag}
        </span>
      </div>
      <p className="text-xs text-stone-400 leading-snug mb-3">{desc}</p>
      {examples && (
        <div className="space-y-1">
          {examples.map((ex) => (
            <div
              key={ex}
              className="text-[10px] text-stone-500 flex items-center gap-1.5"
              style={{ fontFamily: "'JetBrains Mono', monospace" }}
            >
              <span style={{ color: accent }}>›</span>
              {ex}
            </div>
          ))}
        </div>
      )}
    </motion.button>
  );
}

function SummaryScreen({
  mode,
  difficulty,
  history,
  classicScore,
  speedScore,
  onReplay,
  onMenu,
}) {
  const total = history.length;
  const correct = history.filter((h) => h.correct).length;
  const accuracy = total > 0 ? Math.round((correct / total) * 100) : 0;
  const missed = history.filter((h) => !h.correct);
  const missedFraud = missed.filter((h) => h.scenario.isFraud);
  const falseAlarms = missed.filter((h) => !h.scenario.isFraud);

  // Blind-spot analysis: which signals appeared most in missed scenarios?
  const signalTally = {};
  missed.forEach((h) =>
    h.scenario.signals.forEach((s) => {
      signalTally[s] = (signalTally[s] || 0) + 1;
    })
  );
  const topMissedSignals = Object.entries(signalTally)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3);

  let grade, gradeColor, verdict;
  if (accuracy >= 90) {
    grade = 'A';
    gradeColor = 'text-emerald-300';
    verdict = "Exceptional. You'd thrive on a fraud desk.";
  } else if (accuracy >= 75) {
    grade = 'B';
    gradeColor = 'text-emerald-300';
    verdict = 'Strong instincts. A few edge cases slipped by.';
  } else if (accuracy >= 60) {
    grade = 'C';
    gradeColor = 'text-amber-300';
    verdict = 'Decent baseline. Watch the subtle signals.';
  } else {
    grade = 'D';
    gradeColor = 'text-red-300';
    verdict = 'Fraudsters would eat well tonight. Study the patterns.';
  }

  return (
    <Shell>
      <div className="max-w-2xl mx-auto px-5 py-12">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <div
            className="text-[10px] tracking-[0.3em] text-stone-500 uppercase mb-2"
            style={{ fontFamily: "'JetBrains Mono', monospace" }}
          >
            // Shift Report · {mode === 'speed' ? 'Speed Mode' : 'Classic'} ·{' '}
            {difficulty}
          </div>
          <h2
            className="text-5xl font-black text-white mb-1"
            style={{ fontFamily: "'Fraunces', serif" }}
          >
            End of <span className="italic text-amber-300">watch.</span>
          </h2>
          <p
            className="text-stone-400 mb-8"
            style={{ fontFamily: "'Fraunces', serif" }}
          >
            {verdict}
          </p>

          {mode === 'speed' ? (
            <div className="grid grid-cols-3 gap-3 mb-6">
              <StatBox
                label="Net Score"
                value={speedScore >= 0 ? `+${speedScore}` : speedScore}
                highlight={gradeColor}
              />
              <StatBox label="Transactions" value={total} />
              <StatBox
                label="Accuracy"
                value={`${accuracy}%`}
                highlight={gradeColor}
              />
            </div>
          ) : (
            <div className="grid grid-cols-3 gap-3 mb-6">
              <StatBox
                label="Score"
                value={`${classicScore}/${CLASSIC_ROUNDS}`}
                highlight={gradeColor}
              />
              <StatBox
                label="Accuracy"
                value={`${accuracy}%`}
                highlight={gradeColor}
              />
              <StatBox label="Grade" value={grade} highlight={gradeColor} big />
            </div>
          )}

          <div className="grid grid-cols-2 gap-3 mb-6">
            <div className="border border-stone-800 bg-stone-950/60 p-4">
              <div
                className="text-[10px] uppercase tracking-[0.2em] text-red-400 mb-1"
                style={{ fontFamily: "'JetBrains Mono', monospace" }}
              >
                Missed Fraud
              </div>
              <div
                className="text-3xl font-black text-white"
                style={{ fontFamily: "'Fraunces', serif" }}
              >
                {missedFraud.length}
              </div>
              <div className="text-[11px] text-stone-500 mt-1">
                Fraud you approved
              </div>
            </div>
            <div className="border border-stone-800 bg-stone-950/60 p-4">
              <div
                className="text-[10px] uppercase tracking-[0.2em] text-amber-300 mb-1"
                style={{ fontFamily: "'JetBrains Mono', monospace" }}
              >
                False Alarms
              </div>
              <div
                className="text-3xl font-black text-white"
                style={{ fontFamily: "'Fraunces', serif" }}
              >
                {falseAlarms.length}
              </div>
              <div className="text-[11px] text-stone-500 mt-1">
                Legit you declined
              </div>
            </div>
          </div>

          {topMissedSignals.length > 0 && (
            <div className="border border-stone-800 bg-stone-950/60 p-5 mb-6">
              <div
                className="text-[10px] uppercase tracking-[0.25em] text-stone-500 mb-3"
                style={{ fontFamily: "'JetBrains Mono', monospace" }}
              >
                // Your blind spots — signals that tripped you up most
              </div>
              <div className="space-y-2">
                {topMissedSignals.map(([sig, count]) => {
                  const s = SIGNALS[sig];
                  return (
                    <div
                      key={sig}
                      className="flex items-center justify-between"
                    >
                      <div className="flex items-center gap-2">
                        <span
                          className="w-1.5 h-1.5 rounded-full"
                          style={{ backgroundColor: s.color }}
                        />
                        <span
                          className="text-sm text-white"
                          style={{ fontFamily: "'Fraunces', serif" }}
                        >
                          {s.label}
                        </span>
                      </div>
                      <span
                        className="text-xs text-stone-500 tabular-nums"
                        style={{ fontFamily: "'JetBrains Mono', monospace" }}
                      >
                        missed × {count}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {missed.length > 0 && (
            <div className="mb-8">
              <div
                className="text-[10px] uppercase tracking-[0.25em] text-stone-500 mb-3"
                style={{ fontFamily: "'JetBrains Mono', monospace" }}
              >
                // Review every miss
              </div>
              <div className="space-y-2">
                {missed.map((h, i) => (
                  <div
                    key={i}
                    className="border border-stone-800 bg-stone-950/40 p-3"
                    style={{ fontFamily: "'Fraunces', serif" }}
                  >
                    <div className="flex justify-between items-start mb-1.5">
                      <span className="text-white font-semibold text-sm">
                        {h.scenario.merchant}
                        <span className="text-stone-500 font-normal ml-2">
                          ${Math.abs(h.scenario.amount).toFixed(2)}
                        </span>
                      </span>
                      <span
                        className={`text-[10px] uppercase tracking-wider px-2 py-0.5 ${
                          h.scenario.isFraud
                            ? 'text-red-300 border border-red-500/40'
                            : 'text-emerald-300 border border-emerald-500/40'
                        }`}
                        style={{ fontFamily: "'JetBrains Mono', monospace" }}
                      >
                        {h.scenario.isFraud ? 'was fraud' : 'was legit'}
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-1 mb-2">
                      {h.scenario.signals.map((s) => (
                        <SignalPill key={s} signalKey={s} />
                      ))}
                    </div>
                    <p className="text-stone-400 text-[13px] leading-snug">
                      {h.scenario.explanation}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.96 }}
              onClick={onReplay}
              className="py-4 bg-amber-300 text-stone-950 font-bold tracking-[0.2em] uppercase text-xs hover:bg-amber-200 transition-colors"
              style={{ fontFamily: "'JetBrains Mono', monospace" }}
            >
              Replay ↻
            </motion.button>
            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.96 }}
              onClick={onMenu}
              className="py-4 border border-stone-700 bg-stone-950/60 text-stone-300 font-bold tracking-[0.2em] uppercase text-xs hover:border-stone-500 transition-colors"
              style={{ fontFamily: "'JetBrains Mono', monospace" }}
            >
              Change Mode
            </motion.button>
          </div>
        </motion.div>
      </div>
    </Shell>
  );
}

function StatBox({ label, value, highlight = 'text-white', big = false }) {
  return (
    <div className="border border-stone-800 bg-stone-950/60 p-4 text-center">
      <div
        className="text-[10px] uppercase tracking-[0.25em] text-stone-500 mb-1"
        style={{ fontFamily: "'JetBrains Mono', monospace" }}
      >
        {label}
      </div>
      <div
        className={`${
          big ? 'text-5xl' : 'text-3xl'
        } font-black ${highlight} tabular-nums`}
        style={{ fontFamily: "'Fraunces', serif" }}
      >
        {value}
      </div>
    </div>
  );
}
