"use client";

import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Package,
  Search,
  ShieldAlert,
  Truck,
} from "lucide-react";
import { useMemo, useState } from "react";
import { DisclaimerBar } from "@/components/ui/DisclaimerBar";
import {
  PRIORITY_PARTS_CATALOG,
  SAMPLE_NEIRA_ORDERS,
  SAMPLE_WARRANTY_CLAIMS,
  type PriorityPartSku,
  type WarrantyClaimRecord,
} from "@/data/afterSales";
import { formatIdr } from "@/lib/format";

type ServiceTab = "warranty" | "parts" | "orders";

const PART_CATEGORIES: ("All" | PriorityPartSku["category"])[] = [
  "All",
  "EV High-Voltage & Cooling",
  "Braking & Safety",
  "Suspension & Steering",
  "Body & Lighting",
  "Periodic Maintenance",
];

export function ServiceTrustClient() {
  const [activeTab, setActiveTab] = useState<ServiceTab>("warranty");

  // Tab 1: Warranty claim state (supports interactive HQ appeal transition)
  const [claims, setClaims] = useState<WarrantyClaimRecord[]>(SAMPLE_WARRANTY_CLAIMS);
  const [appealConfirmedId, setAppealConfirmedId] = useState<string | null>(null);

  // Tab 2: 24-Hour Parts Checker state
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [categoryFilter, setCategoryFilter] =
    useState<(typeof PART_CATEGORIES)[number]>("All");
  const [only24h, setOnly24h] = useState<boolean>(false);

  // Tab 3: Order & Wall-Charger Tracker state
  const [selectedOrderId, setSelectedOrderId] = useState<string>(SAMPLE_NEIRA_ORDERS[0].orderId);

  const handleHqAppeal = (claimId: string) => {
    setClaims((prev) =>
      prev.map((claim) =>
        claim.claimId === claimId
          ? {
              ...claim,
              status: "hq-appealed",
              canAppealToHq: false,
              slaDeadlineLabel: "HQ Appeal Escalated: 72 business hours binding review started",
              decisionSummary:
                "Escalated directly to HMID Centralized Technical Board. Dealer decision is paused pending binding national ruling under rule HMID-PT-EX-07 (1,500 km service grace buffer).",
            }
          : claim
      )
    );
    setAppealConfirmedId(claimId);
  };

  const filteredParts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return PRIORITY_PARTS_CATALOG.filter((part) => {
      if (categoryFilter !== "All" && part.category !== categoryFilter) return false;
      if (only24h && part.cikarangStockStatus !== "In Stock - 24h Guarantee") return false;
      if (!q) return true;
      return (
        part.name.toLowerCase().includes(q) ||
        part.sku.toLowerCase().includes(q) ||
        part.compatibleModels.some((m) => m.toLowerCase().includes(q))
      );
    });
  }, [searchQuery, categoryFilter, only24h]);

  const activeOrder =
    SAMPLE_NEIRA_ORDERS.find((o) => o.orderId === selectedOrderId) ?? SAMPLE_NEIRA_ORDERS[0];

  return (
    <div className="mx-auto max-w-[1280px] px-4 py-10 md:px-10">
      <div className="border-b border-[#D8D8D8] pb-8">
        <h1 className="text-[2rem] font-semibold leading-tight text-[#000000]">
          After-Sales Trust Hub
        </h1>
        <p className="mt-2 max-w-[68ch] text-base leading-relaxed text-[#444444]">
          Inspect HMID&apos;s proposed national warranty governance (three-business-day SLA and HQ appeal flow), search the expanded 500-SKU 24-hour genuine parts guarantee catalog, and track NEIRA vehicle and home wall-charger delivery milestones.
        </p>

        {/* Flat Hyundai Sub-Module Tabs */}
        <div
          className="mt-6 flex flex-wrap gap-1"
          role="tablist"
          aria-label="After-sales trust hub views"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "warranty"}
            onClick={() => setActiveTab("warranty")}
            className={`inline-flex min-h-[44px] items-center gap-2 px-5 text-sm font-semibold transition-colors ${
              activeTab === "warranty"
                ? "bg-[#444444] text-white"
                : "border border-[#D8D8D8] bg-white text-[#444444] hover:bg-[#F6F3F2]"
            }`}
          >
            <ShieldAlert className="h-4 w-4" aria-hidden="true" />
            Warranty Claim Tracker
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "parts"}
            onClick={() => setActiveTab("parts")}
            className={`inline-flex min-h-[44px] items-center gap-2 px-5 text-sm font-semibold transition-colors ${
              activeTab === "parts"
                ? "bg-[#444444] text-white"
                : "border border-[#D8D8D8] bg-white text-[#444444] hover:bg-[#F6F3F2]"
            }`}
          >
            <Package className="h-4 w-4" aria-hidden="true" />
            24-Hour Parts Checker
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "orders"}
            onClick={() => setActiveTab("orders")}
            className={`inline-flex min-h-[44px] items-center gap-2 px-5 text-sm font-semibold transition-colors ${
              activeTab === "orders"
                ? "bg-[#444444] text-white"
                : "border border-[#D8D8D8] bg-white text-[#444444] hover:bg-[#F6F3F2]"
            }`}
          >
            <Truck className="h-4 w-4" aria-hidden="true" />
            NEIRA Order &amp; Charger Tracker
          </button>
        </div>
      </div>

      {/* TAB 1: National Warranty Claim Tracker */}
      {activeTab === "warranty" && (
        <section className="mt-8 space-y-6" aria-label="Warranty claim tracker">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="border border-[#D8D8D8] bg-[#F6F3F2] p-5">
              <p className="text-xs font-medium text-[#595959]">Standardized Response SLA</p>
              <p className="mt-1.5 text-2xl font-semibold tabular-nums text-[#002C5F]">
                3 Business Days
              </p>
              <p className="mt-1 text-xs text-[#444444]">
                Every approval or rejection includes a written national policy rule code.
              </p>
            </div>
            <div className="border border-[#D8D8D8] bg-[#FFFFFF] p-5">
              <p className="text-xs font-medium text-[#595959]">HQ Appeal Protection</p>
              <p className="mt-1.5 text-2xl font-semibold text-[#000000]">1-Click Escalation</p>
              <p className="mt-1 text-xs text-[#444444]">
                Eliminates contradictory warranty decisions across independent dealer groups.
              </p>
            </div>
            <div className="border border-[#D8D8D8] bg-[#FFFFFF] p-5">
              <p className="text-xs font-medium text-[#595959]">2022-2023 Owner Cohort Focus</p>
              <p className="mt-1.5 text-2xl font-semibold tabular-nums text-[#000000]">
                67,600 Owners
              </p>
              <p className="mt-1 text-xs text-[#444444]">
                Existing owners nearing 3-4 year warranty expiration prioritized for retention.
              </p>
            </div>
          </div>

          {appealConfirmedId && (
            <div
              role="status"
              className="border border-[#002C5F] bg-[#F6F3F2] px-5 py-4 text-sm text-[#000000]"
            >
              <strong>HQ Escalation Logged (Demo State):</strong> Ticket{" "}
              <span className="font-mono font-semibold text-[#002C5F]">{appealConfirmedId}</span>{" "}
              has been routed to the HMID Centralized Technical Board with a binding 3-business-day review clock. No personal contact information was transmitted.
            </div>
          )}

          <div className="space-y-4">
            {claims.map((claim) => {
              const badgeStyle =
                claim.status === "approved"
                  ? "bg-[#F0FDF4] text-[#15803D] border-[#15803D]"
                  : claim.status === "in-review"
                    ? "bg-[#FFFBEB] text-[#B45309] border-[#B45309]"
                    : claim.status === "hq-appealed"
                      ? "bg-[#E6F7FB] text-[#002C5F] border-[#002C5F]"
                      : "bg-[#FEF2F2] text-[#B91C1C] border-[#B91C1C]";
              const badgeLabel =
                claim.status === "approved"
                  ? "Approved (National Rule)"
                  : claim.status === "in-review"
                    ? "Under Centralized Review"
                    : claim.status === "hq-appealed"
                      ? "Escalated to HMID HQ"
                      : "Dealer Rejected (Appeal Open)";

              return (
                <article
                  key={claim.claimId}
                  className="border border-[#D8D8D8] bg-[#FFFFFF] p-6"
                >
                  <div className="flex flex-col justify-between gap-3 border-b border-[#D8D8D8] pb-4 sm:flex-row sm:items-center">
                    <div>
                      <div className="flex flex-wrap items-center gap-3">
                        <span className="font-mono text-sm font-semibold text-[#002C5F]">
                          {claim.claimId}
                        </span>
                        <span
                          className={`rounded-[2px] border px-2.5 py-0.5 text-xs font-semibold ${badgeStyle}`}
                        >
                          {badgeLabel}
                        </span>
                      </div>
                      <h2 className="mt-1.5 text-base font-semibold text-[#000000]">
                        {claim.vehicleModel} ({claim.modelYear}) &middot; {claim.componentCategory}
                      </h2>
                    </div>

                    <div className="text-left text-xs sm:text-right">
                      <p className="font-semibold text-[#000000]">{claim.dealerOrigin}</p>
                      <p className="mt-0.5 tabular-nums text-[#595959]">
                        Submitted {claim.submittedDate} &middot; Rule {claim.standardRuleCode}
                      </p>
                    </div>
                  </div>

                  <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-12 lg:items-center">
                    <div className="lg:col-span-8">
                      <p className="flex items-center gap-2 text-xs font-semibold text-[#002C5F]">
                        <Clock className="h-4 w-4 shrink-0" aria-hidden="true" />
                        <span>{claim.slaDeadlineLabel}</span>
                      </p>
                      <p className="mt-2 text-sm leading-relaxed text-[#000000]">
                        {claim.decisionSummary}
                      </p>
                      <p className="mt-1.5 text-xs text-[#595959]">{claim.dealerNote}</p>
                    </div>

                    <div className="flex justify-start lg:col-span-4 lg:justify-end">
                      {claim.canAppealToHq ? (
                        <button
                          type="button"
                          onClick={() => handleHqAppeal(claim.claimId)}
                          className="inline-flex min-h-[44px] items-center justify-center bg-[#002C5F] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#063162]"
                        >
                          Escalate to HMID HQ Appeal
                        </button>
                      ) : claim.status === "hq-appealed" ? (
                        <span className="inline-flex min-h-[44px] items-center gap-2 border border-[#002C5F] bg-[#F6F3F2] px-4 text-xs font-semibold text-[#002C5F]">
                          <AlertCircle className="h-4 w-4" aria-hidden="true" />
                          HQ Binding Review Active
                        </span>
                      ) : (
                        <span className="inline-flex min-h-[44px] items-center gap-2 border border-[#D8D8D8] bg-[#F6F3F2] px-4 text-xs font-medium text-[#444444]">
                          <CheckCircle2 className="h-4 w-4 text-[#15803D]" aria-hidden="true" />
                          National SLA Tracking Active
                        </span>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      )}

      {/* TAB 2: 24-Hour Genuine Parts Checker */}
      {activeTab === "parts" && (
        <section className="mt-8 space-y-6" aria-label="24-hour genuine parts checker">
          <div className="border border-[#D8D8D8] bg-[#F6F3F2] p-5">
            <div className="grid grid-cols-1 gap-4 md:grid-cols-12 md:items-end">
              <div className="md:col-span-6">
                <label
                  htmlFor="parts-search"
                  className="block text-xs font-semibold text-[#000000]"
                >
                  Search Sample Priority Parts (500-SKU Cikarang Guarantee Program)
                </label>
                <div className="relative mt-1.5">
                  <Search
                    className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#595959]"
                    aria-hidden="true"
                  />
                  <input
                    id="parts-search"
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search by part name, SKU (e.g. 37513-NE100), or model..."
                    className="min-h-[44px] w-full rounded-[2px] border border-[#B7B7B7] bg-white pl-9 pr-3 text-sm text-[#000000]"
                  />
                </div>
              </div>

              <div className="md:col-span-4">
                <label
                  htmlFor="parts-category"
                  className="block text-xs font-semibold text-[#000000]"
                >
                  Component Category
                </label>
                <select
                  id="parts-category"
                  value={categoryFilter}
                  onChange={(e) =>
                    setCategoryFilter(e.target.value as (typeof PART_CATEGORIES)[number])
                  }
                  className="mt-1.5 min-h-[44px] w-full rounded-[2px] border border-[#B7B7B7] bg-white px-3 text-sm text-[#000000]"
                >
                  {PART_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              <div className="md:col-span-2">
                <label className="flex min-h-[44px] cursor-pointer items-center gap-2 border border-[#B7B7B7] bg-white px-3 text-xs font-semibold text-[#000000]">
                  <input
                    type="checkbox"
                    checked={only24h}
                    onChange={(e) => setOnly24h(e.target.checked)}
                    className="h-4 w-4 accent-[#002C5F]"
                  />
                  <span>24h Only</span>
                </label>
              </div>
            </div>
          </div>

          <div className="overflow-x-auto border border-[#D8D8D8] bg-[#FFFFFF]">
            <table className="w-full min-w-[760px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-[#D8D8D8] bg-[#F2F2F2] text-xs font-semibold uppercase tracking-wide text-[#444444]">
                  <th className="px-4 py-3.5">SKU</th>
                  <th className="px-4 py-3.5">Genuine Part Name</th>
                  <th className="px-4 py-3.5">Models</th>
                  <th className="px-4 py-3.5">Cikarang Stock Status</th>
                  <th className="px-4 py-3.5 text-right">Indicative Price</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#D8D8D8]">
                {filteredParts.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-4 py-8 text-center text-sm text-[#595959]">
                      No sample SKU matches your filter. Clear the search query or select &quot;All&quot; categories.
                    </td>
                  </tr>
                ) : (
                  filteredParts.map((part) => {
                    const statusStyle =
                      part.cikarangStockStatus === "In Stock - 24h Guarantee"
                        ? "bg-[#F0FDF4] text-[#15803D] border-[#15803D]"
                        : part.cikarangStockStatus === "Dealer Hub Stock"
                          ? "bg-[#E6F7FB] text-[#002C5F] border-[#002C5F]"
                          : "bg-[#FFFBEB] text-[#B45309] border-[#B45309]";

                    return (
                      <tr key={part.sku} className="hover:bg-[#F6F3F2]">
                        <td className="px-4 py-3.5 font-mono text-xs font-semibold text-[#002C5F]">
                          {part.sku}
                        </td>
                        <td className="px-4 py-3.5">
                          <p className="font-semibold text-[#000000]">{part.name}</p>
                          <p className="mt-0.5 text-xs text-[#595959]">
                            {part.category} &middot; {part.dispatchWindow}
                          </p>
                        </td>
                        <td className="px-4 py-3.5 text-xs text-[#444444]">
                          {part.compatibleModels.join(", ")}
                        </td>
                        <td className="px-4 py-3.5">
                          <span
                            className={`inline-block rounded-[2px] border px-2 py-0.5 text-xs font-semibold ${statusStyle}`}
                          >
                            {part.cikarangStockStatus}
                          </span>
                        </td>
                        <td className="px-4 py-3.5 text-right font-semibold tabular-nums text-[#000000]">
                          {formatIdr(part.indicativePriceIdr)}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* TAB 3: NEIRA Order & Wall-Charger Tracker */}
      {activeTab === "orders" && (
        <section className="mt-8 space-y-6" aria-label="NEIRA order and wall-charger tracker">
          <div className="flex flex-wrap gap-2">
            {SAMPLE_NEIRA_ORDERS.map((ord) => (
              <button
                key={ord.orderId}
                type="button"
                onClick={() => setSelectedOrderId(ord.orderId)}
                className={`min-h-[44px] px-4 text-sm font-semibold transition-colors ${
                  ord.orderId === activeOrder.orderId
                    ? "bg-[#002C5F] text-white"
                    : "border border-[#D8D8D8] bg-white text-[#444444] hover:bg-[#F6F3F2]"
                }`}
              >
                {ord.orderId} ({ord.deliveryCity})
              </button>
            ))}
          </div>

          <div className="border border-[#D8D8D8] bg-[#FFFFFF] p-6">
            <div className="grid grid-cols-1 gap-6 border-b border-[#D8D8D8] pb-6 md:grid-cols-4">
              <div>
                <p className="text-xs text-[#595959]">Order ID &amp; Variant</p>
                <p className="mt-1 font-mono text-sm font-semibold text-[#002C5F]">
                  {activeOrder.orderId}
                </p>
                <p className="mt-0.5 text-sm font-semibold text-[#000000]">
                  {activeOrder.variant}
                </p>
              </div>
              <div>
                <p className="text-xs text-[#595959]">Delivery City &amp; Est. Handover</p>
                <p className="mt-1 text-sm font-semibold text-[#000000]">
                  {activeOrder.deliveryCity}
                </p>
                <p className="mt-0.5 text-xs tabular-nums text-[#444444]">
                  Est. {activeOrder.estimatedHandover}
                </p>
              </div>
              <div>
                <p className="text-xs text-[#595959]">Wall-Charger Status</p>
                <p className="mt-1 text-sm font-semibold text-[#002C5F]">
                  {activeOrder.wallChargerStatus}
                </p>
              </div>
              <div>
                <p className="text-xs text-[#595959]">PLN Power Readiness</p>
                <p className="mt-1 text-sm font-semibold text-[#15803D]">
                  {activeOrder.plnUpgradeStatus}
                </p>
              </div>
            </div>

            {/* Milestone Steps */}
            <ol className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-4">
              {activeOrder.steps.map((step, index) => {
                const stateStyle =
                  step.state === "completed"
                    ? "border-[#15803D] bg-[#F0FDF4]"
                    : step.state === "current"
                      ? "border-[#002C5F] bg-[#F6F3F2]"
                      : "border-[#D8D8D8] bg-[#FFFFFF]";
                return (
                  <li key={step.id} className={`border p-4 ${stateStyle}`}>
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-[#002C5F]">Stage {index + 1}</span>
                      <span className="tabular-nums text-[#595959]">{step.dateLabel}</span>
                    </div>
                    <h3 className="mt-2 text-sm font-semibold text-[#000000]">{step.label}</h3>
                    <p className="mt-1.5 text-xs leading-relaxed text-[#444444]">{step.detail}</p>
                  </li>
                );
              })}
            </ol>
          </div>
        </section>
      )}

      <div className="mt-10">
        <DisclaimerBar
          title="Illustrative After-Sales Prototype Records"
          body="Warranty claim IDs, Cikarang 500-SKU parts catalog prices, and NEIRA delivery queues are anonymized competition prototype records demonstrating standardized after-sales workflows. Live DMS, ERP, and PLN integration is deferred beyond MVP."
        />
      </div>
    </div>
  );
}
