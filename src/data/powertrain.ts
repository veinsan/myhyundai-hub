export type PowertrainSimId = "neira-ev" | "santafe-hev" | "stargazer-ice";

export type DrivingConditionMode = "normal" | "overtake" | "braking";

export interface PowertrainModelProfile {
  id: PowertrainSimId;
  vehicleName: string;
  systemTitle: string;
  powertrainBadge: "Pure EV (BEV)" | "Parallel-Series Hybrid (HEV)" | "Petrol ICE";
  peakPowerLabel: string;
  peakTorqueLabel: string;
  batteryLabel: string;
  engineLabel: string;
  transmissionLabel: string;
  typicalCityEfficiency: string;
  typicalHighwayEfficiency: string;
  estimatedCostPerKmIdr: number;
  hasEvPack: boolean;
  hasHevPack: boolean;
  hasIceEngine: boolean;
  hasElectricMotor: boolean;
  hasFuelTank: boolean;
  sourceNote: string;
}

export interface PowertrainLiveState {
  modeName: string;
  modeBadgeColor: "cyan" | "amber" | "blue" | "green";
  explanation: string;
  evPowerSharePct: number;
  petrolPowerSharePct: number;
  /** Energy conduit animation directions */
  batteryToMotorFlow: "forward" | "reverse" | "off";
  engineToWheelFlow: "forward" | "off";
  engineToBatteryChargeFlow: boolean;
  livePowerPs: number;
  liveEfficiencyLabel: string;
  liveCostPer100KmIdr: number;
  engineRpm: number;
  tailpipeEmissionLabel: string;
}

export const POWERTRAIN_MODELS: PowertrainModelProfile[] = [
  {
    id: "neira-ev",
    vehicleName: "Hyundai NEIRA",
    systemTitle: "100% Battery Electric Drive + Modular Pack",
    powertrainBadge: "Pure EV (BEV)",
    peakPowerLabel: "Instant Electric Torque (Single-Speed)",
    peakTorqueLabel: "0-100% torque from 0 RPM",
    batteryLabel: "51.4 kWh Modular Nickel-Based Pack (42 kWh Essential)",
    engineLabel: "None (Zero petrol engine, zero oil change)",
    transmissionLabel: "Single-Speed Reduction Gear",
    typicalCityEfficiency: "8.2 km/kWh (Regen active in traffic)",
    typicalHighwayEfficiency: "7.2 km/kWh (Constant 100 km/h)",
    estimatedCostPerKmIdr: 218,
    hasEvPack: true,
    hasHevPack: false,
    hasIceEngine: false,
    hasElectricMotor: true,
    hasFuelTank: false,
    sourceNote: "HMID GAW 2026 NEIRA specs; PLN R-2/R-3 home charging Rp1,699.53/kWh.",
  },
  {
    id: "santafe-hev",
    vehicleName: "The All-New SANTA FE Hybrid",
    systemTitle: "Smartstream 1.6T-GDi Parallel-Series Hybrid",
    powertrainBadge: "Parallel-Series Hybrid (HEV)",
    peakPowerLabel: "235 PS Combined (180 PS Engine + 60 PS Motor)",
    peakTorqueLabel: "367 Nm Combined (1,000 - 4,000 RPM)",
    batteryLabel: "1.49 kWh Lithium-Ion Self-Charging Hybrid Pack",
    engineLabel: "1.6L Turbo GDi 4-Cylinder Petrol (180 PS / 265 Nm)",
    transmissionLabel: "6-Speed Automatic + Paddle Regen Level 1-3",
    typicalCityEfficiency: "19 - 22 km/L (EV Mode dominant < 35 km/h)",
    typicalHighwayEfficiency: "17 - 20 km/L (Engine cruise + assist)",
    estimatedCostPerKmIdr: 840,
    hasEvPack: false,
    hasHevPack: true,
    hasIceEngine: true,
    hasElectricMotor: true,
    hasFuelTank: true,
    sourceNote: "Hyundai Indonesia official All-New SANTA FE 1.6T-GDi Hybrid specifications (2026).",
  },
  {
    id: "stargazer-ice",
    vehicleName: "Hyundai STARGAZER Cartenz",
    systemTitle: "Smartstream 1.5L MPI Petrol + iVT",
    powertrainBadge: "Petrol ICE",
    peakPowerLabel: "115 PS @ 6,300 RPM",
    peakTorqueLabel: "143.8 Nm @ 4,500 RPM",
    batteryLabel: "12V Starter Battery Only (No traction battery)",
    engineLabel: "1.5L Smartstream MPI 4-Cylinder Petrol",
    transmissionLabel: "Intelligent Variable Transmission (iVT)",
    typicalCityEfficiency: "11 - 12.5 km/L (Idle fuel burn in traffic)",
    typicalHighwayEfficiency: "15 - 16.5 km/L (Constant 80-100 km/h)",
    estimatedCostPerKmIdr: 1181,
    hasEvPack: false,
    hasHevPack: false,
    hasIceEngine: true,
    hasElectricMotor: false,
    hasFuelTank: true,
    sourceNote: "Hyundai Indonesia official STARGAZER Cartenz specs; Pertamax Jakarta Rp15,950/L.",
  },
];

export function evaluatePowertrainState(
  modelId: PowertrainSimId,
  speedKmh: number,
  condition: DrivingConditionMode
): PowertrainLiveState {
  const s = Math.max(0, Math.min(150, speedKmh));

  // === 1. PURE EV (HYUNDAI NEIRA) ===
  if (modelId === "neira-ev") {
    if (condition === "braking" && s > 0) {
      return {
        modeName: "Regenerative Braking (Charging Battery)",
        modeBadgeColor: "green",
        explanation:
          "Saat deselerasi atau melepas pedal gas, motor listrik berubah menjadi generator. Energi kinetik roda mengalir balik mengisi paket baterai 51,4 kWh dan menghemat kampas rem.",
        evPowerSharePct: 100,
        petrolPowerSharePct: 0,
        batteryToMotorFlow: "reverse",
        engineToWheelFlow: "off",
        engineToBatteryChargeFlow: false,
        livePowerPs: 0,
        liveEfficiencyLabel: "Recovering +18 to +42 kW into Battery",
        liveCostPer100KmIdr: 0,
        engineRpm: 0,
        tailpipeEmissionLabel: "0 g CO2/km (Zero Emission)",
      };
    }

    if (s === 0) {
      return {
        modeName: "Standby Silent (Zero Idle Fuel Waste)",
        modeBadgeColor: "cyan",
        explanation:
          "Saat berhenti di kemacetan Jakarta, tidak ada mesin bensin yang menyala. AC dan layar 12,3 inci hanya menarik daya kecil (~0,8 kW) dari baterai utama.",
        evPowerSharePct: 100,
        petrolPowerSharePct: 0,
        batteryToMotorFlow: "off",
        engineToWheelFlow: "off",
        engineToBatteryChargeFlow: false,
        livePowerPs: 0,
        liveEfficiencyLabel: "~0.8 kW auxiliary standby",
        liveCostPer100KmIdr: 20_800,
        engineRpm: 0,
        tailpipeEmissionLabel: "0 g CO2/km (Zero Emission)",
      };
    }

    const highLoad = condition === "overtake" || s >= 100;
    const kmPerKwh = highLoad ? 6.6 : s <= 50 ? 8.5 : 7.8;
    const cost100 = Math.round((100 / kmPerKwh) * 1699.53);

    return {
      modeName: highLoad
        ? "Full Electric Surge (Instant Torque)"
        : "Pure Electric Drive (Battery -> Inverter -> Motor)",
      modeBadgeColor: "cyan",
      explanation: highLoad
        ? "Arus listrik bertegangan tinggi mengalir penuh dari paket baterai modular melalui Inverter PE ke motor listrik depan, menghasilkan akselerasi instan tanpa jeda perpindahan gigi."
        : "Baterai 51,4 kWh menyalurkan arus DC ke Inverter PE lalu ke motor listrik (PMSM). Kabin sangat senyap dengan biaya energi sekitar Rp200-Rp260 per kilometer di tarif PLN rumah.",
      evPowerSharePct: 100,
      petrolPowerSharePct: 0,
      batteryToMotorFlow: "forward",
      engineToWheelFlow: "off",
      engineToBatteryChargeFlow: false,
      livePowerPs: Math.round(Math.min(165, 18 + s * (highLoad ? 1.15 : 0.72))),
      liveEfficiencyLabel: `${kmPerKwh.toFixed(1)} km/kWh (PLN Home)`,
      liveCostPer100KmIdr: cost100,
      engineRpm: 0,
      tailpipeEmissionLabel: "0 g CO2/km (Zero Emission)",
    };
  }

  // === 2. PARALLEL-SERIES HYBRID (SANTA FE 1.6T-GDi HYBRID) ===
  if (modelId === "santafe-hev") {
    if (condition === "braking" && s > 0) {
      return {
        modeName: "Regenerative Braking (Paddle Shift Lvl 1-3)",
        modeBadgeColor: "green",
        explanation:
          "Mesin bensin 1.6T mati otomatis. Putaran roda memutar motor listrik 44,2 kW sebagai generator untuk mengisi kembali baterai Lithium-Ion 1,49 kWh di bawah kursi belakang.",
        evPowerSharePct: 100,
        petrolPowerSharePct: 0,
        batteryToMotorFlow: "reverse",
        engineToWheelFlow: "off",
        engineToBatteryChargeFlow: false,
        livePowerPs: 0,
        liveEfficiencyLabel: "Charging 1.49 kWh Hybrid Pack",
        liveCostPer100KmIdr: 0,
        engineRpm: 0,
        tailpipeEmissionLabel: "0 g CO2/km (Engine Off)",
      };
    }

    // Low speed < 35 km/h (and not full-throttle overtake) => PURE EV MODE!
    if (s <= 35 && condition !== "overtake") {
      return {
        modeName: s === 0 ? "Idle-Stop EV Ready" : "EV Mode (< 35 km/h City Traffic)",
        modeBadgeColor: "cyan",
        explanation:
          s === 0
            ? "Di lampu merah atau macet total, mesin bensin 1.6T mati total (zero idling fuel). Sistem siap melaju murni dengan motor listrik."
            : "Di kecepatan rendah (< 35 km/h), komputer HEV mematikan mesin bensin sepenuhnya. Aliran listrik dari baterai 1,49 kWh langsung menggerakkan motor listrik ke roda — senyap dan 0 tetes bensin terbakar.",
        evPowerSharePct: 100,
        petrolPowerSharePct: 0,
        batteryToMotorFlow: s === 0 ? "off" : "forward",
        engineToWheelFlow: "off",
        engineToBatteryChargeFlow: false,
        livePowerPs: Math.round(s * 1.15),
        liveEfficiencyLabel: "EV Mode (0 L/100 km active)",
        liveCostPer100KmIdr: 0,
        engineRpm: 0,
        tailpipeEmissionLabel: "0 g CO2/km (EV Mode)",
      };
    }

    // High speed > 90 km/h OR Overtake / Hill Climb => COMBINED POWER MODE (EV + PETROL)!
    if (s > 90 || condition === "overtake") {
      const kmPerL = condition === "overtake" ? 13.5 : 16.2;
      return {
        modeName: "Combined Power Mode (1.6T Petrol + Electric Motor)",
        modeBadgeColor: "blue",
        explanation:
          "Saat kecepatan tinggi (> 90 km/h), menyalip, atau menanjak, mesin bensin 1.6T-GDi (180 PS) dan motor listrik (60 PS) bekerja BERSAMAAN menyalurkan output gabungan 235 PS / 367 Nm ke roda tanpa turbo lag.",
        evPowerSharePct: 35,
        petrolPowerSharePct: 65,
        batteryToMotorFlow: "forward",
        engineToWheelFlow: "forward",
        engineToBatteryChargeFlow: false,
        livePowerPs: Math.round(Math.min(235, 115 + s * 0.85)),
        liveEfficiencyLabel: `${kmPerL.toFixed(1)} km/L (Dual Power Active)`,
        liveCostPer100KmIdr: Math.round((100 / kmPerL) * 15_950),
        engineRpm: Math.round(2800 + s * 16),
        tailpipeEmissionLabel: "Active Petrol + EV Assist",
      };
    }

    // Medium speed 36 - 90 km/h => ENGINE DRIVE + BATTERY RECHARGE!
    const kmPerL = 21.5;
    return {
      modeName: "Engine Cruise + Smart Battery Recharge (36-90 km/h)",
      modeBadgeColor: "amber",
      explanation:
        "Di kecepatan menengah yang stabil (36-90 km/h), mesin bensin 1.6T bekerja di zona efisiensi termal terbaik untuk menggerakkan roda sekaligus memutar generator guna mengisi ulang baterai hybrid 1,49 kWh.",
      evPowerSharePct: 15,
      petrolPowerSharePct: 85,
      batteryToMotorFlow: "off",
      engineToWheelFlow: "forward",
      engineToBatteryChargeFlow: true,
      livePowerPs: Math.round(32 + s * 0.7),
      liveEfficiencyLabel: `${kmPerL.toFixed(1)} km/L (Cruising + Charging)`,
      liveCostPer100KmIdr: Math.round((100 / kmPerL) * 15_950),
      engineRpm: Math.round(1450 + s * 11),
      tailpipeEmissionLabel: "Optimal Thermal Cruise",
    };
  }

  // === 3. PETROL ICE (STARGAZER CARTENZ 1.5L MPI) ===
  if (condition === "braking" && s > 0) {
    return {
      modeName: "Friction Braking (No Energy Recovery)",
      modeBadgeColor: "amber",
      explanation:
        "Pada mobil bensin konvensional, energi gerak saat mengerem sepenuhnya terbuang menjadi panas pada piringan rem cakram — tidak ada baterai traksi untuk menyimpan ulang energi.",
      evPowerSharePct: 0,
      petrolPowerSharePct: 100,
      batteryToMotorFlow: "off",
      engineToWheelFlow: "off",
      engineToBatteryChargeFlow: false,
      livePowerPs: 0,
      liveEfficiencyLabel: "Fuel cut-off coasting (0% regen)",
      liveCostPer100KmIdr: 0,
      engineRpm: 1100,
      tailpipeEmissionLabel: "Engine Idling / Friction Heat",
    };
  }

  const kmPerL =
    s === 0
      ? 0
      : condition === "overtake"
        ? 9.8
        : s <= 35
          ? 11.2
          : s <= 95
            ? 15.2
            : 12.8;

  return {
    modeName:
      s === 0
        ? "Petrol Engine Idling (Fuel Burn in Traffic)"
        : condition === "overtake"
          ? "High-RPM Petrol Acceleration (1.5L MPI)"
          : "100% Petrol Engine Drive (iVT Transmission)",
    modeBadgeColor: "amber",
    explanation:
      s === 0
        ? "Mesin bensin 1.5L tetap menyala (idle ~750 RPM) di kemacetan untuk memutar kompresor AC dan alternator, membakar bensin meski jarak tempuh 0 km."
        : "Seluruh tenaga gerak berasal 100% dari pembakaran bensin Pertamax melalui mesin Smartstream 1.5L MPI dan transmisi iVT menuju roda depan.",
    evPowerSharePct: 0,
    petrolPowerSharePct: 100,
    batteryToMotorFlow: "off",
    engineToWheelFlow: s === 0 ? "off" : "forward",
    engineToBatteryChargeFlow: false,
    livePowerPs: s === 0 ? 4 : Math.round(Math.min(115, 16 + s * (condition === "overtake" ? 0.85 : 0.55))),
    liveEfficiencyLabel: s === 0 ? "~0.9 L/hr idling burn" : `${kmPerL.toFixed(1)} km/L Pertamax`,
    liveCostPer100KmIdr: s === 0 ? 14_355 : Math.round((100 / kmPerL) * 15_950),
    engineRpm: s === 0 ? 750 : Math.round(1400 + s * (condition === "overtake" ? 34 : 21)),
    tailpipeEmissionLabel: "100% Petrol Combustion",
  };
}
