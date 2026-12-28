import React, { useState, useEffect, useCallback } from 'react';
import { AuthProvider } from './context/AuthContext';
import { supabase } from './lib/supabase';
import { DEFAULT_SERVICE_AREAS } from './lib/aurangabad';
import Navbar from './components/Navbar';
import AuthModal from './components/AuthModal';
import HomePage from './pages/HomePage';
import BookDeliveryPage from './pages/BookDeliveryPage';
import TrackingPage from './pages/TrackingPage';
import UserDashboardPage from './pages/UserDashboardPage';
import PartnerDashboardPage from './pages/PartnerDashboardPage';
import AdminDashboardPage from './pages/AdminDashboardPage';
import { PackageCheck, MapPin, Phone, Mail } from 'lucide-react';

function AppShell() {
  const [page, setPage] = useState('home');
  const [authModal, setAuthModal] = useState({ open: false, mode: 'login' });
  const [serviceAreas, setServiceAreas] = useState(DEFAULT_SERVICE_AREAS);
  const [pricingConfig, setPricingConfig] = useState({
    base_fare: 25,
    per_km_rate: 8,
    min_fare: 30,
    weight_surcharge_per_kg: 5,
    free_weight_kg: 2,
    platform_fee: 5,
  });

  const [prefillPickup, setPrefillPickup] = useState(null);
  const [prefillDrop, setPrefillDrop] = useState(null);
  const [trackBookingId, setTrackBookingId] = useState(null);

  const loadConfig = useCallback(async () => {
    if (!supabase) return;
    const [aRes, pRes] = await Promise.all([
      supabase.from('fd_service_areas').select('*').order('name'),
      supabase.from('fd_pricing_config').select('*').eq('id', 1).maybeSingle(),
    ]);
    if (aRes.data?.length) setServiceAreas(aRes.data);
    if (pRes.data) setPricingConfig(pRes.data);
  }, []);

  useEffect(() => {
    loadConfig();
  }, [loadConfig]);

  const openAuth = (mode = 'login') => setAuthModal({ open: true, mode });

  const handleStartBooking = (pickup, drop) => {
    setPrefillPickup(pickup);
    setPrefillDrop(drop);
    setPage('book');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleBookingCreated = (booking) => {
    setTrackBookingId(booking.id);
    setPage('track');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleTrackBooking = (bookingId) => {
    setTrackBookingId(bookingId);
    setPage('track');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F4F6F9]">
      <Navbar
        currentPage={page}
        onNavigate={(p) => {
          setPage(p);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onOpenAuth={openAuth}
      />

      <main className="flex-1">
        {page === 'home' && (
          <HomePage
            serviceAreas={serviceAreas}
            pricingConfig={pricingConfig}
            onStartBooking={handleStartBooking}
            onNavigate={setPage}
            onOpenAuth={openAuth}
          />
        )}
        {page === 'book' && (
          <BookDeliveryPage
            initialPickup={prefillPickup}
            initialDrop={prefillDrop}
            serviceAreas={serviceAreas}
            pricingConfig={pricingConfig}
            onOpenAuth={openAuth}
            onBookingCreated={handleBookingCreated}
          />
        )}
        {page === 'track' && (
          <TrackingPage initialBookingId={trackBookingId} onOpenAuth={openAuth} />
        )}
        {page === 'dashboard' && (
          <UserDashboardPage
            serviceAreas={serviceAreas}
            onTrackBooking={handleTrackBooking}
            onNavigate={setPage}
          />
        )}
        {page === 'partner' && <PartnerDashboardPage onOpenAuth={openAuth} />}
        {page === 'admin' && (
          <AdminDashboardPage
            onPricingUpdated={loadConfig}
            onAreasUpdated={loadConfig}
          />
        )}
      </main>

      <footer className="bg-[#0A2540] text-slate-300 border-t border-slate-800 mt-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 grid grid-cols-1 md:grid-cols-3 gap-8">
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-white font-extrabold text-lg">
              <PackageCheck className="w-5 h-5 text-[#FF6B00]" />
              Fast<span className="text-[#FF6B00]">Delivery</span>
            </div>
            <p className="text-xs text-slate-400">
              Your District, Our Delivery – Fast &amp; Reliable! Exclusively built for
              Aurangabad District, Bihar.
            </p>
          </div>
          <div className="space-y-1.5 text-xs">
            <p className="font-bold text-white uppercase tracking-wider mb-2">Service Area</p>
            <p className="flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-[#FF6B00]" /> Aurangabad, Daudnagar,
              Nabinagar, Rafiganj, Obra, Barun, Deo, Kutumba, Madanpur, Goh &amp; Haspura
            </p>
          </div>
          <div className="space-y-1.5 text-xs">
            <p className="font-bold text-white uppercase tracking-wider mb-2">Contact</p>
            <p className="flex items-center gap-1.5">
              <Mail className="w-3.5 h-3.5 text-[#FF6B00]" /> support@fastdelivery-aurangabad.in
            </p>
            <p className="flex items-center gap-1.5">
              <Phone className="w-3.5 h-3.5 text-[#FF6B00]" /> Aurangabad District Support Desk
            </p>
          </div>
        </div>
      </footer>

      <AuthModal
        isOpen={authModal.open}
        initialMode={authModal.mode}
        onClose={() => setAuthModal({ ...authModal, open: false })}
      />
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <AppShell />
    </AuthProvider>
  );
}
