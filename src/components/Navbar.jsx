import React, { useState } from 'react';
import {
  PackageCheck,
  Menu,
  X,
  User,
  Bike,
  ShieldCheck,
  LogOut,
  MapPin,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function Navbar({ currentPage, onNavigate, onOpenAuth }) {
  const { user, profile, signOut } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);

  const navItems = [
    { id: 'home', label: 'Home' },
    { id: 'book', label: 'Book Delivery' },
    { id: 'track', label: 'Track Parcel' },
  ];

  const handleNav = (id) => {
    onNavigate(id);
    setMobileOpen(false);
  };

  return (
    <header className="sticky top-0 z-50 bg-white/95 backdrop-blur-md border-b border-slate-200/80 shadow-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Brand Logo */}
          <button
            onClick={() => handleNav('home')}
            className="flex items-center gap-2.5 group focus:outline-none"
          >
            <div className="w-10 h-10 rounded-xl bg-[#0A2540] flex items-center justify-center shadow-md group-hover:bg-[#133B66] transition">
              <PackageCheck className="w-6 h-6 text-[#FF6B00]" />
            </div>
            <div className="text-left">
              <div className="flex items-center gap-1.5">
                <span className="text-xl font-extrabold tracking-tight text-[#0A2540]">
                  Fast<span className="text-[#FF6B00]">Delivery</span>
                </span>
                <span className="hidden sm:inline-flex items-center gap-0.5 text-[10px] font-bold uppercase tracking-wider bg-orange-50 text-[#FF6B00] border border-orange-200 px-2 py-0.5 rounded-full">
                  <MapPin className="w-2.5 h-2.5" /> Aurangabad
                </span>
              </div>
              <p className="text-[11px] text-slate-500 font-medium hidden sm:block">
                Your District, Our Delivery – Fast &amp; Reliable!
              </p>
            </div>
          </button>

          {/* Desktop Navigation */}
          <nav className="hidden md:flex items-center gap-1">
            {navItems.map((item) => (
              <button
                key={item.id}
                onClick={() => handleNav(item.id)}
                className={`px-4 py-2 rounded-xl text-sm font-semibold transition ${
                  currentPage === item.id
                    ? 'bg-[#0A2540] text-white'
                    : 'text-slate-700 hover:bg-slate-100 hover:text-[#0A2540]'
                }`}
              >
                {item.label}
              </button>
            ))}

            {user && (
              <>
                <button
                  onClick={() => handleNav('dashboard')}
                  className={`px-4 py-2 rounded-xl text-sm font-semibold transition flex items-center gap-1.5 ${
                    currentPage === 'dashboard'
                      ? 'bg-[#0A2540] text-white'
                      : 'text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <User className="w-4 h-4" /> My Account
                </button>
                <button
                  onClick={() => handleNav('partner')}
                  className={`px-4 py-2 rounded-xl text-sm font-semibold transition flex items-center gap-1.5 ${
                    currentPage === 'partner'
                      ? 'bg-[#FF6B00] text-white'
                      : 'text-slate-700 hover:bg-orange-50 hover:text-[#FF6B00]'
                  }`}
                >
                  <Bike className="w-4 h-4" /> Partner Hub
                </button>
                {profile?.role === 'admin' && (
                  <button
                    onClick={() => handleNav('admin')}
                    className={`px-4 py-2 rounded-xl text-sm font-semibold transition flex items-center gap-1.5 ${
                      currentPage === 'admin'
                        ? 'bg-emerald-700 text-white'
                        : 'text-emerald-700 hover:bg-emerald-50'
                    }`}
                  >
                    <ShieldCheck className="w-4 h-4" /> Admin
                  </button>
                )}
              </>
            )}
          </nav>

          {/* Desktop Auth Actions */}
          <div className="hidden md:flex items-center gap-2.5">
            {!user ? (
              <>
                <button
                  onClick={() => onOpenAuth('login')}
                  className="px-4 py-2 rounded-xl text-sm font-bold text-[#0A2540] border border-slate-200 hover:bg-slate-50 transition"
                >
                  Login
                </button>
                <button
                  onClick={() => onOpenAuth('signup')}
                  className="px-4 py-2 rounded-xl text-sm font-bold bg-[#FF6B00] text-white hover:bg-[#E55A00] shadow-sm transition"
                >
                  Sign Up
                </button>
              </>
            ) : (
              <div className="flex items-center gap-3">
                <div className="text-right">
                  <p className="text-xs font-bold text-[#0A2540] leading-tight">
                    {profile?.full_name || user.email}
                  </p>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[#FF6B00]">
                    {profile?.role || 'customer'}
                  </p>
                </div>
                <button
                  onClick={signOut}
                  title="Logout"
                  className="p-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-red-50 hover:text-red-600 hover:border-red-200 transition"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>

          {/* Mobile Menu Toggle */}
          <button
            onClick={() => setMobileOpen(!mobileOpen)}
            className="md:hidden p-2 rounded-xl text-[#0A2540] hover:bg-slate-100"
            aria-label="Toggle Menu"
          >
            {mobileOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="md:hidden border-t border-slate-200 bg-white px-4 py-4 space-y-2 shadow-lg">
          {navItems.map((item) => (
            <button
              key={item.id}
              onClick={() => handleNav(item.id)}
              className={`w-full text-left px-4 py-2.5 rounded-xl text-sm font-semibold ${
                currentPage === item.id
                  ? 'bg-[#0A2540] text-white'
                  : 'text-slate-700 hover:bg-slate-100'
              }`}
            >
              {item.label}
            </button>
          ))}
          {user ? (
            <>
              <button
                onClick={() => handleNav('dashboard')}
                className="w-full text-left px-4 py-2.5 rounded-xl text-sm font-semibold text-slate-700 hover:bg-slate-100 flex items-center gap-2"
              >
                <User className="w-4 h-4" /> My Account
              </button>
              <button
                onClick={() => handleNav('partner')}
                className="w-full text-left px-4 py-2.5 rounded-xl text-sm font-semibold text-slate-700 hover:bg-orange-50 flex items-center gap-2"
              >
                <Bike className="w-4 h-4 text-[#FF6B00]" /> Partner Hub
              </button>
              {profile?.role === 'admin' && (
                <button
                  onClick={() => handleNav('admin')}
                  className="w-full text-left px-4 py-2.5 rounded-xl text-sm font-semibold text-emerald-700 hover:bg-emerald-50 flex items-center gap-2"
                >
                  <ShieldCheck className="w-4 h-4" /> Admin Panel
                </button>
              )}
              <button
                onClick={() => {
                  signOut();
                  setMobileOpen(false);
                }}
                className="w-full text-left px-4 py-2.5 rounded-xl text-sm font-semibold text-red-600 hover:bg-red-50 flex items-center gap-2"
              >
                <LogOut className="w-4 h-4" /> Logout
              </button>
            </>
          ) : (
            <div className="pt-2 flex gap-2">
              <button
                onClick={() => {
                  setMobileOpen(false);
                  onOpenAuth('login');
                }}
                className="flex-1 py-2.5 rounded-xl text-sm font-bold border border-slate-200 text-[#0A2540]"
              >
                Login
              </button>
              <button
                onClick={() => {
                  setMobileOpen(false);
                  onOpenAuth('signup');
                }}
                className="flex-1 py-2.5 rounded-xl text-sm font-bold bg-[#FF6B00] text-white"
              >
                Sign Up
              </button>
            </div>
          )}
        </div>
      )}
    </header>
  );
}
