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

const PART_CATEGORIES: ("Semua" | PriorityPartSku["category"])[] = [
  "Semua",
  "EV High-Voltage & Pendingin",
  "Pengereman & Keselamatan",
  "Suspensi & Kemudi",
  "Bodi & Pencahayaan",
  "Servis Berkala",
];

export function ServiceTrustClient() {
  const [activeTab, setActiveTab] = useState<ServiceTab>("warranty");

  const [claims, setClaims] = useState<WarrantyClaimRecord[]>(SAMPLE_WARRANTY_CLAIMS);
  const [appealConfirmedId, setAppealConfirmedId] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState<string>("");
  const [categoryFilter, setCategoryFilter] =
    useState<(typeof PART_CATEGORIES)[number]>("Semua");
  const [only24h, setOnly24h] = useState<boolean>(false);

  const [selectedOrderId, setSelectedOrderId] = useState<string>(SAMPLE_NEIRA_ORDERS[0].orderId);

  const handleHqAppeal = (claimId: string) => {
    setClaims((prev) =>
      prev.map((claim) =>
        claim.claimId === claimId
          ? {
              ...claim,
              status: "hq-appealed",
              canAppealToHq: false,
              slaDeadlineLabel: "Banding HQ Aktif: Peninjauan mengikat 72 jam kerja dimulai",
              decisionSummary:
                "Dieskalasi langsung ke Dewan Teknis Terpusat HMID. Keputusan dealer ditangguhkan menunggu putusan nasional mengikat sesuai aturan HMID-PT-EX-07 (batas toleransi servis 1.500 km).",
            }
          : claim
      )
    );
    setAppealConfirmedId(claimId);
  };

  const filteredParts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return PRIORITY_PARTS_CATALOG.filter((part) => {
      if (categoryFilter !== "Semua" && part.category !== categoryFilter) return false;
      if (only24h && part.cikarangStockStatus !== "Tersedia - Jaminan 24 Jam") return false;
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
          After-Sales Trust Hub (myHyundaiCare)
        </h1>
        <p className="mt-2.5 max-w-[68ch] text-base leading-relaxed text-[#444444]">
          Periksa usulan tata kelola garansi nasional HMID (SLA 3 hari kerja dan banding langsung ke HQ), cari ketersediaan 500 SKU suku cadang asli 24 jam, dan pantau progres unit serta pemasangan wall-charger NEIRA.
        </p>

        {/* Flat Hyundai Sub-Module Tabs */}
        <div
          className="mt-6 flex flex-wrap gap-1"
          role="tablist"
          aria-label="Modul After-Sales Trust Hub"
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
            Pelacak Klaim Garansi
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
            Cek Suku Cadang 24 Jam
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
            Pelacak Pesanan &amp; Wall-Charger
          </button>
        </div>
      </div>

      {/* TAB 1: National Warranty Claim Tracker */}
      {activeTab === "warranty" && (
        <section className="mt-8 space-y-6" aria-label="Pelacak klaim garansi">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="border border-[#D8D8D8] bg-[#F6F3F2] p-6">
              <p className="text-sm font-medium text-[#595959]">Standar SLA Respons</p>
              <p className="mt-2 text-2xl font-semibold tabular-nums text-[#002C5F]">
                3 Hari Kerja
              </p>
              <p className="mt-1.5 text-sm leading-relaxed text-[#444444]">
                Setiap persetujuan atau penolakan mencantumkan kode aturan nasional tertulis.
              </p>
            </div>
            <div className="border border-[#D8D8D8] bg-[#FFFFFF] p-6">
              <p className="text-sm font-medium text-[#595959]">Perlindungan Banding HQ</p>
              <p className="mt-2 text-2xl font-semibold text-[#000000]">Eskalasi 1 Klik</p>
              <p className="mt-1.5 text-sm leading-relaxed text-[#444444]">
                Menghilangkan perbedaan keputusan garansi antar-grup dealer di berbagai kota.
              </p>
            </div>
            <div className="border border-[#D8D8D8] bg-[#FFFFFF] p-6">
              <p className="text-sm font-medium text-[#595959]">Fokus Pemilik 2022-2023</p>
              <p className="mt-2 text-2xl font-semibold tabular-nums text-[#000000]">
                67.600 Pemilik
              </p>
              <p className="mt-1.5 text-sm leading-relaxed text-[#444444]">
                Prioritas retensi bagi pemilik awal yang mendekati masa akhir garansi 3-4 tahun.
              </p>
            </div>
          </div>

          {appealConfirmedId && (
            <div
              role="status"
              className="border border-[#002C5F] bg-[#F6F3F2] px-6 py-4 text-sm leading-relaxed text-[#000000]"
            >
              <strong>Banding HQ Tercatat (Simulasi Demo):</strong> Tiket{" "}
              <span className="font-mono font-semibold text-[#002C5F]">{appealConfirmedId}</span>{" "}
              telah diteruskan ke Dewan Teknis Terpusat HMID dengan batas peninjauan mengikat 3 hari kerja. Tidak ada data kontak pribadi yang dikirimkan.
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
                  ? "Disetujui (Aturan Nasional)"
                  : claim.status === "in-review"
                    ? "Sedang Ditinjau Terpusat"
                    : claim.status === "hq-appealed"
                      ? "Dieskalasi ke HMID HQ"
                      : "Ditolak Dealer (Banding Terbuka)";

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
                      <h2 className="mt-2 text-base font-semibold text-[#000000]">
                        {claim.vehicleModel} ({claim.modelYear}) &middot; {claim.componentCategory}
                      </h2>
                    </div>

                    <div className="text-left text-sm sm:text-right">
                      <p className="font-semibold text-[#000000]">{claim.dealerOrigin}</p>
                      <p className="mt-0.5 text-xs tabular-nums text-[#595959]">
                        Diajukan {claim.submittedDate} &middot; Aturan {claim.standardRuleCode}
                      </p>
                    </div>
                  </div>

                  <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-12 lg:items-center">
                    <div className="lg:col-span-8">
                      <p className="flex items-center gap-2 text-sm font-semibold text-[#002C5F]">
                        <Clock className="h-4 w-4 shrink-0" aria-hidden="true" />
                        <span>{claim.slaDeadlineLabel}</span>
                      </p>
                      <p className="mt-2 text-sm leading-relaxed text-[#000000]">
                        {claim.decisionSummary}
                      </p>
                      <p className="mt-1.5 text-sm leading-relaxed text-[#595959]">
                        {claim.dealerNote}
                      </p>
                    </div>

                    <div className="flex justify-start lg:col-span-4 lg:justify-end">
                      {claim.canAppealToHq ? (
                        <button
                          type="button"
                          onClick={() => handleHqAppeal(claim.claimId)}
                          className="inline-flex min-h-[44px] items-center justify-center bg-[#002C5F] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#063162]"
                        >
                          Ajukan Banding ke HMID HQ
                        </button>
                      ) : claim.status === "hq-appealed" ? (
                        <span className="inline-flex min-h-[44px] items-center gap-2 border border-[#002C5F] bg-[#F6F3F2] px-4 text-sm font-semibold text-[#002C5F]">
                          <AlertCircle className="h-4 w-4" aria-hidden="true" />
                          Peninjauan HQ Berjalan
                        </span>
                      ) : (
                        <span className="inline-flex min-h-[44px] items-center gap-2 border border-[#D8D8D8] bg-[#F6F3F2] px-4 text-sm font-medium text-[#444444]">
                          <CheckCircle2 className="h-4 w-4 text-[#15803D]" aria-hidden="true" />
                          Pelacakan SLA Nasional Aktif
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
        <section className="mt-8 space-y-6" aria-label="Cek suku cadang asli 24 jam">
          <div className="border border-[#D8D8D8] bg-[#F6F3F2] p-6">
            <div className="grid grid-cols-1 gap-4 md:grid-cols-12 md:items-end">
              <div className="md:col-span-6">
                <label
                  htmlFor="parts-search"
                  className="block text-sm font-semibold text-[#000000]"
                >
                  Cari Sampel Suku Cadang Prioritas (Program Jaminan 500 SKU Cikarang)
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
                    placeholder="Cari nama komponen, SKU (mis. 37513-NE100), atau model..."
                    className="min-h-[46px] w-full rounded-[2px] border border-[#B7B7B7] bg-white pl-9 pr-3 text-sm text-[#000000]"
                  />
                </div>
              </div>

              <div className="md:col-span-4">
                <label
                  htmlFor="parts-category"
                  className="block text-sm font-semibold text-[#000000]"
                >
                  Kategori Komponen
                </label>
                <select
                  id="parts-category"
                  value={categoryFilter}
                  onChange={(e) =>
                    setCategoryFilter(e.target.value as (typeof PART_CATEGORIES)[number])
                  }
                  className="mt-1.5 min-h-[46px] w-full rounded-[2px] border border-[#B7B7B7] bg-white px-3 text-sm text-[#000000]"
                >
                  {PART_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              <div className="md:col-span-2">
                <label className="flex min-h-[46px] cursor-pointer items-center gap-2 border border-[#B7B7B7] bg-white px-3 text-sm font-semibold text-[#000000]">
                  <input
                    type="checkbox"
                    checked={only24h}
                    onChange={(e) => setOnly24h(e.target.checked)}
                    className="h-4 w-4 accent-[#002C5F]"
                  />
                  <span>Khusus 24 Jam</span>
                </label>
              </div>
            </div>
          </div>

          <div className="overflow-x-auto border border-[#D8D8D8] bg-[#FFFFFF]">
            <table className="w-full min-w-[760px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-[#D8D8D8] bg-[#F2F2F2] text-xs font-semibold uppercase tracking-wide text-[#444444]">
                  <th className="px-5 py-4">SKU</th>
                  <th className="px-5 py-4">Nama Suku Cadang Asli</th>
                  <th className="px-5 py-4">Model Kompatibel</th>
                  <th className="px-5 py-4">Status Stok Cikarang</th>
                  <th className="px-5 py-4 text-right">Harga Indikatif</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#D8D8D8]">
                {filteredParts.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-5 py-8 text-center text-sm text-[#595959]">
                      Tidak ada sampel SKU yang cocok dengan filter Anda. Hapus kata kunci atau pilih kategori &quot;Semua&quot;.
                    </td>
                  </tr>
                ) : (
                  filteredParts.map((part) => {
                    const statusStyle =
                      part.cikarangStockStatus === "Tersedia - Jaminan 24 Jam"
                        ? "bg-[#F0FDF4] text-[#15803D] border-[#15803D]"
                        : part.cikarangStockStatus === "Stok Hub Dealer"
                          ? "bg-[#E6F7FB] text-[#002C5F] border-[#002C5F]"
                          : "bg-[#FFFBEB] text-[#B45309] border-[#B45309]";

                    return (
                      <tr key={part.sku} className="hover:bg-[#F6F3F2]">
                        <td className="px-5 py-4 font-mono text-xs font-semibold text-[#002C5F]">
                          {part.sku}
                        </td>
                        <td className="px-5 py-4">
                          <p className="font-semibold text-[#000000]">{part.name}</p>
                          <p className="mt-0.5 text-xs text-[#595959]">
                            {part.category} &middot; {part.dispatchWindow}
                          </p>
                        </td>
                        <td className="px-5 py-4 text-sm text-[#444444]">
                          {part.compatibleModels.join(", ")}
                        </td>
                        <td className="px-5 py-4">
                          <span
                            className={`inline-block rounded-[2px] border px-2.5 py-0.5 text-xs font-semibold ${statusStyle}`}
                          >
                            {part.cikarangStockStatus}
                          </span>
                        </td>
                        <td className="px-5 py-4 text-right font-semibold tabular-nums text-[#000000]">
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
        <section className="mt-8 space-y-6" aria-label="Pelacak pesanan dan wall-charger NEIRA">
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
                <p className="text-xs font-medium text-[#595959]">ID Pesanan &amp; Varian</p>
                <p className="mt-1 font-mono text-sm font-semibold text-[#002C5F]">
                  {activeOrder.orderId}
                </p>
                <p className="mt-0.5 text-sm font-semibold text-[#000000]">
                  {activeOrder.variant}
                </p>
              </div>
              <div>
                <p className="text-xs font-medium text-[#595959]">Kota Kirim &amp; Est. Serah Terima</p>
                <p className="mt-1 text-sm font-semibold text-[#000000]">
                  {activeOrder.deliveryCity}
                </p>
                <p className="mt-0.5 text-sm tabular-nums text-[#444444]">
                  Est. {activeOrder.estimatedHandover}
                </p>
              </div>
              <div>
                <p className="text-xs font-medium text-[#595959]">Status Wall-Charger</p>
                <p className="mt-1 text-sm font-semibold text-[#002C5F]">
                  {activeOrder.wallChargerStatus}
                </p>
              </div>
              <div>
                <p className="text-xs font-medium text-[#595959]">Kesiapan Daya PLN</p>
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
                  <li key={step.id} className={`border p-5 ${stateStyle}`}>
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-[#002C5F]">Tahap {index + 1}</span>
                      <span className="tabular-nums text-[#595959]">{step.dateLabel}</span>
                    </div>
                    <h3 className="mt-2.5 text-sm font-semibold text-[#000000]">{step.label}</h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-[#444444]">{step.detail}</p>
                  </li>
                );
              })}
            </ol>
          </div>
        </section>
      )}

      <div className="mt-10">
        <DisclaimerBar
          title="Catatan Data Prototipe Purnajual"
          body="Nomor klaim garansi, harga indikatif katalog 500 SKU Cikarang, dan antrean pengiriman NEIRA merupakan data prototipe teranonimisasi untuk mendemonstrasikan alur purnajual terstandar. Integrasi langsung ke DMS, ERP, dan PLN dijadwalkan di luar cakupan MVP."
        />
      </div>
    </div>
  );
}
