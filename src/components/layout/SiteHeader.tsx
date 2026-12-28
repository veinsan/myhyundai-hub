"use client";

import { ChevronDown, MapPin, Menu, Search, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { HYUNDAI_SHOWCASE_CARS } from "@/data/hyundaiShowcase";

const MEGA_TABS = [
  { id: "all", label: "Semua" },
  { id: "new-favorite", label: "New Favorite" },
  { id: "electrified", label: "Electrified Lifestyle" },
  { id: "family", label: "Family 7-Seat" },
] as const;

const DIRECT_NAV_LINKS = [
  { href: "/cabin", label: "3D Cabin Sim" },
  { href: "/tco", label: "Hyundai Finance & TCO" },
  { href: "/resale", label: "Trade-In & Battery" },
  { href: "/service", label: "myHyundaiCare" },
] as const;

export function SiteHeader() {
  const pathname = usePathname();
  const [megaOpen, setMegaOpen] = useState(false);
  const [megaTab, setMegaTab] = useState<(typeof MEGA_TABS)[number]["id"]>("all");
  const [mobileOpen, setMobileOpen] = useState(false);

  const megaCars = HYUNDAI_SHOWCASE_CARS.filter((car) => car.category.includes(megaTab));

  return (
    <header
      className="sticky top-0 z-40 border-b border-[#D8D8D8] bg-[#FFFFFF]"
      onMouseLeave={() => setMegaOpen(false)}
    >
      <div className="mx-auto flex h-[72px] max-w-[1280px] items-center justify-between px-4 md:px-10">
        {/* Official Hyundai Indonesia Slanted-H Oval Emblem + Wordmark */}
        <div className="flex items-center gap-8">
          <Link
            href="/"
            onClick={() => {
              setMegaOpen(false);
              setMobileOpen(false);
            }}
            className="flex items-center gap-2.5 text-[#002C5F] transition-colors hover:text-[#063162]"
            aria-label="Hyundai Indonesia myHyundai Hub Home"
          >
            <svg
              width="38"
              height="20"
              viewBox="0 0 64 34"
              fill="none"
              aria-hidden="true"
              className="shrink-0"
            >
              <ellipse cx="32" cy="17" rx="30" ry="15" stroke="#002C5F" strokeWidth="3.2" />
              <path
                d="M17.5 26.5L25.5 7.5M38.5 26.5L46.5 7.5M20.5 19.5C27.5 17 36.5 17 43.5 14.5"
                stroke="#002C5F"
                strokeWidth="3.2"
                strokeLinecap="round"
              />
            </svg>
            <span className="text-[1.125rem] font-bold tracking-[0.14em] uppercase text-[#002C5F]">
              HYUNDAI
            </span>
          </Link>

          {/* Exact hyundai.com/id/id GNB Primary Menu */}
          <nav aria-label="Primary navigation" className="hidden items-center gap-1 lg:flex">
            <button
              type="button"
              onClick={() => setMegaOpen((prev) => !prev)}
              onMouseEnter={() => setMegaOpen(true)}
              aria-expanded={megaOpen}
              aria-controls="hyundai-mega-menu"
              className={`inline-flex min-h-[72px] items-center gap-1.5 px-3.5 text-sm font-medium transition-colors duration-150 ${
                megaOpen
                  ? "border-b-2 border-[#002C5F] font-semibold text-[#002C5F]"
                  : "text-[#000000] hover:text-[#002C5F]"
              }`}
            >
              <span>Cari Mobil</span>
              <ChevronDown
                className={`h-4 w-4 transition-transform duration-150 ${
                  megaOpen ? "rotate-180" : ""
                }`}
                aria-hidden="true"
              />
            </button>

            {DIRECT_NAV_LINKS.map((item) => {
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMegaOpen(false)}
                  aria-current={active ? "page" : undefined}
                  className={`inline-flex min-h-[72px] items-center px-3.5 text-sm font-medium transition-colors duration-150 ${
                    active
                      ? "border-b-2 border-[#002C5F] font-semibold text-[#002C5F]"
                      : "text-[#000000] hover:text-[#002C5F]"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Right Utility Icons matching hyundai.com/id/id */}
        <div className="flex items-center gap-1 sm:gap-2">
          <Link
            href="/tco"
            aria-label="Regional TCO & City Tax Selector"
            title="Regional TCO & City Tax"
            className="hidden h-[44px] w-[44px] items-center justify-center text-[#000000] transition-colors hover:bg-[#F6F3F2] hover:text-[#002C5F] md:inline-flex"
          >
            <MapPin className="h-[18px] w-[18px]" aria-hidden="true" />
          </Link>
          <Link
            href="/service"
            aria-label="Search 24-Hour Genuine Parts"
            title="Search 24-Hour Genuine Parts"
            className="hidden h-[44px] w-[44px] items-center justify-center text-[#000000] transition-colors hover:bg-[#F6F3F2] hover:text-[#002C5F] md:inline-flex"
          >
            <Search className="h-[18px] w-[18px]" aria-hidden="true" />
          </Link>
          <span className="hidden h-5 w-px bg-[#D8D8D8] md:inline-block" aria-hidden="true" />
          <Link
            href="/cabin"
            className="hidden min-h-[40px] items-center justify-center bg-[#002C5F] px-4 text-xs font-semibold text-white transition-colors duration-150 hover:bg-[#063162] sm:inline-flex"
          >
            3D Simulator
          </Link>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-expanded={mobileOpen}
            aria-controls="mobile-nav-panel"
            aria-label={mobileOpen ? "Close navigation menu" : "Open navigation menu"}
            className="inline-flex h-[44px] w-[44px] items-center justify-center border border-[#D8D8D8] bg-white text-[#000000] transition-colors hover:bg-[#F6F3F2] lg:hidden"
          >
            {mobileOpen ? (
              <X className="h-5 w-5" aria-hidden="true" />
            ) : (
              <Menu className="h-5 w-5" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {/* Hyundai Indonesia Full-Width "Cari Mobil" Mega-Dropdown */}
      {megaOpen && (
        <div
          id="hyundai-mega-menu"
          className="hidden border-t border-[#D8D8D8] bg-[#FFFFFF] shadow-[0_4px_16px_rgba(0,0,0,0.08)] lg:block"
        >
          <div className="mx-auto max-w-[1280px] px-10 py-6">
            <div className="flex items-center justify-between border-b border-[#D8D8D8] pb-3">
              <div className="flex gap-1" role="tablist" aria-label="Filter models in menu">
                {MEGA_TABS.map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={megaTab === tab.id}
                    onClick={() => setMegaTab(tab.id)}
                    className={`min-h-[38px] px-4 text-xs font-semibold transition-colors ${
                      megaTab === tab.id
                        ? "bg-[#444444] text-white"
                        : "bg-white text-[#444444] hover:bg-[#F6F3F2] hover:text-[#000000]"
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() => setMegaOpen(false)}
                aria-label="Close Cari Mobil menu"
                className="inline-flex h-9 w-9 items-center justify-center text-[#444444] hover:bg-[#F6F3F2] hover:text-[#000000]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="mt-5 grid grid-cols-3 gap-6">
              {megaCars.map((car) => (
                <div
                  key={car.id}
                  className="flex flex-col justify-between border border-[#D8D8D8] bg-[#FFFFFF] p-4 transition-colors hover:border-[#002C5F]"
                >
                  <div>
                    <div className="flex h-[112px] items-center justify-center overflow-hidden bg-[#F6F3F2]">
                      <img
                        src={car.imageSrc}
                        alt={car.name}
                        className={
                          car.isPhotoCard
                            ? "h-full w-full object-cover"
                            : "h-full w-auto object-contain p-2"
                        }
                      />
                    </div>
                    <p className="mt-3 text-sm font-semibold text-[#000000]">{car.name}</p>
                    <p className="mt-0.5 text-xs tabular-nums text-[#595959]">
                      Dari <strong className="text-[#002C5F]">{car.startingPriceLabel}</strong>
                    </p>
                  </div>
                  <div className="mt-3 flex gap-2">
                    <Link
                      href={car.simHref}
                      onClick={() => setMegaOpen(false)}
                      className="inline-flex min-h-[36px] flex-1 items-center justify-center bg-[#002C5F] px-3 text-xs font-semibold text-white hover:bg-[#063162]"
                    >
                      {car.has3DSim ? "3D Cabin" : "Detail"}
                    </Link>
                    <Link
                      href={car.tcoHref}
                      onClick={() => setMegaOpen(false)}
                      className="inline-flex min-h-[36px] flex-1 items-center justify-center border border-[#000000] bg-white px-3 text-xs font-semibold text-[#000000] hover:bg-[#F2F2F2]"
                    >
                      Cek TCO
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Mobile Navigation Drawer */}
      {mobileOpen && (
        <nav
          id="mobile-nav-panel"
          aria-label="Mobile navigation"
          className="border-t border-[#D8D8D8] bg-[#FFFFFF] px-4 py-4 lg:hidden"
        >
          <ul className="flex flex-col gap-1">
            <li>
              <Link
                href="/"
                onClick={() => setMobileOpen(false)}
                aria-current={pathname === "/" ? "page" : undefined}
                className={`flex min-h-[44px] items-center px-3 text-sm font-medium ${
                  pathname === "/"
                    ? "bg-[#444444] text-white"
                    : "text-[#000000] hover:bg-[#F6F3F2]"
                }`}
              >
                Beranda (Hyundai ID Hub)
              </Link>
            </li>
            {DIRECT_NAV_LINKS.map((item) => {
              const active = pathname === item.href;
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    onClick={() => setMobileOpen(false)}
                    aria-current={active ? "page" : undefined}
                    className={`flex min-h-[44px] items-center px-3 text-sm font-medium ${
                      active
                        ? "bg-[#444444] text-white"
                        : "text-[#000000] hover:bg-[#F6F3F2]"
                    }`}
                  >
                    {item.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
      )}
    </header>
  );
}
