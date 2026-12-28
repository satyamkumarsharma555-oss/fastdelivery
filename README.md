# FastDelivery — Aurangabad District, Bihar

**Tagline:** *"Your District, Our Delivery – Fast & Reliable!"*

A modern, responsive hyperlocal instant parcel delivery web application built exclusively for **Aurangabad District, Bihar, India** using React, Tailwind CSS, OpenStreetMap (Leaflet), and Supabase.

## Features
- **District-Restricted Maps & Locations**: Pickup and drop validation across all 11 blocks, towns, and villages of Aurangabad District, Bihar.
- **Email OTP Authentication**: Secure signup, 6-digit email OTP verification, password reset via OTP, and session management via Supabase Auth.
- **Rapido-Style Booking & Fare Calculator**: Distance + weight + base fare calculation, parcel photo upload, and COD / UPI / configurable Razorpay support.
- **Live Delivery Tracking**: 6-step milestone timeline with Supabase Realtime updates and OpenStreetMap tracking.
- **User, Delivery Partner & Admin Dashboards**: Separate role-based portals for customers, verified riders, and district administrators.

## Local Setup
1. Copy `.env.example` to `.env` and fill in your Supabase & Razorpay keys.
2. Install dependencies:
   ```bash
   npm install
   ```
3. Start the development server:
   ```bash
   npm run dev
   ```
