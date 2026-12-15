'use client';

import React, { useState, useEffect, useMemo, useRef, useSyncExternalStore, useCallback } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname, useRouter } from 'next/navigation';
import {
  Bell,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  GraduationCap,
  LogOut,
  Menu,
  Search,
  User,
  X,
  type LucideIcon,
} from 'lucide-react';

export interface ErpNavItem {
  label: string;
  href: string;
  icon: LucideIcon;
  badge?: string | number;
  exact?: boolean;
}

export interface ErpNavGroup {
  id: string;
  label: string;
  items: ErpNavItem[];
}

export interface ErpBreadcrumbItem {
  label: string;
  href?: string;
}

export interface ErpNotificationItem {
  id: string;
  title: string;
  description?: string;
  time?: string;
  href?: string;
  unread?: boolean;
}

export interface ErpSidebarHighlight {
  title: string;
  subtitle: string;
  href?: string;
}

interface ErpShellProps {
  portalName: string;
  portalSubtitle: string;
  schoolName?: string;
  schoolLogoUrl?: string | null;
  eiin?: string;
  storageKey: string;
  navGroups: ErpNavGroup[];
  mobileBottomNav?: ErpNavItem[];
  sidebarHighlight?: ErpSidebarHighlight;
  breadcrumbs: ErpBreadcrumbItem[];
  user: {
    name: string;
    email?: string | null;
    roleLabel: string;
  };
  profileHref: string;
  onSignOut: () => Promise<void> | void;
  notifications?: ErpNotificationItem[];
  headerExtra?: React.ReactNode;
  toastMessage?: string | null;
  children: React.ReactNode;
}

export function ErpShell({
  portalName,
  portalSubtitle,
  schoolName = 'মদনপুর রহমানিয়া উচ্চ বিদ্যালয়',
  schoolLogoUrl,
  eiin = '112380',
  storageKey,
  navGroups,
  mobileBottomNav,
  sidebarHighlight,
  breadcrumbs,
  user,
  profileHref,
  onSignOut,
  notifications = [],
  headerExtra,
  toastMessage,
  children,
}: ErpShellProps) {
  const pathname = usePathname();
  const router = useRouter();

  const subscribeCollapsed = useCallback((onStoreChange: () => void) => {
    const handler = () => onStoreChange();
    window.addEventListener('storage', handler);
    window.addEventListener('erp-sidebar-collapse', handler);
    return () => {
      window.removeEventListener('storage', handler);
      window.removeEventListener('erp-sidebar-collapse', handler);
    };
  }, []);

  const getCollapsedSnapshot = useCallback(() => {
    try {
      return window.localStorage.getItem(storageKey) === 'true';
    } catch {
      return false;
    }
  }, [storageKey]);

  const collapsed = useSyncExternalStore(subscribeCollapsed, getCollapsedSnapshot, () => false);

  const [mobileDrawerPath, setMobileDrawerPath] = useState<string | null>(null);
  const [collapsedGroups, setCollapsedGroups] = useState<Record<string, boolean>>({});
  const [notifPath, setNotifPath] = useState<string | null>(null);
  const [profileMenuPath, setProfileMenuPath] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchPath, setSearchPath] = useState<string | null>(null);

  const mobileDrawerOpen = mobileDrawerPath === pathname;
  const setMobileDrawerOpen = (open: boolean) => setMobileDrawerPath(open ? pathname : null);
  const notifOpen = notifPath === pathname;
  const setNotifOpen = (updater: boolean | ((prev: boolean) => boolean)) =>
    setNotifPath((prev) => {
      const curr = prev === pathname;
      const next = typeof updater === 'function' ? updater(curr) : updater;
      return next ? pathname : null;
    });
  const profileMenuOpen = profileMenuPath === pathname;
  const setProfileMenuOpen = (updater: boolean | ((prev: boolean) => boolean)) =>
    setProfileMenuPath((prev) => {
      const curr = prev === pathname;
      const next = typeof updater === 'function' ? updater(curr) : updater;
      return next ? pathname : null;
    });
  const searchOpen = searchPath === pathname;
  const setSearchOpen = (open: boolean) => setSearchPath(open ? pathname : null);

  const notifRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const toggleCollapsed = () => {
    try {
      const next = !getCollapsedSnapshot();
      window.localStorage.setItem(storageKey, String(next));
      window.dispatchEvent(new Event('erp-sidebar-collapse'));
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (notifRef.current && !notifRef.current.contains(target)) setNotifPath(null);
      if (profileRef.current && !profileRef.current.contains(target)) setProfileMenuPath(null);
      if (searchRef.current && !searchRef.current.contains(target)) setSearchPath(null);
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        searchInputRef.current?.focus();
        setSearchPath(pathname);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [pathname]);

  const flatNavItems = useMemo(
    () => navGroups.flatMap((g) => g.items.map((item) => ({ ...item, group: g.label }))),
    [navGroups]
  );

  const filteredSearchItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return flatNavItems.slice(0, 7);
    return flatNavItems
      .filter(
        (item) =>
          item.label.toLowerCase().includes(q) ||
          item.group.toLowerCase().includes(q) ||
          item.href.toLowerCase().includes(q)
      )
      .slice(0, 8);
  }, [flatNavItems, searchQuery]);

  const isRouteActive = (item: ErpNavItem) => {
    if (item.exact) return pathname === item.href;
    if (
      item.href === '/admin/dashboard' ||
      item.href === '/teacher-portal' ||
      item.href === '/student-portal'
    ) {
      return pathname === item.href;
    }
    return pathname === item.href || pathname.startsWith(`${item.href}/`);
  };

  const unreadNotifCount = useMemo(
    () => notifications.filter((n) => n.unread !== false).length,
    [notifications]
  );

  const userInitials = useMemo(() => {
    const src = (user.name || user.email || 'U').trim();
    return src.slice(0, 2).toUpperCase();
  }, [user.name, user.email]);

  const toggleGroup = (id: string) => {
    setCollapsedGroups((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const resolvedBottomNav = useMemo(() => {
    if (mobileBottomNav && mobileBottomNav.length > 0) {
      return mobileBottomNav.slice(0, 4);
    }
    return flatNavItems.slice(0, 4);
  }, [mobileBottomNav, flatNavItems]);

  const renderSidebarNav = (isMobile = false) => (
    <div className="flex-1 overflow-y-auto erp-scrollbar px-3 py-4 space-y-5">
      {navGroups.map((group) => {
        const isGroupClosed = !isMobile && !collapsed && !!collapsedGroups[group.id];
        return (
          <div key={group.id} className="space-y-1">
            {(!collapsed || isMobile) && (
              <button
                type="button"
                onClick={() => toggleGroup(group.id)}
                className="w-full flex items-center justify-between px-2.5 py-1.5 text-[11px] font-bold tracking-wide text-[#64748B] hover:text-[#172033] transition-colors cursor-pointer"
              >
                <span className="truncate">{group.label}</span>
                <ChevronDown
                  className={`w-3.5 h-3.5 shrink-0 transition-transform ${
                    isGroupClosed ? '-rotate-90' : ''
                  }`}
                />
              </button>
            )}

            {!isGroupClosed && (
              <div className="space-y-0.5">
                {group.items.map((item) => {
                  const Icon = item.icon;
                  const active = isRouteActive(item);
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => {
                        if (isMobile) setMobileDrawerOpen(false);
                      }}
                      title={collapsed && !isMobile ? item.label : undefined}
                      className={`group flex items-center gap-2.5 rounded-lg transition-colors min-h-[42px] ${
                        collapsed && !isMobile ? 'justify-center px-2 py-2' : 'px-3 py-2'
                      } ${
                        active
                          ? 'bg-[#F0FDF4] text-[#15803D] font-semibold border border-[#BBF7D0]'
                          : 'text-[#475569] hover:text-[#172033] hover:bg-[#F8FAFC] border border-transparent font-medium'
                      }`}
                    >
                      <Icon
                        className={`w-[18px] h-[18px] shrink-0 ${
                          active ? 'text-[#15803D]' : 'text-[#64748B] group-hover:text-[#172033]'
                        }`}
                      />
                      {(!collapsed || isMobile) && (
                        <>
                          <span className="text-[13.5px] leading-snug truncate flex-1">
                            {item.label}
                          </span>
                          {item.badge !== undefined && Number(item.badge) > 0 && (
                            <span
                              className={`text-xs font-mono font-semibold tabular-nums px-1.5 py-0.5 rounded-md ${
                                active
                                  ? 'bg-[#DCFCE7] text-[#15803D]'
                                  : 'bg-[#F1F5F9] text-[#475569]'
                              }`}
                            >
                              {item.badge}
                            </span>
                          )}
                        </>
                      )}
                    </Link>
                  );
                })}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );

  return (
    <div className="erp-portal min-h-screen bg-[#F5F7FA] text-[#172033] flex">
      {/* Desktop Fixed Left Sidebar */}
      <aside
        className={`hidden lg:flex flex-col fixed inset-y-0 left-0 z-30 bg-white border-r border-[#E2E8F0] transition-all duration-200 ${
          collapsed ? 'w-[72px]' : 'w-[260px]'
        }`}
      >
        {/* Sidebar Brand Top (64px) */}
        <div className="h-16 px-3.5 border-b border-[#E2E8F0] flex items-center justify-between gap-2 shrink-0">
          <div className={`flex items-center gap-2.5 min-w-0 ${collapsed ? 'justify-center w-full' : ''}`}>
            <div className="w-9 h-9 rounded-lg bg-[#F0FDF4] border border-[#BBF7D0] flex items-center justify-center shrink-0 overflow-hidden p-1">
              {schoolLogoUrl ? (
                <Image
                  src={schoolLogoUrl}
                  alt={schoolName}
                  width={32}
                  height={32}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-contain"
                />
              ) : (
                <GraduationCap className="w-5 h-5 text-[#15803D]" />
              )}
            </div>
            {!collapsed && (
              <div className="min-w-0">
                <div className="text-[13px] font-bold text-[#172033] truncate">{portalName}</div>
                <div className="text-[11px] text-[#64748B] truncate">{portalSubtitle}</div>
              </div>
            )}
          </div>
        </div>

        {renderSidebarNav(false)}

        {/* Contextual Sidebar Highlight + Collapse Toggle */}
        <div className="p-3 border-t border-[#E2E8F0] space-y-2.5 shrink-0">
          {!collapsed && sidebarHighlight && (
            sidebarHighlight.href ? (
              <Link
                href={sidebarHighlight.href}
                className="block p-3 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] hover:border-[#BBF7D0] hover:bg-[#F0FDF4]/60 transition-colors"
              >
                <div className="text-xs font-bold text-[#172033] truncate">
                  {sidebarHighlight.title}
                </div>
                <div className="text-[11px] text-[#64748B] mt-0.5 line-clamp-2 leading-relaxed">
                  {sidebarHighlight.subtitle}
                </div>
              </Link>
            ) : (
              <div className="p-3 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0]">
                <div className="text-xs font-bold text-[#172033] truncate">
                  {sidebarHighlight.title}
                </div>
                <div className="text-[11px] text-[#64748B] mt-0.5 line-clamp-2 leading-relaxed">
                  {sidebarHighlight.subtitle}
                </div>
              </div>
            )
          )}

          <button
            type="button"
            onClick={toggleCollapsed}
            className="w-full min-h-[40px] flex items-center justify-center gap-2 px-2.5 py-2 rounded-lg text-xs font-medium text-[#64748B] hover:text-[#172033] hover:bg-[#F8FAFC] border border-[#E2E8F0] transition-colors cursor-pointer"
            title={collapsed ? 'সাইডবার বড় করুন' : 'আইকন মোডে ছোট করুন'}
          >
            {collapsed ? (
              <ChevronRight className="w-4 h-4 shrink-0" />
            ) : (
              <>
                <ChevronLeft className="w-4 h-4 shrink-0" />
                <span className="truncate">মেনু সংকুচিত করুন</span>
              </>
            )}
          </button>
        </div>
      </aside>

      {/* Mobile Off-Canvas Drawer */}
      {mobileDrawerOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div
            className="fixed inset-0 bg-slate-900/45 backdrop-blur-[1px]"
            onClick={() => setMobileDrawerOpen(false)}
          />
          <aside className="relative z-10 w-[290px] max-w-[85vw] bg-white h-full border-r border-[#E2E8F0] flex flex-col shadow-2xl">
            <div className="h-16 px-4 border-b border-[#E2E8F0] flex items-center justify-between gap-2 shrink-0">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-9 h-9 rounded-lg bg-[#F0FDF4] border border-[#BBF7D0] flex items-center justify-center shrink-0 overflow-hidden p-1">
                  {schoolLogoUrl ? (
                    <Image
                      src={schoolLogoUrl}
                      alt={schoolName}
                      width={32}
                      height={32}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-contain"
                    />
                  ) : (
                    <GraduationCap className="w-5 h-5 text-[#15803D]" />
                  )}
                </div>
                <div className="min-w-0">
                  <div className="text-[13px] font-bold text-[#172033] truncate">{portalName}</div>
                  <div className="text-[11px] text-[#64748B] truncate">{portalSubtitle}</div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setMobileDrawerOpen(false)}
                className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded-lg text-[#64748B] hover:text-[#172033] hover:bg-[#F8FAFC]"
                aria-label="মেনু বন্ধ করুন"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {renderSidebarNav(true)}

            <div className="p-3 border-t border-[#E2E8F0] space-y-2 shrink-0">
              <Link
                href="/"
                target="_blank"
                className="min-h-[44px] w-full flex items-center justify-center gap-1.5 rounded-lg border border-[#E2E8F0] text-xs font-semibold text-[#172033] hover:bg-[#F8FAFC]"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>পাবলিক ওয়েবসাইট</span>
              </Link>
              <button
                type="button"
                onClick={onSignOut}
                className="min-h-[44px] w-full flex items-center justify-center gap-1.5 rounded-lg bg-[#FEF2F2] text-[#DC2626] border border-[#FECACA] text-xs font-semibold"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>সাইন আউট</span>
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Right Main Column */}
      <div
        className={`flex-1 flex flex-col min-w-0 transition-all duration-200 ${
          collapsed ? 'lg:pl-[72px]' : 'lg:pl-[260px]'
        }`}
      >
        {/* Top Compact Sticky Header (56px mobile / 64px desktop) */}
        <header className="sticky top-0 z-20 h-14 sm:h-16 bg-white border-b border-[#E2E8F0] px-3 sm:px-6 flex items-center justify-between gap-2.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => setMobileDrawerOpen(true)}
              className="lg:hidden min-w-[42px] min-h-[42px] inline-flex items-center justify-center rounded-lg border border-[#E2E8F0] text-[#172033] hover:bg-[#F8FAFC]"
              aria-label="নেভিগেশন মেনু খুলুন"
            >
              <Menu className="w-5 h-5" />
            </button>

            <div className="hidden sm:block min-w-0">
              <div className="text-[13px] font-bold text-[#172033] truncate flex items-center gap-2">
                <span className="truncate">{schoolName}</span>
                {eiin && (
                  <span className="text-xs font-mono font-medium text-[#64748B] shrink-0 tabular-nums">
                    · EIIN {eiin}
                  </span>
                )}
              </div>
            </div>
            <div className="sm:hidden text-[13px] font-bold text-[#172033] truncate">
              {portalName}
            </div>
          </div>

          {/* Right Header Controls */}
          <div className="flex items-center gap-2 shrink-0">
            {/* Quick Route Search */}
            <div ref={searchRef} className="relative hidden md:block">
              <div className="relative">
                <Search className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  ref={searchInputRef}
                  type="text"
                  value={searchQuery}
                  onFocus={() => setSearchOpen(true)}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setSearchOpen(true);
                  }}
                  placeholder="মডিউল খুঁজুন..."
                  className="w-52 lg:w-64 h-10 pl-9 pr-12 bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg text-[13px] text-[#172033] placeholder-[#94A3B8] focus:bg-white focus:outline-none focus:border-[#15803D]"
                />
                <span className="hidden lg:inline-flex items-center px-1.5 py-0.5 rounded bg-white border border-[#E2E8F0] text-[10px] font-mono text-[#64748B] absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none">
                  ⌘K
                </span>
              </div>

              {searchOpen && (
                <div className="absolute right-0 mt-1.5 w-80 bg-white border border-[#E2E8F0] rounded-xl shadow-lg py-1.5 z-40">
                  <div className="px-3.5 py-1.5 text-[11px] font-bold text-[#64748B]">
                    দ্রুত নেভিগেশন
                  </div>
                  {filteredSearchItems.length === 0 ? (
                    <div className="px-3.5 py-4 text-center text-xs text-[#64748B]">
                      কোনো মডিউল পাওয়া যায়নি
                    </div>
                  ) : (
                    filteredSearchItems.map((item) => {
                      const Icon = item.icon;
                      return (
                        <button
                          key={item.href}
                          type="button"
                          onClick={() => {
                            router.push(item.href);
                            setSearchOpen(false);
                            setSearchQuery('');
                          }}
                          className="w-full px-3.5 py-2.5 flex items-center gap-2.5 text-left text-[13px] hover:bg-[#F8FAFC] cursor-pointer"
                        >
                          <Icon className="w-4 h-4 text-[#15803D] shrink-0" />
                          <div className="min-w-0 flex-1">
                            <div className="font-semibold text-[#172033] truncate">{item.label}</div>
                            <div className="text-[11px] text-[#64748B] truncate">{item.group}</div>
                          </div>
                        </button>
                      );
                    })
                  )}
                </div>
              )}
            </div>

            {headerExtra}

            {/* Notifications Popover */}
            <div ref={notifRef} className="relative">
              <button
                type="button"
                onClick={() => setNotifOpen((p) => !p)}
                className="relative min-w-[42px] min-h-[42px] inline-flex items-center justify-center rounded-lg border border-[#E2E8F0] bg-white hover:bg-[#F8FAFC] text-[#475569] cursor-pointer"
                aria-label="নোটিফিকেশন"
                title="নোটিফিকেশন"
              >
                <Bell className="w-4 h-4" />
                {unreadNotifCount > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[#15803D] text-white text-[10px] font-mono font-bold flex items-center justify-center tabular-nums">
                    {unreadNotifCount > 9 ? '9+' : unreadNotifCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="fixed inset-x-3 top-16 sm:inset-x-auto sm:absolute sm:right-0 sm:top-full sm:mt-1.5 sm:w-80 bg-white border border-[#E2E8F0] rounded-xl shadow-lg overflow-hidden z-40">
                  <div className="px-4 py-3 border-b border-[#E2E8F0] flex items-center justify-between">
                    <span className="text-[13px] font-bold text-[#172033]">সাম্প্রতিক বিজ্ঞপ্তি ও আপডেট</span>
                    <span className="text-xs font-mono text-[#64748B] tabular-nums">
                      {notifications.length}টি
                    </span>
                  </div>
                  <div className="max-h-72 overflow-y-auto divide-y divide-[#E2E8F0]">
                    {notifications.length === 0 ? (
                      <div className="p-5 text-center text-xs text-[#64748B]">
                        কোনো নতুন নোটিফিকেশন নেই
                      </div>
                    ) : (
                      notifications.slice(0, 8).map((n) => (
                        <div key={n.id} className="p-3.5 hover:bg-[#F8FAFC]">
                          {n.href ? (
                            <Link href={n.href} onClick={() => setNotifOpen(false)} className="block">
                              <div className="text-[13px] font-semibold text-[#172033]">{n.title}</div>
                              {n.description && (
                                <div className="text-xs text-[#64748B] mt-0.5 line-clamp-2">
                                  {n.description}
                                </div>
                              )}
                            </Link>
                          ) : (
                            <>
                              <div className="text-[13px] font-semibold text-[#172033]">{n.title}</div>
                              {n.description && (
                                <div className="text-xs text-[#64748B] mt-0.5 line-clamp-2">
                                  {n.description}
                                </div>
                              )}
                            </>
                          )}
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* User Profile Dropdown */}
            <div ref={profileRef} className="relative">
              <button
                type="button"
                onClick={() => setProfileMenuOpen((p) => !p)}
                className="min-h-[42px] flex items-center gap-2 pl-1.5 pr-2.5 py-1 rounded-lg border border-[#E2E8F0] bg-white hover:bg-[#F8FAFC] transition-colors cursor-pointer"
              >
                <span className="w-7 h-7 rounded-md bg-[#F0FDF4] border border-[#BBF7D0] text-[#15803D] text-xs font-bold flex items-center justify-center shrink-0">
                  {userInitials}
                </span>
                <span className="hidden sm:block text-left min-w-0 max-w-[140px]">
                  <span className="block text-xs font-semibold text-[#172033] truncate leading-tight">
                    {user.name}
                  </span>
                  <span className="block text-[11px] text-[#64748B] truncate leading-tight">
                    {user.roleLabel}
                  </span>
                </span>
                <ChevronDown className="w-3.5 h-3.5 text-[#64748B] shrink-0" />
              </button>

              {profileMenuOpen && (
                <div className="absolute right-0 mt-1.5 w-64 bg-white border border-[#E2E8F0] rounded-xl shadow-lg py-1.5 z-40">
                  <div className="px-4 py-2.5 border-b border-[#E2E8F0]">
                    <div className="text-[13px] font-bold text-[#172033] truncate">{user.name}</div>
                    {user.email && (
                      <div className="text-xs text-[#64748B] truncate">{user.email}</div>
                    )}
                    <div className="text-[11px] font-semibold text-[#15803D] mt-0.5">
                      {user.roleLabel}
                    </div>
                  </div>
                  <Link
                    href={profileHref}
                    onClick={() => setProfileMenuOpen(false)}
                    className="flex items-center gap-2 px-4 py-2.5 text-[13px] text-[#172033] hover:bg-[#F8FAFC]"
                  >
                    <User className="w-4 h-4 text-[#64748B]" />
                    <span>প্রোফাইল ও অ্যাকাউন্ট</span>
                  </Link>
                  <Link
                    href="/"
                    target="_blank"
                    onClick={() => setProfileMenuOpen(false)}
                    className="flex items-center gap-2 px-4 py-2.5 text-[13px] text-[#172033] hover:bg-[#F8FAFC]"
                  >
                    <ExternalLink className="w-4 h-4 text-[#64748B]" />
                    <span>পাবলিক ওয়েবসাইট দেখুন</span>
                  </Link>
                  <div className="my-1 border-t border-[#E2E8F0]" />
                  <button
                    type="button"
                    onClick={onSignOut}
                    className="w-full flex items-center gap-2 px-4 py-2.5 text-[13px] font-semibold text-[#DC2626] hover:bg-[#FEF2F2] cursor-pointer"
                  >
                    <LogOut className="w-4 h-4" />
                    <span>সাইন আউট</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Scrollable Content Canvas */}
        <main className="flex-1 min-w-0 px-3.5 sm:px-6 lg:px-8 pt-4 sm:pt-6 pb-24 lg:pb-8">
          <div className="max-w-[1440px] mx-auto space-y-5 sm:space-y-6">
            {/* Breadcrumbs */}
            {breadcrumbs.length > 0 && (
              <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1.5 text-xs text-[#64748B]">
                {breadcrumbs.map((bc, idx) => {
                  const isLast = idx === breadcrumbs.length - 1;
                  return (
                    <React.Fragment key={`${bc.label}-${idx}`}>
                      {idx > 0 && <ChevronRight className="w-3.5 h-3.5 text-[#94A3B8] shrink-0" />}
                      {bc.href && !isLast ? (
                        <Link href={bc.href} className="hover:text-[#15803D] font-medium transition-colors">
                          {bc.label}
                        </Link>
                      ) : (
                        <span className={isLast ? 'font-semibold text-[#172033]' : ''}>{bc.label}</span>
                      )}
                    </React.Fragment>
                  );
                })}
              </nav>
            )}

            {children}
          </div>
        </main>
      </div>

      {/* Mobile Bottom Thumb-Zone Navigation Bar */}
      {resolvedBottomNav.length > 0 && (
        <nav
          aria-label="দ্রুত মোবাইল নেভিগেশন"
          className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-white/95 backdrop-blur-md border-t border-[#E2E8F0] grid grid-cols-4 h-16 px-1"
        >
          {resolvedBottomNav.map((item) => {
            const Icon = item.icon;
            const active = isRouteActive(item);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`relative flex flex-col items-center justify-center gap-0.5 min-h-[44px] px-1 text-center transition-colors ${
                  active ? 'text-[#15803D] font-bold' : 'text-[#64748B] font-medium'
                }`}
              >
                <div className="relative">
                  <Icon className="w-5 h-5" />
                  {item.badge !== undefined && Number(item.badge) > 0 && (
                    <span className="absolute -top-1.5 -right-2.5 min-w-[16px] h-[16px] px-1 rounded-full bg-[#15803D] text-white text-[9px] font-mono font-bold flex items-center justify-center tabular-nums">
                      {Number(item.badge) > 9 ? '9+' : item.badge}
                    </span>
                  )}
                </div>
                <span className="text-[11px] leading-tight truncate max-w-full">
                  {item.label}
                </span>
              </Link>
            );
          })}
        </nav>
      )}

      {/* Global Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-20 lg:bottom-5 right-4 left-4 sm:left-auto sm:right-6 z-50 bg-[#172033] text-white px-4 py-3 rounded-xl shadow-xl border border-[#334155] flex items-center gap-2.5 text-xs sm:text-[13px] font-medium max-w-md">
          <span className="w-2 h-2 rounded-full bg-[#16A34A] shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}
    </div>
  );
}
