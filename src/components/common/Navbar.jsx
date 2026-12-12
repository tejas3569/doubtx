import React, { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  Bell,
  Menu,
  X,
  Search,
  LogOut,
  User,
  ShieldCheck,
  PlusCircle,
  Compass,
  LayoutDashboard,
  Sparkles,
} from 'lucide-react';
import { BrandLogo } from './BrandLogo';
import { useAuth } from '../../context/AuthContext';
import { useMarketplace } from '../../context/MarketplaceContext';
import { formatDateTime } from '../../utils/formatters';

export function Navbar() {
  const { currentUser, logout, isLiveBackend } = useAuth();
  const { notifications, actions } = useMarketplace();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const navigate = useNavigate();

  const myNotifs = currentUser
    ? notifications.filter((n) => n.userId === currentUser.uid)
    : [];
  const unreadCount = myNotifs.filter((n) => !n.read).length;

  const handleSearch = (e) => {
    e.preventDefault();
    navigate(`/marketplace${searchTerm.trim() ? `?q=${encodeURIComponent(searchTerm.trim())}` : ''}`);
    setMobileOpen(false);
  };

  const handleLogout = async () => {
    await logout();
    setMobileOpen(false);
    navigate('/');
  };

  const navLinkClass = ({ isActive }) =>
    `whitespace-nowrap text-sm font-medium transition-colors ${
      isActive ? 'text-[#F2B8C6] underline decoration-[#6D001A] decoration-2 underline-offset-8' : 'text-zinc-300 hover:text-white'
    }`;

  return (
    <header className="sticky top-0 z-40 border-b border-white/10 bg-[#000000]/95 backdrop-blur-xl">
      {!isLiveBackend && (
        <div className="border-b border-[#6D001A] bg-[#6D001A]/40 px-4 py-1.5 text-center text-xs text-white">
          <span className="font-semibold text-[#F2B8C6]">Interactive Demo Sandbox Mode</span> — Supabase env keys not set. Data persists in your browser &amp; INR payments run in simulated development mode.
        </div>
      )}

      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6 lg:px-8">
        <Link to="/" className="shrink-0">
          <BrandLogo showTagline />
        </Link>

        {/* Desktop Search (shown on xl+ so nav items stay spacious on laptops) */}
        <form onSubmit={handleSearch} className="hidden max-w-xs flex-1 xl:flex">
          <div className="relative w-full">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search doubts, subjects, topics..."
              className="w-full rounded-full border border-white/15 bg-[#121214] py-1.5 pl-9 pr-4 text-sm text-white placeholder:text-zinc-500 focus:border-[#E85D75] focus:outline-none"
            />
          </div>
        </form>

        {/* Desktop Navigation */}
        <nav className="hidden items-center gap-5 md:flex lg:gap-6">
          <NavLink to="/marketplace" className={navLinkClass}>
            Marketplace
          </NavLink>
          {currentUser && ['learner', 'both'].includes(currentUser.role) && (
            <>
              <NavLink to="/learner" className={navLinkClass}>
                Learner Hub
              </NavLink>
              <NavLink to="/upload-doubt" className={navLinkClass}>
                Ask Doubt
              </NavLink>
            </>
          )}
          {currentUser && ['explainer', 'both'].includes(currentUser.role) && (
            <NavLink to="/explainer" className={navLinkClass}>
              Explainer Hub
            </NavLink>
          )}
          {currentUser?.isAdmin && (
            <NavLink to="/admin" className={navLinkClass}>
              Admin
            </NavLink>
          )}
        </nav>

        {/* Right Controls */}
        <div className="hidden items-center gap-3 md:flex">
          {currentUser ? (
            <>
              {/* Notifications */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setNotifOpen((v) => !v)}
                  aria-label="Notifications"
                  className="relative rounded-full border border-white/15 bg-[#121214] p-2 text-zinc-300 transition hover:border-[#6D001A] hover:text-white"
                >
                  <Bell className="h-4 w-4" />
                  {unreadCount > 0 && (
                    <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#6D001A] px-1 text-[10px] font-bold text-white ring-2 ring-[#000000]">
                      {unreadCount}
                    </span>
                  )}
                </button>

                {notifOpen && (
                  <div className="absolute right-0 mt-2 w-80 rounded-2xl border border-white/15 bg-[#121214] p-3 shadow-2xl">
                    <div className="mb-2 flex items-center justify-between px-1">
                      <span className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
                        Notifications
                      </span>
                      <span className="text-xs font-medium text-[#F2B8C6]">{unreadCount} unread</span>
                    </div>
                    <div className="max-h-72 space-y-2 overflow-y-auto">
                      {myNotifs.length === 0 ? (
                        <p className="py-6 text-center text-xs text-zinc-500">No notifications yet.</p>
                      ) : (
                        myNotifs.slice(0, 8).map((n) => (
                          <button
                            key={n.id}
                            type="button"
                            onClick={() => {
                              actions.markNotificationRead(n.id);
                              setNotifOpen(false);
                              if (n.questionId) navigate(`/questions/${n.questionId}`);
                            }}
                            className={`w-full rounded-xl border p-2.5 text-left transition ${
                              n.read
                                ? 'border-white/5 bg-white/[0.02] text-zinc-400'
                                : 'border-[#6D001A] bg-[#6D001A]/25 text-white'
                            }`}
                          >
                            <div className="text-xs font-semibold">{n.title}</div>
                            <div className="mt-0.5 line-clamp-2 text-[11px] text-zinc-300">{n.message}</div>
                            <div className="mt-1 text-[10px] text-zinc-500">{formatDateTime(n.createdAt)}</div>
                          </button>
                        ))
                      )}
                    </div>
                  </div>
                )}
              </div>

              <Link
                to="/profile"
                className="flex shrink-0 items-center gap-2 rounded-full border border-white/15 bg-[#121214] px-3 py-1.5 text-xs font-medium text-white transition hover:border-[#6D001A]"
              >
                <User className="h-3.5 w-3.5 shrink-0 text-[#E85D75]" />
                <span className="max-w-[110px] truncate">{currentUser.displayName}</span>
                <span className="shrink-0 rounded-full bg-[#6D001A] px-2 py-0.5 text-[10px] font-semibold uppercase text-white">
                  {currentUser.isAdmin ? 'Admin' : currentUser.role}
                </span>
              </Link>

              <button
                type="button"
                onClick={handleLogout}
                title="Sign out"
                className="rounded-full border border-white/15 p-2 text-zinc-400 transition hover:border-[#6D001A] hover:text-[#F2B8C6]"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </>
          ) : (
            <>
              <Link
                to="/auth?mode=login"
                className="rounded-full px-4 py-2 text-sm font-medium text-zinc-200 transition hover:text-white"
              >
                Sign In
              </Link>
              <Link
                to="/auth?mode=register"
                className="rounded-full bg-[#6D001A] px-5 py-2 text-sm font-semibold text-white shadow-[0_6px_22px_rgba(109,0,26,0.45)] transition hover:bg-[#8A0826]"
              >
                Get Started
              </Link>
            </>
          )}
        </div>

        {/* Mobile menu trigger */}
        <button
          type="button"
          onClick={() => setMobileOpen((v) => !v)}
          className="rounded-xl border border-white/15 p-2 text-zinc-300 md:hidden"
          aria-label="Toggle menu"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="border-t border-white/10 bg-[#000000] px-4 py-4 md:hidden">
          <form onSubmit={handleSearch} className="mb-4">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search doubts..."
                className="w-full rounded-xl border border-white/15 bg-[#121214] py-2 pl-9 pr-3 text-sm text-white placeholder:text-zinc-500 focus:border-[#E85D75] focus:outline-none"
              />
            </div>
          </form>

          <div className="flex flex-col gap-2">
            <Link
              to="/marketplace"
              onClick={() => setMobileOpen(false)}
              className="flex items-center gap-2 rounded-xl px-3 py-2 text-sm text-zinc-200 hover:bg-white/5"
            >
              <Compass className="h-4 w-4 text-[#E85D75]" /> Question Marketplace
            </Link>

            {currentUser ? (
              <>
                {['learner', 'both'].includes(currentUser.role) && (
                  <>
                    <Link
                      to="/learner"
                      onClick={() => setMobileOpen(false)}
                      className="flex items-center gap-2 rounded-xl px-3 py-2 text-sm text-zinc-200 hover:bg-white/5"
                    >
                      <LayoutDashboard className="h-4 w-4 text-[#E85D75]" /> Learner Dashboard
                    </Link>
                    <Link
                      to="/upload-doubt"
                      onClick={() => setMobileOpen(false)}
                      className="flex items-center gap-2 rounded-xl px-3 py-2 text-sm text-zinc-200 hover:bg-white/5"
                    >
                      <PlusCircle className="h-4 w-4 text-[#E85D75]" /> Upload New Doubt
                    </Link>
                  </>
                )}
                {['explainer', 'both'].includes(currentUser.role) && (
                  <Link
                    to="/explainer"
                    onClick={() => setMobileOpen(false)}
                    className="flex items-center gap-2 rounded-xl px-3 py-2 text-sm text-zinc-200 hover:bg-white/5"
                  >
                    <Sparkles className="h-4 w-4 text-[#E85D75]" /> Explainer Dashboard
                  </Link>
                )}
                {currentUser.isAdmin && (
                  <Link
                    to="/admin"
                    onClick={() => setMobileOpen(false)}
                    className="flex items-center gap-2 rounded-xl px-3 py-2 text-sm text-zinc-200 hover:bg-white/5"
                  >
                    <ShieldCheck className="h-4 w-4 text-[#E85D75]" /> Admin Dashboard
                  </Link>
                )}
                <Link
                  to="/profile"
                  onClick={() => setMobileOpen(false)}
                  className="flex items-center gap-2 rounded-xl px-3 py-2 text-sm text-zinc-200 hover:bg-white/5"
                >
                  <User className="h-4 w-4 text-[#E85D75]" /> Profile &amp; Settings
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="mt-2 flex items-center justify-center gap-2 rounded-xl border border-[#6D001A] bg-[#6D001A]/30 px-3 py-2 text-sm font-medium text-white"
                >
                  <LogOut className="h-4 w-4" /> Sign Out
                </button>
              </>
            ) : (
              <div className="mt-2 grid grid-cols-2 gap-2">
                <Link
                  to="/auth?mode=login"
                  onClick={() => setMobileOpen(false)}
                  className="rounded-xl border border-white/20 py-2.5 text-center text-sm font-medium text-white"
                >
                  Sign In
                </Link>
                <Link
                  to="/auth?mode=register"
                  onClick={() => setMobileOpen(false)}
                  className="rounded-xl bg-[#6D001A] py-2.5 text-center text-sm font-semibold text-white"
                >
                  Join DoubtX
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
