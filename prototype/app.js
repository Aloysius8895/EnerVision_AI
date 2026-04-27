const defaultHousehold = {
  dwellingType: "townhouse",
  floors: 2,
  bedrooms: 2,
  bathrooms: 2,
  residents: 3,
  cookingStyle: "daily",
  garage: true,
  ev: false,
  laundry: true,
};

const defaultHouseProfile = {
  locality: "Manual Studio",
  country: "User-shaped",
  climate: "Tropical",
  archetype: "Manual tropical townhouse dollhouse",
  tariffLabel: "Estimated tariff: RM0.57 / kWh",
  neighborhoodSignal: "User-shaped manually. No location data is used.",
  roofStyle: "pitched",
  theme: "tropical",
};

const defaultModelShape = {
  houseWidth: 24,
  houseDepth: 18,
  roofHeight: 2.5,
  garageSize: 5.5,
  theme: "tropical",
  roofStyle: "pitched",
};

const tariffProfiles = {
  Malaysia: { symbol: "RM", factor: 1, baseline: 312, tariffLabel: "Estimated tariff: RM0.57 / kWh" },
  Singapore: { symbol: "S$", factor: 1.12, baseline: 352, tariffLabel: "Estimated tariff: S$0.31 / kWh" },
  Indonesia: { symbol: "Rp", factor: 0.72, baseline: 224, tariffLabel: "Estimated tariff: Rp1,699 / kWh est." },
  Thailand: { symbol: "THB ", factor: 0.84, baseline: 262, tariffLabel: "Estimated tariff: THB 4.2 / kWh est." },
  "United States": { symbol: "$", factor: 0.78, baseline: 244, tariffLabel: "Estimated tariff: $0.18 / kWh" },
  Canada: { symbol: "C$", factor: 0.69, baseline: 216, tariffLabel: "Estimated tariff: C$0.14 / kWh est." },
  Australia: { symbol: "A$", factor: 1.04, baseline: 324, tariffLabel: "Estimated tariff: A$0.30 / kWh est." },
  "United Kingdom": { symbol: "GBP ", factor: 1.18, baseline: 368, tariffLabel: "Estimated tariff: GBP 0.29 / kWh est." },
  Japan: { symbol: "JPY ", factor: 1.06, baseline: 330, tariffLabel: "Estimated tariff: JPY 31 / kWh est." },
  Default: { symbol: "RM", factor: 1, baseline: 312, tariffLabel: "Estimated tariff: local default rate" },
};

const dailyLoopTemplates = [
  {
    title: "Last night your AC ran 12% longer than usual.",
    description: "Come back tomorrow for another behavior-based insight and keep your saver streak alive.",
    mini: "AC left on overnight",
    streak: "4-day saver streak",
  },
  {
    title: "Kitchen standby load stayed active after midnight.",
    description: "One small fix tonight can stop repeat overnight waste from stacking into the monthly bill.",
    mini: "Kitchen load drift",
    streak: "3-day saver streak",
  },
  {
    title: "Your bathroom heater is peaking before dawn.",
    description: "Adjust one routine or timer and the app will compare tomorrow against today automatically.",
    mini: "Early heater peak",
    streak: "5-day saver streak",
  },
];

const missions = [
  {
    title: "Cut one hot zone tonight",
    description: "Open the reddest zone and switch one wasteful appliance to eco mode.",
    difficulty: "Easy",
  },
  {
    title: "Reduce sleeping-area cooling by 15%",
    description: "Tune the bedroom AC setup and move sleep eco mode earlier.",
    difficulty: "Medium",
  },
  {
    title: "Beat two homes on the board",
    description: "Lower your monthly bill and move up the social leaderboard this week.",
    difficulty: "Easy",
  },
];

const leaderboardData = {
  friends: [
    { name: "Mia", score: 88, delta: "-RM23", highlight: false },
    { name: "You", score: 81, delta: "-RM12", highlight: true },
    { name: "Aiman", score: 78, delta: "-RM7", highlight: false },
    { name: "Sarah", score: 72, delta: "+RM4", highlight: false },
  ],
  similar: [
    { name: "2-bed tropical townhouse", score: 86, delta: "-RM18", highlight: false },
    { name: "You", score: 81, delta: "-RM12", highlight: true },
    { name: "3-resident condo", score: 77, delta: "-RM8", highlight: false },
    { name: "Detached family home", score: 74, delta: "-RM5", highlight: false },
  ],
};

const zoneOrder = ["living", "kitchen", "bedroom", "bathroom", "utility", "garage"];
const motion = {
  module: null,
  animate: null,
  createTimeline: null,
  stagger: null,
};

const state = {
  currencySymbol: "RM",
  pricingFactor: 1,
  baselineBill: 312,
  monthlyBill: 312,
  efficientBill: 228,
  savings: 0,
  activeZoneId: "none",
  selectedZoneIds: [],
  selectedApplianceId: null,
  areaSelectMode: false,
  houseMode: "Default detailed house model",
  locationBadge: "Manual sculpt mode",
  leaderboardMode: "friends",
  dailyLoopIndex: 0,
  household: { ...defaultHousehold },
  modelShape: { ...defaultModelShape },
  houseProfile: { ...defaultHouseProfile },
  googleMaps: {
    key: sessionStorage.getItem("enervision_maps_key") || "",
    loadingPromise: null,
    map: null,
    marker: null,
    geocoder: null,
    streetViewService: null,
    streetViewPanorama: null,
    openInMapsUrl: "",
  },
  zones: {},
  appliances: {},
};

const el = {
  introOverlay: document.getElementById("introOverlay"),
  enterHouseButton: document.getElementById("enterHouseButton"),
  heroLocationButton: document.getElementById("heroLocationButton"),
  heroHouseButton: document.getElementById("heroHouseButton"),
  heroProfileButton: document.getElementById("heroProfileButton"),
  hookWaste: document.getElementById("hookWaste"),
  monthlyBillValue: document.getElementById("monthlyBillValue"),
  billDeltaValue: document.getElementById("billDeltaValue"),
  rankValue: document.getElementById("rankValue"),
  rankSubValue: document.getElementById("rankSubValue"),
  dailyLoopMiniValue: document.getElementById("dailyLoopMiniValue"),
  dailyLoopTitle: document.getElementById("dailyLoopTitle"),
  dailyLoopDescription: document.getElementById("dailyLoopDescription"),
  heroLeaderboardPreview: document.getElementById("heroLeaderboardPreview"),
  houseModeValue: document.getElementById("houseModeValue"),
  locationStatusBadge: document.getElementById("locationStatusBadge"),
  houseWidthInput: document.getElementById("houseWidthInput"),
  houseDepthInput: document.getElementById("houseDepthInput"),
  roofHeightInput: document.getElementById("roofHeightInput"),
  garageSizeInput: document.getElementById("garageSizeInput"),
  themeInput: document.getElementById("themeInput"),
  roofStyleInput: document.getElementById("roofStyleInput"),
  applyModelShapeButton: document.getElementById("applyModelShapeButton"),
  resetHouseButton: document.getElementById("resetHouseButton"),
  mapsStatusMessage: document.getElementById("mapsStatusMessage"),
  dwellingTypeInput: document.getElementById("dwellingTypeInput"),
  floorsInput: document.getElementById("floorsInput"),
  bedroomsInput: document.getElementById("bedroomsInput"),
  bathroomsInput: document.getElementById("bathroomsInput"),
  residentsInput: document.getElementById("residentsInput"),
  cookingStyleInput: document.getElementById("cookingStyleInput"),
  garageInput: document.getElementById("garageInput"),
  evInput: document.getElementById("evInput"),
  laundryInput: document.getElementById("laundryInput"),
  applyHouseholdProfileButton: document.getElementById("applyHouseholdProfileButton"),
  resetHouseholdProfileButton: document.getElementById("resetHouseholdProfileButton"),
  locationFactsList: document.getElementById("locationFactsList"),
  mapTitle: document.getElementById("mapTitle"),
  mapSubtitle: document.getElementById("mapSubtitle"),
  mapCanvas: document.getElementById("mapCanvas"),
  streetViewTitle: document.getElementById("streetViewTitle"),
  streetViewSubtitle: document.getElementById("streetViewSubtitle"),
  streetViewCanvas: document.getElementById("streetViewCanvas"),
  autoModeButton: document.getElementById("autoModeButton"),
  areaSelectButton: document.getElementById("areaSelectButton"),
  resetCameraButton: document.getElementById("resetCameraButton"),
  closeRevealButton: document.getElementById("closeRevealButton"),
  floatingNote: document.getElementById("floatingNote"),
  threeHouseViewport: document.getElementById("threeHouseViewport"),
  overlayMeta: document.getElementById("overlayMeta"),
  selectionHud: document.getElementById("selectionHud"),
  selectionBox: document.getElementById("selectionBox"),
  lensCenterValue: document.getElementById("lensCenterValue"),
  inspectorTitle: document.getElementById("inspectorTitle"),
  inspectorDescription: document.getElementById("inspectorDescription"),
  inspectorCost: document.getElementById("inspectorCost"),
  inspectorStatus: document.getElementById("inspectorStatus"),
  progressivePromptLabel: document.getElementById("progressivePromptLabel"),
  progressivePromptOptions: document.getElementById("progressivePromptOptions"),
  togglePowerButton: document.getElementById("togglePowerButton"),
  upgradeButton: document.getElementById("upgradeButton"),
  roomBreakdownList: document.getElementById("roomBreakdownList"),
  retentionTitle: document.getElementById("retentionTitle"),
  retentionDescription: document.getElementById("retentionDescription"),
  streakPill: document.getElementById("streakPill"),
  missionList: document.getElementById("missionList"),
  leaderboardList: document.getElementById("leaderboardList"),
  zoneChips: Array.from(document.querySelectorAll(".zone-chip")),
  leaderboardChips: Array.from(document.querySelectorAll(".chip")),
};

function formatMoney(amount) {
  return `${state.currencySymbol}${Math.round(amount)}`;
}

function setStatus(message, type = "neutral") {
  el.mapsStatusMessage.className = `status-message ${type}`;
  el.mapsStatusMessage.textContent = message;
}

async function loadMotionLibrary() {
  if (motion.module) {
    return motion;
  }
  const module = await import("animejs");
  motion.module = module;
  motion.animate = module.animate;
  motion.createTimeline = module.createTimeline;
  motion.stagger = module.stagger;
  return motion;
}

function syncManualHouseProfile() {
  const shape = state.modelShape;
  const climate = shape.theme === "tropical" ? "Tropical" : shape.theme === "urban" ? "Temperate" : "Temperate";
  const archetype = `${capitalize(shape.theme)} ${capitalize(state.household.dwellingType)} dollhouse`;
  state.houseProfile = {
    locality: "Manual Studio",
    country: "User-shaped",
    climate,
    archetype,
    tariffLabel: "Estimated tariff: RM0.57 / kWh",
    neighborhoodSignal: "User-shaped manually from sliders and household preferences.",
    roofStyle: shape.roofStyle,
    theme: shape.theme,
  };
  state.locationBadge = `${capitalize(shape.theme)} theme - ${shape.roofStyle} roof - ${shape.houseWidth}w x ${shape.houseDepth}d`;
}

function getThemePalette(theme) {
  if (theme === "urban") {
    return {
      shell: 0xffffff,
      roof: 0xcfd6ff,
      wall: 0xfefeff,
      floor: 0xe9edff,
      accent: 0x6c78ff,
      garden: 0xdfe6ff,
    };
  }
  if (theme === "temperate") {
    return {
      shell: 0xfffcf8,
      roof: 0xffd0ae,
      wall: 0xffffff,
      floor: 0xfff0dc,
      accent: 0x52c489,
      garden: 0xe4f7e8,
    };
  }
  return {
    shell: 0xfffdff,
    roof: 0xffc56e,
    wall: 0xffffff,
    floor: 0xf6ecff,
    accent: 0x7ab5ff,
    garden: 0xe9f6ef,
  };
}

function climateLoadFactor() {
  if (state.houseProfile.climate === "Equatorial" || state.houseProfile.climate === "Tropical") {
    return 1.15;
  }
  if (state.houseProfile.climate === "Cold") {
    return 0.92;
  }
  return 1;
}

function readModelShapeForm() {
  state.modelShape = {
    houseWidth: Number(el.houseWidthInput.value),
    houseDepth: Number(el.houseDepthInput.value),
    roofHeight: Number(el.roofHeightInput.value),
    garageSize: Number(el.garageSizeInput.value),
    theme: el.themeInput.value,
    roofStyle: el.roofStyleInput.value,
  };
}

function populateModelShapeForm() {
  el.houseWidthInput.value = String(state.modelShape.houseWidth);
  el.houseDepthInput.value = String(state.modelShape.houseDepth);
  el.roofHeightInput.value = String(state.modelShape.roofHeight);
  el.garageSizeInput.value = String(state.modelShape.garageSize);
  el.themeInput.value = state.modelShape.theme;
  el.roofStyleInput.value = state.modelShape.roofStyle;
}

function applyModelShapeFromForm(message) {
  readModelShapeForm();
  buildHouseModelData();
  renderAll();
  if (dollhouse) {
    dollhouse.build(state);
    dollhouse.animateSelection(state.selectedZoneIds);
  }
  if (message) {
    el.floatingNote.textContent = message;
  }
}

function createApplianceDefinition(id, config, previous) {
  const merged = {
    id,
    zoneId: config.zoneId,
    name: config.name,
    description: config.description,
    meshType: config.meshType,
    baseCost: config.baseCost,
    active: previous?.active ?? config.active ?? true,
    efficient: previous?.efficient ?? config.efficient ?? false,
    prompt: config.prompt,
  };

  for (const key of ["count", "hours", "uses", "cycles", "speed", "schedule", "charges", "ageBand"]) {
    if (Object.prototype.hasOwnProperty.call(config, key)) {
      merged[key] = previous?.[key] ?? config[key];
    }
  }

  tuneApplianceBaseCost(merged, merged[merged.prompt.field]);
  return merged;
}

function tuneApplianceBaseCost(appliance, optionValue) {
  const field = appliance.prompt.field;
  if (field === "count") {
    if (appliance.name.includes("AC")) {
      appliance.baseCost = 66 + Number(optionValue || 1) * 18 * climateLoadFactor();
    } else {
      appliance.baseCost = 8 + Number(optionValue || 1) * 4;
    }
  } else if (field === "hours") {
    appliance.baseCost = 8 + Number(optionValue || 1) * 5;
  } else if (field === "uses") {
    appliance.baseCost = 6 + Number(optionValue || 1) * 3;
  } else if (field === "cycles") {
    appliance.baseCost = 7 + Number(optionValue || 1) * 5;
  } else if (field === "speed") {
    appliance.baseCost = optionValue === "high" ? 20 : optionValue === "medium" ? 15 : 10;
  } else if (field === "schedule") {
    appliance.baseCost = optionValue === "11PM" ? 18 : optionValue === "12AM" ? 24 : 30;
  } else if (field === "charges") {
    appliance.baseCost = optionValue === 0 ? 3 : optionValue === 2 ? 24 : 48;
  } else if (field === "ageBand") {
    appliance.baseCost = optionValue === "new" ? 20 : optionValue === "mid" ? 28 : 36;
  }
}

function buildHouseModelData() {
  const h = state.household;
  const shape = state.modelShape;
  syncManualHouseProfile();
  const residentFactor = 1 + Math.max(0, h.residents - 2) * 0.1;
  const cookingFactor = h.cookingStyle === "heavy" ? 1.28 : h.cookingStyle === "daily" ? 1.1 : 0.88;
  const floorFactor = 1 + Math.max(0, h.floors - 1) * 0.12;
  const bathroomFactor = 1 + Math.max(0, h.bathrooms - 1) * 0.12;
  const coolingFactor = climateLoadFactor();
  const previous = state.appliances;

  state.zones = {
    living: { id: "living", label: "Living Room", role: "social zone" },
    kitchen: {
      id: "kitchen",
      label: h.cookingStyle === "heavy" ? "Active Kitchen" : "Kitchen",
      role: "cooking zone",
    },
    bedroom: {
      id: "bedroom",
      label: h.bedrooms > 1 ? `${h.bedrooms} Bedrooms` : "Bedroom",
      role: "sleep zone",
    },
    bathroom: {
      id: "bathroom",
      label: h.bathrooms > 1 ? `${h.bathrooms} Bathrooms` : "Bathroom",
      role: "water + heat zone",
    },
    utility: {
      id: "utility",
      label: h.laundry ? "Laundry" : "Storage / Utility",
      role: h.laundry ? "utility zone" : "compact utility zone",
    },
    garage: {
      id: "garage",
      label: h.garage ? (h.ev ? "Garage + EV" : "Garage") : "Patio / Storage",
      role: h.garage ? "mobility zone" : "outdoor access zone",
    },
  };

  const livingLights = createApplianceDefinition(
    "living-light",
    {
      zoneId: "living",
      name: "Living Lights",
      description: "This room reacts strongly to daylight and occupancy automation.",
      meshType: "ceilingLight",
      baseCost: 18,
      active: true,
      efficient: true,
      prompt: {
        label: "How many bulbs are in this room?",
        field: "count",
        options: [
          { label: "2", value: 2 },
          { label: "4", value: 4 },
          { label: "6+", value: 6 },
        ],
      },
      count: 4,
    },
    previous["living-light"]
  );

  const livingTv = createApplianceDefinition(
    "living-tv",
    {
      zoneId: "living",
      name: "TV Wall",
      description: "Evening media and standby power both matter here.",
      meshType: "tv",
      baseCost: Math.round(20 * residentFactor),
      active: true,
      efficient: false,
      prompt: {
        label: "How many hours is the TV on each day?",
        field: "hours",
        options: [
          { label: "2h", value: 2 },
          { label: "4h", value: 4 },
          { label: "6h", value: 6 },
        ],
      },
      hours: 4,
    },
    previous["living-tv"]
  );

  const livingFan = createApplianceDefinition(
    "living-fan",
    {
      zoneId: "living",
      name: "Living Fan",
      description: "This fan can replace a chunk of AC demand on mild nights.",
      meshType: "fan",
      baseCost: 14,
      active: true,
      efficient: true,
      prompt: {
        label: "Which speed do you mostly use?",
        field: "speed",
        options: [
          { label: "Low", value: "low" },
          { label: "Medium", value: "medium" },
          { label: "High", value: "high" },
        ],
      },
      speed: "medium",
    },
    previous["living-fan"]
  );

  const kitchenFridge = createApplianceDefinition(
    "kitchen-fridge",
    {
      zoneId: "kitchen",
      name: "Fridge",
      description: "Always-on cooling. An older fridge quickly becomes a cost driver.",
      meshType: "fridge",
      baseCost: Math.round(28 * residentFactor),
      active: true,
      efficient: false,
      prompt: {
        label: "How old is your fridge?",
        field: "ageBand",
        options: [
          { label: "< 3y", value: "new" },
          { label: "3-7y", value: "mid" },
          { label: "8y+", value: "old" },
        ],
      },
      ageBand: "old",
    },
    previous["kitchen-fridge"]
  );

  const kitchenDishwasher = createApplianceDefinition(
    "kitchen-dishwasher",
    {
      zoneId: "kitchen",
      name: "Dishwasher",
      description: "Daily cooking turns dishwashing into a real scheduling opportunity.",
      meshType: "dishwasher",
      baseCost: Math.round(14 * cookingFactor),
      active: true,
      efficient: true,
      prompt: {
        label: "How many dishwasher cycles per day?",
        field: "cycles",
        options: [
          { label: "0", value: 0 },
          { label: "1", value: 1 },
          { label: "2", value: 2 },
        ],
      },
      cycles: h.cookingStyle === "heavy" ? 2 : 1,
    },
    previous["kitchen-dishwasher"]
  );

  const kitchenKettle = createApplianceDefinition(
    "kitchen-kettle",
    {
      zoneId: "kitchen",
      name: "Kettle",
      description: "Short bursts add up when repeated across the day.",
      meshType: "kettle",
      baseCost: Math.round(10 * residentFactor * cookingFactor),
      active: true,
      efficient: false,
      prompt: {
        label: "How often do you boil water each day?",
        field: "uses",
        options: [
          { label: "1x", value: 1 },
          { label: "3x", value: 3 },
          { label: "5x", value: 5 },
        ],
      },
      uses: h.residents > 3 ? 5 : 3,
    },
    previous["kitchen-kettle"]
  );

  const bedroomAc = createApplianceDefinition(
    "bedroom-ac",
    {
      zoneId: "bedroom",
      name: "Bedroom AC",
      description: "Sleeping-area cooling is usually the biggest monthly energy lever.",
      meshType: "ac",
      baseCost: Math.round(64 * floorFactor * residentFactor * coolingFactor),
      active: true,
      efficient: false,
      prompt: {
        label: "How many AC units serve the sleeping area?",
        field: "count",
        options: [
          { label: "1", value: 1 },
          { label: "2", value: 2 },
          { label: "3+", value: 3 },
        ],
      },
      count: Math.min(3, Math.max(1, Math.round(h.bedrooms / Math.max(1, h.floors)))),
    },
    previous["bedroom-ac"]
  );

  const bedroomSleep = createApplianceDefinition(
    "bedroom-sleep",
    {
      zoneId: "bedroom",
      name: "Sleep Eco Timer",
      description: "Sleep eco scheduling changes overnight cooling without hurting comfort.",
      meshType: "sleepOrb",
      baseCost: 24,
      active: true,
      efficient: true,
      prompt: {
        label: "When should sleep eco mode start?",
        field: "schedule",
        options: [
          { label: "11PM", value: "11PM" },
          { label: "12AM", value: "12AM" },
          { label: "1AM", value: "1AM" },
        ],
      },
      schedule: "12AM",
    },
    previous["bedroom-sleep"]
  );

  const bedroomLamp = createApplianceDefinition(
    "bedroom-lamp",
    {
      zoneId: "bedroom",
      name: "Bedside Lamp",
      description: "Small load, but useful for bedtime automation and dimming.",
      meshType: "lamp",
      baseCost: 12,
      active: true,
      efficient: false,
      prompt: {
        label: "How many hours is the lamp on each day?",
        field: "hours",
        options: [
          { label: "2h", value: 2 },
          { label: "4h", value: 4 },
          { label: "6h", value: 6 },
        ],
      },
      hours: 4,
    },
    previous["bedroom-lamp"]
  );

  const bathroomHeater = createApplianceDefinition(
    "bathroom-heater",
    {
      zoneId: "bathroom",
      name: "Water Heater",
      description: "Hot water is one of the clearest household-size signals in the house.",
      meshType: "heater",
      baseCost: Math.round(18 * bathroomFactor * residentFactor),
      active: true,
      efficient: false,
      prompt: {
        label: "How many showers use this heater each day?",
        field: "uses",
        options: [
          { label: "1", value: 1 },
          { label: "3", value: 3 },
          { label: "5+", value: 5 },
        ],
      },
      uses: Math.min(5, h.residents),
    },
    previous["bathroom-heater"]
  );

  const bathroomLight = createApplianceDefinition(
    "bathroom-light",
    {
      zoneId: "bathroom",
      name: "Bath Light",
      description: "Frequent short usage means occupancy sensing works well here.",
      meshType: "ceilingLight",
      baseCost: 9,
      active: true,
      efficient: true,
      prompt: {
        label: "How many bathroom light points do you have?",
        field: "count",
        options: [
          { label: "1", value: 1 },
          { label: "2", value: 2 },
          { label: "3+", value: 3 },
        ],
      },
      count: Math.min(3, h.bathrooms),
    },
    previous["bathroom-light"]
  );

  const utilityWasher = createApplianceDefinition(
    "utility-washer",
    {
      zoneId: "utility",
      name: h.laundry ? "Washer" : "Utility Washer",
      description: h.laundry
        ? "Laundry is flexible and can move to cheaper time windows."
        : "Compact utility loads still benefit from schedule tuning.",
      meshType: "washer",
      baseCost: h.laundry ? Math.round(12 * residentFactor) : 6,
      active: h.laundry,
      efficient: true,
      prompt: {
        label: "How many laundry cycles per week?",
        field: "cycles",
        options: [
          { label: "2", value: 2 },
          { label: "4", value: 4 },
          { label: "7", value: 7 },
        ],
      },
      cycles: h.laundry ? 4 : 2,
    },
    previous["utility-washer"]
  );

  const utilityPlug = createApplianceDefinition(
    "utility-plug",
    {
      zoneId: "utility",
      name: "Smart Plug",
      description: "This is where standby devices can be grouped and automated.",
      meshType: "plug",
      baseCost: 7,
      active: true,
      efficient: true,
      prompt: {
        label: "How many devices are attached here?",
        field: "count",
        options: [
          { label: "1", value: 1 },
          { label: "2", value: 2 },
          { label: "3+", value: 3 },
        ],
      },
      count: h.laundry ? 2 : 1,
    },
    previous["utility-plug"]
  );

  const garageEv = createApplianceDefinition(
    "garage-ev",
    {
      zoneId: "garage",
      name: h.ev ? "EV Charger" : "Driveway Charger Stub",
      description: h.ev
        ? "EV charging changes the entire house load profile."
        : "No EV yet. This stays as a future-ready low-load stub.",
      meshType: "ev",
      baseCost: h.ev ? 34 : 4,
      active: h.ev,
      efficient: false,
      prompt: {
        label: "How often do you charge each week?",
        field: "charges",
        options: [
          { label: "0", value: 0 },
          { label: "2", value: 2 },
          { label: "5", value: 5 },
        ],
      },
      charges: h.ev ? 2 : 0,
    },
    previous["garage-ev"]
  );

  const garageLight = createApplianceDefinition(
    "garage-light",
    {
      zoneId: "garage",
      name: h.garage ? "Garage Light" : "Porch Light",
      description: h.garage
        ? "Garage and arrival lighting are easy automation wins."
        : "Outdoor lighting still benefits from tighter timing.",
      meshType: "ceilingLight",
      baseCost: h.garage ? 8 : 6,
      active: true,
      efficient: true,
      prompt: {
        label: "How many lights are in this arrival zone?",
        field: "count",
        options: [
          { label: "1", value: 1 },
          { label: "2", value: 2 },
          { label: "3+", value: 3 },
        ],
      },
      count: h.garage ? 2 : 1,
    },
    previous["garage-light"]
  );

  state.appliances = {
    "living-light": livingLights,
    "living-tv": livingTv,
    "living-fan": livingFan,
    "kitchen-fridge": kitchenFridge,
    "kitchen-dishwasher": kitchenDishwasher,
    "kitchen-kettle": kitchenKettle,
    "bedroom-ac": bedroomAc,
    "bedroom-sleep": bedroomSleep,
    "bedroom-lamp": bedroomLamp,
    "bathroom-heater": bathroomHeater,
    "bathroom-light": bathroomLight,
    "utility-washer": utilityWasher,
    "utility-plug": utilityPlug,
    "garage-ev": garageEv,
    "garage-light": garageLight,
  };

  state.houseMode =
    `${state.houseProfile.archetype} - ${h.floors}F / ${h.bedrooms}BR - ${shape.houseWidth}x${shape.houseDepth}`;
  recalculateEnergyModel();
}

function recalculateEnergyModel() {
  for (const zoneId of zoneOrder) {
    state.zones[zoneId].cost = 0;
  }

  let total = 0;
  let efficient = 0;
  for (const appliance of Object.values(state.appliances)) {
    const cost = computeApplianceCost(appliance);
    appliance.displayCost = cost;
    state.zones[appliance.zoneId].cost += cost;
    total += cost;
    efficient += Math.round(appliance.baseCost * 0.7 * state.pricingFactor);
  }

  state.monthlyBill = Math.round(total);
  state.efficientBill = Math.round(efficient);
  state.savings = Math.max(0, state.baselineBill - state.monthlyBill);
  state.dailyLoopIndex = zoneOrder.indexOf(getHottestZoneId()) % dailyLoopTemplates.length;
}

function computeApplianceCost(appliance) {
  const activeFactor = appliance.active ? 1 : 0.18;
  const efficientFactor = appliance.efficient ? 0.74 : 1;
  return Math.round(appliance.baseCost * activeFactor * efficientFactor * state.pricingFactor);
}

function getHottestZoneId() {
  return [...zoneOrder].sort((a, b) => state.zones[b].cost - state.zones[a].cost)[0];
}

function getAvoidableWaste() {
  return Math.max(0, state.monthlyBill - state.efficientBill);
}

function capitalize(value) {
  return value.charAt(0).toUpperCase() + value.slice(1);
}

function renderMetrics() {
  const avoidableWaste = getAvoidableWaste();
  const performance = Math.max(18, Math.min(92, 92 - Math.round((state.monthlyBill / state.baselineBill) * 35)));

  el.monthlyBillValue.textContent = formatMoney(state.monthlyBill);
  el.lensCenterValue.textContent = formatMoney(state.monthlyBill);
  el.billDeltaValue.textContent = `${formatMoney(avoidableWaste)} avoidable with better settings`;
  el.rankValue.textContent = `Top ${Math.max(8, 100 - performance)}%`;
  el.rankSubValue.textContent = `Better than ${performance}% of similar homes`;
  el.hookWaste.textContent = formatMoney(avoidableWaste);

  if (motion.animate) {
    motion.animate("#lensCenterValue, #monthlyBillValue", {
      scale: [{ to: 1.08 }, { to: 1 }],
      duration: 420,
      ease: "outExpo",
    });
  }
}

function renderDailyLoop() {
  const loop = dailyLoopTemplates[state.dailyLoopIndex];
  const hotZone = state.zones[getHottestZoneId()];
  const zoneLine = hotZone ? `${hotZone.label} is currently your hottest zone.` : "";

  el.dailyLoopMiniValue.textContent = loop.mini;
  el.dailyLoopTitle.textContent = loop.title;
  el.dailyLoopDescription.textContent = `${loop.description} ${zoneLine}`.trim();
  el.retentionTitle.textContent = loop.title;
  el.retentionDescription.textContent = `${loop.description} ${zoneLine}`.trim();
  el.streakPill.textContent = loop.streak;
}

function renderHeroLeaderboard() {
  const rows = leaderboardData[state.leaderboardMode]
    .slice(0, 3)
    .map(
      (entry, index) => `
        <div class="hero-row ${entry.highlight ? "you" : ""}">
          <strong>#${index + 1} ${entry.name}</strong>
          <span>${entry.delta}</span>
        </div>
      `
    )
    .join("");
  el.heroLeaderboardPreview.innerHTML = rows;
}

function renderLeaderboard() {
  el.leaderboardChips.forEach((chip) => {
    chip.classList.toggle("active", chip.dataset.leaderboard === state.leaderboardMode);
  });

  el.leaderboardList.innerHTML = leaderboardData[state.leaderboardMode]
    .map(
      (entry, index) => `
        <div class="leaderboard-item ${entry.highlight ? "you" : ""}">
          <div class="leaderboard-rank">${index + 1}</div>
          <div class="fact-meta">
            <span>${entry.highlight ? "You" : "Peer"}</span>
            <strong>${entry.name}</strong>
          </div>
          <strong>${entry.delta}</strong>
        </div>
      `
    )
    .join("");
}

function renderMissions() {
  el.missionList.innerHTML = missions
    .map(
      (mission) => `
        <div class="mission-item">
          <div class="fact-meta">
            <strong>${mission.title}</strong>
            <span>${mission.description}</span>
          </div>
          <span class="tag tag-${mission.difficulty.toLowerCase()}">${mission.difficulty}</span>
        </div>
      `
    )
    .join("");
}

function renderLocationFacts() {
  const h = state.household;
  const shape = state.modelShape;
  const facts = [
    { label: "House model", value: state.houseMode },
    { label: "Manual shape", value: state.locationBadge },
    { label: "Geometry", value: `${shape.houseWidth} width - ${shape.houseDepth} depth - roof ${shape.roofHeight}` },
    { label: "Garage bay", value: `${shape.garageSize} unit size - ${shape.roofStyle} roof` },
    { label: "Climate", value: state.houseProfile.climate },
    { label: "Archetype", value: state.houseProfile.archetype },
    { label: "Tariff", value: state.houseProfile.tariffLabel },
    { label: "Build signal", value: state.houseProfile.neighborhoodSignal },
    { label: "Household", value: `${h.residents} residents - ${h.bedrooms} bed - ${h.bathrooms} bath` },
  ];

  el.locationFactsList.innerHTML = facts
    .map(
      (fact) => `
        <div class="fact-row">
          <div class="fact-meta">
            <span>${fact.label}</span>
            <strong>${fact.value}</strong>
          </div>
        </div>
      `
    )
    .join("");
}

function renderZoneBreakdown() {
  const zoneId = state.activeZoneId;
  if (zoneId === "none") {
    el.roomBreakdownList.innerHTML = zoneOrder
      .map((id) => {
        const zone = state.zones[id];
        return `
          <div class="fact-row">
            <div class="fact-meta">
              <span>${zone.role}</span>
              <strong>${zone.label}</strong>
            </div>
            <strong>${formatMoney(zone.cost)}</strong>
          </div>
        `;
      })
      .join("");
    return;
  }

  const appliances = Object.values(state.appliances).filter((appliance) => appliance.zoneId === zoneId);
  el.roomBreakdownList.innerHTML = appliances
    .map(
      (appliance) => `
        <div class="fact-row">
          <div class="fact-meta">
            <span>${appliance.active ? "Active" : "Paused"}${appliance.efficient ? " - Eco" : ""}</span>
            <strong>${appliance.name}</strong>
          </div>
          <strong>${formatMoney(appliance.displayCost)}</strong>
        </div>
      `
    )
    .join("");
}

function renderPromptOptions(appliance) {
  el.progressivePromptLabel.textContent = appliance.prompt.label;
  el.progressivePromptOptions.innerHTML = "";

  appliance.prompt.options.forEach((option) => {
    const button = document.createElement("button");
    button.className = "ghost-button";
    button.textContent = option.label;
    button.addEventListener("click", () => {
      appliance[appliance.prompt.field] = option.value;
      tuneApplianceBaseCost(appliance, option.value);
      recalculateEnergyModel();
      renderAll();
      if (dollhouse) {
        dollhouse.updateFromState(state);
      }
      el.floatingNote.textContent = `${appliance.name} updated. The bill reacted instantly.`;
    });
    el.progressivePromptOptions.appendChild(button);
  });
}

function renderInspector() {
  if (state.activeZoneId === "none") {
    el.inspectorTitle.textContent = "House Closed";
    el.inspectorDescription.textContent =
      "Click a roof or facade section to cut open only that local area and inspect its devices.";
    el.inspectorCost.textContent = formatMoney(0);
    el.inspectorStatus.textContent = "Closed";
    el.progressivePromptLabel.textContent = "Select a zone first";
    el.progressivePromptOptions.innerHTML = "";
    el.togglePowerButton.disabled = true;
    el.upgradeButton.disabled = true;
    return;
  }

  const zone = state.zones[state.activeZoneId];
  const appliance =
    state.appliances[state.selectedApplianceId] ||
    Object.values(state.appliances).find((item) => item.zoneId === state.activeZoneId);

  el.inspectorTitle.textContent = appliance ? appliance.name : zone.label;
  el.inspectorDescription.textContent = appliance
    ? appliance.description
    : `${zone.label} is open. Click a device in the scene to inspect and tune it.`;
  el.inspectorCost.textContent = formatMoney(appliance ? appliance.displayCost : zone.cost);
  el.inspectorStatus.textContent = appliance
    ? `${appliance.active ? "Running" : "Paused"}${appliance.efficient ? " - Eco" : ""}`
    : "Zone Open";
  el.togglePowerButton.disabled = !appliance;
  el.upgradeButton.disabled = !appliance;
  el.togglePowerButton.textContent = appliance?.active ? "Turn Off" : "Turn On";
  el.upgradeButton.textContent = appliance?.efficient ? "Eco Applied" : "Switch to Eco Model";

  if (appliance) {
    renderPromptOptions(appliance);
  }
}

function renderZoneChips() {
  el.zoneChips.forEach((chip) => {
    const zoneId = chip.dataset.zoneId;
    chip.classList.toggle(
      "active",
      zoneId === "none" ? state.selectedZoneIds.length === 0 : state.selectedZoneIds.includes(zoneId)
    );
    if (zoneId !== "none" && state.zones[zoneId]) {
      chip.textContent = state.zones[zoneId].label;
    }
  });
}

function renderHouseMeta() {
  el.houseModeValue.textContent = state.houseMode;
  el.locationStatusBadge.textContent = state.locationBadge;

  if (state.activeZoneId === "none") {
    el.overlayMeta.textContent = state.areaSelectMode
      ? "Area select active - drag a box across the house"
      : "Closed shell - click a roof or facade section";
    el.floatingNote.textContent = state.areaSelectMode
      ? "Area select is armed. Drag a rectangle across the 3D house like TopoExport."
      : "This is now a real 3D dollhouse. Drag to orbit, scroll to zoom, and click a shell section to open it.";
    return;
  }

  if (state.selectedZoneIds.length > 1) {
    el.overlayMeta.textContent = `${state.selectedZoneIds.length} zones open - area selection reveal`;
    return;
  }

  const zone = state.zones[state.activeZoneId];
  el.overlayMeta.textContent = `${zone.label} open - only this local area is transparent`;
}

function renderAll() {
  recalculateEnergyModel();
  renderMetrics();
  renderDailyLoop();
  renderHeroLeaderboard();
  renderLeaderboard();
  renderMissions();
  renderLocationFacts();
  renderZoneBreakdown();
  renderInspector();
  renderZoneChips();
  renderHouseMeta();

  if (dollhouse) {
    dollhouse.updateFromState(state);
  }
}

function readHouseholdForm() {
  state.household = {
    dwellingType: el.dwellingTypeInput.value,
    floors: Number(el.floorsInput.value),
    bedrooms: Number(el.bedroomsInput.value),
    bathrooms: Number(el.bathroomsInput.value),
    residents: Number(el.residentsInput.value),
    cookingStyle: el.cookingStyleInput.value,
    garage: el.garageInput.value === "yes",
    ev: el.evInput.value === "yes",
    laundry: el.laundryInput.value === "yes",
  };
}

function populateHouseholdForm() {
  el.dwellingTypeInput.value = state.household.dwellingType;
  el.floorsInput.value = String(state.household.floors);
  el.bedroomsInput.value = String(state.household.bedrooms);
  el.bathroomsInput.value = String(state.household.bathrooms);
  el.residentsInput.value = String(state.household.residents);
  el.cookingStyleInput.value = state.household.cookingStyle;
  el.garageInput.value = state.household.garage ? "yes" : "no";
  el.evInput.value = state.household.ev ? "yes" : "no";
  el.laundryInput.value = state.household.laundry ? "yes" : "no";
}

function resetDefaultHouse() {
  state.currencySymbol = "RM";
  state.pricingFactor = 1;
  state.baselineBill = 312;
  state.locationBadge = "Manual sculpt mode";
  state.modelShape = { ...defaultModelShape };
  state.houseProfile = { ...defaultHouseProfile };
  populateModelShapeForm();
  el.mapTitle.textContent = "How to Shape the House";
  el.mapSubtitle.textContent = "Manual-only workflow";
  el.mapCanvas.className = "map-canvas placeholder-panel";
  el.mapCanvas.textContent = "Pull width and depth first, then tune roof height, then adjust rooms and appliances.";
  el.streetViewCanvas.className = "street-canvas placeholder-panel";
  el.streetViewCanvas.textContent =
    "Width, depth, roof style, garage, floors, bedrooms, bathrooms, and appliance density all feed back into the 3D house and monthly bill instantly.";
  el.streetViewTitle.textContent = "What You Can Pull";
  el.streetViewSubtitle.textContent = "Live geometry + live energy response";

  buildHouseModelData();
  state.activeZoneId = "none";
  state.selectedZoneIds = [];
  state.selectedApplianceId = null;
  state.areaSelectMode = false;
  renderAll();
  el.areaSelectButton.classList.remove("is-active");
  el.selectionHud.classList.add("hidden");
  if (dollhouse) {
    dollhouse.build(state);
    dollhouse.setSelectionMode(false);
  }
  setStatus("The manual base model has been reset.", "neutral");
}

function closeHouse() {
  state.activeZoneId = "none";
  state.selectedZoneIds = [];
  state.selectedApplianceId = null;
  renderAll();
  dollhouse?.animateSelection([]);
}

function openZones(zoneIds, focusZoneId = zoneIds[0] || "none") {
  const valid = zoneIds.filter((zoneId) => state.zones[zoneId]);
  state.selectedZoneIds = valid;
  state.activeZoneId = valid.length ? focusZoneId : "none";
  state.selectedApplianceId =
    valid.length > 0
      ? Object.values(state.appliances).find((appliance) => appliance.zoneId === state.activeZoneId)?.id || null
      : null;
  renderAll();
  dollhouse?.animateSelection(valid);
}

function openZone(zoneId) {
  if (zoneId === "none") {
    closeHouse();
    return;
  }
  openZones([zoneId], zoneId);
}

function selectAppliance(applianceId) {
  state.selectedApplianceId = applianceId;
  openZones([state.appliances[applianceId].zoneId], state.appliances[applianceId].zoneId);
  state.selectedApplianceId = applianceId;
  renderAll();
}

function setAreaSelectMode(enabled) {
  state.areaSelectMode = enabled;
  el.areaSelectButton.classList.toggle("is-active", enabled);
  el.selectionHud.classList.toggle("hidden", !enabled);
  if (dollhouse) {
    dollhouse.setSelectionMode(enabled);
  }
}

function initInterfaceAnimations() {
  if (!motion.animate || !motion.createTimeline || !motion.stagger) {
    return;
  }

  motion.createTimeline({ defaults: { ease: "outExpo", duration: 700 } })
    .add(".brand-block", { opacity: [0, 1], y: [-16, 0] }, 0)
    .add(".metric-card", { opacity: [0, 1], y: [16, 0], delay: motion.stagger(70) }, 40)
    .add(".hero-copy > *", { opacity: [0, 1], y: [20, 0], delay: motion.stagger(90) }, 90)
    .add(".preview-card", { opacity: [0, 1], y: [18, 0], delay: motion.stagger(100) }, 180)
    .add(".panel", { opacity: [0, 1], y: [18, 0], delay: motion.stagger(45) }, 250);

  motion.animate(".ring-middle", {
    rotate: 360,
    duration: 12000,
    ease: "linear",
    loop: true,
  });

  motion.animate(".ring-outer", {
    rotate: -360,
    duration: 22000,
    ease: "linear",
    loop: true,
  });

  motion.animate(".ring-inner", {
    scale: [{ to: 0.985 }, { to: 1.015 }],
    duration: 2200,
    ease: "inOutSine",
    loop: true,
    alternate: true,
  });

  motion.animate(".lens-dot", {
    scale: [{ to: 0.6 }, { to: 1.25 }],
    opacity: [{ to: 0.24 }, { to: 1 }],
    duration: 900,
    delay: motion.stagger(90, { from: "center" }),
    ease: "inOutSine",
    loop: true,
    alternate: true,
  });

  motion.animate(".stage-scan-line", {
    translateX: [-180, 180],
    duration: 2600,
    ease: "inOutSine",
    loop: true,
    alternate: true,
  });

  motion.animate(".radar-ring-a, .radar-ring-b, .radar-ring-c", {
    scale: [{ to: 0.992 }, { to: 1.008 }],
    opacity: [{ to: 0.3 }, { to: 0.9 }],
    duration: 2600,
    delay: motion.stagger(180),
    ease: "inOutSine",
    loop: true,
    alternate: true,
  });

  motion.animate(".zone-chip, .chip", {
    boxShadow: [
      "0 0 0 rgba(24,240,238,0)",
      "0 0 12px rgba(24,240,238,0.12)",
      "0 0 0 rgba(24,240,238,0)",
    ],
    duration: 2400,
    delay: motion.stagger(110),
    ease: "inOutSine",
    loop: true,
  });
}

class DollhouseScene {
  constructor(container, onZoneSelect, onApplianceSelect, onZoneBatchSelect) {
    this.container = container;
    this.onZoneSelect = onZoneSelect;
    this.onApplianceSelect = onApplianceSelect;
    this.onZoneBatchSelect = onZoneBatchSelect;
    this.THREE = null;
    this.OrbitControls = null;
    this.anime = null;
    this.animateValue = null;
    this.stagger = null;
    this.scene = null;
    this.camera = null;
    this.renderer = null;
    this.controls = null;
    this.raycaster = null;
    this.pointer = null;
    this.worldGroup = null;
    this.zoneNodes = new Map();
    this.applianceRoots = new Map();
    this.interactiveMeshes = [];
    this.animations = [];
    this.selectionMode = false;
    this.selectionState = {
      dragging: false,
      pointerDown: false,
      startX: 0,
      startY: 0,
      currentX: 0,
      currentY: 0,
    };
    this.ready = false;
    this.handleResize = this.handleResize.bind(this);
    this.handlePointerMove = this.handlePointerMove.bind(this);
    this.handlePointerDown = this.handlePointerDown.bind(this);
    this.handlePointerUp = this.handlePointerUp.bind(this);
    this.handlePointerLeave = this.handlePointerLeave.bind(this);
  }

  async init() {
    const [threeModule, controlsModule] = await Promise.all([
      import("three"),
      import("three/addons/controls/OrbitControls.js"),
    ]);

    this.THREE = threeModule;
    this.OrbitControls = controlsModule.OrbitControls;
    this.anime = motion.module;
    this.animateValue = motion.animate;
    this.stagger = motion.stagger;
    const THREE = this.THREE;

    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.Fog(0xf4f2ff, 42, 92);

    this.camera = new THREE.PerspectiveCamera(38, 1, 0.1, 120);
    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(this.container.clientWidth, this.container.clientHeight);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.container.innerHTML = "";
    this.container.appendChild(this.renderer.domElement);

    this.controls = new this.OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.enablePan = false;
    this.controls.minDistance = 16;
    this.controls.maxDistance = 34;
    this.controls.maxPolarAngle = Math.PI / 2.05;
    this.controls.minPolarAngle = Math.PI / 4.6;

    this.raycaster = new THREE.Raycaster();
    this.pointer = new THREE.Vector2();
    this.worldGroup = new THREE.Group();
    this.scene.add(this.worldGroup);

    this.addLights();
    this.resetCamera();
    this.handleResize();
    this.renderer.domElement.addEventListener("pointermove", this.handlePointerMove);
    this.renderer.domElement.addEventListener("pointerdown", this.handlePointerDown);
    this.renderer.domElement.addEventListener("pointerup", this.handlePointerUp);
    this.renderer.domElement.addEventListener("pointerleave", this.handlePointerLeave);
    window.addEventListener("resize", this.handleResize);
    this.ready = true;
    this.animate();
  }

  addLights() {
    const THREE = this.THREE;
    const ambient = new THREE.HemisphereLight(0xffffff, 0xece8ff, 1.18);
    this.scene.add(ambient);

    const sun = new THREE.DirectionalLight(0xffffff, 1.26);
    sun.position.set(14, 22, 12);
    sun.castShadow = true;
    sun.shadow.mapSize.width = 2048;
    sun.shadow.mapSize.height = 2048;
    sun.shadow.camera.near = 0.1;
    sun.shadow.camera.far = 80;
    sun.shadow.camera.left = -18;
    sun.shadow.camera.right = 18;
    sun.shadow.camera.top = 18;
    sun.shadow.camera.bottom = -18;
    this.scene.add(sun);

    const rim = new THREE.PointLight(0x8592ff, 0.9, 52, 2);
    rim.position.set(-10, 10, 16);
    this.scene.add(rim);

    const warm = new THREE.PointLight(0xffca7f, 0.72, 42, 2);
    warm.position.set(11, 9, -9);
    this.scene.add(warm);
  }

  resetCamera() {
    this.camera.position.set(18, 15, 18);
    this.controls.target.set(0, 2.8, 1.2);
    this.controls.update();
  }

  setSelectionMode(enabled) {
    this.selectionMode = enabled;
    this.controls.enabled = !enabled;
    this.renderer.domElement.style.cursor = enabled ? "crosshair" : "grab";
    if (!enabled) {
      this.clearSelectionBox();
    }
  }

  handleResize() {
    if (!this.renderer || !this.camera) {
      return;
    }
    const width = this.container.clientWidth || 1;
    const height = this.container.clientHeight || 1;
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
  }

  clearWorld() {
    while (this.worldGroup.children.length) {
      this.worldGroup.remove(this.worldGroup.children[0]);
    }
    this.zoneNodes.clear();
    this.applianceRoots.clear();
    this.interactiveMeshes = [];
    this.animations = [];
  }

  build(stateSnapshot) {
    if (!this.ready) {
      return;
    }

    this.clearWorld();
    const THREE = this.THREE;
    const palette = getThemePalette(stateSnapshot.houseProfile.theme);
    const shape = stateSnapshot.modelShape;
    const widthScale = shape.houseWidth / defaultModelShape.houseWidth;
    const depthScale = shape.houseDepth / defaultModelShape.houseDepth;
    const materials = {
      shell: () => new THREE.MeshStandardMaterial({ color: palette.shell, roughness: 0.72, metalness: 0.02 }),
      roof: () => new THREE.MeshStandardMaterial({ color: palette.roof, roughness: 0.58, metalness: 0.03 }),
      wall: () => new THREE.MeshStandardMaterial({ color: palette.wall, roughness: 0.8, metalness: 0.01 }),
      floor: (tint = palette.floor) => new THREE.MeshStandardMaterial({ color: tint, roughness: 0.74, metalness: 0.01 }),
      soft: (tint) => new THREE.MeshStandardMaterial({ color: tint, roughness: 0.54, metalness: 0.04 }),
    };

    const lot = new THREE.Group();
    const ground = new THREE.Mesh(
      new THREE.BoxGeometry(shape.houseWidth + 4, 0.8, shape.houseDepth + 2),
      new THREE.MeshStandardMaterial({ color: 0xfaf9ff, roughness: 0.98 })
    );
    ground.position.set(0, -0.4, 1);
    ground.receiveShadow = true;
    lot.add(ground);

    const lawn = new THREE.Mesh(
      new THREE.BoxGeometry(shape.houseWidth + 2, 0.18, shape.houseDepth),
      new THREE.MeshStandardMaterial({ color: palette.garden, roughness: 0.94 })
    );
    lawn.position.set(-1, 0.02, 1.3);
    lawn.receiveShadow = true;
    lot.add(lawn);

    const driveway = new THREE.Mesh(
      new THREE.BoxGeometry(Math.max(4, shape.garageSize), 0.08, Math.max(5, shape.houseDepth * 0.38)),
      new THREE.MeshStandardMaterial({ color: 0xf0edff, roughness: 0.84 })
    );
    driveway.position.set(shape.houseWidth * 0.24, 0.08, -2.1);
    driveway.receiveShadow = true;
    lot.add(driveway);

    this.worldGroup.add(lot);

    const roomHeight = 2.8 + shape.roofHeight * 0.2;
    const bedroomLevel = stateSnapshot.household.floors > 1 ? 3.3 : 0;
    const garageWidth = stateSnapshot.household.garage ? Math.max(3.2, shape.garageSize) : Math.max(2.4, shape.garageSize * 0.7);
    const utilityDepth = stateSnapshot.household.laundry ? 2.5 * depthScale : 1.9 * depthScale;
    const kitchenWidth = (stateSnapshot.household.cookingStyle === "heavy" ? 4.8 : 4.2) * widthScale;

    const layouts = {
      living: { center: [-5 * widthScale, 0, 4.2 * depthScale], size: [5.2 * widthScale, roomHeight, 4.6 * depthScale], floorTint: 0xf3f1ff },
      kitchen: { center: [0.1, 0, 4.1 * depthScale], size: [kitchenWidth, roomHeight, 4.2 * depthScale], floorTint: 0xffefdc },
      bedroom: {
        center: [-1.2 * widthScale, bedroomLevel, -1.1 * depthScale],
        size: [6.6 * widthScale, roomHeight, 4.3 * depthScale],
        floorTint: 0xfff5ef,
      },
      bathroom: { center: [5.3 * widthScale, 0, 5.8 * depthScale], size: [3.1 * widthScale, roomHeight, 3 * depthScale], floorTint: 0xf2f8ff },
      utility: { center: [4.4 * widthScale, 0, 2.6 * depthScale], size: [2.5 * widthScale, roomHeight, utilityDepth], floorTint: 0xfbf2e8 },
      garage: { center: [4.5 * widthScale, 0, -2 * depthScale], size: [garageWidth, roomHeight, 4.5 * depthScale], floorTint: 0xf1f0fb },
    };

    if (stateSnapshot.household.floors > 1) {
      const stairGroup = this.createStairs();
      stairGroup.position.set(2.7, 0.1, 0.6);
      this.worldGroup.add(stairGroup);

      const supportA = new THREE.Mesh(
        new THREE.BoxGeometry(0.45, 3.3, 0.45),
        materials.wall()
      );
      supportA.position.set(-4.2, 1.65, -2.7);
      supportA.castShadow = true;
      this.worldGroup.add(supportA);

      const supportB = supportA.clone();
      supportB.position.set(1.4, 1.65, -2.7);
      this.worldGroup.add(supportB);
    }

    for (const zoneId of zoneOrder) {
      const zone = stateSnapshot.zones[zoneId];
      const layout = layouts[zoneId];
      const node = this.createZone(zoneId, zone, layout, palette, materials, stateSnapshot.houseProfile.roofStyle);
      node.revealState.factor = stateSnapshot.selectedZoneIds.includes(zoneId) ? 1 : 0;
      this.applyZoneReveal(node);
      this.zoneNodes.set(zoneId, node);
      this.worldGroup.add(node.group);
    }

    this.decorateLiving(layouts.living, materials, palette);
    this.decorateKitchen(layouts.kitchen, materials, palette);
    this.decorateBedroom(layouts.bedroom, materials, palette, bedroomLevel > 0);
    this.decorateBathroom(layouts.bathroom, materials);
    this.decorateUtility(layouts.utility, materials);
    this.decorateGarage(layouts.garage, materials, stateSnapshot.household.garage);

    this.addAppliance(stateSnapshot.appliances["living-light"], layouts.living, [-1.8, 2.35, -0.7], palette);
    this.addAppliance(stateSnapshot.appliances["living-tv"], layouts.living, [1.25, 0.9, -1.55], palette);
    this.addAppliance(stateSnapshot.appliances["living-fan"], layouts.living, [1.4, 2.55, 0.55], palette);
    this.addAppliance(stateSnapshot.appliances["kitchen-fridge"], layouts.kitchen, [-1.3, 1.05, -1.3], palette);
    this.addAppliance(stateSnapshot.appliances["kitchen-dishwasher"], layouts.kitchen, [1.4, 0.55, 0.5], palette);
    this.addAppliance(stateSnapshot.appliances["kitchen-kettle"], layouts.kitchen, [0.15, 1.02, 0.2], palette);
    this.addAppliance(stateSnapshot.appliances["bedroom-ac"], layouts.bedroom, [2.2, 2.3, -1.7], palette);
    this.addAppliance(stateSnapshot.appliances["bedroom-sleep"], layouts.bedroom, [1.4, 1.05, 0.9], palette);
    this.addAppliance(stateSnapshot.appliances["bedroom-lamp"], layouts.bedroom, [1.8, 0.95, 0.9], palette);
    this.addAppliance(stateSnapshot.appliances["bathroom-heater"], layouts.bathroom, [-0.95, 1.6, -1.2], palette);
    this.addAppliance(stateSnapshot.appliances["bathroom-light"], layouts.bathroom, [0, 2.45, 0], palette);
    this.addAppliance(stateSnapshot.appliances["utility-washer"], layouts.utility, [-0.55, 0.75, 0.55], palette);
    this.addAppliance(stateSnapshot.appliances["utility-plug"], layouts.utility, [0.65, 1.2, -0.45], palette);
    this.addAppliance(stateSnapshot.appliances["garage-ev"], layouts.garage, [-1.7, 0.95, 1.45], palette);
    this.addAppliance(stateSnapshot.appliances["garage-light"], layouts.garage, [0, 2.45, 0], palette);

    this.updateFromState(stateSnapshot);
  }

  createZone(zoneId, zone, layout, palette, materials, roofStyle) {
    const THREE = this.THREE;
    const group = new THREE.Group();
    group.position.set(layout.center[0], layout.center[1], layout.center[2]);

    const floor = new THREE.Mesh(
      new THREE.BoxGeometry(layout.size[0], 0.24, layout.size[2]),
      materials.floor(layout.floorTint)
    );
    floor.position.set(0, 0.12, 0);
    floor.receiveShadow = true;
    group.add(floor);

    const interiorMeshes = [floor];
    const wallThickness = 0.18;
    const wallHeight = layout.size[1];

    const backWall = new THREE.Mesh(
      new THREE.BoxGeometry(layout.size[0], wallHeight, wallThickness),
      materials.wall()
    );
    backWall.position.set(0, wallHeight / 2, -layout.size[2] / 2);
    group.add(backWall);

    const leftWall = new THREE.Mesh(
      new THREE.BoxGeometry(wallThickness, wallHeight, layout.size[2]),
      materials.wall()
    );
    leftWall.position.set(-layout.size[0] / 2, wallHeight / 2, 0);
    group.add(leftWall);

    const rightWall = new THREE.Mesh(
      new THREE.BoxGeometry(wallThickness, wallHeight, layout.size[2]),
      materials.wall()
    );
    rightWall.position.set(layout.size[0] / 2, wallHeight / 2, 0);
    group.add(rightWall);

    interiorMeshes.push(backWall, leftWall, rightWall);

    const shellMeshes = [];
    const roofMaterial = roofStyle === "flat" ? materials.shell() : materials.roof();

    const roof = new THREE.Mesh(
      new THREE.BoxGeometry(layout.size[0] + 0.24, 0.26, layout.size[2] + 0.24),
      roofMaterial
    );
    roof.position.set(0, wallHeight + 0.18, 0);
    roof.userData = { type: "shell", zoneId };
    shellMeshes.push(roof);
    group.add(roof);

    const facade = new THREE.Mesh(
      new THREE.BoxGeometry(layout.size[0] + 0.24, wallHeight, 0.22),
      materials.shell()
    );
    facade.position.set(0, wallHeight / 2, layout.size[2] / 2);
    facade.userData = { type: "shell", zoneId };
    shellMeshes.push(facade);
    group.add(facade);

    const sideCap = new THREE.Mesh(
      new THREE.BoxGeometry(0.22, wallHeight, layout.size[2] + 0.2),
      materials.shell()
    );
    sideCap.position.set(layout.size[0] / 2, wallHeight / 2, 0);
    sideCap.userData = { type: "shell", zoneId };
    shellMeshes.push(sideCap);
    group.add(sideCap);

    for (const mesh of [...interiorMeshes, ...shellMeshes]) {
      mesh.castShadow = true;
      if (mesh.userData.type === "shell") {
        mesh.material.transparent = true;
        this.interactiveMeshes.push(mesh);
      }
    }

    const node = {
      group,
      floor,
      interiorMeshes,
      shellMeshes,
      revealState: { factor: 0 },
      shellParts: { roof, facade, sideCap },
      shellDefaults: {
        roof: { y: wallHeight + 0.18, z: 0, x: 0, rotX: 0 },
        facade: { z: layout.size[2] / 2, x: 0, y: wallHeight / 2, rotY: 0 },
        sideCap: { x: layout.size[0] / 2, y: wallHeight / 2, z: 0, rotZ: 0 },
      },
    };
    this.applyZoneReveal(node);
    return node;
  }

  createStairs() {
    const THREE = this.THREE;
    const group = new THREE.Group();
    for (let index = 0; index < 6; index += 1) {
      const step = new THREE.Mesh(
        new THREE.BoxGeometry(1.4, 0.28, 0.55),
        new THREE.MeshStandardMaterial({ color: 0xe9ddcf, roughness: 0.78 })
      );
      step.position.set(index * 0.32, index * 0.28, index * -0.42);
      step.castShadow = true;
      step.receiveShadow = true;
      group.add(step);
    }
    return group;
  }

  applyZoneReveal(node) {
    const factor = node.revealState.factor;
    const { roof, facade, sideCap } = node.shellParts;
    const { roof: roofBase, facade: facadeBase, sideCap: sideBase } = node.shellDefaults;

    roof.position.set(
      roofBase.x,
      roofBase.y + factor * 2.6,
      roofBase.z - factor * 0.9
    );
    roof.rotation.x = factor * -0.28;
    roof.material.opacity = 1 - factor * 0.75;

    facade.position.set(
      facadeBase.x,
      facadeBase.y,
      facadeBase.z + factor * 2.8
    );
    facade.rotation.y = factor * -0.15;
    facade.material.opacity = 1 - factor * 0.82;

    sideCap.position.set(
      sideBase.x + factor * 1.6,
      sideBase.y,
      sideBase.z
    );
    sideCap.rotation.z = factor * 0.08;
    sideCap.material.opacity = 1 - factor * 0.85;
  }

  animateZoneReveal(zoneId, open, delay = 0) {
    const node = this.zoneNodes.get(zoneId);
    if (!node || !this.animateValue) {
      return;
    }

    this.animateValue(node.revealState, {
      factor: open ? 1 : 0,
      duration: 760,
      delay,
      ease: "inOutExpo",
      onUpdate: () => {
        this.applyZoneReveal(node);
      },
      onComplete: () => {
        this.applyZoneReveal(node);
      },
    });
  }

  animateSelection(zoneIds) {
    for (const zoneId of this.zoneNodes.keys()) {
      this.animateZoneReveal(zoneId, zoneIds.includes(zoneId), 0);
    }

    if (zoneIds.length > 1) {
      const targets = zoneIds
        .map((zoneId) => this.zoneNodes.get(zoneId))
        .filter(Boolean)
        .map((node) => node.revealState);
      this.animateValue(targets, {
        factor: 1,
        duration: 820,
        delay: this.stagger(90),
        ease: "outExpo",
        onUpdate: () => {
          zoneIds.forEach((zoneId) => {
            const node = this.zoneNodes.get(zoneId);
            if (node) {
              this.applyZoneReveal(node);
            }
          });
        },
      });
    }
  }

  decorateLiving(layout, materials, palette) {
    const sofaBase = new this.THREE.Mesh(
      new this.THREE.BoxGeometry(2.2, 0.65, 1.2),
      materials.soft(0xf4dca8)
    );
    sofaBase.position.set(layout.center[0] - 1.45, 0.45, layout.center[2] + 0.6);
    sofaBase.castShadow = true;
    this.worldGroup.add(sofaBase);

    const table = new this.THREE.Mesh(
      new this.THREE.CylinderGeometry(0.6, 0.7, 0.2, 18),
      materials.soft(0xe8f4ff)
    );
    table.position.set(layout.center[0] - 0.1, 0.52, layout.center[2] + 0.4);
    table.castShadow = true;
    this.worldGroup.add(table);

    const chair = new this.THREE.Mesh(
      new this.THREE.BoxGeometry(0.7, 0.7, 0.7),
      materials.soft(0xcfd6ff)
    );
    chair.position.set(layout.center[0] + 1.45, 0.42, layout.center[2] + 0.9);
    chair.castShadow = true;
    this.worldGroup.add(chair);
  }

  decorateKitchen(layout, materials) {
    const island = new this.THREE.Mesh(
      new this.THREE.BoxGeometry(1.7, 1, 0.9),
      materials.soft(0xf0dfcf)
    );
    island.position.set(layout.center[0] + 0.2, 0.5, layout.center[2] + 0.45);
    island.castShadow = true;
    this.worldGroup.add(island);

    const counter = new this.THREE.Mesh(
      new this.THREE.BoxGeometry(layout.size[0] - 1, 1.02, 0.8),
      materials.soft(0xcdd8ff)
    );
    counter.position.set(layout.center[0], 0.52, layout.center[2] - 1.4);
    counter.castShadow = true;
    this.worldGroup.add(counter);
  }

  decorateBedroom(layout, materials, elevated) {
    const bed = new this.THREE.Mesh(
      new this.THREE.BoxGeometry(2.9, 0.75, 2.1),
      materials.soft(0xffffff)
    );
    bed.position.set(layout.center[0] - 0.4, layout.center[1] + 0.45, layout.center[2] + 0.2);
    bed.castShadow = true;
    this.worldGroup.add(bed);

    const wardrobe = new this.THREE.Mesh(
      new this.THREE.BoxGeometry(1.2, 1.8, 0.8),
      materials.soft(0xd5dafe)
    );
    wardrobe.position.set(layout.center[0] - 2.45, layout.center[1] + 0.9, layout.center[2] - 1.35);
    wardrobe.castShadow = true;
    this.worldGroup.add(wardrobe);

    if (elevated) {
      const balcony = new this.THREE.Mesh(
        new this.THREE.BoxGeometry(6.6, 0.12, 0.45),
        materials.soft(0xf2f3fb)
      );
      balcony.position.set(layout.center[0], layout.center[1] - 0.02, layout.center[2] + layout.size[2] / 2 + 0.2);
      balcony.castShadow = true;
      this.worldGroup.add(balcony);
    }
  }

  decorateBathroom(layout, materials) {
    const tub = new this.THREE.Mesh(
      new this.THREE.BoxGeometry(1.65, 0.72, 0.95),
      materials.soft(0xffffff)
    );
    tub.position.set(layout.center[0] + 0.65, 0.4, layout.center[2] + 0.35);
    tub.castShadow = true;
    this.worldGroup.add(tub);
  }

  decorateUtility(layout, materials) {
    const shelf = new this.THREE.Mesh(
      new this.THREE.BoxGeometry(1.1, 2, 0.45),
      materials.soft(0xf4e7d2)
    );
    shelf.position.set(layout.center[0] + 0.75, 1, layout.center[2] + 0.25);
    shelf.castShadow = true;
    this.worldGroup.add(shelf);
  }

  decorateGarage(layout, materials, hasGarage) {
    const body = new this.THREE.Mesh(
      new this.THREE.BoxGeometry(hasGarage ? 3.2 : 2.4, 1.05, 1.8),
      materials.soft(0xc9d4ff)
    );
    body.position.set(layout.center[0] + 0.8, 0.58, layout.center[2] + 0.8);
    body.castShadow = true;
    this.worldGroup.add(body);
  }

  addAppliance(appliance, layout, localPosition, palette) {
    const THREE = this.THREE;
    const root = new THREE.Group();
    root.position.set(
      layout.center[0] + localPosition[0],
      layout.center[1] + localPosition[1],
      layout.center[2] + localPosition[2]
    );
    root.userData = { type: "applianceRoot", applianceId: appliance.id, zoneId: appliance.zoneId };

    const accent = new THREE.Color(palette.accent);
    const warm = new THREE.Color(0xffcc87);
    const bodyMat = () => new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.48, metalness: 0.02 });
    const accentMat = () => new THREE.MeshStandardMaterial({ color: accent.clone(), roughness: 0.34, emissive: 0x000000, metalness: 0.04 });
    const glowMat = () =>
      new THREE.MeshStandardMaterial({
        color: warm.clone(),
        emissive: warm.clone(),
        emissiveIntensity: 0.2,
        transparent: true,
        opacity: 0.74,
      });

    const clickMeshes = [];
    const recordMesh = (mesh) => {
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      mesh.userData = { type: "appliance", applianceId: appliance.id, zoneId: appliance.zoneId };
      clickMeshes.push(mesh);
      this.interactiveMeshes.push(mesh);
      root.add(mesh);
      return mesh;
    };

    const anim = { id: appliance.id, kind: appliance.meshType, rotors: [], glows: [] };
    const T = this.THREE;

    if (appliance.meshType === "ceilingLight") {
      const stem = recordMesh(new T.Mesh(new T.CylinderGeometry(0.06, 0.06, 0.35, 14), bodyMat()));
      stem.position.set(0, 0, 0);
      const bulb = recordMesh(new T.Mesh(new T.SphereGeometry(0.18, 16, 16), glowMat()));
      bulb.position.set(0, -0.27, 0);
      anim.glows.push(bulb);
    } else if (appliance.meshType === "tv") {
      const screen = recordMesh(new T.Mesh(new T.BoxGeometry(1.1, 0.68, 0.12), accentMat()));
      const stand = recordMesh(new T.Mesh(new T.BoxGeometry(0.18, 0.4, 0.18), bodyMat()));
      stand.position.set(0, -0.5, 0);
      screen.position.set(0, 0, 0);
    } else if (appliance.meshType === "fan") {
      const hub = recordMesh(new T.Mesh(new T.CylinderGeometry(0.14, 0.14, 0.2, 12), accentMat()));
      const rotorGroup = new T.Group();
      for (let i = 0; i < 3; i += 1) {
        const blade = new T.Mesh(new T.BoxGeometry(1.05, 0.04, 0.16), bodyMat());
        blade.position.x = 0.52;
        blade.rotation.y = (Math.PI * 2 * i) / 3;
        rotorGroup.add(blade);
      }
      rotorGroup.rotation.x = Math.PI / 2;
      root.add(rotorGroup);
      anim.rotors.push(rotorGroup);
      hub.position.set(0, 0, 0);
    } else if (appliance.meshType === "fridge") {
      const fridge = recordMesh(new T.Mesh(new T.BoxGeometry(0.78, 1.85, 0.75), bodyMat()));
      fridge.position.set(0, -0.55, 0);
      const handle = recordMesh(new T.Mesh(new T.BoxGeometry(0.06, 0.7, 0.05), accentMat()));
      handle.position.set(0.34, -0.3, 0.36);
    } else if (appliance.meshType === "dishwasher") {
      const box = recordMesh(new T.Mesh(new T.BoxGeometry(1.1, 1, 0.92), bodyMat()));
      box.position.set(0, -0.45, 0);
    } else if (appliance.meshType === "kettle") {
      const kettle = recordMesh(new T.Mesh(new T.CylinderGeometry(0.22, 0.25, 0.42, 18), accentMat()));
      kettle.position.set(0, -0.15, 0);
      const steam = recordMesh(new T.Mesh(new T.SphereGeometry(0.12, 12, 12), glowMat()));
      steam.position.set(0, 0.18, 0);
      anim.glows.push(steam);
    } else if (appliance.meshType === "ac") {
      const unit = recordMesh(new T.Mesh(new T.BoxGeometry(1.28, 0.48, 0.45), bodyMat()));
      const vent = recordMesh(new T.Mesh(new T.BoxGeometry(1.12, 0.08, 0.08), accentMat()));
      vent.position.set(0, -0.12, 0.2);
      const airflow = recordMesh(new T.Mesh(new T.BoxGeometry(0.9, 0.04, 0.5), glowMat()));
      airflow.position.set(0, -0.3, 0.35);
      anim.glows.push(airflow);
    } else if (appliance.meshType === "sleepOrb") {
      const orb = recordMesh(new T.Mesh(new T.SphereGeometry(0.2, 16, 16), glowMat()));
      orb.position.set(0, 0, 0);
      anim.glows.push(orb);
    } else if (appliance.meshType === "lamp") {
      const post = recordMesh(new T.Mesh(new T.CylinderGeometry(0.05, 0.05, 0.55, 12), bodyMat()));
      post.position.set(0, -0.12, 0);
      const shade = recordMesh(new T.Mesh(new T.ConeGeometry(0.24, 0.3, 16), glowMat()));
      shade.position.set(0, 0.2, 0);
      anim.glows.push(shade);
    } else if (appliance.meshType === "heater") {
      const heater = recordMesh(new T.Mesh(new T.BoxGeometry(0.5, 0.7, 0.24), bodyMat()));
      heater.position.set(0, 0, 0);
      const dial = recordMesh(new T.Mesh(new T.CylinderGeometry(0.08, 0.08, 0.06, 16), accentMat()));
      dial.rotation.x = Math.PI / 2;
      dial.position.set(0, -0.1, 0.15);
    } else if (appliance.meshType === "washer") {
      const machine = recordMesh(new T.Mesh(new T.BoxGeometry(0.9, 1.12, 0.85), bodyMat()));
      machine.position.set(0, -0.35, 0);
      const door = recordMesh(new T.Mesh(new T.CylinderGeometry(0.22, 0.22, 0.08, 20), accentMat()));
      door.rotation.x = Math.PI / 2;
      door.position.set(0, -0.28, 0.44);
      anim.rotors.push(door);
    } else if (appliance.meshType === "plug") {
      const plug = recordMesh(new T.Mesh(new T.BoxGeometry(0.36, 0.36, 0.18), bodyMat()));
      plug.position.set(0, 0, 0);
      const glow = recordMesh(new T.Mesh(new T.SphereGeometry(0.12, 12, 12), glowMat()));
      glow.position.set(0, -0.08, 0.18);
      anim.glows.push(glow);
    } else if (appliance.meshType === "ev") {
      const charger = recordMesh(new T.Mesh(new T.BoxGeometry(0.42, 1.6, 0.34), bodyMat()));
      charger.position.set(0, -0.45, 0);
      const cap = recordMesh(new T.Mesh(new T.BoxGeometry(0.25, 0.25, 0.08), accentMat()));
      cap.position.set(0, 0.2, 0.22);
      const pulse = recordMesh(new T.Mesh(new T.SphereGeometry(0.12, 12, 12), glowMat()));
      pulse.position.set(0, 0.15, 0.26);
      anim.glows.push(pulse);
    }

    this.worldGroup.add(root);
    this.applianceRoots.set(appliance.id, { root, clickMeshes, anim });
    this.animations.push(anim);
  }

  updateFromState(stateSnapshot) {
    if (!this.ready) {
      return;
    }

    for (const [zoneId, node] of this.zoneNodes.entries()) {
      const isSelected = stateSnapshot.selectedZoneIds.includes(zoneId);
      const houseClosed = stateSnapshot.selectedZoneIds.length === 0;

      node.interiorMeshes.forEach((mesh) => {
        mesh.material.transparent = !houseClosed && !isSelected;
        mesh.material.opacity = houseClosed ? 1 : isSelected ? 1 : 0.26;
      });

      const hotness = Math.min(1, stateSnapshot.zones[zoneId].cost / 100);
      node.floor.material.color.setHSL(0.68 - hotness * 0.6, 0.28 + hotness * 0.1, 0.95 - hotness * 0.08);
      node.floor.material.emissive = new this.THREE.Color(isSelected ? 0xdde2ff : 0x000000);
      node.floor.material.emissiveIntensity = isSelected ? 0.14 : 0;
      this.applyZoneReveal(node);
    }

    for (const [applianceId, node] of this.applianceRoots.entries()) {
      const appliance = stateSnapshot.appliances[applianceId];
      const selected = applianceId === stateSnapshot.selectedApplianceId;
      const energyColor = this.getApplianceColor(appliance);

      node.root.scale.setScalar(selected ? 1.12 : 1);
      node.root.visible =
        stateSnapshot.selectedZoneIds.length === 0 || stateSnapshot.selectedZoneIds.includes(appliance.zoneId);

      node.clickMeshes.forEach((mesh) => {
        if (!mesh.material || !mesh.material.color) {
          return;
        }
        mesh.material.color.lerp(new this.THREE.Color(energyColor), 0.6);
        mesh.material.emissive = new this.THREE.Color(selected ? 0xffffff : 0x000000);
        mesh.material.emissiveIntensity = selected ? 0.2 : 0.05;
        mesh.material.transparent = !appliance.active;
        mesh.material.opacity = appliance.active ? 1 : 0.56;
      });
    }
  }

  getApplianceColor(appliance) {
    if (!appliance.active) {
      return 0xe2e6f2;
    }
    if (appliance.efficient) {
      return 0x8de1a6;
    }
    if (appliance.displayCost >= 48) {
      return 0xff8a8f;
    }
    if (appliance.displayCost >= 28) {
      return 0xffc178;
    }
    return 0x91c6ff;
  }

  updateSelectionBox() {
    const left = Math.min(this.selectionState.startX, this.selectionState.currentX);
    const top = Math.min(this.selectionState.startY, this.selectionState.currentY);
    const width = Math.abs(this.selectionState.currentX - this.selectionState.startX);
    const height = Math.abs(this.selectionState.currentY - this.selectionState.startY);
    el.selectionBox.classList.toggle("hidden", width < 4 || height < 4);
    el.selectionBox.style.left = `${left}px`;
    el.selectionBox.style.top = `${top}px`;
    el.selectionBox.style.width = `${width}px`;
    el.selectionBox.style.height = `${height}px`;
  }

  clearSelectionBox() {
    this.selectionState.dragging = false;
    this.selectionState.pointerDown = false;
    el.selectionBox.classList.add("hidden");
    el.selectionBox.style.width = "0px";
    el.selectionBox.style.height = "0px";
  }

  projectZoneCenters() {
    const rect = this.renderer.domElement.getBoundingClientRect();
    const vector = new this.THREE.Vector3();
    return zoneOrder.map((zoneId) => {
      const node = this.zoneNodes.get(zoneId);
      node.group.getWorldPosition(vector);
      const projected = vector.clone().project(this.camera);
      return {
        zoneId,
        x: ((projected.x + 1) / 2) * rect.width,
        y: ((-projected.y + 1) / 2) * rect.height,
      };
    });
  }

  finishAreaSelection() {
    const width = Math.abs(this.selectionState.currentX - this.selectionState.startX);
    const height = Math.abs(this.selectionState.currentY - this.selectionState.startY);
    if (width < 12 || height < 12) {
      this.clearSelectionBox();
      return;
    }

    const minX = Math.min(this.selectionState.startX, this.selectionState.currentX);
    const maxX = Math.max(this.selectionState.startX, this.selectionState.currentX);
    const minY = Math.min(this.selectionState.startY, this.selectionState.currentY);
    const maxY = Math.max(this.selectionState.startY, this.selectionState.currentY);
    const selected = this.projectZoneCenters()
      .filter((point) => point.x >= minX && point.x <= maxX && point.y >= minY && point.y <= maxY)
      .map((point) => point.zoneId);

    this.clearSelectionBox();
    if (selected.length) {
      this.onZoneBatchSelect(selected);
    }
  }

  handlePointerMove(event) {
    if (this.selectionMode && this.selectionState.pointerDown) {
      const rect = this.renderer.domElement.getBoundingClientRect();
      this.selectionState.currentX = event.clientX - rect.left;
      this.selectionState.currentY = event.clientY - rect.top;
      this.selectionState.dragging = true;
      this.updateSelectionBox();
      return;
    }
    const hit = this.findHit(event);
    this.renderer.domElement.style.cursor = this.selectionMode ? "crosshair" : hit ? "pointer" : "grab";
  }

  handlePointerDown(event) {
    if (this.selectionMode) {
      const rect = this.renderer.domElement.getBoundingClientRect();
      this.selectionState.pointerDown = true;
      this.selectionState.dragging = false;
      this.selectionState.startX = event.clientX - rect.left;
      this.selectionState.startY = event.clientY - rect.top;
      this.selectionState.currentX = this.selectionState.startX;
      this.selectionState.currentY = this.selectionState.startY;
      this.updateSelectionBox();
      return;
    }
    const hit = this.findHit(event);
    if (!hit) {
      return;
    }
    const data = hit.userData;
    if (data.type === "shell") {
      this.onZoneSelect(data.zoneId);
    } else if (data.type === "appliance") {
      this.onApplianceSelect(data.applianceId);
    }
  }

  handlePointerUp() {
    if (this.selectionMode && this.selectionState.pointerDown) {
      this.finishAreaSelection();
    }
  }

  handlePointerLeave() {
    if (this.selectionMode && this.selectionState.pointerDown) {
      this.finishAreaSelection();
    }
  }

  findHit(event) {
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    this.pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
    this.raycaster.setFromCamera(this.pointer, this.camera);
    const hits = this.raycaster.intersectObjects(this.interactiveMeshes, false);
    return hits[0]?.object || null;
  }

  animate() {
    if (!this.ready) {
      return;
    }
    requestAnimationFrame(() => this.animate());

    const time = performance.now() * 0.001;
    for (const anim of this.animations) {
      const appliance = state.appliances[anim.id];
      if (!appliance) {
        continue;
      }

      if (anim.kind === "fan" && appliance.active) {
        anim.rotors.forEach((rotor) => {
          rotor.rotation.z += 0.28;
        });
      }

      if (anim.kind === "washer" && appliance.active) {
        anim.rotors.forEach((rotor) => {
          rotor.rotation.z += 0.12;
        });
      }

      anim.glows.forEach((glow, index) => {
        const pulse = appliance.active ? 0.55 + Math.sin(time * 2.4 + index) * 0.16 : 0.08;
        glow.material.emissiveIntensity = pulse;
        glow.scale.setScalar(appliance.active ? 1 + Math.sin(time * 1.8 + index) * 0.06 : 0.94);
      });
    }

    this.controls.update();
    this.renderer.render(this.scene, this.camera);
  }
}

let dollhouse = null;

async function initDollhouse() {
  dollhouse = new DollhouseScene(
    el.threeHouseViewport,
    (zoneId) => {
      openZone(zoneId);
      el.floatingNote.textContent = `${state.zones[zoneId].label} opened. Only that local area is now transparent.`;
    },
    (applianceId) => {
      selectAppliance(applianceId);
      el.floatingNote.textContent = `${state.appliances[applianceId].name} selected.`;
    },
    (zoneIds) => {
      openZones(zoneIds, zoneIds[0]);
      el.floatingNote.textContent = `${zoneIds.length} zones selected with area select. Anime.js is expanding them in sequence.`;
    }
  );

  try {
    await dollhouse.init();
    dollhouse.build(state);
    dollhouse.updateFromState(state);
  } catch (error) {
    el.threeHouseViewport.classList.add("placeholder-panel");
    el.threeHouseViewport.textContent = "Three.js failed to load. Check your internet connection and reload the page.";
    el.floatingNote.textContent = "The 3D renderer could not initialize.";
  }
}

function bindEvents() {
  el.enterHouseButton.addEventListener("click", () => {
    el.introOverlay.classList.add("hidden");
    document.getElementById("houseSection").scrollIntoView({ behavior: "smooth", block: "start" });
  });

  el.heroLocationButton.addEventListener("click", () => {
    document.getElementById("profileSection").scrollIntoView({ behavior: "smooth", block: "start" });
  });
  el.heroHouseButton.addEventListener("click", () => {
    document.getElementById("houseSection").scrollIntoView({ behavior: "smooth", block: "start" });
  });
  el.heroProfileButton.addEventListener("click", () => {
    document.getElementById("profileSection").scrollIntoView({ behavior: "smooth", block: "start" });
  });

  el.applyModelShapeButton.addEventListener("click", () => {
    applyModelShapeFromForm("The house geometry has been pulled into your custom shape.");
  });

  el.resetHouseButton.addEventListener("click", resetDefaultHouse);

  [
    el.houseWidthInput,
    el.houseDepthInput,
    el.roofHeightInput,
    el.garageSizeInput,
    el.themeInput,
    el.roofStyleInput,
  ].forEach((control) => {
    control.addEventListener("input", () => {
      applyModelShapeFromForm("The dollhouse is reshaping live as you pull the model.");
    });
    control.addEventListener("change", () => {
      applyModelShapeFromForm("The dollhouse is reshaping live as you pull the model.");
    });
  });

  el.applyHouseholdProfileButton.addEventListener("click", () => {
    readHouseholdForm();
    buildHouseModelData();
    renderAll();
    if (dollhouse) {
      dollhouse.build(state);
    }
    el.floatingNote.textContent = "The 3D dollhouse has been regenerated from your household profile.";
  });

  el.resetHouseholdProfileButton.addEventListener("click", () => {
    state.household = { ...defaultHousehold };
    populateHouseholdForm();
    buildHouseModelData();
    renderAll();
    if (dollhouse) {
      dollhouse.build(state);
    }
    el.floatingNote.textContent = "Household profile reset. The default detailed dollhouse is back.";
  });

  el.autoModeButton.addEventListener("click", () => {
    applyModelShapeFromForm("The house has been regenerated from the latest manual shape and household inputs.");
  });

  el.areaSelectButton.addEventListener("click", () => {
    setAreaSelectMode(!state.areaSelectMode);
    el.floatingNote.textContent = state.areaSelectMode
      ? "Area select is armed. Drag a rectangle across the dollhouse to open several zones."
      : "Area select is off. You can click one roof or facade section again.";
    renderHouseMeta();
  });

  el.resetCameraButton.addEventListener("click", () => {
    dollhouse?.resetCamera();
  });

  el.closeRevealButton.addEventListener("click", () => {
    closeHouse();
  });

  el.zoneChips.forEach((chip) => {
    chip.addEventListener("click", () => {
      const zoneId = chip.dataset.zoneId;
      if (zoneId === "none") {
        closeHouse();
        return;
      }
      openZone(zoneId);
      el.floatingNote.textContent = `${state.zones[zoneId].label} opened.`;
    });
  });

  el.togglePowerButton.addEventListener("click", () => {
    if (!state.selectedApplianceId) {
      return;
    }
    const appliance = state.appliances[state.selectedApplianceId];
    appliance.active = !appliance.active;
    renderAll();
    el.floatingNote.textContent = appliance.active
      ? `${appliance.name} turned back on.`
      : `${appliance.name} turned off. The monthly bill dropped instantly.`;
  });

  el.upgradeButton.addEventListener("click", () => {
    if (!state.selectedApplianceId) {
      return;
    }
    state.appliances[state.selectedApplianceId].efficient = true;
    renderAll();
    el.floatingNote.textContent = `${state.appliances[state.selectedApplianceId].name} switched to an eco model.`;
  });

  el.leaderboardChips.forEach((chip) => {
    chip.addEventListener("click", () => {
      state.leaderboardMode = chip.dataset.leaderboard;
      renderLeaderboard();
      renderHeroLeaderboard();
    });
  });
}

async function init() {
  populateHouseholdForm();
  populateModelShapeForm();
  buildHouseModelData();
  bindEvents();
  renderAll();
  await loadMotionLibrary();
  initInterfaceAnimations();
  await initDollhouse();
  setAreaSelectMode(false);
  setStatus("Manual sculpt mode is active. Pull the model with sliders and regenerate the dollhouse anytime.", "neutral");
}

init();
