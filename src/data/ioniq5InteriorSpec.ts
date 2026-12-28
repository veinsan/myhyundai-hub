/**
 * Verified Hyundai IONIQ 5 Indonesia (E-GMP) 360-degree interior reference specification.
 * Grounded in official Hyundai Motor Indonesia (HMID) disclosures and real cabin photography
 * covering Front Cockpit, Steering Wheel, Universal Island, Vision Roof, Front & Rear Door Cards,
 * Wireless Qi / USB Bay, and Row 2 Indoor 220V V2L Outlet.
 */

export interface InteriorZoneSpec {
  id: string;
  label: string;
  locationNote: string;
  materials: string[];
  keyFeatures: string[];
}

export interface Ioniq5InteriorReference {
  vehicleId: "ioniq5";
  platform: string;
  steeringSide: "RHD (Right-Hand Drive Indonesia)";
  dimensionsMm: {
    wheelbase: number;
    frontHeadRoomPrime: number;
    frontHeadRoomVisionRoof: number;
    rearHeadRoomPrime: number;
    rearHeadRoomVisionRoof: number;
    frontLegRoom: number;
    rearLegRoom: number;
    frontShoulderRoom: number;
    rearShoulderRoom: number;
    universalIslandSlideMm: number;
  };
  ecoMaterials: string[];
  zones: InteriorZoneSpec[];
  sourceNote: string;
}

export const IONIQ5_INTERIOR_SPEC: Ioniq5InteriorReference = {
  vehicleId: "ioniq5",
  platform: "Hyundai E-GMP dedicated flat-floor EV architecture",
  steeringSide: "RHD (Right-Hand Drive Indonesia)",
  dimensionsMm: {
    wheelbase: 3000,
    frontHeadRoomPrime: 1046,
    frontHeadRoomVisionRoof: 1034,
    rearHeadRoomPrime: 970,
    rearHeadRoomVisionRoof: 953,
    frontLegRoom: 1138,
    rearLegRoom: 1002,
    frontShoulderRoom: 1465,
    rearShoulderRoom: 1470,
    universalIslandSlideMm: 140,
  },
  ecoMaterials: [
    "Bio-paint (rapeseed flower & corn oil extracts) on dashboard, door trims, and switch housings",
    "Eco-processed perforated seat leather dyed with flaxseed plant oil and contrast silver piping",
    "Recycled PET yarn & sugar-cane bio-components in headliner, cabin carpet, and door fabrics",
  ],
  zones: [
    {
      id: "front-cockpit",
      label: "Wraparound Charcoal Dashboard & Dual 12.3-Inch Panoramic Display",
      locationNote: "Full-width flat-floor front cabin from A-pillar to A-pillar",
      materials: [
        "Deep matte charcoal soft-touch leatherette (#191B1E)",
        "Off-white floating rounded-pill display housing (#EAE9E5)",
        "Curved L-shaped brushed satin aluminum center cradle (#B4B8BF)",
        "Gloss-black capacitive climate bar with red hazard switch",
      ],
      keyFeatures: [
        "Dual 12.3-inch integrated TFT LCD cluster & AVNT touchscreen with white-theme EV OS",
        "Magnetic accessory pad integrated to the right of the driver instrument cluster",
        "Recessed horizontal 4-slat passenger air vent channel with chrome slider tab",
        "Brushed silver physical shortcut strip (MAP/NAV/RADIO/MEDIA/SEEK/SETUP) above capacitive dual-zone climate panel & circular EV START/STOP button",
        "Open flat E-GMP footwell with sculpted lower USB/12V pod, grooved footrest, and rubber-striped brushed steel pedals",
      ],
    },
    {
      id: "steering-wheel",
      label: "Two-Spoke Parametric Pixel Steering Wheel",
      locationNote: "Indonesian RHD right-hand driver position (+X)",
      materials: [
        "Perforated charcoal leather rim with ergonomic 10 & 2 thumb bolsters",
        "Thin satin-aluminum perimeter bezel ring around rounded-squircle airbag pad",
        "Gloss-black multifunction audio & SmartSense switch pods",
      ],
      keyFeatures: [
        "Two horizontal spokes (no bottom 3rd spoke) with 4 subtle Morse-code H pixel dots on airbag center",
        "Circular silver-rimmed DRIVE MODE satellite button suspended at 7 o'clock",
        "Column-mounted twist Shift-by-Wire (SBW) stalk at 4 o'clock + metal regenerative braking paddles",
      ],
    },
    {
      id: "universal-island",
      label: "Sliding Universal Island Center Console",
      locationNote: "Detached center aisle between Row 1 seats, slides up to 140 mm rearward",
      materials: [
        "Charcoal leatherette armrest lid with thin silver-white contrast side piping",
        "Satin-chrome cupholder surround lip",
        "Matte textured anti-slip wireless Qi charging cradle & ribbed lower floor mat",
      ],
      keyFeatures: [
        "Deep carved twin circular cupholders in front deck",
        "Slanted smartphone wireless Qi charging bay with twin circular USB-A charging ports and amber Qi status LED",
        "Open walkthrough gap to lower dash USB/12V cubby",
      ],
    },
    {
      id: "door-cards",
      label: "Front & Rear Sculpted Door Cards with Ambient Lighting & BOSE Audio",
      locationNote: "All 4 doors (Front L/R + Rear L/R)",
      materials: [
        "Matte charcoal leatherette upper sill & padded armrest",
        "Chrome oval recessed door handle dish & satin pull lever",
        "Pixel-perforated satin-gray lower decorative inlay strip",
      ],
      keyFeatures: [
        "Recessed concave oval chrome door pull handles on both front and rear doors",
        "Indirect 64-color (default soft cool blue) ambient mood lighting tucked into armrest cove",
        "Glowing oval ambient speaker rings on lower front doors and glowing circular speaker rings on rear doors (BOSE 8-speaker Signature)",
        "Driver 4-switch satin window & mirror control bank recessed into right armrest",
      ],
    },
    {
      id: "vision-roof",
      label: "Single-Pane Panoramic Vision Roof & Creamy Off-White Headliner",
      locationNote: "Full cabin ceiling spanning Row 1 and Row 2 without center crossbar",
      materials: [
        "Creamy off-white recycled PET fabric headliner & A/B/C-pillar trims",
        "Tinted single-pane panoramic Vision Roof glass",
      ],
      keyFeatures: [
        "Uninterrupted full-length glass Vision Roof with rounded rectangular perimeter cutout",
        "Creamy off-white Bluelink SOS & LED map lamp overhead console with red SOS button and mic grille",
        "Twin folded sun visors, frameless auto-dimming rearview mirror, and 4x sculpted assist grab handles",
      ],
    },
    {
      id: "row2-and-v2l",
      label: "Row 2 Sliding/Reclining Bench & Indoor 220V V2L Power Outlet",
      locationNote: "Second row with flat floor and 1,002 mm rear legroom",
      materials: [
        "Perforated eco-processed charcoal leather with contrast piping",
        "Matte dark V2L socket housing with protective hinged flap",
      ],
      keyFeatures: [
        "Indoor 220V (up to 3.6 kW) Vehicle-to-Load (V2L) outlet mounted beneath the center of Row 2 seat cushion",
        "3x red seat-belt buckle latches, B/C-pillar seat-belt straps, and folding center armrest",
        "Front seatbacks with lower storage pockets and side power relaxation seat controls",
      ],
    },
  ],
  sourceNote:
    "Compiled from Hyundai Motor Indonesia (hyundai.com/id/id) IONIQ 5 Prime & Signature specifications and official Hyundai IONIQ 5 interior photography.",
};
