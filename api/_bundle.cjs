var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc2) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc2 = __getOwnPropDesc(from, key)) || desc2.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// src/server/vercelEntry.ts
var vercelEntry_exports = {};
__export(vercelEntry_exports, {
  default: () => handler
});
module.exports = __toCommonJS(vercelEntry_exports);
var import_config = require("dotenv/config");

// src/server/createApp.ts
var import_express = __toESM(require("express"), 1);
var import_promises = __toESM(require("node:dns/promises"), 1);
var import_node_net = __toESM(require("node:net"), 1);

// src/db/repository.ts
var import_node_crypto = __toESM(require("node:crypto"), 1);
var import_drizzle_orm = require("drizzle-orm");

// src/lib/validation.ts
var FIELD_LIMITS = {
  nameMin: 1,
  nameMax: 120,
  subtitleMax: 160,
  urlMax: 1e3,
  trifixWingsMax: 16,
  expandedInstinctsMax: 40,
  subtypeNotesMax: 1e3,
  sourceCreditMax: 200,
  notesMax: 2e3,
  submitterNoteMax: 300,
  displayNameMax: 120,
  emailMin: 3,
  emailMax: 320,
  idMax: 128,
  sectionTitleMin: 1,
  sectionTitleMax: 40,
  sectionDescriptionMax: 240,
  sectionSlugMax: 50,
  postTitleMin: 1,
  postTitleMax: 200,
  postSubtitleMax: 300,
  postAuthorMax: 120,
  postTagsMax: 200,
  postContentMax: 3e4,
  siteTitleMax: 80,
  pageLabelMax: 40,
  editionLabelMax: 60,
  editionBannerMax: 120,
  announcementTextMax: 320,
  evidenceMax: 1500,
  timestampTimeMax: 16,
  timestampLabelMax: 140,
  timestampNoteMax: 4e3,
  videoTimestampsMaxCount: 50,
  videoNoteTitleMax: 160,
  videoNoteTriadSummaryMax: 2e3,
  videoNoteBodyMax: 5e3,
  aboutTitleMax: 120,
  aboutSubtitleMax: 240,
  aboutContentMax: 3e4,
  lineagePeriodMax: 60,
  lineageAuthorNameMax: 120,
  lineageRoleTitleMax: 160,
  lineageSummaryMax: 360,
  lineageSourcesMax: 600,
  lineageDimensionMax: 3e3,
  lineageMaxAuthors: 80
};
var TRIAD_POINT_GROUPS = [
  {
    id: "centers",
    label: "Centers",
    points: ["Heart", "Head", "Gut"]
  },
  {
    id: "objectRelations",
    label: "Object-relations",
    points: ["Attachment", "Frustration", "Rejection"]
  },
  {
    id: "hornevian",
    label: "Hornevian",
    points: ["Assertive", "Compliant", "Withdrawn"]
  },
  {
    id: "harmonic",
    label: "Harmonic",
    points: ["Positive", "Reactive", "Competency"]
  }
];
var ALL_TRIAD_POINTS = TRIAD_POINT_GROUPS.flatMap((group) => [
  ...group.points
]);
var CENTER_TRIAD_COMBOS = [
  // Heart (2, 3, 4)
  { tag: "Heart \xB7 Attachment", center: "Heart", triadSystem: "Object-relations", triadLabel: "Attachment", typeCode: "3" },
  { tag: "Heart \xB7 Frustration", center: "Heart", triadSystem: "Object-relations", triadLabel: "Frustration", typeCode: "4" },
  { tag: "Heart \xB7 Rejection", center: "Heart", triadSystem: "Object-relations", triadLabel: "Rejection", typeCode: "2" },
  { tag: "Heart \xB7 Assertive", center: "Heart", triadSystem: "Hornevian", triadLabel: "Assertive", typeCode: "3" },
  { tag: "Heart \xB7 Compliant", center: "Heart", triadSystem: "Hornevian", triadLabel: "Compliant", typeCode: "2" },
  { tag: "Heart \xB7 Withdrawn", center: "Heart", triadSystem: "Hornevian", triadLabel: "Withdrawn", typeCode: "4" },
  { tag: "Heart \xB7 Positive", center: "Heart", triadSystem: "Harmonic", triadLabel: "Positive", typeCode: "2" },
  { tag: "Heart \xB7 Competency", center: "Heart", triadSystem: "Harmonic", triadLabel: "Competency", typeCode: "3" },
  { tag: "Heart \xB7 Reactive", center: "Heart", triadSystem: "Harmonic", triadLabel: "Reactive", typeCode: "4" },
  // Head (5, 6, 7)
  { tag: "Head \xB7 Attachment", center: "Head", triadSystem: "Object-relations", triadLabel: "Attachment", typeCode: "6" },
  { tag: "Head \xB7 Frustration", center: "Head", triadSystem: "Object-relations", triadLabel: "Frustration", typeCode: "7" },
  { tag: "Head \xB7 Rejection", center: "Head", triadSystem: "Object-relations", triadLabel: "Rejection", typeCode: "5" },
  { tag: "Head \xB7 Assertive", center: "Head", triadSystem: "Hornevian", triadLabel: "Assertive", typeCode: "7" },
  { tag: "Head \xB7 Compliant", center: "Head", triadSystem: "Hornevian", triadLabel: "Compliant", typeCode: "6" },
  { tag: "Head \xB7 Withdrawn", center: "Head", triadSystem: "Hornevian", triadLabel: "Withdrawn", typeCode: "5" },
  { tag: "Head \xB7 Positive", center: "Head", triadSystem: "Harmonic", triadLabel: "Positive", typeCode: "7" },
  { tag: "Head \xB7 Competency", center: "Head", triadSystem: "Harmonic", triadLabel: "Competency", typeCode: "5" },
  { tag: "Head \xB7 Reactive", center: "Head", triadSystem: "Harmonic", triadLabel: "Reactive", typeCode: "6" },
  // Gut (8, 9, 1)
  { tag: "Gut \xB7 Attachment", center: "Gut", triadSystem: "Object-relations", triadLabel: "Attachment", typeCode: "9" },
  { tag: "Gut \xB7 Frustration", center: "Gut", triadSystem: "Object-relations", triadLabel: "Frustration", typeCode: "1" },
  { tag: "Gut \xB7 Rejection", center: "Gut", triadSystem: "Object-relations", triadLabel: "Rejection", typeCode: "8" },
  { tag: "Gut \xB7 Assertive", center: "Gut", triadSystem: "Hornevian", triadLabel: "Assertive", typeCode: "8" },
  { tag: "Gut \xB7 Compliant", center: "Gut", triadSystem: "Hornevian", triadLabel: "Compliant", typeCode: "1" },
  { tag: "Gut \xB7 Withdrawn", center: "Gut", triadSystem: "Hornevian", triadLabel: "Withdrawn", typeCode: "9" },
  { tag: "Gut \xB7 Positive", center: "Gut", triadSystem: "Harmonic", triadLabel: "Positive", typeCode: "9" },
  { tag: "Gut \xB7 Competency", center: "Gut", triadSystem: "Harmonic", triadLabel: "Competency", typeCode: "1" },
  { tag: "Gut \xB7 Reactive", center: "Gut", triadSystem: "Harmonic", triadLabel: "Reactive", typeCode: "8" }
];
var ALL_CENTER_TRIAD_TAGS = CENTER_TRIAD_COMBOS.map((c) => c.tag);
function findCenterTriadCombo(raw) {
  const normalized = raw.trim().toLowerCase().replace(/\s*[-·/|:]+\s*/g, " \xB7 ").replace(/\s+/g, " ");
  return CENTER_TRIAD_COMBOS.find((c) => c.tag.toLowerCase() === normalized) ?? null;
}
var ID_REGEX = /^[a-zA-Z0-9_\-]+$/;
var UPLOADED_IMAGE_PATH_REGEX = /^\/api\/images\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
var LOCAL_LINEAGE_ASSET_REGEX = /^\/assets\/lineage\/[a-z0-9][a-z0-9\-]*\.(jpg|jpeg|png|webp)$/i;
var MAX_UPLOAD_IMAGE_BYTES = 4 * 1024 * 1024;
var LINEAGE_ERA_FOCUSES = [
  "Process & Cosmology",
  "Fixation & Character",
  "Developmental & Spiritual",
  "Instincts & Subtypes"
];
var PORTRAIT_FOCAL_POINTS = ["top", "center", "face"];
var EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
var TRIFIX_REGEX = /^([234][567][891]|[234][891][567]|[567][234][891]|[567][891][234]|[891][234][567]|[891][567][234])$/;
var TRIFIX_WINGS_REGEX = /^(([234](w[1-9])?-[567](w[1-9])?-[891](w[1-9])?)|([234](w[1-9])?-[891](w[1-9])?-[567](w[1-9])?)|([567](w[1-9])?-[234](w[1-9])?-[891](w[1-9])?)|([567](w[1-9])?-[891](w[1-9])?-[234](w[1-9])?)|([891](w[1-9])?-[234](w[1-9])?-[567](w[1-9])?)|([891](w[1-9])?-[567](w[1-9])?-[234](w[1-9])?))$/;
var SAFE_EXTERNAL_URL_REGEX = /^https?:\/\/[^\s]+$/i;
var CONTROL_CHAR_INLINE_REGEX = /[\u0000-\u001F\u007F]/g;
var CONTROL_CHAR_MULTILINE_REGEX = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g;
function stripControlChars(raw, allowNewlines = false) {
  return raw.replace(allowNewlines ? CONTROL_CHAR_MULTILINE_REGEX : CONTROL_CHAR_INLINE_REGEX, "");
}
function isDisallowedImageHost(hostname) {
  const host = hostname.toLowerCase().replace(/^\[|\]$/g, "");
  if (!host) return true;
  if (host === "localhost" || host === "127.0.0.1" || host === "0.0.0.0" || host === "::1" || host === "169.254.169.254" || host.endsWith(".local") || host.endsWith(".localhost")) {
    return true;
  }
  return false;
}
function parseSafeUploadedImagePath(raw) {
  const trimmed = stripControlChars(raw).trim();
  if (!trimmed || trimmed.length > FIELD_LIMITS.urlMax) return null;
  if (!UPLOADED_IMAGE_PATH_REGEX.test(trimmed)) return null;
  return trimmed;
}
function parseSafeLineageAssetPath(raw) {
  const trimmed = stripControlChars(raw).trim();
  if (!trimmed || trimmed.length > FIELD_LIMITS.urlMax) return null;
  if (!LOCAL_LINEAGE_ASSET_REGEX.test(trimmed)) return null;
  return trimmed;
}
function parseSafeHttpUrl(raw, options) {
  const trimmed = stripControlChars(raw).trim();
  if (!trimmed || trimmed.length > FIELD_LIMITS.urlMax) return null;
  if (!SAFE_EXTERNAL_URL_REGEX.test(trimmed)) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") return null;
    if (!parsed.hostname) return null;
    if (parsed.username || parsed.password) return null;
    if (options?.blockPrivateImageHosts && isDisallowedImageHost(parsed.hostname)) {
      return null;
    }
    return parsed.toString();
  } catch {
    return null;
  }
}
var CORE_TYPES = ["8", "9", "1", "2", "3", "4", "5", "6", "7"];
var INSTINCTS = [
  "sp/so",
  "sp/sx",
  "so/sp",
  "so/sx",
  "sx/sp",
  "sx/so"
];
var EXPANDED_INSTINCT_CODES = [
  "SM",
  "FD",
  "SY",
  "BG",
  "CY",
  "AY",
  "EX",
  "SS",
  "UN"
];
var EXPANDED_INSTINCT_CENTER_BY_CODE = {
  SM: "SUR",
  FD: "SUR",
  SY: "SUR",
  BG: "INT",
  CY: "INT",
  AY: "INT",
  EX: "PUR",
  SS: "PUR",
  UN: "PUR"
};
var CATEGORIES = [
  "Public Figure",
  "Fictional Characters",
  "Artist",
  "Filmmaker",
  "Musician",
  "Author",
  "Actor",
  "Entrepreneur",
  "Thinker",
  "Historical",
  "Community",
  "Other"
];
var VISIBILITIES = ["published", "draft", "archived"];
var VERIFICATION_STATUSES = [
  "provisional",
  "verified"
];
function isVerificationStatus(raw) {
  return raw === "provisional" || raw === "verified";
}
var CORE_META = {
  "1": {
    name: "Calibration / Rigorism",
    center: "Gut",
    description: "Principled, purposeful, self-controlled, and focused on integrity, correction, and improvement.",
    wings: ["9", "2"]
  },
  "2": {
    name: "Attunement / Indebtedness",
    center: "Heart",
    description: "Relational, generous, deeply attuned to others, and driven by connection and appreciation.",
    wings: ["1", "3"]
  },
  "3": {
    name: "Efficacy / Artifice",
    center: "Heart",
    description: "Adaptable, driven, image-conscious, and oriented toward accomplishment, execution, and recognition.",
    wings: ["2", "4"]
  },
  "4": {
    name: "Interiority / Estrangement",
    center: "Heart",
    description: "Expressive, introspective, authentic, and drawn toward meaning, nuance, and emotional depth.",
    wings: ["3", "5"]
  },
  "5": {
    name: "Lucidity / Insularity",
    center: "Head",
    description: "Perceptive, private, analytical, and focused on understanding, boundaries, and self-sufficiency.",
    wings: ["4", "6"]
  },
  "6": {
    name: "Verification / Hyper-Vigilance",
    center: "Head",
    description: "Vigilant, committed, questioning, and oriented toward trust, preparedness, and structural security.",
    wings: ["5", "7"]
  },
  "7": {
    name: "Synthesis / Dispersion",
    center: "Head",
    description: "Spontaneous, versatile, imaginative, and drawn to possibility, novelty, and generative momentum.",
    wings: ["6", "8"]
  },
  "8": {
    name: "Sovereignty / Overreach",
    center: "Gut",
    description: "Decisive, forceful, protective, and oriented toward autonomy, boundaries, and direct impact.",
    wings: ["7", "9"]
  },
  "9": {
    name: "Receptivity / Inertia",
    center: "Gut",
    description: "Receptive, steady, integrating, and attuned to internal equilibrium, wholeness, and synthesis.",
    wings: ["8", "1"]
  }
};
function getCenterForType(type) {
  return CORE_META[type].center;
}
function getValidWingsForCore(core) {
  return CORE_META[core].wings;
}
function parseTrifixWings(raw) {
  const result = {
    Heart: "",
    Head: "",
    Gut: ""
  };
  const trimmed = (raw ?? "").trim();
  if (!trimmed) return result;
  for (const part of trimmed.split("-")) {
    const match = part.match(/^([1-9])(?:w([1-9]))?$/);
    if (!match) continue;
    const fix = match[1];
    const wing = match[2];
    if (!wing) continue;
    if (!getValidWingsForCore(fix).includes(wing)) continue;
    result[getCenterForType(fix)] = wing;
  }
  return result;
}
function parseExpandedInstinctTokens(raw) {
  const matches = (raw ?? "").toUpperCase().match(/\b(SM|FD|SY|BG|CY|AY|EX|SS|UN)\b/g);
  if (!matches) return [];
  const seenCenters = /* @__PURE__ */ new Set();
  const result = [];
  for (const token of matches) {
    const code = token;
    const center = EXPANDED_INSTINCT_CENTER_BY_CODE[code];
    if (!seenCenters.has(center)) {
      seenCenters.add(center);
      result.push(code);
    }
  }
  return result;
}
function isValidOptionalUrl(raw, options) {
  const trimmed = stripControlChars(raw).trim();
  if (trimmed === "") return true;
  if (options?.allowUploadedImagePath && parseSafeUploadedImagePath(trimmed) !== null) {
    return true;
  }
  return parseSafeHttpUrl(trimmed, options) !== null;
}
function getSafeHref(raw) {
  return parseSafeHttpUrl(raw);
}
function getSafeImageSrc(raw) {
  return parseSafeUploadedImagePath(raw) ?? parseSafeHttpUrl(raw, { blockPrivateImageHosts: true });
}
function getSafeLineagePortraitSrc(raw) {
  return parseSafeLineageAssetPath(raw) ?? parseSafeUploadedImagePath(raw) ?? parseSafeHttpUrl(raw, { blockPrivateImageHosts: true });
}
function extractYouTubeId(raw) {
  const safe = parseSafeHttpUrl(raw);
  if (!safe) return null;
  try {
    const parsed = new URL(safe);
    const host = parsed.hostname.replace(/^www\./, "").toLowerCase();
    if (host === "youtu.be") {
      const id = parsed.pathname.slice(1).split("/")[0];
      return /^[a-zA-Z0-9_-]{11}$/.test(id) ? id : null;
    }
    if (host === "youtube.com" || host === "m.youtube.com" || host === "music.youtube.com" || host === "youtube-nocookie.com") {
      const v = parsed.searchParams.get("v");
      if (v && /^[a-zA-Z0-9_-]{11}$/.test(v)) return v;
      const pathParts = parsed.pathname.split("/").filter(Boolean);
      if ((pathParts[0] === "embed" || pathParts[0] === "shorts" || pathParts[0] === "live" || pathParts[0] === "v" || pathParts[0] === "watch") && pathParts[1] && /^[a-zA-Z0-9_-]{11}$/.test(pathParts[1])) {
        return pathParts[1];
      }
    }
  } catch {
    return null;
  }
  return null;
}
function getVideoKey(rawUrl) {
  const safe = parseSafeHttpUrl(rawUrl);
  if (!safe) return null;
  const ytId = extractYouTubeId(safe);
  if (ytId) return `yt:${ytId}`;
  return `url:${safe.toLowerCase()}`;
}
function formatSecondsToTimestamp(totalSeconds) {
  if (!Number.isFinite(totalSeconds) || totalSeconds < 0) return "00:00";
  const clamped = Math.min(86400, Math.floor(totalSeconds));
  const hours = Math.floor(clamped / 3600);
  const minutes = Math.floor(clamped % 3600 / 60);
  const seconds = clamped % 60;
  const mm = String(minutes).padStart(2, "0");
  const ss = String(seconds).padStart(2, "0");
  return hours > 0 ? `${hours}:${mm}:${ss}` : `${mm}:${ss}`;
}
function parseTimestampToSeconds(rawTime) {
  const trimmed = stripControlChars(rawTime).trim();
  if (!trimmed) return null;
  if (/^\d+$/.test(trimmed)) {
    const secs = Number(trimmed);
    return Number.isFinite(secs) && secs >= 0 && secs <= 86400 ? secs : null;
  }
  const parts = trimmed.split(":");
  if (parts.length < 2 || parts.length > 3) return null;
  if (!parts.every((p, idx) => idx === 0 ? /^\d{1,3}$/.test(p) : /^\d{1,2}$/.test(p))) {
    return null;
  }
  const nums = parts.map(Number);
  if (nums.some((n) => !Number.isFinite(n) || n < 0)) return null;
  if (parts.length === 2) {
    const [m2, s2] = nums;
    if (s2 >= 60) return null;
    return m2 * 60 + s2;
  }
  const [h, m, s] = nums;
  if (m >= 60 || s >= 60) return null;
  return h * 3600 + m * 60 + s;
}
function sanitizeTriadPoints(raw) {
  if (!Array.isArray(raw)) return [];
  const seen = /* @__PURE__ */ new Set();
  const cleaned = [];
  for (const item of raw) {
    if (typeof item !== "string") continue;
    const val = stripControlChars(item).trim().slice(0, 48);
    if (!val) continue;
    const baseMatch = ALL_TRIAD_POINTS.find((pt) => pt.toLowerCase() === val.toLowerCase()) ?? null;
    const comboMatch = baseMatch ? null : findCenterTriadCombo(val)?.tag ?? null;
    const canonical = baseMatch ?? comboMatch;
    if (!canonical || seen.has(canonical)) continue;
    seen.add(canonical);
    cleaned.push(canonical);
    if (cleaned.length >= 24) break;
  }
  return cleaned;
}
function sanitizeVideoTimestamps(raw) {
  let list = [];
  if (Array.isArray(raw)) {
    list = raw;
  } else if (typeof raw === "string" && raw.trim()) {
    try {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) list = parsed;
    } catch {
      return [];
    }
  }
  const cleaned = [];
  for (const item of list) {
    if (!item || typeof item !== "object") continue;
    const obj = item;
    const time = stripControlChars(typeof obj.time === "string" ? obj.time : "").trim().slice(0, FIELD_LIMITS.timestampTimeMax);
    const label = stripControlChars(typeof obj.label === "string" ? obj.label : "").trim().slice(0, FIELD_LIMITS.timestampLabelMax);
    const note = stripControlChars(typeof obj.note === "string" ? obj.note : "", true).trim().slice(0, FIELD_LIMITS.timestampNoteMax);
    const triadPoints = sanitizeTriadPoints(obj.triadPoints);
    if (!time && !label) continue;
    const entryNote = { time, label };
    if (note) entryNote.note = note;
    if (triadPoints.length > 0) entryNote.triadPoints = triadPoints;
    cleaned.push(entryNote);
    if (cleaned.length >= FIELD_LIMITS.videoTimestampsMaxCount) break;
  }
  return cleaned;
}
function sanitizeVideoNoteFileInput(input) {
  return {
    videoUrl: getSafeHref(typeof input.videoUrl === "string" ? input.videoUrl : "") ?? "",
    title: stripControlChars(typeof input.title === "string" ? input.title : "").trim().slice(0, FIELD_LIMITS.videoNoteTitleMax),
    triadSummary: stripControlChars(
      typeof input.triadSummary === "string" ? input.triadSummary : "",
      true
    ).trim().slice(0, FIELD_LIMITS.videoNoteTriadSummaryMax),
    notes: stripControlChars(typeof input.notes === "string" ? input.notes : "", true).trim().slice(0, FIELD_LIMITS.videoNoteBodyMax),
    timestamps: sanitizeVideoTimestamps(input.timestamps ?? [])
  };
}
function validateVideoNoteFileInput(input) {
  const errors = {};
  const rawUrl = stripControlChars(typeof input.videoUrl === "string" ? input.videoUrl : "").trim();
  if (!rawUrl || parseSafeHttpUrl(rawUrl) === null) {
    errors.videoUrl = "Enter a valid http(s) video URL.";
  }
  if ((input.title ?? "").trim().length > FIELD_LIMITS.videoNoteTitleMax) {
    errors.title = `Max ${FIELD_LIMITS.videoNoteTitleMax} characters.`;
  }
  if ((input.triadSummary ?? "").trim().length > FIELD_LIMITS.videoNoteTriadSummaryMax) {
    errors.triadSummary = `Max ${FIELD_LIMITS.videoNoteTriadSummaryMax} characters.`;
  }
  if ((input.notes ?? "").trim().length > FIELD_LIMITS.videoNoteBodyMax) {
    errors.notes = `Max ${FIELD_LIMITS.videoNoteBodyMax} characters.`;
  }
  if (Array.isArray(input.timestamps)) {
    for (const clip of input.timestamps) {
      const t = (clip.time ?? "").trim();
      const l = (clip.label ?? "").trim();
      if (t && !l || l && !t) {
        errors.timestamps = "Each clip note needs both a timestamp (e.g. 02:15) and a label.";
        break;
      }
      if (t && parseTimestampToSeconds(t) === null) {
        errors.timestamps = "Use MM:SS or HH:MM:SS format for timestamps (e.g. 04:15).";
        break;
      }
    }
  }
  return errors;
}
function sanitizeEntryInput(input) {
  return {
    name: stripControlChars(input.name).trim().slice(0, FIELD_LIMITS.nameMax),
    subtitle: stripControlChars(input.subtitle).trim().slice(0, FIELD_LIMITS.subtitleMax),
    category: CATEGORIES.includes(input.category) ? input.category : "Other",
    imageUrl: getSafeImageSrc(input.imageUrl) ?? "",
    core: CORE_TYPES.includes(input.core) ? input.core : "9",
    wing: input.wing === "" || CORE_TYPES.includes(input.wing) ? input.wing : "",
    trifix: stripControlChars(input.trifix).trim(),
    trifixWings: stripControlChars(input.trifixWings ?? "").trim().slice(0, FIELD_LIMITS.trifixWingsMax),
    instincts: INSTINCTS.includes(input.instincts) ? input.instincts : "sp/so",
    expandedInstincts: stripControlChars(input.expandedInstincts ?? "").trim().slice(0, FIELD_LIMITS.expandedInstinctsMax),
    typingVideoUrl: getSafeHref(input.typingVideoUrl) ?? "",
    videoTimestamps: sanitizeVideoTimestamps(input.videoTimestamps ?? []),
    coreEvidence: stripControlChars(input.coreEvidence ?? "", true).trim().slice(0, FIELD_LIMITS.evidenceMax),
    trifixEvidence: stripControlChars(input.trifixEvidence ?? "", true).trim().slice(0, FIELD_LIMITS.evidenceMax),
    subtypeNotes: stripControlChars(input.subtypeNotes, true).trim().slice(0, FIELD_LIMITS.subtypeNotesMax),
    sourceCredit: stripControlChars(input.sourceCredit).trim().slice(0, FIELD_LIMITS.sourceCreditMax),
    notes: stripControlChars(input.notes, true).trim().slice(0, FIELD_LIMITS.notesMax),
    visibility: VISIBILITIES.includes(input.visibility) ? input.visibility : "published",
    verificationStatus: isVerificationStatus(input.verificationStatus) ? input.verificationStatus : ""
  };
}
function sanitizeSubmissionInput(input) {
  return {
    name: stripControlChars(input.name).trim().slice(0, FIELD_LIMITS.nameMax),
    subtitle: stripControlChars(input.subtitle).trim().slice(0, FIELD_LIMITS.subtitleMax),
    category: CATEGORIES.includes(input.category) ? input.category : "Other",
    imageUrl: getSafeImageSrc(input.imageUrl) ?? "",
    core: input.core === "" ? "" : CORE_TYPES.includes(input.core) ? input.core : "",
    wing: input.wing === "" || CORE_TYPES.includes(input.wing) ? input.wing : "",
    trifix: stripControlChars(input.trifix).trim(),
    trifixWings: stripControlChars(input.trifixWings ?? "").trim().slice(0, FIELD_LIMITS.trifixWingsMax),
    instincts: input.instincts === "" ? "" : INSTINCTS.includes(input.instincts) ? input.instincts : "",
    expandedInstincts: stripControlChars(input.expandedInstincts ?? "").trim().slice(0, FIELD_LIMITS.expandedInstinctsMax),
    typingVideoUrl: getSafeHref(input.typingVideoUrl) ?? "",
    subtypeNotes: stripControlChars(input.subtypeNotes, true).trim().slice(0, FIELD_LIMITS.subtypeNotesMax),
    sourceCredit: stripControlChars(input.sourceCredit).trim().slice(0, FIELD_LIMITS.sourceCreditMax),
    notes: stripControlChars(input.notes, true).trim().slice(0, FIELD_LIMITS.notesMax),
    submitterNote: stripControlChars(input.submitterNote).trim().slice(0, FIELD_LIMITS.submitterNoteMax)
  };
}
function validateEntryFields(input, options) {
  const allowUntyped = options?.allowUntyped ?? false;
  const errors = {};
  const name = input.name.trim();
  if (name.length < FIELD_LIMITS.nameMin) {
    errors.name = "Name is required.";
  } else if (name.length > FIELD_LIMITS.nameMax) {
    errors.name = `Max ${FIELD_LIMITS.nameMax} characters.`;
  }
  if (input.subtitle.trim().length > FIELD_LIMITS.subtitleMax) {
    errors.subtitle = `Max ${FIELD_LIMITS.subtitleMax} characters.`;
  }
  if (!isValidOptionalUrl(input.imageUrl, {
    blockPrivateImageHosts: true,
    allowUploadedImagePath: true
  })) {
    errors.imageUrl = "Enter a valid public http(s) URL or upload an image.";
  }
  const trimmedTrifix = input.trifix.trim();
  if ((!allowUntyped || trimmedTrifix !== "") && !TRIFIX_REGEX.test(trimmedTrifix)) {
    errors.trifix = "Use one digit each from Heart (2/3/4), Head (5/6/7), and Gut (8/9/1).";
  }
  const trimmedTrifixWings = (input.trifixWings ?? "").trim();
  if (trimmedTrifixWings !== "" && !TRIFIX_WINGS_REGEX.test(trimmedTrifixWings)) {
    errors.trifixWings = "Use valid wings for each fix (e.g. 4w5-7w8-9w1).";
  }
  const trimmedExpanded = (input.expandedInstincts ?? "").trim();
  if (trimmedExpanded.length > FIELD_LIMITS.expandedInstinctsMax) {
    errors.expandedInstincts = `Max ${FIELD_LIMITS.expandedInstinctsMax} characters.`;
  }
  if (!isValidOptionalUrl(input.typingVideoUrl)) {
    errors.typingVideoUrl = "Enter a valid http(s) URL.";
  }
  if ((input.coreEvidence ?? "").trim().length > FIELD_LIMITS.evidenceMax) {
    errors.coreEvidence = `Max ${FIELD_LIMITS.evidenceMax} characters.`;
  }
  if ((input.trifixEvidence ?? "").trim().length > FIELD_LIMITS.evidenceMax) {
    errors.trifixEvidence = `Max ${FIELD_LIMITS.evidenceMax} characters.`;
  }
  if (Array.isArray(input.videoTimestamps)) {
    for (const clip of input.videoTimestamps) {
      const t = (clip.time ?? "").trim();
      const l = (clip.label ?? "").trim();
      if (t && !l || l && !t) {
        errors.videoTimestamps = "Each clip note needs both a timestamp (e.g. 02:15) and a label.";
        break;
      }
      if (t && parseTimestampToSeconds(t) === null) {
        errors.videoTimestamps = "Use MM:SS or HH:MM:SS format for timestamps (e.g. 04:15).";
        break;
      }
    }
  }
  if (input.subtypeNotes.trim().length > FIELD_LIMITS.subtypeNotesMax) {
    errors.subtypeNotes = `Max ${FIELD_LIMITS.subtypeNotesMax} characters.`;
  }
  if (input.sourceCredit.trim().length > FIELD_LIMITS.sourceCreditMax) {
    errors.sourceCredit = `Max ${FIELD_LIMITS.sourceCreditMax} characters.`;
  }
  if (input.notes.trim().length > FIELD_LIMITS.notesMax) {
    errors.notes = `Max ${FIELD_LIMITS.notesMax} characters.`;
  }
  if (input.submitterNote !== void 0 && input.submitterNote.trim().length > FIELD_LIMITS.submitterNoteMax) {
    errors.submitterNote = `Max ${FIELD_LIMITS.submitterNoteMax} characters.`;
  }
  return errors;
}
function validateEntryInput(input) {
  return validateEntryFields(input);
}
function validateSubmissionInput(input) {
  return validateEntryFields(
    {
      ...input,
      core: input.core || "9",
      instincts: input.instincts || "sp/so"
    },
    { allowUntyped: true }
  );
}
function sanitizeTypingNextInput(input) {
  return {
    name: stripControlChars(input.name).trim().slice(0, FIELD_LIMITS.nameMax),
    imageUrl: getSafeImageSrc(input.imageUrl) ?? ""
  };
}
function validateTypingNextInput(input) {
  const errors = {};
  const name = stripControlChars(input.name).trim();
  if (name.length < FIELD_LIMITS.nameMin) {
    errors.name = "Name is required.";
  } else if (name.length > FIELD_LIMITS.nameMax) {
    errors.name = `Max ${FIELD_LIMITS.nameMax} characters.`;
  }
  if (!isValidOptionalUrl(input.imageUrl, {
    blockPrivateImageHosts: true,
    allowUploadedImagePath: true
  })) {
    errors.imageUrl = "Enter a valid public http(s) URL or upload an image.";
  }
  return errors;
}
var RESERVED_SECTION_SLUGS = /* @__PURE__ */ new Set([
  "catalog",
  "types",
  "library",
  "tritypes",
  "typing",
  "lineage",
  "about",
  "entertainment",
  "compare",
  "desk",
  "drafts",
  "archive",
  "queue",
  "admins",
  "new"
]);
function slugifySectionTitle(raw) {
  const base = stripControlChars(raw).toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, FIELD_LIMITS.sectionSlugMax);
  const candidate = base || "section";
  return RESERVED_SECTION_SLUGS.has(candidate) ? `${candidate}-page` : candidate;
}
function sanitizeSectionInput(input) {
  const rawOrder = Number.isFinite(input.sortOrder) ? Math.trunc(input.sortOrder) : 0;
  return {
    title: stripControlChars(input.title).trim().slice(0, FIELD_LIMITS.sectionTitleMax),
    description: stripControlChars(input.description, true).trim().slice(0, FIELD_LIMITS.sectionDescriptionMax),
    sortOrder: Math.max(-999, Math.min(9999, rawOrder)),
    hidden: Boolean(input.hidden)
  };
}
function validateSectionInput(input) {
  const errors = {};
  const title = stripControlChars(input.title).trim();
  if (title.length < FIELD_LIMITS.sectionTitleMin) {
    errors.title = "Section name is required.";
  } else if (title.length > FIELD_LIMITS.sectionTitleMax) {
    errors.title = `Max ${FIELD_LIMITS.sectionTitleMax} characters.`;
  }
  const description = stripControlChars(input.description, true).trim();
  if (description.length > FIELD_LIMITS.sectionDescriptionMax) {
    errors.description = `Max ${FIELD_LIMITS.sectionDescriptionMax} characters.`;
  }
  return errors;
}
function sanitizeSectionPostInput(input) {
  return {
    title: stripControlChars(input.title).trim().slice(0, FIELD_LIMITS.postTitleMax),
    subtitle: stripControlChars(input.subtitle).trim().slice(0, FIELD_LIMITS.postSubtitleMax),
    coverImageUrl: getSafeImageSrc(input.coverImageUrl) ?? "",
    content: stripControlChars(input.content, true).replace(/\r\n/g, "\n").trim().slice(0, FIELD_LIMITS.postContentMax),
    authorName: stripControlChars(input.authorName).trim().slice(0, FIELD_LIMITS.postAuthorMax),
    tags: stripControlChars(input.tags).trim().slice(0, FIELD_LIMITS.postTagsMax),
    visibility: VISIBILITIES.includes(input.visibility) ? input.visibility : "published"
  };
}
function validateSectionPostInput(input) {
  const errors = {};
  const title = stripControlChars(input.title).trim();
  if (title.length < FIELD_LIMITS.postTitleMin) {
    errors.title = "Title is required.";
  } else if (title.length > FIELD_LIMITS.postTitleMax) {
    errors.title = `Max ${FIELD_LIMITS.postTitleMax} characters.`;
  }
  if (stripControlChars(input.subtitle).trim().length > FIELD_LIMITS.postSubtitleMax) {
    errors.subtitle = `Max ${FIELD_LIMITS.postSubtitleMax} characters.`;
  }
  if (!isValidOptionalUrl(input.coverImageUrl, {
    blockPrivateImageHosts: true,
    allowUploadedImagePath: true
  })) {
    errors.coverImageUrl = "Enter a valid public http(s) URL or upload an image.";
  }
  const content = stripControlChars(input.content, true).trim();
  if (content.length === 0) {
    errors.content = "Write some content for this post.";
  } else if (content.length > FIELD_LIMITS.postContentMax) {
    errors.content = `Max ${FIELD_LIMITS.postContentMax} characters.`;
  }
  if (stripControlChars(input.authorName).trim().length > FIELD_LIMITS.postAuthorMax) {
    errors.authorName = `Max ${FIELD_LIMITS.postAuthorMax} characters.`;
  }
  if (stripControlChars(input.tags).trim().length > FIELD_LIMITS.postTagsMax) {
    errors.tags = `Max ${FIELD_LIMITS.postTagsMax} characters.`;
  }
  return errors;
}
var SORT_MODES = ["type", "instinct", "name", "newest"];
var LAYOUT_MODES = ["grid", "table"];
var ABOUT_TEXT_ALIGNMENTS = [
  "left",
  "center",
  "right",
  "justify"
];
var DEFAULT_PAGE_LABELS = {
  catalog: "Catalog",
  library: "Library",
  typing: "Tool",
  lineage: "History",
  about: "About"
};
function sanitizePageLabels(raw) {
  const labels = raw && typeof raw === "object" ? raw : {};
  const sanitize = (id) => stripControlChars(typeof labels[id] === "string" ? labels[id] : "").trim().slice(0, FIELD_LIMITS.pageLabelMax) || DEFAULT_PAGE_LABELS[id];
  return {
    catalog: sanitize("catalog"),
    library: sanitize("library"),
    typing: sanitize("typing"),
    lineage: sanitize("lineage"),
    about: sanitize("about")
  };
}
var DEFAULT_SITE_SETTINGS = {
  siteTitle: "The Enneagram Compendium",
  pageLabels: { ...DEFAULT_PAGE_LABELS },
  editionLabel: "Vol. I \xB7 Archival Edition",
  editionBanner: "People, Type Patterns & Instincts",
  announcementEnabled: false,
  announcementText: "",
  defaultSort: "type",
  defaultLayout: "grid",
  defaultGroupByCore: true,
  defaultVisibility: "published",
  showFeaturedSpotlight: true,
  featuredEntryId: "",
  showTypingNext: true,
  allowPublicCardDownload: true,
  submissionsOpen: true,
  requireAuthForSubmissions: false,
  allowPublicImageUploads: false,
  aboutAlignment: "left",
  aboutTitle: "A Guide to the Enneagram",
  aboutSubtitle: "An independent Enneagram project by Charlene (Sinvesintra), with profiles, research, and a guide to exploring personality patterns.",
  aboutContent: [
    "The Enneagram Compendium is an independent project by Charlene (Sinvesintra). It brings together profiles of public figures and community members, using available sources and observations to explore how people may relate to the Enneagram\u2019s nine types. These profiles are interpretations, not definitive answers.",
    "",
    "The Tool helps users explore centers, triads, trifix, and instincts. The site also shares research notes, source material, and a history of how Enneagram ideas have changed over time.",
    "",
    "---",
    "",
    "## Explore the site",
    "",
    "- **Browse profiles:** Explore people by type, wings, and instincts, with notes about the sources used.",
    "- **Tool:** Cross-check centers and triads to build a typing summary and compare profiles side by side.",
    "- **Learn:** Read about the nine types, type groups, and different Enneagram ideas.",
    "- **History:** Follow how Enneagram ideas have developed over time.",
    "- **Community:** Join research exchanges and typological study on [Discord](https://discord.gg/UP9HGaCpDG).",
    "",
    "## About this project",
    "",
    "> Created by Charlene (Sinvesintra), The Enneagram Compendium is a place to explore types, compare ideas, and learn from profiles and sources. Its interpretations are part of an ongoing project and may change as new information becomes available."
  ].join("\n"),
  hiddenPages: [],
  updatedBy: "",
  updatedAt: null
};
function sanitizeSiteSettingsInput(input) {
  const siteTitle = stripControlChars(typeof input.siteTitle === "string" ? input.siteTitle : "").trim().slice(0, FIELD_LIMITS.siteTitleMax) || DEFAULT_SITE_SETTINGS.siteTitle;
  const editionLabel = stripControlChars(
    typeof input.editionLabel === "string" ? input.editionLabel : ""
  ).trim().slice(0, FIELD_LIMITS.editionLabelMax);
  const editionBanner = stripControlChars(
    typeof input.editionBanner === "string" ? input.editionBanner : ""
  ).trim().slice(0, FIELD_LIMITS.editionBannerMax);
  const announcementText = stripControlChars(
    typeof input.announcementText === "string" ? input.announcementText : ""
  ).trim().slice(0, FIELD_LIMITS.announcementTextMax);
  const aboutTitle = stripControlChars(typeof input.aboutTitle === "string" ? input.aboutTitle : "").trim().slice(0, FIELD_LIMITS.aboutTitleMax) || DEFAULT_SITE_SETTINGS.aboutTitle;
  const aboutSubtitle = stripControlChars(
    typeof input.aboutSubtitle === "string" ? input.aboutSubtitle : ""
  ).trim().slice(0, FIELD_LIMITS.aboutSubtitleMax);
  const aboutContent = stripControlChars(
    typeof input.aboutContent === "string" ? input.aboutContent : "",
    true
  ).replace(/\r\n/g, "\n").trim().slice(0, FIELD_LIMITS.aboutContentMax);
  const pageLabels = sanitizePageLabels(input.pageLabels);
  const rawFeaturedId = stripControlChars(
    typeof input.featuredEntryId === "string" ? input.featuredEntryId : ""
  ).trim();
  const featuredEntryId = rawFeaturedId && rawFeaturedId.length <= FIELD_LIMITS.idMax && ID_REGEX.test(rawFeaturedId) ? rawFeaturedId : "";
  const validBuiltinPages = /* @__PURE__ */ new Set(["catalog", "library", "typing", "lineage", "about"]);
  const hiddenPages = Array.isArray(input.hiddenPages) ? Array.from(
    new Set(
      input.hiddenPages.map((p) => typeof p === "string" ? p.trim() : "").filter((p) => validBuiltinPages.has(p))
    )
  ) : [];
  return {
    siteTitle,
    pageLabels,
    editionLabel: editionLabel || DEFAULT_SITE_SETTINGS.editionLabel,
    editionBanner,
    announcementEnabled: Boolean(input.announcementEnabled) && announcementText.length > 0,
    announcementText,
    defaultSort: SORT_MODES.includes(input.defaultSort) ? input.defaultSort : DEFAULT_SITE_SETTINGS.defaultSort,
    defaultLayout: LAYOUT_MODES.includes(input.defaultLayout) ? input.defaultLayout : DEFAULT_SITE_SETTINGS.defaultLayout,
    defaultGroupByCore: typeof input.defaultGroupByCore === "boolean" ? input.defaultGroupByCore : DEFAULT_SITE_SETTINGS.defaultGroupByCore,
    defaultVisibility: VISIBILITIES.includes(input.defaultVisibility) ? input.defaultVisibility : DEFAULT_SITE_SETTINGS.defaultVisibility,
    showFeaturedSpotlight: typeof input.showFeaturedSpotlight === "boolean" ? input.showFeaturedSpotlight : DEFAULT_SITE_SETTINGS.showFeaturedSpotlight,
    featuredEntryId,
    showTypingNext: typeof input.showTypingNext === "boolean" ? input.showTypingNext : DEFAULT_SITE_SETTINGS.showTypingNext,
    allowPublicCardDownload: typeof input.allowPublicCardDownload === "boolean" ? input.allowPublicCardDownload : DEFAULT_SITE_SETTINGS.allowPublicCardDownload,
    submissionsOpen: typeof input.submissionsOpen === "boolean" ? input.submissionsOpen : DEFAULT_SITE_SETTINGS.submissionsOpen,
    requireAuthForSubmissions: typeof input.requireAuthForSubmissions === "boolean" ? input.requireAuthForSubmissions : DEFAULT_SITE_SETTINGS.requireAuthForSubmissions,
    allowPublicImageUploads: typeof input.allowPublicImageUploads === "boolean" ? input.allowPublicImageUploads : DEFAULT_SITE_SETTINGS.allowPublicImageUploads,
    aboutAlignment: ABOUT_TEXT_ALIGNMENTS.includes(
      input.aboutAlignment
    ) ? input.aboutAlignment : DEFAULT_SITE_SETTINGS.aboutAlignment,
    aboutTitle,
    aboutSubtitle,
    aboutContent,
    hiddenPages
  };
}
function validateSiteSettingsInput(input) {
  const errors = {};
  const title = stripControlChars(typeof input.siteTitle === "string" ? input.siteTitle : "").trim();
  if (title.length === 0) {
    errors.siteTitle = "Publication title is required.";
  } else if (title.length > FIELD_LIMITS.siteTitleMax) {
    errors.siteTitle = `Max ${FIELD_LIMITS.siteTitleMax} characters.`;
  }
  const editionLabel = stripControlChars(
    typeof input.editionLabel === "string" ? input.editionLabel : ""
  ).trim();
  if (editionLabel.length > FIELD_LIMITS.editionLabelMax) {
    errors.editionLabel = `Max ${FIELD_LIMITS.editionLabelMax} characters.`;
  }
  const editionBanner = stripControlChars(
    typeof input.editionBanner === "string" ? input.editionBanner : ""
  ).trim();
  if (editionBanner.length > FIELD_LIMITS.editionBannerMax) {
    errors.editionBanner = `Max ${FIELD_LIMITS.editionBannerMax} characters.`;
  }
  const announcementText = stripControlChars(
    typeof input.announcementText === "string" ? input.announcementText : ""
  ).trim();
  if (announcementText.length > FIELD_LIMITS.announcementTextMax) {
    errors.announcementText = `Max ${FIELD_LIMITS.announcementTextMax} characters.`;
  }
  if (input.announcementEnabled && announcementText.length === 0) {
    errors.announcementText = "Enter a front-page notice before enabling the banner.";
  }
  for (const id of ["catalog", "library", "typing", "lineage", "about"]) {
    const label = stripControlChars(input.pageLabels?.[id] ?? DEFAULT_PAGE_LABELS[id]).trim();
    if (label.length === 0) {
      errors.pageLabels ??= {};
      errors.pageLabels[id] = "Page name is required.";
    } else if (label.length > FIELD_LIMITS.pageLabelMax) {
      errors.pageLabels ??= {};
      errors.pageLabels[id] = `Max ${FIELD_LIMITS.pageLabelMax} characters.`;
    }
  }
  const aboutTitle = stripControlChars(
    typeof input.aboutTitle === "string" ? input.aboutTitle : ""
  ).trim();
  if (aboutTitle.length > FIELD_LIMITS.aboutTitleMax) {
    errors.aboutTitle = `Max ${FIELD_LIMITS.aboutTitleMax} characters.`;
  }
  const aboutSubtitle = stripControlChars(
    typeof input.aboutSubtitle === "string" ? input.aboutSubtitle : ""
  ).trim();
  if (aboutSubtitle.length > FIELD_LIMITS.aboutSubtitleMax) {
    errors.aboutSubtitle = `Max ${FIELD_LIMITS.aboutSubtitleMax} characters.`;
  }
  const aboutContent = stripControlChars(
    typeof input.aboutContent === "string" ? input.aboutContent : "",
    true
  ).trim();
  if (aboutContent.length > FIELD_LIMITS.aboutContentMax) {
    errors.aboutContent = `Max ${FIELD_LIMITS.aboutContentMax} characters.`;
  }
  return errors;
}
function typeOrderIndex(type) {
  const idx = CORE_TYPES.indexOf(type);
  return idx >= 0 ? idx : CORE_TYPES.length;
}
function wingOrderIndex(fix, wing) {
  if (!wing) return 99;
  const meta = CORE_META[fix];
  if (!meta) return 99;
  const idx = meta.wings.indexOf(wing);
  return idx >= 0 ? idx : 99;
}
function compareByTrifix(a, b) {
  const aDigits = a.trifix.trim();
  const bDigits = b.trifix.trim();
  const maxLen = Math.max(aDigits.length, bDigits.length);
  for (let i = 0; i < maxLen; i += 1) {
    const ai = i < aDigits.length ? typeOrderIndex(aDigits[i]) : CORE_TYPES.length;
    const bi = i < bDigits.length ? typeOrderIndex(bDigits[i]) : CORE_TYPES.length;
    if (ai !== bi) return ai - bi;
  }
  return 0;
}
function compareByTrifixWings(a, b) {
  const aTrifixWings = parseTrifixWings(a.trifixWings);
  const bTrifixWings = parseTrifixWings(b.trifixWings);
  const aDigits = a.trifix.trim();
  const bDigits = b.trifix.trim();
  const maxLen = Math.min(aDigits.length, bDigits.length);
  for (let i = 0; i < maxLen; i += 1) {
    const fix = aDigits[i];
    if (fix !== bDigits[i] || !(fix in CORE_META)) continue;
    const center = getCenterForType(fix);
    const diff = wingOrderIndex(fix, aTrifixWings[center]) - wingOrderIndex(fix, bTrifixWings[center]);
    if (diff !== 0) return diff;
  }
  return 0;
}
function compareByInstincts(a, b) {
  const instA = INSTINCTS.indexOf(a.instincts);
  const instB = INSTINCTS.indexOf(b.instincts);
  const safeA = instA >= 0 ? instA : INSTINCTS.length;
  const safeB = instB >= 0 ? instB : INSTINCTS.length;
  if (safeA !== safeB) return safeA - safeB;
  const expA = parseExpandedInstinctTokens(a.expandedInstincts);
  const expB = parseExpandedInstinctTokens(b.expandedInstincts);
  if (expA.length === 0 && expB.length === 0) return 0;
  if (expA.length === 0) return 1;
  if (expB.length === 0) return -1;
  const maxLen = Math.max(expA.length, expB.length);
  for (let i = 0; i < maxLen; i += 1) {
    const ai = i < expA.length ? EXPANDED_INSTINCT_CODES.indexOf(expA[i]) : EXPANDED_INSTINCT_CODES.length;
    const bi = i < expB.length ? EXPANDED_INSTINCT_CODES.indexOf(expB[i]) : EXPANDED_INSTINCT_CODES.length;
    if (ai !== bi) return ai - bi;
  }
  return 0;
}
function compareEntriesByTypeOrder(a, b) {
  const coreDiff = typeOrderIndex(a.core) - typeOrderIndex(b.core);
  if (coreDiff !== 0) return coreDiff;
  const coreWingDiff = wingOrderIndex(a.core, a.wing) - wingOrderIndex(b.core, b.wing);
  if (coreWingDiff !== 0) return coreWingDiff;
  const trifixDiff = compareByTrifix(a, b);
  if (trifixDiff !== 0) return trifixDiff;
  const trifixWingDiff = compareByTrifixWings(a, b);
  if (trifixWingDiff !== 0) return trifixWingDiff;
  const instDiff = compareByInstincts(a, b);
  if (instDiff !== 0) return instDiff;
  return a.name.localeCompare(b.name);
}
function sanitizeLineageAuthorInput(input) {
  const eraFocus = LINEAGE_ERA_FOCUSES.includes(input.eraFocus) ? input.eraFocus : "Process & Cosmology";
  const portraitFocal = PORTRAIT_FOCAL_POINTS.includes(
    input.portraitFocal
  ) ? input.portraitFocal : "face";
  return {
    period: stripControlChars(typeof input.period === "string" ? input.period : "").trim().slice(0, FIELD_LIMITS.lineagePeriodMax),
    authorName: stripControlChars(
      typeof input.authorName === "string" ? input.authorName : ""
    ).trim().slice(0, FIELD_LIMITS.lineageAuthorNameMax),
    roleTitle: stripControlChars(
      typeof input.roleTitle === "string" ? input.roleTitle : ""
    ).trim().slice(0, FIELD_LIMITS.lineageRoleTitleMax),
    summary: stripControlChars(typeof input.summary === "string" ? input.summary : "").trim().slice(0, FIELD_LIMITS.lineageSummaryMax),
    eraFocus,
    isMajorShift: Boolean(input.isMajorShift),
    portraitUrl: typeof input.portraitUrl === "string" ? getSafeLineagePortraitSrc(input.portraitUrl) ?? "" : "",
    portraitFocal,
    principalSources: stripControlChars(
      typeof input.principalSources === "string" ? input.principalSources : "",
      true
    ).trim().slice(0, FIELD_LIMITS.lineageSourcesMax),
    definition: stripControlChars(
      typeof input.definition === "string" ? input.definition : "",
      true
    ).trim().slice(0, FIELD_LIMITS.lineageDimensionMax),
    foundationalConcepts: stripControlChars(
      typeof input.foundationalConcepts === "string" ? input.foundationalConcepts : "",
      true
    ).trim().slice(0, FIELD_LIMITS.lineageDimensionMax),
    methodology: stripControlChars(
      typeof input.methodology === "string" ? input.methodology : "",
      true
    ).trim().slice(0, FIELD_LIMITS.lineageDimensionMax),
    process: stripControlChars(
      typeof input.process === "string" ? input.process : "",
      true
    ).trim().slice(0, FIELD_LIMITS.lineageDimensionMax),
    contributionAndLimitations: stripControlChars(
      typeof input.contributionAndLimitations === "string" ? input.contributionAndLimitations : "",
      true
    ).trim().slice(0, FIELD_LIMITS.lineageDimensionMax)
  };
}
function validateLineageAuthorInput(input) {
  const errors = {};
  const period = stripControlChars(typeof input.period === "string" ? input.period : "").trim();
  const authorName = stripControlChars(
    typeof input.authorName === "string" ? input.authorName : ""
  ).trim();
  const roleTitle = stripControlChars(
    typeof input.roleTitle === "string" ? input.roleTitle : ""
  ).trim();
  const summary = stripControlChars(typeof input.summary === "string" ? input.summary : "").trim();
  const portraitUrl = stripControlChars(
    typeof input.portraitUrl === "string" ? input.portraitUrl : ""
  ).trim();
  if (!period) errors.period = "Period is required.";
  else if (period.length > FIELD_LIMITS.lineagePeriodMax) {
    errors.period = `Max ${FIELD_LIMITS.lineagePeriodMax} characters.`;
  }
  if (!authorName) errors.authorName = "Author name is required.";
  else if (authorName.length > FIELD_LIMITS.lineageAuthorNameMax) {
    errors.authorName = `Max ${FIELD_LIMITS.lineageAuthorNameMax} characters.`;
  }
  if (!roleTitle) errors.roleTitle = "Role or paradigm title is required.";
  else if (roleTitle.length > FIELD_LIMITS.lineageRoleTitleMax) {
    errors.roleTitle = `Max ${FIELD_LIMITS.lineageRoleTitleMax} characters.`;
  }
  if (summary.length > FIELD_LIMITS.lineageSummaryMax) {
    errors.summary = `Max ${FIELD_LIMITS.lineageSummaryMax} characters.`;
  }
  if (portraitUrl && getSafeLineagePortraitSrc(portraitUrl) === null) {
    errors.portraitUrl = "Use a valid public http(s) URL, uploaded image, or archival portrait.";
  }
  const dimFields = [
    ["principalSources", input.principalSources, FIELD_LIMITS.lineageSourcesMax],
    ["definition", input.definition, FIELD_LIMITS.lineageDimensionMax],
    ["foundationalConcepts", input.foundationalConcepts, FIELD_LIMITS.lineageDimensionMax],
    ["methodology", input.methodology, FIELD_LIMITS.lineageDimensionMax],
    ["process", input.process, FIELD_LIMITS.lineageDimensionMax],
    [
      "contributionAndLimitations",
      input.contributionAndLimitations,
      FIELD_LIMITS.lineageDimensionMax
    ]
  ];
  for (const [key, raw, max] of dimFields) {
    const val = stripControlChars(typeof raw === "string" ? raw : "", true).trim();
    if (val.length > max) {
      errors[key] = `Max ${max} characters.`;
    }
  }
  return errors;
}

// src/lib/iconSchema.ts
var ICON_SLOT_IDS = [
  "masthead.emblem",
  "library.house",
  "library.core-types",
  "library.triads",
  "library.tritypes",
  "library.wings",
  "library.instincts",
  "library.perspectives",
  "library.glossary",
  "topbar.themeDark",
  "topbar.themeLight",
  "topbar.mobileMenu",
  "catalog.search",
  "catalog.grid",
  "catalog.table",
  "catalog.download",
  "catalog.compare"
];
var ICON_PRESET_IDS = [
  "geom-hexad",
  "geom-circle-triangle",
  "geom-diamond",
  "geom-vesica",
  "geom-rings",
  "geom-axis",
  "hexagon",
  "triangle",
  "diamond",
  "orbit",
  "star",
  "sparkles",
  "lightbulb",
  "compass",
  "eye",
  "hourglass",
  "key",
  "landmark",
  "crown",
  "globe",
  "map",
  "target",
  "grid-3x3",
  "layout-grid",
  "layers",
  "arrow-left-right",
  "scale",
  "git-branch",
  "network",
  "waypoints",
  "link-2",
  "hash",
  "flame",
  "zap",
  "wind",
  "heart",
  "shield",
  "sun",
  "moon",
  "book-open",
  "book-marked",
  "bookmark",
  "library",
  "scroll-text",
  "file-text",
  "feather",
  "pen-tool",
  "archive",
  "history",
  "folder-open",
  "palette",
  "users",
  "search",
  "menu",
  "list",
  "table-2",
  "download",
  "edit-3"
];
var iconSlotIds = new Set(ICON_SLOT_IDS);
var iconPresetIds = new Set(ICON_PRESET_IDS);
var MAX_ICON_SRC_LENGTH = 8e5;
function isSafeCustomIconSrc(raw) {
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > MAX_ICON_SRC_LENGTH) return false;
  if (trimmed.startsWith("/")) return !trimmed.startsWith("//");
  if (/^data:image\/(png|jpeg|jpg|webp|gif|svg\+xml);base64,/i.test(trimmed)) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}
function sanitizeIconValue(value) {
  if (!value || typeof value !== "object") return null;
  const obj = value;
  if (obj.kind === "preset" && typeof obj.id === "string" && iconPresetIds.has(obj.id)) {
    return { kind: "preset", id: obj.id };
  }
  if (obj.kind === "image" && typeof obj.src === "string" && isSafeCustomIconSrc(obj.src)) {
    return {
      kind: "image",
      src: obj.src.trim(),
      name: typeof obj.name === "string" ? obj.name.slice(0, 60) : void 0
    };
  }
  return null;
}
function sanitizeIconOverrides(value) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};
  const source = value;
  const overrides = {};
  for (const slotId of ICON_SLOT_IDS) {
    const safe = sanitizeIconValue(source[slotId]);
    if (safe) overrides[slotId] = safe;
  }
  return overrides;
}
function isValidIconOverrides(value) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const source = value;
  return Object.entries(source).every(
    ([slotId, icon]) => iconSlotIds.has(slotId) && sanitizeIconValue(icon) !== null
  );
}

// src/data/lineageSeedData.ts
var LINEAGE_SEED_AUTHORS = [
  {
    id: "lineage-01-gurdjieff",
    sortOrder: 0,
    period: "1910s\u20131920s",
    authorName: "G. I. Gurdjieff",
    roleTitle: "The Universal Diagram of Process",
    summary: "Introduced the Enneagram as a dynamic diagram of the Law of Seven and Law of Three governing how processes unfold.",
    eraFocus: "Process & Cosmology",
    isMajorShift: true,
    portraitUrl: "/assets/lineage/01-gurdjieff.jpg",
    portraitFocal: "face",
    principalSources: "In Search of the Miraculous (recorded by P. D. Ouspensky, 1949)",
    definition: "A universal diagram representing the laws governing the development of processes (Law of Seven & Law of Three), not a personality classification.",
    foundationalConcepts: "Law of Seven (musical octave Do\u2013Re\u2013Mi\u2013Fa\u2013Sol\u2013La\u2013Si\u2013Do), Law of Three (Active, Passive, Reconciling forces), Intervals (Mi\u2013Fa, Si\u2013Do), Shocks, Inner Triangle (3\u20136\u20139), Food Diagram (physical food, air, impressions).",
    methodology: "Mathematical examination, musical analogy, process observation, dynamic physical movement exercises.",
    process: "Do \u2192 Re/Mi \u2192 First Interval (Mi\u2013Fa shock) \u2192 Fa/Sol/La/Si \u2192 Second Interval (Si\u2013Do shock) \u2192 Completion & Renewal.",
    contributionAndLimitations: "Established the process-based foundation. Do NOT attribute nine permanent anatomical or psychological personality meanings to Gurdjieff."
  },
  {
    id: "lineage-02-ouspensky",
    sortOrder: 1,
    period: "1920s\u20131949",
    authorName: "P. D. Ouspensky",
    roleTitle: "Systematization & Cosmological Interpretation",
    summary: "Preserved Gurdjieff\u2019s teaching in print and systematized the recurring decimal sequence and three interacting octaves.",
    eraFocus: "Process & Cosmology",
    isMajorShift: false,
    portraitUrl: "/assets/lineage/02-ouspensky.jpg",
    portraitFocal: "face",
    principalSources: "In Search of the Miraculous: Fragments of an Unknown Teaching (1949)",
    definition: "A mathematical and cosmological symbol representing the development and interaction of processes across scales.",
    foundationalConcepts: "Recurring decimal expansion (1/7 = 0.142857... generating 1 \u2192 4 \u2192 2 \u2192 8 \u2192 5 \u2192 7), triangle (3\u20136\u20139), Food Diagram (three interacting octaves), transformation of energies.",
    methodology: "Mathematical derivation, musical analogy, food diagram analysis, comparative interpretation, speculative anatomical correspondences.",
    process: "Simultaneous transformation of three interacting octaves (physical food entering at 9, air at 3, impressions at 6).",
    contributionAndLimitations: "Preserved and systematized Gurdjieff\u2019s teaching in print. Anatomical correspondences are Ouspensky\u2019s speculative interpretation, not established science."
  },
  {
    id: "lineage-03-ichazo",
    sortOrder: 2,
    period: "1950s\u20131970s",
    authorName: "Oscar Ichazo",
    roleTitle: "Protoanalysis & Ego-Fixation",
    summary: "Linked the nine points to distinct ego-fixations, passions, virtues, and Holy Ideas within a system of spiritual realization.",
    eraFocus: "Fixation & Character",
    isMajorShift: true,
    portraitUrl: "/assets/lineage/03-ichazo.jpg",
    portraitFocal: "face",
    principalSources: "The Human Process for Enlightenment and Freedom; Letters to the School; The Arica Training",
    definition: "A decisive transition linking the nine points to nine distinct patterns of ego-fixation within a broader system of spiritual realization (Protoanalysis).",
    foundationalConcepts: "Enneagram of Fixations, Passions (Anger, Pride, Deceit, Envy, Avarice, Fear, Gluttony, Lust, Sloth), Virtues (Serenity, Humility, Truthfulness, Equanimity, Non-attachment, Courage, Sobriety, Innocence, Action), Holy Ideas, three instinctual drives (SP, SX, SO).",
    methodology: "Classification of fixations, passions, virtues, and Holy Ideas; self-observation of repetitive mechanisms; meditation; contemplative exercises.",
    process: "Essential awareness \u2192 Loss of essential awareness \u2192 Ego-fixation \u2192 Passion & mechanical behavior \u2192 Self-observation & inner work \u2192 Recovery of Virtue & Holy Idea.",
    contributionAndLimitations: "Built the architecture from which the personality Enneagram emerged. Not merely a personality quiz\u2014its purpose is overcoming egoic fixation for higher consciousness."
  },
  {
    id: "lineage-04-naranjo",
    sortOrder: 3,
    period: "Early 1970s\u2013onward",
    authorName: "Claudio Naranjo",
    roleTitle: "Characterology & the 27 Subtypes",
    summary: "Mapped how Ichazo\u2019s ego-fixations manifest through defense mechanisms, neurotic needs, and 27 instinctual subtypes.",
    eraFocus: "Fixation & Character",
    isMajorShift: false,
    portraitUrl: "/assets/lineage/04-naranjo.jpg",
    portraitFocal: "face",
    principalSources: "Character and Neurosis; Ennea-Type Structures; The Enneagram of Society",
    definition: "A psychological and characterological map of how ego-fixations manifest in human character, defenses, and neurosis.",
    foundationalConcepts: "Character structure, Fixation, Passion, Defense mechanisms, Neurotic needs, 27 instinctual subtypes (9 types \xD7 SP/SX/SO).",
    methodology: "Characterological comparison (with psychoanalysis, Gestalt, and psychiatric characterology), psychological observation, experiential group work, subtype differentiation, contemplative inquiry.",
    process: "Formative experience & disposition \u2192 Psychological adaptation \u2192 Fixation & passion \u2192 Defensive character structure \u2192 Self-observation & disidentification.",
    contributionAndLimitations: "Made the Enneagram deeply psychological and established the 27 subtypes. His psychiatric/characterological analogies are a theoretical framework, not a validated clinical diagnostic classification."
  },
  {
    id: "lineage-05-palmer",
    sortOrder: 4,
    period: "Early 1970s\u20131988+",
    authorName: "Helen Palmer",
    roleTitle: "The Narrative Tradition & Phenomenology",
    summary: "Pioneered the panel method to investigate each type\u2019s lived experience and habitual patterns of attention.",
    eraFocus: "Fixation & Character",
    isMajorShift: false,
    portraitUrl: "/assets/lineage/05-palmer.jpg",
    portraitFocal: "face",
    principalSources: "The Enneagram: Understanding Yourself and the Others in Your Life (1988)",
    definition: "A system for understanding the habitual patterns of attention through which individuals experience themselves and the world, centered on lived subjective experience.",
    foundationalConcepts: "Attention (habitual direction of awareness), Automatic patterns, Perspective, Self-observation.",
    methodology: "The Narrative Tradition panel method: gathering self-identified type members to speak directly about internal attention, motivations, and reactions so each type acts as its own witness and teacher.",
    process: "Habitual attention \u2192 Interpretation & reaction \u2192 Recognition of what attention fixates upon \u2192 Detachment of attention & conscious observation.",
    contributionAndLimitations: "Methodological breakthrough that made the Enneagram accessible for interpersonal understanding. Emphasizes phenomenology over constructing a comprehensive theory of psychopathology."
  },
  {
    id: "lineage-06-riso",
    sortOrder: 5,
    period: "1977\u20131987+",
    authorName: "Don Richard Riso",
    roleTitle: "Nine Levels of Development",
    summary: "Added a vertical dimension to personality showing how each type shifts across healthy, average, and unhealthy functioning.",
    eraFocus: "Developmental & Spiritual",
    isMajorShift: false,
    portraitUrl: "/assets/lineage/06-riso.jpg",
    portraitFocal: "face",
    principalSources: "Personality Types (1987); Understanding the Enneagram",
    definition: "A developmental model of personality revealing how the same Enneagram type manifests differently depending on degree of psychological health, ego-identification, and fixation.",
    foundationalConcepts: "Basic type, Basic fear, Basic desire, Nine Levels of Development (Healthy 1\u20133, Average 4\u20136, Unhealthy 7\u20139), Hornevian Groups, Harmonic Groups.",
    methodology: "Developmental and comparative analysis of basic motivation, psychological defenses, attitudes toward self and others, behavioral tendencies, and degrees of psychological freedom.",
    process: "Movement along a fluid vertical continuum\u2014Healthy (1\u20133, flexibility & consciousness), Average (4\u20136, defenses & self-image), Unhealthy (7\u20139, rigidity & destructive patterns)\u2014rather than a fixed linear sequence.",
    contributionAndLimitations: "Transformed the Enneagram from horizontal categories into a vertical developmental model. Riso\u2019s signature original contribution is the Levels of Development (introduced in 1977, later expanded with Russ Hudson)."
  },
  {
    id: "lineage-07-hudson",
    sortOrder: 6,
    period: "1990s\u2013onward",
    authorName: "Russ Hudson",
    roleTitle: "Centers of Intelligence & Presence",
    summary: "Expanded the developmental model with a focus on the three centers of intelligence and waking up from distraction to presence.",
    eraFocus: "Developmental & Spiritual",
    isMajorShift: false,
    portraitUrl: "/assets/lineage/07-hudson.jpg",
    portraitFocal: "face",
    principalSources: "Personality Types (with Don Richard Riso); The Wisdom of the Enneagram (with Riso); teachings on presence",
    definition: "A framework for recognizing the habitual patterns of thinking, feeling, and acting that distract consciousness from immediate presence and essential nature.",
    foundationalConcepts: "Three Centers of Intelligence (Body/Instinctive 8\u20139\u20131, Heart/Feeling 2\u20133\u20134, Head/Thinking 5\u20136\u20137), Presence, Identification, Passion & fixation, Self-observation, RHETI.",
    methodology: "Developmental type analysis, center-based observation, tracking habitual attention vs. avoidance, experiential inquiry, and type integration.",
    process: "Habitual patterns of attention \u2192 Filtered perception \u2192 Ego identification \u2192 Self-observation reveals mechanisms \u2192 Attention relaxes \u2192 More immediate presence with experience.",
    contributionAndLimitations: "Deepened the experiential and spiritual dimensions of self-observation and presence. Preserve the distinction: Riso originated the Levels of Development, while Hudson increasingly emphasized centers and presence."
  },
  {
    id: "lineage-08-almaas",
    sortOrder: 7,
    period: "1970s\u20132000+",
    authorName: "A. H. Almaas",
    roleTitle: "Holy Ideas & the Diamond Approach",
    summary: "Reframed fixations as ontological delusions obscuring direct, objective perceptions of reality known as the Holy Ideas.",
    eraFocus: "Developmental & Spiritual",
    isMajorShift: false,
    portraitUrl: "/assets/lineage/08-almaas.jpg",
    portraitFocal: "top",
    principalSources: "Facets of Unity: The Enneagram of Holy Ideas (2000)",
    definition: "A spiritual and ontological map of the relationship between egoic perception and objective reality, presenting the Holy Ideas as nine differentiated facets of Being.",
    foundationalConcepts: "Essence, Holy Ideas, Fixation (as restricted mental perspective), Delusion (loss of a Holy Idea), Basic trust, Direct experiential inquiry.",
    methodology: "The Diamond Approach: direct present-moment inquiry into beliefs, felt sensations, and underlying assumptions alongside embodied awareness and work with Essence.",
    process: "Objective perception (Holy Idea) \u2192 Obscuration/loss \u2192 Egoic delusion \u2192 Fixation & psychological complex \u2192 Direct inquiry & recognition \u2192 Recovery of the Holy Idea.",
    contributionAndLimitations: "Shifted the inquiry from \u201CWhat does this type do?\u201D to \u201CWhat understanding of reality has become obscured?\u201D Primarily philosophical, metaphysical, and contemplative rather than trait classification."
  },
  {
    id: "lineage-09-maitri",
    sortOrder: 8,
    period: "1970s\u20132005+",
    authorName: "Sandra Maitri",
    roleTitle: "The Soul & Essence",
    summary: "Distinguished the soul\u2019s essential nature from constructed personality structures, exploring passions as paths back to virtues.",
    eraFocus: "Developmental & Spiritual",
    isMajorShift: false,
    portraitUrl: "/assets/lineage/09-maitri.jpg",
    portraitFocal: "face",
    principalSources: "The Spiritual Dimension of the Enneagram: Nine Faces of the Soul (2001); The Enneagram of Passions and Virtues: Finding the Way Home (2005)",
    definition: "A spiritual and psychological interpretation centered on the soul, viewing personality as a structure formed inside the soul that gets mistaken for the entirety of identity.",
    foundationalConcepts: "Soul (domain of lived experience and Being), Personality, Essence (differentiated qualities), Passion (orientation around deficiency), Virtue (heart quality beyond ego).",
    methodology: "Observation of personality patterns, examination of childhood and formative experience, investigation of passions, distinguishing ego from soul, and experiential reflection on Being.",
    process: "Soul & essential nature \u2192 Formative experiences \u2192 Development of personality \u2192 Identification & passion \u2192 Self-understanding & spiritual inquiry \u2192 Recovery of Essence & virtue.",
    contributionAndLimitations: "Articulated how the nine character structures exist inside the deeper spiritual development of the soul, rather than defining the entirety of the self."
  },
  {
    id: "lineage-10-chestnut",
    sortOrder: 9,
    period: "2000s\u20132013+",
    authorName: "Beatrice Chestnut",
    roleTitle: "27 Subtypes & Multidimensional Personality",
    summary: "Systematized Naranjo\u2019s 27 instinctual subtypes for a contemporary audience, explaining wide variation within each core type.",
    eraFocus: "Instincts & Subtypes",
    isMajorShift: false,
    portraitUrl: "/assets/lineage/10-chestnut.jpg",
    portraitFocal: "top",
    principalSources: "The Complete Enneagram: 27 Paths to Greater Self-Knowledge (2013)",
    definition: "A multidimensional framework examining the interaction between the nine core personality structures and the three instinctual orientations to produce 27 subtypes.",
    foundationalConcepts: "Core type, Instinctual variant, Self-Preservation, Social, Sexual / One-to-One, Subtype (Core Type + Dominant Instinct).",
    methodology: "Comparative and descriptive analysis of the nine core types across their three instinctual manifestations, motivations, fears, interpersonal strategies, and growth difficulties.",
    process: "Core Type (1\u20139) + Dominant Instinct (SP / SO / SX) \u2192 27 distinct instinctual subtype configurations shaping priorities and strategies.",
    contributionAndLimitations: "Clarified why people sharing the same core fixation behave very differently. Treats instinctual orientation as a modifying dimension of personality\u2014distinct from Luckovich\u2019s instinct-first thesis."
  },
  {
    id: "lineage-11-luckovich",
    sortOrder: 10,
    period: "Contemporary",
    authorName: "John Luckovich",
    roleTitle: "Instinctual Drives as Foundation",
    summary: "Reversed the conventional model by proposing that instinctual drives are foundational and personality forms to serve them.",
    eraFocus: "Instincts & Subtypes",
    isMajorShift: true,
    portraitUrl: "/assets/lineage/11-luckovich.jpg",
    portraitFocal: "face",
    principalSources: "The Instinctual Drives and the Enneagram",
    definition: "A theoretical reversal proposing that instinctual drives are foundational to personality\u2014and that Enneagram personality structure develops partly as a strategy for fulfilling instinctual needs.",
    foundationalConcepts: "Instinct as motivational system (Needs, Aims, Energies, Approaches), Self-Preservation / Sexual / Social drives, Instinctual identification, Instinctual stacking (Dominant / Secondary / Blindspot), Autonomy conflicts.",
    methodology: "Studying instincts independently of type via biological/evolutionary inquiry, identifying instinctual aims and approaches, tracking identification and blindspots, and embodied self-observation.",
    process: "Biological & emotional needs \u2192 Instinctual drives \u2192 Instinctual approaches \u2192 Psychological identification \u2192 Personality structure (type as strategy) \u2192 Inner work & self-remembrance.",
    contributionAndLimitations: "Repositions instinctual drives as primary motivational systems rather than secondary type modifiers, opening inquiry into biology, evolution, identity, and embodiment. Synthesized conceptually rather than claiming one rigid universal sequence."
  }
];

// src/lib/tritypes.ts
var POINT_GIFT_ISSUE_LIST = [
  {
    core: "1",
    center: "Gut",
    gift: "Calibration",
    issue: "Rigorism",
    pairLabel: "Calibration / Rigorism",
    giftLens: "Ethical discernment, proportion, and functional refinement of error into integrity.",
    issueLens: "Compulsive fault-hunting, reaction formation, and punitive superego perfectionism.",
    schoolBasis: "Ichazo: Perfection & Serenity vs. Resentment/Anger; Naranjo: reaction formation & moralistic defense; Palmer: error-spotting attention; Almaas: Holy Perfection vs. harsh inner judge."
  },
  {
    core: "2",
    center: "Heart",
    gift: "Attunement",
    issue: "Indebtedness",
    pairLabel: "Attunement / Indebtedness",
    giftLens: "Direct relational responsiveness, somatic empathy, and unforced emotional supply.",
    issueLens: "Prideful over-extension, covert leverage through giving, and dependency-binding.",
    schoolBasis: "Ichazo: Humility & Holy Will vs. Pride/Flattery; Naranjo: false abundance & histrionic indispensability; Almaas: relational merging vs. autonomous will."
  },
  {
    core: "3",
    center: "Heart",
    gift: "Efficacy",
    issue: "Artifice",
    pairLabel: "Efficacy / Artifice",
    giftLens: "Adaptable execution, catalytic momentum, and translating intent into working form.",
    issueLens: "Vanity-driven image crafting, performance addiction, and hollowing out interiority for metrics.",
    schoolBasis: "Ichazo: Veracity & Holy Law vs. Deceit/Vanity; Naranjo: identification with curated facade; Almaas: living as an external reflection."
  },
  {
    core: "4",
    center: "Heart",
    gift: "Interiority",
    issue: "Estrangement",
    pairLabel: "Interiority / Estrangement",
    giftLens: "Unflinching affective depth, symbolic honesty, and faithful contact with particularity.",
    issueLens: "Melancholic fixation on lack, comparative envy, and amplifying alienation as identity.",
    schoolBasis: "Ichazo: Equanimity & Holy Origin vs. Envy/Melancholy; Naranjo: masochistic lack-comparison; Maitri & Almaas: longing severed from essential origin."
  },
  {
    core: "5",
    center: "Head",
    gift: "Lucidity",
    issue: "Insularity",
    pairLabel: "Lucidity / Insularity",
    giftLens: "Incisive observation, conceptual distillation, and calm non-attached clarity.",
    issueLens: "Avaricious hoarding of vitality, emotional compartmentalization, and barricaded withdrawal.",
    schoolBasis: "Ichazo: Non-Attachment & Holy Omniscience vs. Avarice/Stinginess; Naranjo: schizoid retention & detachment; Chestnut/Luckovich: conserving contact behind boundaries."
  },
  {
    core: "6",
    center: "Head",
    gift: "Verification",
    issue: "Hyper-Vigilance",
    pairLabel: "Verification / Hyper-Vigilance",
    giftLens: "Reality-testing, loyal accountability, and spotting structural fractures early.",
    issueLens: "Threat-scanning paranoia, looping doubt, and projective suspicion toward authority or intent.",
    schoolBasis: "Ichazo: Courage & Holy Faith vs. Fear/Cowardice; Naranjo: projective doubt & accusation; Palmer: devil\u2019s-advocate attentional scanning."
  },
  {
    core: "7",
    center: "Head",
    gift: "Synthesis",
    issue: "Dispersion",
    pairLabel: "Synthesis / Dispersion",
    giftLens: "Agile cross-domain connection, generative reframing, and sober joy in reality.",
    issueLens: "Gluttonous option-chasing, anticipatory pain-evasion, and fragmented commitment.",
    schoolBasis: "Ichazo: Sobriety & Holy Work vs. Gluttony/Planning; Naranjo: charlatan rationalization; Almaas: fleeing present limitation into futures."
  },
  {
    core: "8",
    center: "Gut",
    gift: "Sovereignty",
    issue: "Overreach",
    pairLabel: "Sovereignty / Overreach",
    giftLens: "Unflinching agency, protective nerve, and direct embodied contact with truth.",
    issueLens: "Armored excess, punitive force escalation, and denial of vulnerability through control.",
    schoolBasis: "Ichazo: Innocence & Holy Truth vs. Lust/Vengeance; Naranjo: rebellious domination & insensitivity; Luckovich: instinctual intensity over-riding limits."
  },
  {
    core: "9",
    center: "Gut",
    gift: "Receptivity",
    issue: "Inertia",
    pairLabel: "Receptivity / Inertia",
    giftLens: "Non-reactive steadiness, holistic synthesis, and unforced holding of divergent forces.",
    issueLens: "Narcotized avoidance of friction, confluent compliance, and stalled personal agency.",
    schoolBasis: "Ichazo: Right Action & Holy Love vs. Sloth/Indolence; Naranjo: psychological narcotization & confluence; Palmer: merging attention & self-forgetting."
  }
];
var POINT_GIFT_ISSUE = Object.fromEntries(
  POINT_GIFT_ISSUE_LIST.map((item) => [item.core, item])
);
var SCHOOL_DIVERGENCE_NOTE = "Cross-ideator lineages frame these dualities from distinct angles: Gurdjieff and Ichazo locate the fixation in mental distortion and emotional passion against a suppressed Holy Idea and Virtue; Naranjo emphasizes characterological defense mechanisms and neurotic compensation; Riso-Hudson and Palmer map attentional habits, object-relations, and triad coping styles; Almaas and Maitri treat virtue as essential Being obscured by ego-identity; and instinctual theorists (Chestnut, Luckovich) examine how survival drives amplify or counter-express the core pattern.";
var TRIFIX_GLOSSARY = [
  {
    center: "Gut",
    title: "Gut / Body Center",
    points: "1, 8, 9",
    terms: [
      {
        id: "calibration-1",
        term: "Calibration",
        point: "1",
        role: "Virtue",
        definition: "Measuring reality, ethics, or craft against an internal standard so errors are corrected before they compound."
      },
      {
        id: "rigorism-1",
        term: "Rigorism",
        point: "1",
        role: "Fixation",
        definition: "Strict adherence to rules, form, or moral precision at the expense of flexibility or grace."
      },
      {
        id: "sovereignty-8",
        term: "Sovereignty",
        point: "8",
        role: "Virtue",
        definition: "Self-rule, bodily autonomy, and unborrowed authority in the face of pressure."
      },
      {
        id: "overreach-8",
        term: "Overreach",
        point: "8",
        role: "Fixation",
        definition: "Pushing force, control, or territory past natural limits; escalating before checking necessity."
      },
      {
        id: "receptivity-9",
        term: "Receptivity",
        point: "9",
        role: "Virtue",
        definition: "Openness to environment, others' states, and whole-field patterns without immediate resistance."
      },
      {
        id: "inertia-9",
        term: "Inertia",
        point: "9",
        role: "Fixation",
        definition: "Resistance to motion or change; staying parked in comfort, habit, or deferral until forced out."
      }
    ]
  },
  {
    center: "Heart",
    title: "Heart / Image Center",
    points: "2, 3, 4",
    terms: [
      {
        id: "attunement-2",
        term: "Attunement",
        point: "2",
        role: "Virtue",
        definition: "Perceiving another person's needs, mood, or relational bids with high sensitivity."
      },
      {
        id: "indebtedness-2",
        term: "Indebtedness",
        point: "2",
        role: "Fixation",
        definition: "Organizing connection around obligation, unspoken favors, or earned belonging."
      },
      {
        id: "efficacy-3",
        term: "Efficacy",
        point: "3",
        role: "Virtue",
        definition: "Translating goals into visible results, competence, and adaptable execution."
      },
      {
        id: "artifice-3",
        term: "Artifice",
        point: "3",
        role: "Fixation",
        definition: "Curating persona, polish, or presentation to match an audience's metric of success."
      },
      {
        id: "interiority-4",
        term: "Interiority",
        point: "4",
        role: "Virtue",
        definition: "Sustained attention to private depth, longing, and symbolic meaning."
      },
      {
        id: "estrangement-4",
        term: "Estrangement",
        point: "4",
        role: "Fixation",
        definition: "Experiencing oneself or one's life as fundamentally apart, missing, or unmirrored."
      }
    ]
  },
  {
    center: "Head",
    title: "Head / Thinking Center",
    points: "5, 6, 7",
    terms: [
      {
        id: "lucidity-5",
        term: "Lucidity",
        point: "5",
        role: "Virtue",
        definition: "Clear, unsentimental diagnosis and conceptual separation from noise."
      },
      {
        id: "insularity-5",
        term: "Insularity",
        point: "5",
        role: "Fixation",
        definition: "Sealing off energy, attention, and life space to protect finite reserves from intrusion."
      },
      {
        id: "verification-6",
        term: "Verification",
        point: "6",
        role: "Virtue",
        definition: "Stress-testing assumptions, loyalties, and edge cases to locate hidden hazards."
      },
      {
        id: "hyper-vigilance-6",
        term: "Hyper-Vigilance",
        point: "6",
        role: "Fixation",
        definition: "Sustained threat-scanning and mental rehearsal that treats safety as temporary."
      },
      {
        id: "synthesis-7",
        term: "Synthesis",
        point: "7",
        role: "Virtue",
        definition: "Rapidly linking possibilities, frames, and options across domains."
      },
      {
        id: "dispersion-7",
        term: "Dispersion",
        point: "7",
        role: "Fixation",
        definition: "Scattering attention across new openings to outrun constraint, boredom, or friction."
      }
    ]
  }
];
var CENTER_OVERVIEW = [
  {
    id: "Gut",
    title: "Gut Center",
    types: "8 \xB7 9 \xB7 1",
    drive: "Autonomy, action & boundaries",
    description: "Governs how you push against the world, hold personal space, process anger, and decide what feels right or grounded in the body."
  },
  {
    id: "Heart",
    title: "Heart Center",
    types: "2 \xB7 3 \xB7 4",
    drive: "Identity, value & connection",
    description: "Governs how you express worth, read emotional impact, craft or protect self-image, and seek resonance with other people."
  },
  {
    id: "Head",
    title: "Head Center",
    types: "5 \xB7 6 \xB7 7",
    drive: "Security, insight & possibility",
    description: "Governs how you scan for certainty, map systems or risks, manage anxiety, and plan a path forward through the mind."
  }
];
var GUT_FIXES = ["1", "8", "9"];
var GUT_GROUP_META = {
  "1": {
    title: "Gut 1 Triad \xB7 Calibration / Rigorism",
    subtitle: "Principled \xB7 Reformative \xB7 Structured (1xx)",
    coreTension: "Every instinctual impulse passes through an internal tribunal that measures actuality against a demanding standard of correctness and proportion.",
    relationalPosture: "Reliable, exacting, and quietly corrective; grants trust through demonstrated conscience rather than warmth alone, while guarding against resentful obligation.",
    signatureBlindSpot: "Mistaking chronic self-correction for virtue, letting suppressed anger leak sideways as irritation, pedantry, or moral disappointment."
  },
  "8": {
    title: "Gut 8 Triad \xB7 Sovereignty / Overreach",
    subtitle: "Direct \xB7 Protective \xB7 Boundary-Heavy (xx8)",
    coreTension: "Vitality meets the world head-on, asserting territory and unvarnished fact before vulnerability can be exploited or autonomy narrowed.",
    relationalPosture: "Candid, protective, and unsentimental; tests interlocutors for backbone and directness, respecting honest friction far more than diplomatic evasion.",
    signatureBlindSpot: "Treating tenderness or hesitation as tactical exposure, escalating pressure past the point of real necessity to maintain command of the room."
  },
  "9": {
    title: "Gut 9 Triad \xB7 Receptivity / Inertia",
    subtitle: "Receptive \xB7 Steady \xB7 Harmonizing (xx9)",
    coreTension: "Seeking equilibrium with the surrounding field, instinctual force diffuses outward until sharp priorities flatten into comfortable continuity.",
    relationalPosture: "Accommodating, unhurried, and absorbent; lowers collective friction without drawing spotlight, while quietly resisting coercion through stubborn passive delay.",
    signatureBlindSpot: "Erasing personal urgency behind minor routines and ambient peace, allowing unvoiced dissent to harden into silent withdrawal or sudden immovability."
  }
};
var TRITYPE_PROFILES = [
  {
    code: "125",
    title: "Calibrated Counsel / Withheld Rigorism",
    centerTriad: "Gut 1 \xB7 Heart 2 \xB7 Head 5",
    giftIssueFormula: "[Calibration / Rigorism] \u2192 +Indebtedness \u2192 +Insularity",
    giftSummary: "Delivers measured structural guidance by pairing ethical precision (1) with perceptive care (2) and lucid diagnosis (5).",
    issueSummary: "Masks rigid perfectionism behind helpfulness while hoarding personal vulnerability and keeping unmet expectations unspoken.",
    frictionLoop: "Fault-Detection \u2192 Unsolicited Rescue \u2192 Cool Detachment",
    operationalDistinction: "Unlike 126 (which escalates into anxious group vigilance) or 135 (which optimizes detached execution), 125 silently diagnoses moral and relational flaws while rationing its own needs.",
    coreFriction: "Service collides with reserve: point 2 steps toward another person\u2019s deficiency while point 5 shuts the door behind its own, leaving point 1 to audit the transaction in silence.",
    leadOrderNuance: {
      gut: "Leading with 1 (125, 152): institutional rigor sets the frame; caretaking and analysis serve ethical order and corrective stewardship.",
      heart: "Leading with 2 (215, 251): personal attunement leads visibly; structural judgment and cool observation function as discreet instruments of aid.",
      head: "Leading with 5 (512, 521): conceptual distance governs entry; counsel and warmth emerge only after private scrutiny clears the terrain."
    },
    stressIntegration: {
      stress: "Point 1 pulls toward 4\u2019s moody disappointment, 2 hardens into 8\u2019s sharp control, and 5 scatters into 7\u2019s restless distraction, leaving a terse advisor stewing over unheeded counsel.",
      integration: "Point 1 loosens into 7\u2019s sober elasticity, 2 anchors in 4\u2019s unvarnished self-honesty, and 5 steps outward into 8\u2019s direct embodied candor."
    },
    legacyAliases: ["The Mentor", "Mentor", "Principled Advisor", "Quiet Diagnostician"],
    tagline: "Measured structural counsel balanced against quiet perfectionism and emotional withholding.",
    gut: "1",
    heart: "2",
    head: "5",
    summary: "Combines the ethical Calibration of 1, the relational Attunement of 2, and the analytic Lucidity of 5. When clear, this triad diagnoses structural fractures early and offers quiet, non-theatrical guidance; when over-identified, Rigorism and Indebtedness turn caretaking into silent critique backed by Insular withdrawal.",
    strengths: [
      "Thoughtful, structurally grounded advisory judgment",
      "Balances affective attunement with conceptual lucidity",
      "High follow-through on ethical commitments without fanfare"
    ],
    blindSpots: [
      "Withholds personal needs while silently grading or rescuing others",
      "Can sound quietly lecturing when Rigorism leaks through composure",
      "Over-prepares intellectually before risking direct emotional dependence"
    ],
    stressPattern: "Withdraws into cool analysis while stewing over unmet standards and unacknowledged effort.",
    growthFocus: "Let warmth exist without needing to correct or instruct, and express personal needs openly rather than hiding behind competence."
  },
  {
    code: "126",
    title: "Conscientious Care / Vigilant Over-Duty",
    centerTriad: "Gut 1 \xB7 Heart 2 \xB7 Head 6",
    giftIssueFormula: "[Calibration / Rigorism] \u2192 +Indebtedness \u2192 +Hyper-Vigilance",
    giftSummary: "Builds dependable communal stability by uniting principled Calibration (1), attentive care (2), and loyal Verification (6).",
    issueSummary: "Collapses personal boundaries into guilt-driven over-responsibility, reacting critically whenever others seem careless.",
    frictionLoop: "Rule-Keeping \u2192 Indebted Caretaking \u2192 Catastrophic Scanning",
    operationalDistinction: "Unlike 125 (which pulls back into private analysis) or 269 (which softens edges to keep peace), 126 enforces duty and safety through active, tense intervention.",
    coreFriction: "All three compliant/superego centers reinforce one another: obligation (1), indispensability (2), and risk prevention (6) leave no unpoliced corner where error or rest is permitted.",
    leadOrderNuance: {
      gut: "Leading with 1 (126, 162): principle and procedural integrity take command; loyalty and aid protect the standard against negligence.",
      heart: "Leading with 2 (216, 261): relational devotion fronts the triad; rules and caution are deployed to keep cherished bonds intact and secure.",
      head: "Leading with 6 (612, 621): contingency testing anchors posture; conscience and helpfulness stabilize alliances against institutional failure."
    },
    stressIntegration: {
      stress: "Point 1 slips into 4\u2019s bruised resentment, 2 sharpens into 8\u2019s policing insistence, and 6 turns toward 3\u2019s strained over-functioning, driving brittle martyrdom under crisis.",
      integration: "Point 1 opens toward 7\u2019s proportion and ease, 2 grounds in 4\u2019s candid recognition of personal limits, and 6 steadies into 9\u2019s calm trust."
    },
    legacyAliases: ["The Supporter", "Supporter", "Duty Steward", "Civic Custodian"],
    tagline: "Dependable communal stewardship strained by chronic guilt and threat vigilance.",
    gut: "1",
    heart: "2",
    head: "6",
    summary: "Unites three compliant/superego forces: Calibration (1) tracks what is proper, Attunement (2) tracks who needs help, and Verification (6) scans for what could fail. Clear, it anchors families and institutions with rare reliability; fixated, Rigorism, Indebtedness, and Hyper-Vigilance fuse into exhausting self-policing.",
    strengths: [
      "Unwavering practical dependability under real pressure",
      "Attentive simultaneously to fairness, care, and risk exposure",
      "Catches procedural or relational loose ends before crisis hits"
    ],
    blindSpots: [
      "Carries chronic guilt and unsustainable hyper-responsibility",
      "Struggles to delegate when stakes feel personal or urgent",
      "Suppresses anger until it leaks as anxious worry or sharp criticism"
    ],
    stressPattern: "Tightens control over details and outcomes, scanning for hazards while overextending to keep everyone steady.",
    growthFocus: "Release the belief that structural stability depends solely on your vigilance, and allow others to shoulder fair consequences."
  },
  {
    code: "127",
    title: "Generative Uplift / Compulsory Positivity",
    centerTriad: "Gut 1 \xB7 Heart 2 \xB7 Head 7",
    giftIssueFormula: "[Calibration / Rigorism] \u2192 +Indebtedness \u2192 +Dispersion",
    giftSummary: "Translates high standards into accessible growth by combining Calibration (1), warm encouragement (2), and agile Synthesis (7).",
    issueSummary: "Polishes away grief and anger into relentless constructive cheer while over-committing time and pressuring others to improve.",
    frictionLoop: "Ideal-Setting \u2192 Over-Extending \u2192 Friction-Reframing",
    operationalDistinction: "Unlike 126 (which braces against worst-case risks) or 279 (which dissolves tension passively), 127 actively prescribes optimistic improvement to outrun frustration.",
    coreFriction: "Idealism demands elevation (1 and 7) while care demands presence (2); when reality refuses to improve on schedule, bright pedagogy papers over accumulated anger and fatigue.",
    leadOrderNuance: {
      gut: "Leading with 1 (127, 172): moral clarity drives instruction; generosity and inventiveness soften reform so it can actually land.",
      heart: "Leading with 2 (217, 271): encouraging hospitality takes the floor; high aims and rapid reframing energize the people inside its orbit.",
      head: "Leading with 7 (712, 721): conceptual momentum leads; warmth and principle lend civic weight to plans that would otherwise scatter."
    },
    stressIntegration: {
      stress: "Point 1 drops into 4\u2019s exasperated disenchantment, 2 flashes into 8\u2019s directive impatience, and 7 stiffens into 1\u2019s pedantic critique, turning cheer suddenly prescriptive.",
      integration: "Point 1 unbends into 7\u2019s playful acceptance, 2 claims 4\u2019s emotional candor, and 7 deepens into 5\u2019s sober, unhurried observation."
    },
    legacyAliases: ["The Teacher", "Teacher", "Constructive Reformer", "Pedagogical Idealist"],
    tagline: "Constructive ideal-translation that can outrun discomfort through prescriptive optimism.",
    gut: "1",
    heart: "2",
    head: "7",
    summary: "Pairs the ethical Calibration of 1 and the encouraging Attunement of 2 with the agile Synthesis of 7. When clear, it turns abstract principles into energizing, humane progress; when over-identified, Rigorism and Dispersion team up to reframe away genuine anger or fatigue under smiling helpfulness.",
    strengths: [
      "Translates strict ideals into approachable, motivating lessons",
      "Combines genuine relational warmth with resourceful problem-reframing",
      "Generous catalyst for practical and ethical development"
    ],
    blindSpots: [
      "Polishes away grief or anger to stay relentlessly constructive",
      "Over-commits energy across too many causes and obligations",
      "Expects rapid self-improvement from both self and others"
    ],
    stressPattern: "Accelerates into upbeat teaching and fixing while quietly accumulating exhaustion and unspoken resentment.",
    growthFocus: "Slow down enough to stay with unfixed discomfort instead of converting every setback into an instructive silver lining."
  },
  {
    code: "135",
    title: "Exact Mastery / Cold Performance",
    centerTriad: "Gut 1 \xB7 Heart 3 \xB7 Head 5",
    giftIssueFormula: "[Calibration / Rigorism] \u2192 +Artifice \u2192 +Insularity",
    giftSummary: "Produces rigorous, waste-free execution by fusing Calibration (1), outcome Efficacy (3), and deep conceptual Lucidity (5).",
    issueSummary: "Reduces human worth strictly to flawless output, insulating itself behind brisk competence and emotional austerity.",
    frictionLoop: "Error-Purging \u2192 Output-Identity \u2192 Affective Shutoff",
    operationalDistinction: "Unlike 125 (which orientates mastery toward interpersonal counsel) or 358 (which weaponizes strategy for dominance), 135 pursues self-contained technical correctness.",
    coreFriction: "Three competency lenses strip away affective noise until merit replaces personhood: error feels shameful (1), stalling feels worthless (3), and exposure feels depleting (5).",
    leadOrderNuance: {
      gut: "Leading with 1 (135, 153): correctness precedes prestige; efficiency and analysis exist to verify that the structure holds under audit.",
      heart: "Leading with 3 (315, 351): measurable achievement sets pace; rigor and technical mastery insulate reputation from sloppy critique.",
      head: "Leading with 5 (513, 531): investigative precision rules; execution and ethical polish crystallize solitary research into verifiable form."
    },
    stressIntegration: {
      stress: "Point 1 dips into 4\u2019s austere dissatisfaction, 3 drifts into 9\u2019s numb disengagement, and 5 accelerates into 7\u2019s fragmented mental tinkering.",
      integration: "Point 1 relaxes into 7\u2019s buoyant curiosity, 3 opens into 6\u2019s collaborative accountability, and 5 embodies 8\u2019s decisive physical presence."
    },
    legacyAliases: ["The Technical Expert", "Technical Expert", "Systems Precisionist", "Clinical Craftsman"],
    tagline: "Triple-competency precision narrowed into austere, self-sufficient execution.",
    gut: "1",
    heart: "3",
    head: "5",
    summary: "All three Competency lenses converge here: Calibration (1), Efficacy (3), and Lucidity (5). Clear, it strips away guesswork and builds work that endures close scrutiny; fixated, Rigorism, Artifice, and Insularity lock together so identity hinges entirely on error-free performance.",
    strengths: [
      "Exceptional analytical rigor paired with clean execution",
      "Self-directed, composed, and immune to performative fluff",
      "Eliminates redundancy to build durable systems"
    ],
    blindSpots: [
      "Equates intrinsic human worth strictly with technical competence",
      "Emotionally guarded or brisk when pressed for quick warmth",
      "Impatient with ambiguity, slowness, or unsystematic process"
    ],
    stressPattern: "Doubles down on solitary work, severing emotional contact while polishing details past diminishing returns.",
    growthFocus: "Allow curiosity, rest, and unpolished relational contact to exist without tying them to measurable output."
  },
  {
    code: "136",
    title: "Accountable Execution / Tense Micromanagement",
    centerTriad: "Gut 1 \xB7 Heart 3 \xB7 Head 6",
    giftIssueFormula: "[Calibration / Rigorism] \u2192 +Artifice \u2192 +Hyper-Vigilance",
    giftSummary: "Converts standards into durable momentum by aligning Calibration (1), measurable Efficacy (3), and contingency Verification (6).",
    issueSummary: "Suspends rest inside chronic urgency, policing edge cases and self-worth so tightly that delegation feels unsafe.",
    frictionLoop: "Standard-Policing \u2192 Metric-Chasing \u2192 Failure-Bracing",
    operationalDistinction: "Unlike 135 (which retreats into solitary craft) or 137 (which leaps ahead to new models), 136 locks down schedules and compliance in real time.",
    coreFriction: "Two compliant points (1 and 6) constantly audit the performing center (3), creating an unending race to remain both irreproachably right and ahead of disaster.",
    leadOrderNuance: {
      gut: "Leading with 1 (136, 163): integrity governs delivery; ambition and contingency checking reinforce durable institutional standards.",
      heart: "Leading with 3 (316, 361): public result leads; ethical guardrails and risk proofing ensure success survives scrutiny.",
      head: "Leading with 6 (613, 631): preparedness drives tempo; precision and visible performance prove competence to a watchful world."
    },
    stressIntegration: {
      stress: "Point 1 sours toward 4\u2019s sharp frustration, 3 drops into 9\u2019s flat burnout, and 6 doubles down on 3\u2019s frantic optics, multiplying checklists without relief.",
      integration: "Point 1 recovers 7\u2019s proportion, 3 adopts 6\u2019s frank team trust, and 6 settles into 9\u2019s unforced steadiness."
    },
    legacyAliases: ["The Taskmaster", "Taskmaster", "Operational Steward", "Compliance Executor"],
    tagline: "Relentless operational follow-through driven by tension between metrics and risk.",
    gut: "1",
    heart: "3",
    head: "6",
    summary: "Blends 1\u2019s Calibration, 3\u2019s Efficacy, and 6\u2019s Verification into uncompromising operational discipline. When clear, plans survive contact with reality because gaps are spotted early; when over-identified, Rigorism, Artifice, and Hyper-Vigilance generate chronic urgency and distrust of unmonitored work.",
    strengths: [
      "Disciplined timeline execution backed by contingency awareness",
      "Spots operational bottlenecks and edge cases before failure",
      "Fierce loyalty to shared standards and tangible accountability"
    ],
    blindSpots: [
      "Inhabits a baseline state of subtle urgency and jaw-clenched tension",
      "Severely self-critical whenever public results fall short",
      "Over-checks and micromanages out of fear of avoidable collapse"
    ],
    stressPattern: "Tightens control over schedules and people simultaneously, oscillating between self-doubt and brisk perfectionism.",
    growthFocus: "Separate prudent preparation from constant threat-bracing, and let completion stand without immediately raising the bar."
  },
  {
    code: "137",
    title: "Architectural Upgrade / Manic Optimization",
    centerTriad: "Gut 1 \xB7 Heart 3 \xB7 Head 7",
    giftIssueFormula: "[Calibration / Rigorism] \u2192 +Artifice \u2192 +Dispersion",
    giftSummary: "Engineers rapid systemic renewal by linking Calibration (1), catalytic Efficacy (3), and cross-domain Synthesis (7).",
    issueSummary: "Outruns disappointment and emotional friction by launching constant redesigns, sacrificing patience and depth for velocity.",
    frictionLoop: "Critique \u2192 Performative Rebrand \u2192 Novelty-Chasing",
    operationalDistinction: "Unlike 136 (which guards existing structure against failure) or 378 (which pushes raw scale and leverage), 137 relentlessly iterates toward a cleaner, idealized system.",
    coreFriction: "Two frustration points (1 and 7) keep the present perpetually insufficient, while 3 converts every dissatisfaction into a polished overhaul before grief or fatigue can register.",
    leadOrderNuance: {
      gut: "Leading with 1 (137, 173): structural reform directs velocity; polish and invention serve a higher blueprint rather than novelty alone.",
      heart: "Leading with 3 (317, 371): visible wins dictate the arc; rigorous critique and nimble ideation keep output sharp and competitive.",
      head: "Leading with 7 (713, 731): visionary momentum opens doors; executive discipline and standards trim bright concepts into working launches."
    },
    stressIntegration: {
      stress: "Point 1 slides into 4\u2019s clipped disillusionment, 3 numbs toward 9\u2019s disengagement, and 7 snaps into 1\u2019s brittle rigidity over stalled rollout.",
      integration: "Point 1 absorbs 7\u2019s sober joy in the present, 3 roots in 6\u2019s durable reciprocity, and 7 slows into 5\u2019s penetrating depth."
    },
    legacyAliases: ["The Systems Builder", "Systems Builder", "Method Architect", "Iterative Strategist"],
    tagline: "Restless model-upgrading powered by high standards, polish, and future speed.",
    gut: "1",
    heart: "3",
    head: "7",
    summary: "Unites 1\u2019s Calibration, 3\u2019s Efficacy, and 7\u2019s Synthesis. Clear, it sees outdated processes clearly and builds sleek, workable upgrades; over-identified, Rigorism spots defects, Artifice demands visible wins, and Dispersion bolts into new iterations before sitting with ordinary friction.",
    strengths: [
      "Fast, resourceful execution on complex structural improvements",
      "Reimagines bloated workflows with clarity and momentum",
      "Articulate, forward-facing, and energizing under change"
    ],
    blindSpots: [
      "Bypasses interpersonal friction by jumping straight to fixes",
      "Restless and irritable when pinned inside slow maintenance",
      "Pushes collaborators at an unsustainable optimization tempo"
    ],
    stressPattern: "Outruns frustration by launching fresh initiatives while silent irritation builds beneath polished composure.",
    growthFocus: "Anchor momentum in deliberate stillness and listen closely to feedback that slows a rollout down."
  },
  {
    code: "145",
    title: "Incisive Discernment / Ascetic Estrangement",
    centerTriad: "Gut 1 \xB7 Heart 4 \xB7 Head 5",
    giftIssueFormula: "[Calibration / Rigorism] \u2192 +Estrangement \u2192 +Insularity",
    giftSummary: "Cultivates rare conceptual and aesthetic exactitude through Calibration (1), unsparing Interiority (4), and penetrating Lucidity (5).",
    issueSummary: "Severs itself from ordinary life via fierce self-indictment and isolation, refining unattainable ideals behind closed doors.",
    frictionLoop: "Self-Correction \u2192 Deficiency-Fixation \u2192 Hermetic Withdrawal",
    operationalDistinction: "Unlike 135 (which measures precision by external performance) or 459 (which softens withdrawal into atmospheric drift), 145 audits every flaw with uncompromising severity.",
    coreFriction: "Two frustration points (1 and 4) reject crude reality as deficient while two withdrawn points (4 and 5) remove the work from public daylight, starving connection for exactitude.",
    leadOrderNuance: {
      gut: "Leading with 1 (145, 154): exacting conscience holds primacy; emotional depth and solitary inquiry answer an uncompromising moral grammar.",
      heart: "Leading with 4 (415, 451): interior specificity rules; principle and analytic rigor refine raw longing into singular form.",
      head: "Leading with 5 (514, 541): austere observation leads; aesthetic honesty and precision separate enduring truth from fashionable noise."
    },
    stressIntegration: {
      stress: "Point 1 intensifies its own link to 4\u2019s desolate self-scrutiny, 4 bends toward 2\u2019s strained resentment of unrecognition, and 5 bolts into 7\u2019s restless mental over-reach.",
      integration: "Point 1 softens into 7\u2019s openness, 4 anchors in 1\u2019s steady constructive craft, and 5 steps forward into 8\u2019s unadorned earthly presence."
    },
    legacyAliases: ["The Researcher", "Researcher", "Ascetic Critic", "Formalist Inquiry"],
    tagline: "Exacting inquiry into integrity and form, guarded by severe critical isolation.",
    gut: "1",
    heart: "4",
    head: "5",
    summary: "Fuses three uncompromising lenses: Calibration (1), Interiority (4), and Lucidity (5). Clear, it produces work of rare philosophical, formal, and affective rigor untouched by applause-chasing; fixated, Rigorism, Estrangement, and Insularity lock into solitary self-prosecution.",
    strengths: [
      "Original, exacting intellectual and aesthetic discernment",
      "Uncompromising fidelity to internal truth over popularity",
      "Sustained stamina for solitary, complex conceptual terrain"
    ],
    blindSpots: [
      "Retreats sharply when feeling misread or cheaply categorized",
      "Punishingly self-critical of work that falls short of ideal clarity",
      "Detaches from ordinary mundane warmth and imperfect company"
    ],
    stressPattern: "Withdraws into private analysis and austere melancholy, endlessly revising ideals in isolation.",
    growthFocus: "Share unfinished inquiries earlier and let ordinary human contact soften the inner tribunal."
  },
  {
    code: "146",
    title: "Moral Candor / Tormented Scrupulosity",
    centerTriad: "Gut 1 \xB7 Heart 4 \xB7 Head 6",
    giftIssueFormula: "[Calibration / Rigorism] \u2192 +Estrangement \u2192 +Hyper-Vigilance",
    giftSummary: "Tests hypocrisy and unearned certainty with principled Calibration (1), honest Interiority (4), and relentless Verification (6).",
    issueSummary: "Traps itself in punishing internal litigation, oscillating between self-condemnation, felt alienation, and unresolvable doubt.",
    frictionLoop: "Conscience-Audit \u2192 Alienated Hurt \u2192 Suspicious Rumination",
    operationalDistinction: "Unlike 145 (which detaches coolly from human messiness) or 468 (which externalizes conflict directly), 146 turns reactive scrutiny inward on its own motives.",
    coreFriction: "Every perception faces cross-examination from conscience (1), wounded authenticity (4), and skeptical motive-checking (6), leaving little room for unburdened conviction.",
    leadOrderNuance: {
      gut: "Leading with 1 (146, 164): principled order fronts the triad; emotional depth and doubt test whether the standard itself is uncorrupted.",
      heart: "Leading with 4 (416, 461): felt discrepancy leads; moral strictness and skeptical inquiry dissect hollow sentiment and social deceit.",
      head: "Leading with 6 (614, 641): reality-testing governs stance; fierce standards and interior candor refuse comforting group orthodoxy."
    },
    stressIntegration: {
      stress: "Point 1 feeds 4\u2019s agonizing lack, 4 clutches at 2\u2019s unrequited grievance, and 6 rushes toward 3\u2019s defensive armor, intensifying exhausting self-trial.",
      integration: "Point 1 opens into 7\u2019s spacious humor, 4 steadies into 1\u2019s principled discipline, and 6 relaxes into 9\u2019s grounded calm."
    },
    legacyAliases: ["The Philosopher", "Philosopher", "Conscience Auditor", "Dialectical Critic"],
    tagline: "Conscience-driven honesty caught inside looping self-audit and reactive doubt.",
    gut: "1",
    heart: "4",
    head: "6",
    summary: "Three depth-testing lenses converge here: Calibration (1) probes ethical consistency, Interiority (4) checks emotional genuineness, and Verification (6) interrogates hidden motives. Clear, it refuses shallow consensus; fixated, Rigorism, Estrangement, and Hyper-Vigilance create relentless inner trial.",
    strengths: [
      "Deep moral seriousness and relentless intellectual honesty",
      "Detects hypocrisy, evasions, and hollow rhetoric immediately",
      "Refuses easy tribal answers in favor of examined truth"
    ],
    blindSpots: [
      "Loops in anxious rumination, doubt, and harsh self-indictment",
      "Feels permanently caught between pure ideals and flawed reality",
      "Overwhelmed by conflicting ethical standards and uncertainties"
    ],
    stressPattern: "Cycles between suspicious questioning, moral frustration, and bruised yearning for solid ground.",
    growthFocus: "Practice structural mercy toward imperfection and act steadily from good-enough clarity."
  },
  {
    code: "147",
    title: "Idealistic Invention / Disillusioned Flight",
    centerTriad: "Gut 1 \xB7 Heart 4 \xB7 Head 7",
    giftIssueFormula: "[Calibration / Rigorism] \u2192 +Estrangement \u2192 +Dispersion",
    giftSummary: "Generates vivid, original forms by merging Calibration (1), symbolic Interiority (4), and boundary-free Synthesis (7).",
    issueSummary: "Suffers chronic triple frustration: critiquing what is flawed, mourning what feels absent, and bolting toward the next unspoiled prospect.",
    frictionLoop: "Discontent \u2192 Longing for Origin \u2192 Escapist Ideation",
    operationalDistinction: "Unlike 146 (which stays stuck auditing paradox) or 479 (which drifts dreamily without sharp critique), 147 rejects present reality in favor of sharper ideals.",
    coreFriction: "All three frustration centers sit in the same room: nothing existing meets 1\u2019s standard, 4\u2019s resonance, or 7\u2019s horizon, creating chronic impatience with concrete limits.",
    leadOrderNuance: {
      gut: "Leading with 1 (147, 174): exacting form governs; poetic nuance and agile possibility serve deliberate cultural or moral renewal.",
      heart: "Leading with 4 (417, 471): symbolic originality leads; principled discrimination and buoyant invention rescue beauty from banality.",
      head: "Leading with 7 (714, 741): inventive freedom charts direction; moral depth and affective weight anchor speculation against triviality."
    },
    stressIntegration: {
      stress: "Point 1 collapses toward 4\u2019s brooding lack, 4 tangles in 2\u2019s disappointed yearning, and 7 snaps into 1\u2019s intolerant perfectionism, swinging sharply between euphoria and contempt.",
      integration: "Point 1 steadies into 7\u2019s sober delight, 4 channels 1\u2019s quiet craft discipline, and 7 settles into 5\u2019s attentive stillness."
    },
    legacyAliases: ["The Visionary", "Visionary", "Aesthetic Reformer", "Restless Idealist"],
    tagline: "Triple-frustration inventiveness torn between vivid possibility and chronic disappointment.",
    gut: "1",
    heart: "4",
    head: "7",
    summary: "All three Frustration types meet here: Calibration (1) demands higher form, Interiority (4) seeks deeper meaning, and Synthesis (7) craves fuller horizon. Clear, it sparks fierce artistic and cultural renewal; fixated, Rigorism, Estrangement, and Dispersion fuel endless disenchantment with what already exists.",
    strengths: [
      "Imaginative synthesis of formal rigor, depth, and originality",
      "High creative discrimination that rejects stale templates",
      "Energizes spaces with compelling alternative possibilities"
    ],
    blindSpots: [
      "Chronically fixated on the gap between idealized form and reality",
      "Restless inside maintenance routines and unglamorous follow-through",
      "Swings abruptly between high-voltage inspiration and disillusionment"
    ],
    stressPattern: "Chases untouched possibilities to escape disappointment while dismantling what has already been built.",
    growthFocus: "Root creative vision inside daily restraint, letting tangible small craft satisfy rather than deferring wholeness."
  },
  {
    code: "258",
    title: "Protective Leverage / Guarded Indebtedness",
    centerTriad: "Heart 2 \xB7 Head 5 \xB7 Gut 8",
    giftIssueFormula: "[Attunement / Indebtedness] \u2192 +Insularity \u2192 +Overreach",
    giftSummary: "Shields chosen allies cleanly by uniting relational Attunement (2), cool Lucidity (5), and decisive Sovereignty (8).",
    issueSummary: "Maneuvers behind heavy emotional walls, tying people in quiet obligation while refusing to show dependence or need.",
    frictionLoop: "Covert Provision \u2192 Emotional Withholding \u2192 Preemptive Control",
    operationalDistinction: "Unlike 259 (which yields softly while staying helpful) or 358 (which chases impersonal executive leverage), 258 secures loyalty through strategic caretaking and iron boundaries.",
    coreFriction: "All three rejection centers meet here: 2 offers care to remain indispensable, 5 withholds vitality to remain unowned, and 8 dominates terrain to stay unexposed.",
    leadOrderNuance: {
      gut: "Leading with 8 (825, 852): armored sovereignty leads visibly; shrewd analysis and targeted generosity bind chosen allies under one roof.",
      heart: "Leading with 2 (258, 285): relational devotion opens contact; cool observation and firm boundaries ensure affection never becomes naive weakness.",
      head: "Leading with 5 (528, 582): strategic reserve governs; loyalty and protection emerge selectively once motives are tested beyond doubt."
    },
    stressIntegration: {
      stress: "Point 2 hardens directly into 8\u2019s possessive mandate, 5 jumps into 7\u2019s restless maneuvering, and 8 withdraws into 5\u2019s sealed bunker, severing candid intimacy.",
      integration: "Point 2 softens into 4\u2019s honest vulnerability, 5 moves outward into 8\u2019s grounded nerve, and 8 opens into 2\u2019s unguarded generosity."
    },
    legacyAliases: ["The Strategist", "Strategist", "Guarded Patron", "Tactical Protector"],
    tagline: "Tactical relational insight exercised behind heavily guarded self-sufficiency.",
    gut: "8",
    heart: "2",
    head: "5",
    summary: "Combines the Attunement of 2, the analytical Lucidity of 5, and the boundary Sovereignty of 8. When clear, it reads motives cleanly and protects its circle without drama; when over-identified, Indebtedness, Insularity, and Overreach turn care into quiet leverage and impenetrable emotional walls.",
    strengths: [
      "Reads power dynamics, leverage, and unspoken motives rapidly",
      "Decisive, unsentimental protection in high-stakes situations",
      "Steadfast loyalty once genuine trust has been proven"
    ],
    blindSpots: [
      "Treats personal vulnerability as an unacceptable strategic exposure",
      "Maneuvers indirectly instead of stating relational needs plainly",
      "Torn between fierce devotion and armored self-containment"
    ],
    stressPattern: "Pulls emotional walls higher, calculating leverage silently while refusing assistance or revealing hurt.",
    growthFocus: "Allow trusted people to witness unarmored need directly rather than mediating intimacy strictly through protection."
  },
  {
    code: "259",
    title: "Quiet Attentiveness / Self-Erasing Reserve",
    centerTriad: "Heart 2 \xB7 Head 5 \xB7 Gut 9",
    giftIssueFormula: "[Attunement / Indebtedness] \u2192 +Insularity \u2192 +Inertia",
    giftSummary: "Untangles interpersonal and conceptual knots effortlessly through gentle Attunement (2), Lucidity (5), and steady Receptivity (9).",
    issueSummary: "Disappears behind others\u2019 problems, suppressing disagreement and muting personal agency inside agreeable distance.",
    frictionLoop: "Helpful Tracking \u2192 Silent Detachment \u2192 Confluent Yielding",
    operationalDistinction: "Unlike 258 (which asserts protective leverage when crossed) or 269 (which seeks anxious communal consensus), 259 offers insight quietly from the margins.",
    coreFriction: "Relational generosity (2) sits inside two retreating forces (5 and 9), producing quiet service that avoids stating its own demand or claiming center stage.",
    leadOrderNuance: {
      gut: "Leading with 9 (925, 952): calm equanimity frames contact; perceptive listening and quiet counsel ease friction without claiming credit.",
      heart: "Leading with 2 (259, 295): considerate responsiveness leads; detached clarity and gentle pacing keep care non-intrusive.",
      head: "Leading with 5 (529, 592): reflective distance directs attention; warm receptivity softens analysis into approachable patience."
    },
    stressIntegration: {
      stress: "Point 2 tightens into 8\u2019s rare, abrupt pushback, 5 scatters into 7\u2019s diffuse distraction, and 9 slips into 6\u2019s anxious second-guessing.",
      integration: "Point 2 finds 4\u2019s distinct personal voice, 5 activates 8\u2019s direct participation, and 9 claims 3\u2019s purposeful forward momentum."
    },
    legacyAliases: ["The Problem Solver", "Problem Solver", "Quiet Conciliator", "Discreet Observer"],
    tagline: "Unassuming perceptive care that risks erasing personal voice behind quiet accommodation.",
    gut: "9",
    heart: "2",
    head: "5",
    summary: "Joins the relational Attunement of 2, the calm Lucidity of 5, and the unhurried Receptivity of 9. Clear, it listens without ego and spots subtle ways to ease both human and technical tangles; fixated, Indebtedness, Insularity, and Inertia quietly swallow personal urgency.",
    strengths: [
      "Disarming calm that invites candor without pressuring others",
      "Observant listener who connects practical and emotional details",
      "Generous with clear insight without competing for spotlight"
    ],
    blindSpots: [
      "Submerges own desires behind others\u2019 questions and emergencies",
      "Defers stating sharp opinions to avoid interpersonal friction",
      "Quietly disconnects when demands grow intrusive or loud"
    ],
    stressPattern: "Fades into passive observation, storing frustration silently while staying outwardly agreeable.",
    growthFocus: "Assert clear personal preferences early even when they introduce mild, honest friction."
  },
  {
    code: "268",
    title: "Fierce Advocacy / Possessive Alarm",
    centerTriad: "Heart 2 \xB7 Head 6 \xB7 Gut 8",
    giftIssueFormula: "[Attunement / Indebtedness] \u2192 +Hyper-Vigilance \u2192 +Overreach",
    giftSummary: "Confronts real threats to the vulnerable by pairing loyal Attunement (2), hazard Verification (6), and fearless Sovereignty (8).",
    issueSummary: "Fights unrequested battles out of threat-vigilance and prideful attachment, escalating sharply at any hint of disloyalty.",
    frictionLoop: "Bonded Rescue \u2192 Betrayal-Scanning \u2192 Forceful Confrontation",
    operationalDistinction: "Unlike 126 (which enforces rules dutifully) or 269 (which soothes anxiety through harmony), 268 charges directly at perceived danger to defend its circle.",
    coreFriction: "Devotion (2) fused with betrayal radar (6) and forceful retaliation (8) mistakes ambiguous distance for treachery and escalates before verifying intent.",
    leadOrderNuance: {
      gut: "Leading with 8 (826, 862): protective defiance leads; keen alliance tracking and fierce devotion turn authority into a shield for its inner circle.",
      heart: "Leading with 2 (268, 286): warm solidarity opens contact; sharp vigilance and grit deploy whenever bonded people feel cornered.",
      head: "Leading with 6 (628, 682): threat assessment directs action; loyalty and direct nerve confront intimidation head-on rather than retreating."
    },
    stressIntegration: {
      stress: "Point 2 drives directly into 8\u2019s punitive escalation, 6 flips into 3\u2019s hard-edged defensiveness, and 8 retreats to 5\u2019s suspicious isolation.",
      integration: "Point 2 acknowledges 4\u2019s unguarded hurt, 6 rests in 9\u2019s calm discernment, and 8 softens into 2\u2019s willing tenderness."
    },
    legacyAliases: ["The Rescuer", "Rescuer", "Protective Champion", "Fierce Loyalist"],
    tagline: "Courageous crisis advocacy prone to threat escalation and proprietary protection.",
    gut: "8",
    heart: "2",
    head: "6",
    summary: "Unites 2\u2019s Attunement, 6\u2019s Verification, and 8\u2019s Sovereignty. When clear, it moves toward trouble rather than away whenever bonded allies are cornered; when over-identified, Indebtedness, Hyper-Vigilance, and Overreach fuse into protective over-involvement and volatile betrayal sensitivity.",
    strengths: [
      "Steadfast crisis advocate unafraid of direct confrontation",
      "Combines visceral grit with deep emotional devotion",
      "Builds fierce solidarity through visible loyalty under fire"
    ],
    blindSpots: [
      "Claims fights others neither requested nor consented to escalate",
      "Reacts forcefully to ambiguous signals read as betrayal",
      "Depletes personal reserves by standing constant guard"
    ],
    stressPattern: "Turns hyper-vigilant and combative, bracing for desertion while doubling down on unsolicited rescue.",
    growthFocus: "Distinguish actual malice from ordinary uncertainty, and let allies handle their own weight."
  },
  {
    code: "269",
    title: "Steady Cohesion / Appeasing Dependency",
    centerTriad: "Heart 2 \xB7 Head 6 \xB7 Gut 9",
    giftIssueFormula: "[Attunement / Indebtedness] \u2192 +Hyper-Vigilance \u2192 +Inertia",
    giftSummary: "Builds durable group safety by blending relational Attunement (2), steadfast Verification (6), and patient Receptivity (9).",
    issueSummary: "Trades personal conviction for universal comfort, looping in indecision and unspoken resentment while over-adapting to others.",
    frictionLoop: "Care-Seeking \u2192 Approval-Checking \u2192 Boundary-Numbing",
    operationalDistinction: "Unlike 268 (which confronts threats head-on) or 369 (which mirrors competence standards), 269 anchors belonging through reassuring warmth and self-deferral.",
    coreFriction: "Reassurance (2), consensus-checking (6), and conflict avoidance (9) lock together so firmly that saying no feels equivalent to risking exile.",
    leadOrderNuance: {
      gut: "Leading with 9 (926, 962): tranquil inclusion frames the group; warmth and steady reliability hold anxious temperaments together.",
      heart: "Leading with 2 (269, 296): attentive bonding initiates connection; loyal caution and patience maintain enduring domestic or civic ties.",
      head: "Leading with 6 (629, 692): alliance security leads; gracious helpfulness and calm temper diffuse suspicion before rifts widen."
    },
    stressIntegration: {
      stress: "Point 2 flares into 8\u2019s abrupt resentment, 6 tightens into 3\u2019s anxious pleasing, and 9 drops further into 6\u2019s circular doubt.",
      integration: "Point 2 claims 4\u2019s honest boundaries, 6 anchors in 9\u2019s calm steadiness, and 9 steps forward into 3\u2019s decisive personal direction."
    },
    legacyAliases: ["The Good Samaritan", "Good Samaritan", "Civic Anchor", "Steady Loyalist"],
    tagline: "Patient communal reassurance undermined by anxious self-doubt and deferred boundaries.",
    gut: "9",
    heart: "2",
    head: "6",
    summary: "Combines 2\u2019s Attunement, 6\u2019s Verification, and 9\u2019s Receptivity. Clear, it senses who is excluded, steadies anxious rooms, and sustains patient loyalty across hard seasons; fixated, Indebtedness, Hyper-Vigilance, and Inertia collapse self-assertion into fearful appeasement.",
    strengths: [
      "Warm, unpretentious accessibility across divergent temperaments",
      "Cultivates psychological safety and steady communal belonging",
      "Reliable ally who stays present through slow, difficult work"
    ],
    blindSpots: [
      "Over-adapts preferences to keep everyone comfortable and close",
      "Loops in indecision and approval-checking under conflict",
      "Defers honest anger or firm limits until resentment calcifies"
    ],
    stressPattern: "Worries over disappointing anyone while numbing personal judgment and yielding to louder demands.",
    growthFocus: "Trust that durable belonging includes direct refusals and letting others carry temporary discomfort."
  },
  {
    code: "278",
    title: "Exuberant Vitality / Appetitive Excess",
    centerTriad: "Heart 2 \xB7 Head 7 \xB7 Gut 8",
    giftIssueFormula: "[Attunement / Indebtedness] \u2192 +Dispersion \u2192 +Overreach",
    giftSummary: "Catalyzes shared energy and courage by uniting generous Attunement (2), inventive Synthesis (7), and embodied Sovereignty (8).",
    issueSummary: "Overwhelms quieter limits through unchecked appetite and big promises, outrunning grief or constraint with volume and excess.",
    frictionLoop: "Generous Magnetism \u2192 Restraint-Fleeing \u2192 Boundary-Bulldozing",
    operationalDistinction: "Unlike 279 (which softens edges to keep things pleasant) or 378 (which chases ambitious conquest), 278 amplifies relational intensity and immediate life-force.",
    coreFriction: "Two assertive engines (7 and 8) paired with expansive generosity (2) treat every limit as an insult, substituting theatrical abundance for quiet restraint.",
    leadOrderNuance: {
      gut: "Leading with 8 (827, 872): commanding nerve sets scale; infectious humor and bold warmth sweep allies into daring territory.",
      heart: "Leading with 2 (278, 287): exuberant hospitality leads; fearless protection and playful invention turn connection into spectacle.",
      head: "Leading with 7 (728, 782): rapid appetite steers; generous charm and visceral force push ambitious ventures past timid gates."
    },
    stressIntegration: {
      stress: "Point 2 pushes into 8\u2019s blunt dominance, 7 snaps into 1\u2019s brittle criticism when thwarted, and 8 pulls into 5\u2019s sudden cold detachment.",
      integration: "Point 2 anchors in 4\u2019s reflective honesty, 7 quiets into 5\u2019s attentive clarity, and 8 tempers force with 2\u2019s unarmored care."
    },
    legacyAliases: ["The Free Spirit", "Free Spirit", "Magnanimous Challenger", "Vitality Catalyst"],
    tagline: "Generous, high-appetite life force prone to over-extension and limit refusal.",
    gut: "8",
    heart: "2",
    head: "7",
    summary: "Unites 2\u2019s Attunement, 7\u2019s Synthesis, and 8\u2019s Sovereignty. Clear, this triad brings magnetic generosity, courage, and playful momentum that refuses a timid life; over-identified, Indebtedness, Dispersion, and Overreach turn vitality into sensory excess and boundary-pushing.",
    strengths: [
      "Magnetic warmth, humor, and infectious personal courage",
      "Catalyzes group energy toward bold shared experiences",
      "Recovers rapidly from setbacks without nursing bitterness"
    ],
    blindSpots: [
      "Evades grief, weakness, or quiet constraint through volume and excess",
      "Dominates attention and accidentally crowds out quieter voices",
      "Makes expansive commitments faster than stamina allows"
    ],
    stressPattern: "Cranks up intensity, generosity, and movement to outrun vulnerability or loss of autonomy.",
    growthFocus: "Slow down to hear quieter dissent and let deliberate restraint deepen rather than flatten your vitality."
  },
  {
    code: "279",
    title: "Inviting Buoyancy / Conflict-Numbing Sweetness",
    centerTriad: "Heart 2 \xB7 Head 7 \xB7 Gut 9",
    giftIssueFormula: "[Attunement / Indebtedness] \u2192 +Dispersion \u2192 +Inertia",
    giftSummary: "Disarms hostility and welcomes strangers by joining warm Attunement (2), uplifting Synthesis (7), and tranquil Receptivity (9).",
    issueSummary: "Dissolves necessary friction into premature cheer and pleasant distraction, leaving hard truths unaddressed beneath ease.",
    frictionLoop: "Warm Accommodation \u2192 Pain-Reframing \u2192 Passive Drift",
    operationalDistinction: "Unlike 127 (which pushes principled self-improvement) or 278 (which pushes bold excess), 279 keeps everything light, soothing, and low-friction.",
    coreFriction: "All three positive-outlook centers align to ban bleakness: sorrow is sweetened (2), limitation is reframed (7), and confrontation is muted (9), starving problems of sober naming.",
    leadOrderNuance: {
      gut: "Leading with 9 (927, 972): unhurried serenity leads; gentle warmth and bright curiosity keep daily life inviting and low-strain.",
      heart: "Leading with 2 (279, 297): disarming welcome takes center stage; playful wit and steady calm thaw guarded rooms rapidly.",
      head: "Leading with 7 (729, 792): lively imagination initiates contact; generosity and ease make ambitious plans feel effortless."
    },
    stressIntegration: {
      stress: "Point 2 snaps into 8\u2019s unexpected sharpness, 7 narrows into 1\u2019s irritated judgment, and 9 slips into 6\u2019s nervous over-checking once glossing stops working.",
      integration: "Point 2 faces 4\u2019s sober interiority, 7 steadies into 5\u2019s quiet realism, and 9 moves into 3\u2019s deliberate execution."
    },
    legacyAliases: ["The Peacemaker", "Peacemaker", "Gracious Host", "Harmony Weaver"],
    tagline: "Triple-positive hospitality that can gloss over real fracture with pleasant distraction.",
    gut: "9",
    heart: "2",
    head: "7",
    summary: "All three Positive-Outlook lenses gather here: Attunement (2), Synthesis (7), and Receptivity (9). Clear, it lowers defensive tension in any room and restores morale effortlessly; fixated, Indebtedness, Dispersion, and Inertia numb hard disagreements into chronic pleasantness.",
    strengths: [
      "Effortless warmth, hospitality, and disarming lightness",
      "Finds authentic common ground across tense temperaments",
      "Restores group morale without ego-heavy dominance"
    ],
    blindSpots: [
      "Avoids grief, sharp disagreement, and uncomfortable truth",
      "Agrees prematurely to protect easygoing atmosphere",
      "Scatters sustained focus across comforting distractions"
    ],
    stressPattern: "Smooths over structural problems with silver linings and comfort while unspoken pressure accumulates.",
    growthFocus: "Let sharp disagreements and painful realities sit unvarnished without rushing to sweeten the mood."
  },
  {
    code: "358",
    title: "Decisive Command / Ruthless Instrumentality",
    centerTriad: "Heart 3 \xB7 Head 5 \xB7 Gut 8",
    giftIssueFormula: "[Efficacy / Artifice] \u2192 +Insularity \u2192 +Overreach",
    giftSummary: "Cuts through chaos cleanly by combining agile Efficacy (3), unsentimental Lucidity (5), and direct Sovereignty (8).",
    issueSummary: "Treats vulnerability as tactical weakness and people as variables, hardening into cold, intimidating results-obsession.",
    frictionLoop: "Outcome-Fixation \u2192 Affective Detachment \u2192 Force-Imposition",
    operationalDistinction: "Unlike 135 (which obeys internal standards of precision) or 359 (which operates quietly behind the scenes), 358 seizes strategic leverage in high-stakes arenas.",
    coreFriction: "Two rejection centers (5 and 8) armored around a competitive image engine (3) purge sentiment from decision-making until human warmth reads as operational drag.",
    leadOrderNuance: {
      gut: "Leading with 8 (835, 853): unadorned dominance holds command; tactical framing and razor calculation consolidate enduring leverage.",
      heart: "Leading with 3 (358, 385): winning trajectory leads; cool modeling and steel nerves strip away hesitation before rivals react.",
      head: "Leading with 5 (538, 583): sovereign observation steers; disciplined delivery and blunt force protect intellectual independence."
    },
    stressIntegration: {
      stress: "Point 3 stalls toward 9\u2019s cynical numbness, 5 splinters into 7\u2019s agitated plotting, and 8 seals inside 5\u2019s austere fortress, rejecting input from allies.",
      integration: "Point 3 anchors in 6\u2019s trustworthy candor, 5 claims 8\u2019s active stewardship, and 8 relaxes into 2\u2019s unguarded warmth."
    },
    legacyAliases: ["The Solution Master", "Solution Master", "Executive Strategist", "Iron Tactician"],
    tagline: "High-leverage strategic execution shadowed by affective detachment and power hardening.",
    gut: "8",
    heart: "3",
    head: "5",
    summary: "Fuses 3\u2019s Efficacy, 5\u2019s Lucidity, and 8\u2019s Sovereignty. Clear, it diagnoses messy terrain instantly, strips away noise, and executes clean strategic solutions under pressure; fixated, Artifice, Insularity, and Overreach turn capability into clinical instrumentality.",
    strengths: [
      "Razor-sharp strategic focus and resilience under chaos",
      "Operates decisively without needing validation or hand-holding",
      "Translates complex systemic models into decisive wins"
    ],
    blindSpots: [
      "Comes across as cold, intimidating, or dismissive of affect",
      "Treats emotional openness as an exploitable tactical flaw",
      "Over-identifies self-worth with leverage and winning"
    ],
    stressPattern: "Turns clipped, hyper-controlled, and solitary, driving outcomes harder while shutting out human feedback.",
    growthFocus: "Pair decisive leverage with genuine attunement to the slower emotional pace of people around you."
  },
  {
    code: "359",
    title: "Composed Competence / Buffered Detachment",
    centerTriad: "Heart 3 \xB7 Head 5 \xB7 Gut 9",
    giftIssueFormula: "[Efficacy / Artifice] \u2192 +Insularity \u2192 +Inertia",
    giftSummary: "Delivers steady, ego-free craftsmanship through adaptable Efficacy (3), calm Lucidity (5), and unhurried Receptivity (9).",
    issueSummary: "Buffers personal stakes behind polite reserve and private routines, fading into inertia whenever emotional exposure rises.",
    frictionLoop: "Measured Delivery \u2192 Emotional Rationing \u2192 Low-Friction Drift",
    operationalDistinction: "Unlike 358 (which pushes for visible leverage) or 369 (which tracks consensus closely), 359 preserves quiet autonomy and minimal relational friction.",
    coreFriction: "Competent polish (3) covers two retreating forces (5 and 9), allowing smooth outward reliability while genuine ambition and disagreement go quietly unstated.",
    leadOrderNuance: {
      gut: "Leading with 9 (935, 953): steady calm anchors demeanor; practical skill and analytical reserve keep work harmonious and unhurried.",
      heart: "Leading with 3 (359, 395): understated mastery leads; reflective detachment and tact ensure achievement draws zero needless drama.",
      head: "Leading with 5 (539, 593): quiet observation directs; adaptable execution and mild poise translate private study into clean deliverables."
    },
    stressIntegration: {
      stress: "Point 3 slips directly into 9\u2019s passive coasting, 5 disperses into 7\u2019s idle mental detours, and 9 hardens into 6\u2019s hesitant doubt.",
      integration: "Point 3 commits to 6\u2019s forthright accountability, 5 claims 8\u2019s direct assertion, and 9 steps sharply into 3\u2019s deliberate initiative."
    },
    legacyAliases: ["The Thinker", "Thinker", "Quiet Specialist", "Measured Analyst"],
    tagline: "Self-contained steady craftsmanship insulated by polite buffering and quiet inertia.",
    gut: "9",
    heart: "3",
    head: "5",
    summary: "Pairs 3\u2019s Efficacy, 5\u2019s Lucidity, and 9\u2019s Receptivity. Clear, it works smoothly behind the scenes, synthesizing wide material with composed autonomy; fixated, Artifice, Insularity, and Inertia maintain polite competence on the outside while keeping real desire carefully hidden.",
    strengths: [
      "Composed, objective delivery free of ego drama",
      "Synthesizes disparate inputs calmly and methodically",
      "Sustains consistent craftsmanship without constant applause"
    ],
    blindSpots: [
      "Buffers genuine feelings behind measured neutrality",
      "Drifts into passive inertia when external urgency recedes",
      "Slow to reveal personal stake even to trusted partners"
    ],
    stressPattern: "Steps quietly back from relational demand, rationing energy inside low-friction routines.",
    growthFocus: "State your personal stake aloud before detaching, and stay engaged when intimacy asks for warmth."
  },
  {
    code: "368",
    title: "Combative Grit / Defensive Escalation",
    centerTriad: "Heart 3 \xB7 Head 6 \xB7 Gut 8",
    giftIssueFormula: "[Efficacy / Artifice] \u2192 +Hyper-Vigilance \u2192 +Overreach",
    giftSummary: "Mobilizes resilient leadership under fire by uniting determined Efficacy (3), sharp Verification (6), and bold Sovereignty (8).",
    issueSummary: "Runs on permanent battle-readiness, pairing performance anxiety with suspicious escalation long after safety is restored.",
    frictionLoop: "Proof-Seeking \u2192 Motive-Distrust \u2192 Preemptive Pushback",
    operationalDistinction: "Unlike 136 (which enforces procedural checklists) or 468 (which erupts from bruised honesty), 368 turns competitive vigilance into protective mobilization.",
    coreFriction: "Two reactive monitors (6 and 8) keep the performing drive (3) on permanent alarm: success never grants truce because every rival move looks like a looming ambush.",
    leadOrderNuance: {
      gut: "Leading with 8 (836, 863): blunt authority commands terrain; coalition vigilance and hard-won credibility back every confrontation.",
      heart: "Leading with 3 (368, 386): relentless competitive drive fronts the triad; risk radar and iron pushback defend hard-earned ground.",
      head: "Leading with 6 (638, 683): tactical skepticism steers; assertive nerve and visible competence confront threat before it matures."
    },
    stressIntegration: {
      stress: "Point 3 drops toward 9\u2019s exhausted shutdown, 6 doubles into 3\u2019s hard competitive posture, and 8 pulls to 5\u2019s grim, suspicious isolation.",
      integration: "Point 3 trusts 6\u2019s steady fellowship, 6 eases into 9\u2019s unhurried discernment, and 8 loosens into 2\u2019s unarmored protection."
    },
    legacyAliases: ["The Justice Fighter", "Justice Fighter", "Tactical Enforcer", "Hardened Captain"],
    tagline: "Tactical tenacity under pressure locked into chronic suspicion and battle stance.",
    gut: "8",
    heart: "3",
    head: "6",
    summary: "Combines 3\u2019s Efficacy, 6\u2019s Verification, and 8\u2019s Sovereignty. Clear, it refuses intimidation, spots unfair advantage fast, and rallies people through crisis; over-identified, Artifice, Hyper-Vigilance, and Overreach lock the nervous system in perpetual defensive competition.",
    strengths: [
      "Formidable endurance and rapid tactical mobilization under fire",
      "Protective, energizing command when obstacles mount",
      "Calls out double standards and hidden power plays directly"
    ],
    blindSpots: [
      "Operates on chronic adrenaline and constant threat-readiness",
      "Slow to trust others\u2019 motives or unverified competence",
      "Finds ordinary safety suspicious or strangely disorienting"
    ],
    stressPattern: "Escalates urgency and suspicion together, bracing for betrayal while pushing harder.",
    growthFocus: "Practice resting in earned safety without assuming another ambush is waiting around the corner."
  },
  {
    code: "369",
    title: "Adaptive Alignment / Self-Forgetting Conformity",
    centerTriad: "Heart 3 \xB7 Head 6 \xB7 Gut 9",
    giftIssueFormula: "[Efficacy / Artifice] \u2192 +Hyper-Vigilance \u2192 +Inertia",
    giftSummary: "Bridges competing factions smoothly by aligning responsive Efficacy (3), grounded Verification (6), and inclusive Receptivity (9).",
    issueSummary: "Hollows out original desire through triple attachment: mirroring external expectations, checking for reassurance, and stalling personal choice.",
    frictionLoop: "Role-Mirroring \u2192 Consensus-Scanning \u2192 Agency-Stall",
    operationalDistinction: "Unlike 269 (which bonds through personal caretaking) or 379 (which charms away heaviness), 369 calibrates itself strictly to shared environmental cues.",
    coreFriction: "All three attachment centers orbit the external field: image tracks applause (3), certainty tracks consensus (6), and stability tracks harmony (9), crowding out independent impulse.",
    leadOrderNuance: {
      gut: "Leading with 9 (936, 963): steady moderation holds the room; responsive skill and practical fairness unify divergent camps.",
      heart: "Leading with 3 (369, 396): agile presentation drives forward; group checking and ease tailor ambition to fit the moment.",
      head: "Leading with 6 (639, 693): grounded fidelity leads; adaptable polish and patience turn cautious consensus into dependable teamwork."
    },
    stressIntegration: {
      stress: "Point 3 stalls straight into 9\u2019s blank deference, 6 tightens into 3\u2019s frantic optics, and 9 cycles inside 6\u2019s hesitant worry, chasing external sign-off.",
      integration: "Point 3 claims 6\u2019s unpretentious honesty, 6 exhales into 9\u2019s calm nerve, and 9 awakens 3\u2019s clear personal intent."
    },
    legacyAliases: ["The Mediator", "Mediator", "Contextual Bridge", "Consensus Steward"],
    tagline: "Triple-attachment contextual fluency that risks erasing personal conviction in consensus.",
    gut: "9",
    heart: "3",
    head: "6",
    summary: "All three Attachment/Center points converge here: Efficacy (3), Verification (6), and Receptivity (9). Clear, it reads multiple perspectives fluidly and turns divergent teams into working alignment; fixated, Artifice, Hyper-Vigilance, and Inertia subordinate authentic intent to external approval.",
    strengths: [
      "Reads social context rapidly and translates across camps",
      "Steady, practical bridge between divergent agendas and execution",
      "Adaptable composure across changing expectations"
    ],
    blindSpots: [
      "Loses track of distinct personal desire inside external roles",
      "Over-consults outside signals before trusting own judgment",
      "Smooths team friction while stalling personally on core choices"
    ],
    stressPattern: "Scans external cues anxiously for reassurance while growing quietly indecisive or numb.",
    growthFocus: "Step away from environmental mirrors regularly and declare what you want before consulting consensus."
  },
  {
    code: "378",
    title: "Catalytic Scale / Predatory Velocity",
    centerTriad: "Heart 3 \xB7 Head 7 \xB7 Gut 8",
    giftIssueFormula: "[Efficacy / Artifice] \u2192 +Dispersion \u2192 +Overreach",
    giftSummary: "Turns audacious bets into tangible force through catalytic Efficacy (3), boundless Synthesis (7), and unblinking Sovereignty (8).",
    issueSummary: "Burns through stillness, nuance, and relational limits, equating existence strictly with expansion, speed, and dominance.",
    frictionLoop: "Image-Expansion \u2192 Limit-Refusal \u2192 Appetitive Conquest",
    operationalDistinction: "Unlike 137 (which optimizes systems cleanly) or 379 (which keeps ambition socially effortless), 378 drives triple-assertive momentum without braking.",
    coreFriction: "All three assertive centers press outward simultaneously: prestige (3), appetite (7), and dominion (8) read slowness, grief, or caution as signs of surrender.",
    leadOrderNuance: {
      gut: "Leading with 8 (837, 873): visceral authority breaks resistance; rapid ideation and polished execution scale power dramatically.",
      heart: "Leading with 3 (378, 387): trophy velocity leads; expansive opportunity and unblinking nerve outpace cautious competitors.",
      head: "Leading with 7 (738, 783): entrepreneurial appetite initiates; decisive drive and force convert bright bets into lived empires."
    },
    stressIntegration: {
      stress: "Point 3 crashes into 9\u2019s sudden void, 7 turns sharp into 1\u2019s controlling critique, and 8 barricades inside 5\u2019s austere silence when momentum breaks.",
      integration: "Point 3 grounds in 6\u2019s sober accountability, 7 deepens into 5\u2019s focused stillness, and 8 tempers force with 2\u2019s willing regard."
    },
    legacyAliases: ["The Mover & Shaker", "Mover & Shaker", "Mover and Shaker", "Expansionist"],
    tagline: "Triple-assertive drive that converts big ambition into force at the expense of restraint.",
    gut: "8",
    heart: "3",
    head: "7",
    summary: "All three Assertive points unite here: Efficacy (3), Synthesis (7), and Sovereignty (8). Clear, it refuses defeatism and turns ambitious possibility into durable reality; over-identified, Artifice, Dispersion, and Overreach fuse into compulsive scaling and contempt for limitation.",
    strengths: [
      "Unmatched forward initiative and decisive risk appetite",
      "Turns constraints into leverage and expansion rapidly",
      "Persuasive, bold, and resilient amid uncertainty"
    ],
    blindSpots: [
      "Dismissive of slow reflection, vulnerability, or routine maintenance",
      "Measures value predominantly through scale, impact, and speed",
      "Overruns physical limits and relational trust in pursuit of wins"
    ],
    stressPattern: "Accelerates recklessly into the next big bet rather than confronting failure, grief, or stillness.",
    growthFocus: "Judge achievements by depth, fidelity, and sustainability rather than sheer velocity and reach."
  },
  {
    code: "379",
    title: "Buoyant Persuasion / Glossy Avoidance",
    centerTriad: "Heart 3 \xB7 Head 7 \xB7 Gut 9",
    giftIssueFormula: "[Efficacy / Artifice] \u2192 +Dispersion \u2192 +Inertia",
    giftSummary: "Makes ambitious ventures approachable by fusing polished Efficacy (3), imaginative Synthesis (7), and disarming Receptivity (9).",
    issueSummary: "Skates across surface momentum with polished optimism, dodging hard commitments, firm refusals, and necessary depth.",
    frictionLoop: "Image-Polishing \u2192 Option-Hopping \u2192 Tension-Dissolving",
    operationalDistinction: "Unlike 279 (which prioritizes warm belonging) or 378 (which pushes confrontational scale), 379 packages big possibilities into frictionless charm.",
    coreFriction: "Two assertive promoters (3 and 7) ride atop conflict-smoothing ease (9), sustaining effortless surface motion while evading sharp choices or unpleasant truths.",
    leadOrderNuance: {
      gut: "Leading with 9 (937, 973): breezy equanimity leads; nimble charm and quiet polish open doors without aggressive push.",
      heart: "Leading with 3 (379, 397): smooth ambition holds focus; inventive spin and easygoing warmth keep momentum broadly appealing.",
      head: "Leading with 7 (739, 793): buoyant possibility guides; executive polish and disarming ease attract allies to ambitious sketches."
    },
    stressIntegration: {
      stress: "Point 3 diffuses into 9\u2019s blank procrastination, 7 clips into 1\u2019s brittle impatience, and 9 slips toward 6\u2019s nervous ambiguity when applause thins.",
      integration: "Point 3 commits to 6\u2019s transparent rigor, 7 anchors in 5\u2019s attentive concentration, and 9 steps decisively into 3\u2019s focused execution."
    },
    legacyAliases: ["The Ambassador", "Ambassador", "Silver Envoy", "Suave Catalyst"],
    tagline: "Smooth persuasive adaptability tempted to trade substance for frictionless surface flow.",
    gut: "9",
    heart: "3",
    head: "7",
    summary: "Pairs 3\u2019s Efficacy, 7\u2019s Synthesis, and 9\u2019s Receptivity. Clear, it moves effortlessly across circles, translating bold concepts into inviting common ventures; fixated, Artifice, Dispersion, and Inertia substitute upbeat polish and optionality for difficult commitment.",
    strengths: [
      "Persuasive, nimble communicator across diverse audiences",
      "Makes daunting or complex ventures feel accessible and inviting",
      "Recovers equilibrium gracefully after awkward friction"
    ],
    blindSpots: [
      "Skims the surface whenever deeper interpersonal tension appears",
      "Avoids stating crisp limits, hard refusals, or unpopular truths",
      "Substitutes pleasant momentum for slower foundational craft"
    ],
    stressPattern: "Keeps charm and possibilities rotating continuously to evade stagnation, critique, or heavy emotion.",
    growthFocus: "Commit to fewer priorities and remain present through discomfort until real depth matures."
  },
  {
    code: "458",
    title: "Unsparing Depth / Fortress Cynicism",
    centerTriad: "Heart 4 \xB7 Head 5 \xB7 Gut 8",
    giftIssueFormula: "[Interiority / Estrangement] \u2192 +Insularity \u2192 +Overreach",
    giftSummary: "Penetrates taboo and power dynamics directly by joining fearless Interiority (4), incisive Lucidity (5), and fierce Sovereignty (8).",
    issueSummary: "Condemns ordinary warmth as shallow, entrenching behind biting cynicism, isolation, and severe emotional armoring.",
    frictionLoop: "Alienated Gaze \u2192 Cold Analysis \u2192 Punitive Cutoff",
    operationalDistinction: "Unlike 459 (which drifts into quiet reverie) or 468 (which stays vocally engaged in conflict), 458 strips illusions bare from an armored fortress.",
    coreFriction: "Wounded interior depth (4) unites with two rejection barriers (5 and 8), converting felt alienation into austere intellectual contempt and abrupt finality.",
    leadOrderNuance: {
      gut: "Leading with 8 (845, 854): stark defiance leads; penetrating analysis and unapologetic interior truth dismantle false authority.",
      heart: "Leading with 4 (458, 485): unsparing individuality commands; razor distance and protective steel shield vulnerable depth from dilution.",
      head: "Leading with 5 (548, 584): detached dissection leads; psychological candor and fierce boundaries guard an uncompromising mind."
    },
    stressIntegration: {
      stress: "Point 4 twists into 2\u2019s resentful deprivation, 5 darts into 7\u2019s caustic distraction, and 8 locks directly into 5\u2019s sealed, unreachable citadel.",
      integration: "Point 4 disciplines depth through 1\u2019s steady craft, 5 engages reality via 8\u2019s direct vigor, and 8 opens into 2\u2019s unarmored care."
    },
    legacyAliases: ["The Scholar", "Scholar", "Iconoclastic Analyst", "Dark Realist"],
    tagline: "Unvarnished psychological penetration locked inside fierce isolation and contempt.",
    gut: "8",
    heart: "4",
    head: "5",
    summary: "Combines 4\u2019s Interiority, 5\u2019s Lucidity, and 8\u2019s Sovereignty. Clear, it refuses polite illusions and cuts straight to bedrock motive, psyche, and truth; over-identified, Estrangement, Insularity, and Overreach forge a cynical citadel that dismisses ordinary human warmth.",
    strengths: [
      "Fearless candor on taboo, psychological, and power dynamics",
      "Independent judgment wholly immune to consensus flattery",
      "Produces incisive, uncompromising original work"
    ],
    blindSpots: [
      "Projects stark aloofness or intimidation to ward off intrusion",
      "Quickly writes off ordinary life as timid, banal, or fake",
      "Severs ties abruptly when feeling exposed or misread"
    ],
    stressPattern: "Retreats into biting cynicism and solitude, nursing unspoken hurt behind a hard analytical edge.",
    growthFocus: "Allow ordinary lightness and unarmored tenderness to sit beside depth without fearing dilution."
  },
  {
    code: "459",
    title: "Atmospheric Depth / Dissociative Drift",
    centerTriad: "Heart 4 \xB7 Head 5 \xB7 Gut 9",
    giftIssueFormula: "[Interiority / Estrangement] \u2192 +Insularity \u2192 +Inertia",
    giftSummary: "Perceives subtle psychic and aesthetic undercurrents by merging poetic Interiority (4), observant Lucidity (5), and tranquil Receptivity (9).",
    issueSummary: "Vanishes out of practical reach through triple withdrawal: nursing unspoken hurt inside private reverie while action stalls.",
    frictionLoop: "Melancholic Retreat \u2192 Private Speculation \u2192 Action-Paralysis",
    operationalDistinction: "Unlike 145 (which holds itself to exacting rigor) or 458 (which pushes back with hard intensity), 459 recedes quietly into inner atmosphere.",
    coreFriction: "All three withdrawn centers recede in unison: feeling turns inward (4), thought conserves energy (5), and will diffuses (9), severing contact with urgent external claims.",
    leadOrderNuance: {
      gut: "Leading with 9 (945, 954): quiet spaciousness leads; aesthetic nuance and reflective solitude settle softly beneath visible surfaces.",
      heart: "Leading with 4 (459, 495): melancholic particularity governs; calm observation and low-friction distance guard delicate perception.",
      head: "Leading with 5 (549, 594): withdrawn clarity leads; poetic feeling and unhurried poise trace subtle patterns others miss."
    },
    stressIntegration: {
      stress: "Point 4 slides into 2\u2019s silent unexpressed longing, 5 flutters into 7\u2019s scattered escapism, and 9 freezes inside 6\u2019s hesitant apprehension.",
      integration: "Point 4 grounds in 1\u2019s disciplined shaping, 5 enters the room through 8\u2019s embodied action, and 9 commits to 3\u2019s concrete execution."
    },
    legacyAliases: ["The Contemplative", "Contemplative", "Hermetic Poet", "Quiet Mystic"],
    tagline: "Triple-withdrawn interiority attuned to subtlety yet prone to ungrounded retreat.",
    gut: "9",
    heart: "4",
    head: "5",
    summary: "All three Withdrawn points gather here: Interiority (4), Lucidity (5), and Receptivity (9). Clear, it perceives nuance, subtext, and atmospheric truth others overlook; fixated, Estrangement, Insularity, and Inertia pull agency deep inward until practical engagement stalls.",
    strengths: [
      "Profound imaginative sensitivity to subtext, tone, and symbolism",
      "Non-intrusive, deeply reflective observational presence",
      "Finds quiet coherence in overlooked psychological terrain"
    ],
    blindSpots: [
      "Drifts far away from mundane urgency and concrete follow-through",
      "Retreats silently inward instead of voicing needs or limits",
      "Easily overwhelmed by loud, fast, adversarial environments"
    ],
    stressPattern: "Disappears into daydreaming, isolation, and quiet melancholy while practical commitments stall.",
    growthFocus: "Give private imagination gentle physical form and maintain steady contact with grounded allies."
  },
  {
    code: "468",
    title: "Unfiltered Candor / Combustive Reactivity",
    centerTriad: "Heart 4 \xB7 Head 6 \xB7 Gut 8",
    giftIssueFormula: "[Interiority / Estrangement] \u2192 +Hyper-Vigilance \u2192 +Overreach",
    giftSummary: "Exposes unspoken falseness immediately by combining raw Interiority (4), sharp Verification (6), and defiant Sovereignty (8).",
    issueSummary: "Burns energy in triple reactivity: feeling wounded, testing loyalty with suspicion, and detonating conflict to clear the air.",
    frictionLoop: "Hurt-Sensitivity \u2192 Betrayal-Testing \u2192 Explosive Pushback",
    operationalDistinction: "Unlike 146 (which litigates conscience inwardly) or 469 (which hesitates to confront), 468 drags hidden tension straight into open confrontation.",
    coreFriction: "All three reactive centers amplify one another without a shock absorber: bruised feeling (4) sparks betrayal scanning (6) and detonates into forceful retaliation (8).",
    leadOrderNuance: {
      gut: "Leading with 8 (846, 864): confrontational nerve fronts the triad; raw honesty and watchful loyalty strike hard at deceit.",
      heart: "Leading with 4 (468, 486): fierce emotional candor commands; sharp suspicion and defiant force refuse polite evasion.",
      head: "Leading with 6 (648, 684): counter-phobic scrutiny leads; intense integrity and bold pushback unmask covert manipulation."
    },
    stressIntegration: {
      stress: "Point 4 grabs toward 2\u2019s volatile grievance, 6 stiffens into 3\u2019s combative defense, and 8 pulls back to 5\u2019s grim standoff, scorching ties in haste.",
      integration: "Point 4 stabilizes in 1\u2019s sober proportionality, 6 relaxes into 9\u2019s balanced judgment, and 8 opens into 2\u2019s unguarded warmth."
    },
    legacyAliases: ["The Truth Teller", "Truth Teller", "Raw Realist", "Unvarnished Rebel"],
    tagline: "Triple-reactive truth confrontation prone to volatility and betrayal escalation.",
    gut: "8",
    heart: "4",
    head: "6",
    summary: "All three Reactive points converge here: Interiority (4), Verification (6), and Sovereignty (8). Clear, it refuses falseness and confronts hard truths without cowardice; fixated, Estrangement, Hyper-Vigilance, and Overreach ignite intense testing and explosive standoffs.",
    strengths: [
      "Extraordinary courage to name the unspoken elephant in the room",
      "Passionate, fiercely loyal, and allergic to manipulation",
      "Detects hypocrisy and covert coercion instantaneously"
    ],
    blindSpots: [
      "Volatile and cutting when trust or honor feels compromised",
      "Provokes sharp conflict quickly just to test loyalty and clear air",
      "Burns out nervous reserves in relentless emotional intensity"
    ],
    stressPattern: "Erupts against perceived deceit or betrayal, spending immense force in high-heat confrontations.",
    growthFocus: "Pause between felt sting and retaliatory strike; steady clarity holds just as much truth as fire."
  },
  {
    code: "469",
    title: "Tender Inquiry / Hesitant Self-Doubt",
    centerTriad: "Heart 4 \xB7 Head 6 \xB7 Gut 9",
    giftIssueFormula: "[Interiority / Estrangement] \u2192 +Hyper-Vigilance \u2192 +Inertia",
    giftSummary: "Searches patiently for authentic roots by balancing honest Interiority (4), careful Verification (6), and gentle Receptivity (9).",
    issueSummary: "Freezes between wounded sensitivity, anxious self-questioning, and reluctance to push back, waiting endlessly for full certainty.",
    frictionLoop: "Longing \u2192 Doubt-Looping \u2192 Confluent Deferral",
    operationalDistinction: "Unlike 468 (which forces confrontation) or 369 (which adapts smoothly to external roles), 469 feels deeply out of place yet hesitates to assert its own stand.",
    coreFriction: "Felt difference (4) asks for distinct self-expression while doubting vigilance (6) and harmony-keeping (9) repeatedly postpone visible commitment.",
    leadOrderNuance: {
      gut: "Leading with 9 (946, 964): gentle endurance sets tone; quiet sensitivity and thoughtful caution probe deeper belonging without force.",
      heart: "Leading with 4 (469, 496): earnest self-examination leads; questioning care and patience hold paradox without flattening nuance.",
      head: "Leading with 6 (649, 694): conscientious inquiry anchors; affective depth and quiet steadiness test truth against group pressure."
    },
    stressIntegration: {
      stress: "Point 4 bends into 2\u2019s anxious need for reassurance, 6 clutches 3\u2019s strained adaptation, and 9 cycles inside 6\u2019s own looping uncertainty.",
      integration: "Point 4 gains 1\u2019s clean discernment, 6 grounds in 9\u2019s quiet resilience, and 9 steps forward into 3\u2019s decisive self-authorship."
    },
    legacyAliases: ["The Seeker", "Seeker", "Earnest Questioner", "Quiet Pilgrim"],
    tagline: "Empathetic truth-questioning caught between sensitive longing and hesitant paralysis.",
    gut: "9",
    heart: "4",
    head: "6",
    summary: "Blends 4\u2019s Interiority, 6\u2019s Verification, and 9\u2019s Receptivity. Clear, it holds complexity tenderly and refuses shallow belonging in search of genuine roots; fixated, Estrangement, Hyper-Vigilance, and Inertia trap agency inside anxious self-doubt and quiet hurt.",
    strengths: [
      "Nuanced emotional intelligence paired with patient listening",
      "Respects ambiguity without forcing reductive answers",
      "Persistent fidelity to authentic, unforced connection"
    ],
    blindSpots: [
      "Wavers endlessly between intense longing and paralyzing doubt",
      "Hypersensitive to shifts in tone, rejection, or belonging",
      "Gets stalled in inward reflection rather than taking a visible stand"
    ],
    stressPattern: "Loops in quiet uncertainty and bruised longing while hesitating to push back or choose.",
    growthFocus: "Build self-trust through small, decisive commitments instead of waiting for anxiety to vanish first."
  },
  {
    code: "478",
    title: "Subversive Expression / Unbridled Defiance",
    centerTriad: "Heart 4 \xB7 Head 7 \xB7 Gut 8",
    giftIssueFormula: "[Interiority / Estrangement] \u2192 +Dispersion \u2192 +Overreach",
    giftSummary: "Ignites original cultural momentum by uniting singular Interiority (4), boundary-breaking Synthesis (7), and bold Sovereignty (8).",
    issueSummary: "Confuses structure with captivity, riding volatile highs, scattering focus, and torching commitments when bored or constrained.",
    frictionLoop: "Singular-Insistence \u2192 Limit-Evasion \u2192 Bridge-Burning",
    operationalDistinction: "Unlike 147 (which measures reality against moralized ideals) or 479 (which floats around harsh edges), 478 breaks constraints forcefully through raw creative drive.",
    coreFriction: "Two frustration centers (4 and 7) armed by assertive defiance (8) experience steady routine as existential suffocation and discard workable forms too soon.",
    leadOrderNuance: {
      gut: "Leading with 8 (847, 874): untamed agency directs; vivid originality and wild invention break rigid consensus wide open.",
      heart: "Leading with 4 (478, 487): fierce expressive singularity leads; playful hunger and confrontational nerve reject tame imitation.",
      head: "Leading with 7 (748, 784): restless experimentation sets pace; intense individuality and force smash through cautious limits."
    },
    stressIntegration: {
      stress: "Point 4 swings into 2\u2019s demanding hurt, 7 snaps into 1\u2019s scorching frustration, and 8 retreats into 5\u2019s abrupt severed silence.",
      integration: "Point 4 steadies in 1\u2019s disciplined craft, 7 deepens into 5\u2019s patient inquiry, and 8 softens into 2\u2019s grounded generosity."
    },
    legacyAliases: ["The Messenger", "Messenger", "Iconoclastic Creator", "Unbound Voice"],
    tagline: "Defiant creative charge tempted to mistake grounded limits for cages.",
    gut: "8",
    heart: "4",
    head: "7",
    summary: "Unites 4\u2019s Interiority, 7\u2019s Synthesis, and 8\u2019s Sovereignty. Clear, it turns raw personal truth into electric creative and cultural force; fixated, Estrangement, Dispersion, and Overreach rebel reflexively against routine, swinging between wild hunger and scorched-earth exits.",
    strengths: [
      "Electrifying creative originality and expressive force",
      "Unapologetic defender of authentic voice and freedom",
      "Transforms intense personal emotion into vivid momentum"
    ],
    blindSpots: [
      "Allergic to steady structure, constraint, and patient craft",
      "Rides volatile cycles of creative euphoria and restless boredom",
      "Burns bridges impulsively whenever feeling boxed in or tamed"
    ],
    stressPattern: "Shatters commitments abruptly at the first scent of boredom or confinement before checking the cost.",
    growthFocus: "Treat steady discipline as the frame that amplifies your voice rather than an enemy to overthrow."
  },
  {
    code: "479",
    title: "Poetic Wonder / Unanchored Evasion",
    centerTriad: "Heart 4 \xB7 Head 7 \xB7 Gut 9",
    giftIssueFormula: "[Interiority / Estrangement] \u2192 +Dispersion \u2192 +Inertia",
    giftSummary: "Discovers living beauty in overlooked corners by weaving tender Interiority (4), playful Synthesis (7), and soft Receptivity (9).",
    issueSummary: "Evades dry routine, boundaries, and abrasion by drifting between bright daydreams and bittersweet absorption in others\u2019 moods.",
    frictionLoop: "Bittersweet Longing \u2192 Fantasy-Flight \u2192 Grounding-Avoidance",
    operationalDistinction: "Unlike 459 (which withdraws into quiet stillness) or 478 (which breaks frames defiantly), 479 floats past conflict into gentle imaginative escape.",
    coreFriction: "Poetic yearning (4), bright escapism (7), and conflict-blurring ease (9) conspire to evade dry necessity until vivid concepts dissolve without material anchor.",
    leadOrderNuance: {
      gut: "Leading with 9 (947, 974): receptive calm leads; whimsical curiosity and emotional subtlety color ordinary life without strain.",
      heart: "Leading with 4 (479, 497): lyrical sensibility commands; playful reframing and soft boundaries keep beauty vivid yet fragile.",
      head: "Leading with 7 (749, 794): imaginative mobility sets pace; poetic depth and warm ease turn curiosity into expansive reverie."
    },
    stressIntegration: {
      stress: "Point 4 bends into 2\u2019s soft disillusionment, 7 sharpens into 1\u2019s irritated disappointment, and 9 slips toward 6\u2019s hesitant uncertainty.",
      integration: "Point 4 structures insight through 1\u2019s patient craft, 7 grounds in 5\u2019s attentive observation, and 9 activates 3\u2019s concrete follow-through."
    },
    legacyAliases: ["The Gentle Spirit", "Gentle Spirit", "Lyrical Dreamer", "Poetic Observer"],
    tagline: "Lyrical openness to wonder prone to floating away from dry limits and friction.",
    gut: "9",
    heart: "4",
    head: "7",
    summary: "Combines 4\u2019s Interiority, 7\u2019s Synthesis, and 9\u2019s Receptivity. Clear, it brings uncommon empathy, whimsy, and living beauty to overlooked corners of experience; fixated, Estrangement, Dispersion, and Inertia escape harsh limits through bittersweet daydreaming and diffusion.",
    strengths: [
      "Inventive, lyrical imagination paired with non-judgmental warmth",
      "Notices subtle beauty and possibility amid ordinary details",
      "Welcomes oddity and difference without harsh defensiveness"
    ],
    blindSpots: [
      "Evades sharp conflict, hard deadlines, and unglamorous routine",
      "Drifts pleasantly among possibilities without anchoring completion",
      "Absorbs surrounding moods before protecting personal boundaries"
    ],
    stressPattern: "Floats off into comforting fantasy and soft evasion whenever reality turns abrasive or rigid.",
    growthFocus: "Pair bright imagination with simple daily structure so cherished visions take lasting external shape."
  }
];
var PROFILE_BY_CODE = new Map(
  TRITYPE_PROFILES.map((profile) => [profile.code, profile])
);

// src/lib/trifixContentStore.ts
var DEFAULT_GUT_TRIADS_RATIONALE = {
  title: "Why Gut Triads",
  paragraphs: [
    "The Gut center (points 8, 9, and 1) governs autonomy, personal boundaries, anger, and how energy enters action. It sets the baseline somatic stance before Heart (2, 3, 4) or Head (5, 6, 7) shape image, feeling, or analysis.",
    "Grouping the 27 trifix stems into three Gut triads (Gut 1, Gut 8, and Gut 9) makes scanning faster and keeps stems that share the same instinctual friction response side by side.",
    "Secondary note: Heart-led or Head-led groupings remain useful comparative lenses for tracking emotional posture or cognitive defense, without altering the underlying 27-stem data model."
  ]
};
var DEFAULT_TRIFIX_HEADER_META = {
  embeddedKicker: "27 Trifix Stems & Gut Triads",
  kicker: "Section II \xB7 27 Trifix Stems",
  title: "The 27 Trifix",
  embeddedDescription: "One point from each center (Gut, Heart, and Head), organized across three Gut triads with Virtue and Fixation terminology, lead-order nuances, and stress vs. integration notes.",
  description: "One point from each center (Gut, Heart, and Head), encoded by functional virtue and structural fixation across 27 stems and 162 lead-order vectors.",
  referenceTableTitle: "Point 1 to 9 Virtue / Fixation Reference Table & Center Mechanics",
  referenceTableSubtitle: "3 centers \xD7 3 points = 27 stems \xB7 ordered lead vectors & cross-ideator notes",
  glossarySectionTitle: "Glossary \xB7 Virtues & Fixations (18 Terms)",
  glossarySectionSubtitle: "Core definitions grouped by Gut, Heart, and Head centers"
};
function cloneHeaderMeta() {
  return { ...DEFAULT_TRIFIX_HEADER_META };
}
function cloneGutTriadsRationale() {
  return {
    title: DEFAULT_GUT_TRIADS_RATIONALE.title,
    paragraphs: [...DEFAULT_GUT_TRIADS_RATIONALE.paragraphs]
  };
}
function cloneCenterOverview() {
  return CENTER_OVERVIEW.map((c) => ({ ...c }));
}
function clonePointReference() {
  return POINT_GIFT_ISSUE_LIST.map((item) => ({ ...item }));
}
function cloneGlossary(groups) {
  return groups.map((group) => ({
    ...group,
    terms: group.terms.map((t) => ({ ...t }))
  }));
}
function cloneGutMeta() {
  return {
    "1": { ...GUT_GROUP_META["1"] },
    "8": { ...GUT_GROUP_META["8"] },
    "9": { ...GUT_GROUP_META["9"] }
  };
}
function cloneProfiles() {
  return TRITYPE_PROFILES.map((p) => ({
    ...p,
    leadOrderNuance: { ...p.leadOrderNuance },
    stressIntegration: { ...p.stressIntegration },
    legacyAliases: [...p.legacyAliases],
    strengths: [...p.strengths],
    blindSpots: [...p.blindSpots]
  }));
}
function getDefaultTrifixContent() {
  return {
    headerMeta: cloneHeaderMeta(),
    gutTriadsRationale: cloneGutTriadsRationale(),
    centerOverview: cloneCenterOverview(),
    pointReference: clonePointReference(),
    schoolDivergenceNote: SCHOOL_DIVERGENCE_NOTE,
    gutMeta: cloneGutMeta(),
    profiles: cloneProfiles(),
    glossary: cloneGlossary(TRIFIX_GLOSSARY)
  };
}
function safeString(val, fallback, maxLen = 1200) {
  if (typeof val !== "string") return fallback;
  const trimmed = val.trim();
  return trimmed ? trimmed.slice(0, maxLen) : fallback;
}
function sanitizeTrifixHeaderMeta(raw) {
  const base = cloneHeaderMeta();
  if (!raw || typeof raw !== "object") return base;
  const obj = raw;
  return {
    embeddedKicker: safeString(obj.embeddedKicker, base.embeddedKicker, 120),
    kicker: safeString(obj.kicker, base.kicker, 120),
    title: safeString(obj.title, base.title, 120),
    embeddedDescription: safeString(obj.embeddedDescription, base.embeddedDescription, 600),
    description: safeString(obj.description, base.description, 600),
    referenceTableTitle: safeString(obj.referenceTableTitle, base.referenceTableTitle, 160),
    referenceTableSubtitle: safeString(obj.referenceTableSubtitle, base.referenceTableSubtitle, 200),
    glossarySectionTitle: safeString(obj.glossarySectionTitle, base.glossarySectionTitle, 160),
    glossarySectionSubtitle: safeString(
      obj.glossarySectionSubtitle,
      base.glossarySectionSubtitle,
      200
    )
  };
}
function sanitizeGutTriadsRationale(raw) {
  const base = cloneGutTriadsRationale();
  if (!raw || typeof raw !== "object") return base;
  const obj = raw;
  const title = safeString(obj.title, base.title, 120);
  let paragraphs = base.paragraphs;
  if (Array.isArray(obj.paragraphs)) {
    const cleaned = obj.paragraphs.filter((p) => typeof p === "string").map((p) => p.trim().slice(0, 800)).filter(Boolean).slice(0, 5);
    if (cleaned.length > 0) paragraphs = cleaned;
  } else if (typeof obj.body === "string" && obj.body.trim()) {
    const cleaned = obj.body.split(/\n\s*\n/).map((p) => p.trim().slice(0, 800)).filter(Boolean).slice(0, 5);
    if (cleaned.length > 0) paragraphs = cleaned;
  }
  return { title, paragraphs };
}
function mergeCenterOverview(baseList, raw) {
  if (!Array.isArray(raw)) return baseList;
  const byId = /* @__PURE__ */ new Map();
  for (const item of raw) {
    if (item && typeof item === "object" && typeof item.id === "string") {
      byId.set(item.id, item);
    }
  }
  return baseList.map((base) => {
    const p = byId.get(base.id);
    if (!p) return base;
    return {
      ...base,
      title: safeString(p.title, base.title, 80),
      types: safeString(p.types, base.types, 40),
      drive: safeString(p.drive, base.drive, 120),
      description: safeString(p.description, base.description, 500)
    };
  });
}
function mergePointReference(baseList, raw) {
  if (!Array.isArray(raw)) return baseList;
  const byCore = /* @__PURE__ */ new Map();
  for (const item of raw) {
    if (item && typeof item === "object" && typeof item.core === "string") {
      byCore.set(item.core, item);
    }
  }
  return baseList.map((base) => {
    const p = byCore.get(base.core);
    if (!p) return base;
    return {
      ...base,
      gift: safeString(p.gift, base.gift, 60),
      issue: safeString(p.issue, base.issue, 60),
      pairLabel: safeString(p.pairLabel, base.pairLabel, 120),
      giftLens: safeString(p.giftLens, base.giftLens, 400),
      issueLens: safeString(p.issueLens, base.issueLens, 400),
      schoolBasis: safeString(p.schoolBasis, base.schoolBasis, 500)
    };
  });
}
function mergeGutMeta(base, patch) {
  if (!patch || typeof patch !== "object") return base;
  return {
    title: safeString(patch.title, base.title, 120),
    subtitle: safeString(patch.subtitle, base.subtitle, 160),
    coreTension: safeString(patch.coreTension, base.coreTension, 500),
    relationalPosture: safeString(patch.relationalPosture, base.relationalPosture, 500),
    signatureBlindSpot: safeString(patch.signatureBlindSpot, base.signatureBlindSpot, 500)
  };
}
function mergeProfile(base, patch) {
  if (!patch || typeof patch !== "object") return base;
  const nuancePatch = patch.leadOrderNuance && typeof patch.leadOrderNuance === "object" ? patch.leadOrderNuance : void 0;
  const siPatch = patch.stressIntegration && typeof patch.stressIntegration === "object" ? patch.stressIntegration : void 0;
  const aliasPatch = Array.isArray(patch.legacyAliases) ? patch.legacyAliases.filter((item) => typeof item === "string").map((s) => s.trim().slice(0, 80)).filter(Boolean).slice(0, 12) : void 0;
  const strengthsPatch = Array.isArray(patch.strengths) && patch.strengths.length === 3 ? [
    safeString(patch.strengths[0], base.strengths[0], 240),
    safeString(patch.strengths[1], base.strengths[1], 240),
    safeString(patch.strengths[2], base.strengths[2], 240)
  ] : base.strengths;
  const blindSpotsPatch = Array.isArray(patch.blindSpots) && patch.blindSpots.length === 3 ? [
    safeString(patch.blindSpots[0], base.blindSpots[0], 240),
    safeString(patch.blindSpots[1], base.blindSpots[1], 240),
    safeString(patch.blindSpots[2], base.blindSpots[2], 240)
  ] : base.blindSpots;
  return {
    ...base,
    title: safeString(patch.title, base.title, 160),
    giftIssueFormula: safeString(patch.giftIssueFormula, base.giftIssueFormula, 200),
    giftSummary: safeString(patch.giftSummary, base.giftSummary, 600),
    issueSummary: safeString(patch.issueSummary, base.issueSummary, 600),
    frictionLoop: safeString(patch.frictionLoop, base.frictionLoop, 240),
    operationalDistinction: safeString(
      patch.operationalDistinction,
      base.operationalDistinction,
      600
    ),
    coreFriction: safeString(patch.coreFriction, base.coreFriction, 600),
    leadOrderNuance: {
      gut: safeString(nuancePatch?.gut, base.leadOrderNuance.gut, 500),
      heart: safeString(nuancePatch?.heart, base.leadOrderNuance.heart, 500),
      head: safeString(nuancePatch?.head, base.leadOrderNuance.head, 500)
    },
    stressIntegration: {
      stress: safeString(siPatch?.stress, base.stressIntegration.stress, 500),
      integration: safeString(siPatch?.integration, base.stressIntegration.integration, 500)
    },
    legacyAliases: aliasPatch && aliasPatch.length > 0 ? aliasPatch : base.legacyAliases,
    tagline: safeString(patch.tagline, base.tagline, 300),
    summary: safeString(patch.summary, base.summary, 1200),
    strengths: strengthsPatch,
    blindSpots: blindSpotsPatch,
    stressPattern: safeString(patch.stressPattern, base.stressPattern, 500),
    growthFocus: safeString(patch.growthFocus, base.growthFocus, 500)
  };
}
function sanitizeTrifixContentState(raw) {
  const defaults = getDefaultTrifixContent();
  if (!raw || typeof raw !== "object") return defaults;
  const obj = raw;
  if (obj.headerMeta && typeof obj.headerMeta === "object") {
    defaults.headerMeta = sanitizeTrifixHeaderMeta(obj.headerMeta);
  }
  if (obj.gutTriadsRationale && typeof obj.gutTriadsRationale === "object") {
    defaults.gutTriadsRationale = sanitizeGutTriadsRationale(obj.gutTriadsRationale);
  } else if (obj.whyGutTriads && typeof obj.whyGutTriads === "object") {
    defaults.gutTriadsRationale = sanitizeGutTriadsRationale(obj.whyGutTriads);
  }
  if (Array.isArray(obj.centerOverview)) {
    defaults.centerOverview = mergeCenterOverview(defaults.centerOverview, obj.centerOverview);
  }
  if (Array.isArray(obj.pointReference)) {
    defaults.pointReference = mergePointReference(defaults.pointReference, obj.pointReference);
  }
  if (typeof obj.schoolDivergenceNote === "string") {
    defaults.schoolDivergenceNote = safeString(
      obj.schoolDivergenceNote,
      defaults.schoolDivergenceNote,
      1200
    );
  }
  if (obj.gutMeta && typeof obj.gutMeta === "object") {
    const gm = obj.gutMeta;
    for (const gut of GUT_FIXES) {
      if (gm[gut] && typeof gm[gut] === "object") {
        defaults.gutMeta[gut] = mergeGutMeta(
          defaults.gutMeta[gut],
          gm[gut]
        );
      }
    }
  } else if (obj.gutTriads && typeof obj.gutTriads === "object") {
    const gt = obj.gutTriads;
    for (const gut of GUT_FIXES) {
      if (gt[gut] && typeof gt[gut] === "object") {
        defaults.gutMeta[gut] = mergeGutMeta(
          defaults.gutMeta[gut],
          gt[gut]
        );
      }
    }
  }
  const rawProfiles = Array.isArray(obj.profiles) ? obj.profiles : Array.isArray(obj.stems) ? obj.stems : null;
  if (rawProfiles) {
    const patchByCode = /* @__PURE__ */ new Map();
    for (const item of rawProfiles) {
      if (item && typeof item === "object" && "code" in item) {
        const code = String(item.code ?? "").trim();
        if (code) patchByCode.set(code, item);
      }
    }
    defaults.profiles = defaults.profiles.map(
      (profile) => mergeProfile(profile, patchByCode.get(profile.code))
    );
  }
  if (Array.isArray(obj.glossary)) {
    const patchMap = /* @__PURE__ */ new Map();
    for (const group of obj.glossary) {
      if (group && typeof group === "object" && Array.isArray(group.terms)) {
        for (const term of group.terms) {
          if (term && typeof term === "object" && "id" in term) {
            const t = term;
            if (typeof t.id === "string") {
              patchMap.set(t.id, {
                term: typeof t.term === "string" ? t.term : void 0,
                definition: typeof t.definition === "string" ? t.definition : void 0
              });
            }
          }
        }
      }
    }
    if (patchMap.size > 0) {
      defaults.glossary = defaults.glossary.map((group) => ({
        ...group,
        terms: group.terms.map((term) => {
          const patch = patchMap.get(term.id);
          if (!patch) return term;
          return {
            ...term,
            term: safeString(patch.term, term.term, 80),
            definition: safeString(patch.definition, term.definition, 500)
          };
        })
      }));
    }
  }
  return defaults;
}

// src/lib/libraryStore.ts
var DEFAULT_HEADER = {
  kicker: "Learn \xB7 Enneagram Guide",
  title: "Learn the Enneagram",
  subtitle: "A guide to the nine types, type groups, three-type patterns, wings, instincts, and different ways of understanding the Enneagram."
};
var DEFAULT_CARD_LABELS = [
  {
    id: "house",
    label: "How the Enneagram Works",
    short: "Key Ideas",
    subtitle: "Main ideas and guiding principles"
  },
  {
    id: "core-types",
    label: "The 9 Types",
    short: "Types",
    subtitle: "9 types"
  },
  {
    id: "triads",
    label: "Type Groups",
    short: "Type Groups",
    subtitle: "4 ways to group the 9 types"
  },
  {
    id: "tritypes",
    label: "Three-Type Patterns",
    short: "Type Patterns",
    subtitle: "27 patterns made from three types"
  },
  {
    id: "wings",
    label: "Neighboring Types (Wings)",
    short: "Neighboring Types",
    subtitle: "How nearby types can influence each other"
  },
  {
    id: "instincts",
    label: "Instincts",
    short: "Instincts",
    subtitle: "Self-preservation, social, and one-to-one"
  },
  {
    id: "perspectives",
    label: "Different Views",
    short: "Different Views",
    subtitle: "How Enneagram teachers see it"
  }
];
var DEFAULT_TRIADS = [
  {
    id: "harmonic",
    title: "How Types Handle Setbacks",
    description: "How individuals respond to difficulty, disappointment, and emotional conflict. These groups describe the psychological strategies through which different points regulate distress, maintain equilibrium, and manage the tension between internal expectations and external reality.",
    groups: [
      {
        id: "positive-outlook",
        label: "Look for positives",
        points: ["1", "7", "9"],
        description: "Looks for the good side of a difficult situation."
      },
      {
        id: "competency",
        label: "Stay composed",
        points: ["1", "3", "5"],
        description: "Stays calm and focuses on solving the problem."
      },
      {
        id: "reactive",
        label: "Show frustration",
        points: ["4", "6", "8"],
        description: "Faces problems directly and speaks up about what feels wrong."
      }
    ]
  },
  {
    id: "object-relations",
    title: "How Types Handle Connection",
    description: "",
    groups: [
      {
        id: "attachment",
        label: "Adapt to fit in",
        points: ["3", "6", "9"],
        description: "Looks to people, roles, or routines for direction and reassurance."
      },
      {
        id: "frustration",
        label: "Hold on to an ideal",
        points: ["1", "4", "7"],
        description: "Compares real life with an ideal and may feel let down when things fall short."
      },
      {
        id: "rejection",
        label: "Rely on yourself",
        points: ["2", "5", "8"],
        description: "Tries to stay self-reliant and carefully chooses when to depend on others."
      }
    ]
  },
  {
    id: "hornevian",
    title: "How Types Respond",
    description: "",
    groups: [
      {
        id: "compliant",
        label: "Meet expectations",
        points: ["1", "2", "6"],
        description: "Tries to meet responsibilities and do what seems expected or right."
      },
      {
        id: "assertive",
        label: "Move forward",
        points: ["3", "7", "8"],
        description: "Acts quickly to pursue goals and make things happen."
      },
      {
        id: "withdrawn",
        label: "Step back",
        points: ["4", "5", "9"],
        description: "Takes time alone to think, imagine, or protect personal space."
      }
    ]
  },
  {
    id: "centers",
    title: "Gut, Heart, and Head Types",
    description: "",
    groups: [
      {
        id: "gut-body",
        label: "Gut / Body",
        points: ["8", "9", "1"],
        description: "Focuses on instinct, action, and personal boundaries."
      },
      {
        id: "heart-feeling",
        label: "Heart / Feeling",
        points: ["2", "3", "4"],
        description: "Focuses on feelings, identity, and connection."
      },
      {
        id: "head-thinking",
        label: "Head / Thinking",
        points: ["5", "6", "7"],
        description: "Focuses on thinking, planning, and finding a sense of safety."
      }
    ]
  }
];
var DEFAULT_CORE_TYPES = [
  {
    type: "1",
    label: "Type 1",
    epithet: "Calibration / Rigorism",
    center: "Gut",
    coreFixation: "Rigorism & Resentment",
    virtue: "Calibration",
    passion: "Anger (Resentment)",
    defenseMechanism: "Reaction Formation",
    arrowStress: "4",
    arrowGrowth: "7",
    arrowNote: "Under sustained pressure, unspoken frustration tips into 4-like brooding and comparative grievance. Loosening rigid verdicts opens 7-like proportion, curiosity, and room for play.",
    houseSummary: "Type 1 runs an internal tribunal before acting. It tracks error early, prizes integrity of form, and measures reality against how things ought to stand. When unexamined, correction hardens into chronic tension and disguised anger masked as courtesy.",
    schoolFootnote: "Ichazo frames Point 1 around Resentment and Perfection; Naranjo highlights reaction formation and moralized anger; Riso-Hudson stresses the internal critic and competency stance.",
    attribution: "Compendium Editorial Desk"
  },
  {
    type: "2",
    label: "Type 2",
    epithet: "Attunement / Indebtedness",
    center: "Heart",
    coreFixation: "Indebtedness & Flattery",
    virtue: "Attunement",
    passion: "Pride",
    defenseMechanism: "Repression",
    arrowStress: "8",
    arrowGrowth: "4",
    arrowNote: "When unreciprocated effort boils over, soft accommodation pivots sharply into 8-like entitlement and blunt confrontation. Honest access to 4 restores unforced ownership of personal lack and need.",
    houseSummary: "Type 2 tracks emotional temperature and relational bids in real time. Rather than asking directly for warmth or standing, it supplies what others seem to want and expects unspoken debt in return. Clarity arrives when generosity no longer keeps a ledger.",
    schoolFootnote: "Ichazo links Point 2 to Flattery; Naranjo defines Pride as inflated self-importance masked as altruism; Chestnut emphasizes seduction and strategic compliance.",
    attribution: "Compendium Editorial Desk"
  },
  {
    type: "3",
    label: "Type 3",
    epithet: "Efficacy / Artifice",
    center: "Heart",
    coreFixation: "Artifice & Vanity",
    virtue: "Efficacy",
    passion: "Deceit (Vanity)",
    defenseMechanism: "Identification",
    arrowStress: "9",
    arrowGrowth: "6",
    arrowNote: "Overextension drops smoothly into 9-like numbing, apathy, and mechanical routine. Grounding into 6 shifts focus from solo image maintenance toward accountable trust and shared reality checks.",
    houseSummary: "Type 3 converts ambiguity into measurable output. It reads what an audience respects and shapes presentation accordingly until the curated persona feels indistinguishable from the person behind it. Integrity returns when effort serves truth rather than optics.",
    schoolFootnote: "Ichazo pairs Vanity with Veracity; Naranjo characterizes Type 3 as marketing-oriented self-deception; Palmer stresses attentional focus on tasks and public polish.",
    attribution: "Compendium Editorial Desk"
  },
  {
    type: "4",
    label: "Type 4",
    epithet: "Interiority / Estrangement",
    center: "Heart",
    coreFixation: "Estrangement & Melancholy",
    virtue: "Interiority",
    passion: "Envy",
    defenseMechanism: "Introjection",
    arrowStress: "2",
    arrowGrowth: "1",
    arrowNote: "When distance feels unbearable, 4 reaches anxiously outward with 2-like clinging and emotional testing. Stepping into 1 trades dramatic rumination for steady craft, form, and objective action.",
    houseSummary: "Type 4 attends closely to subtle emotional tone, symbolic weight, and what feels absent from the present moment. Fixated, it treats difference as proof of permanent exile, magnifying longing until ordinary stability appears hollow.",
    schoolFootnote: "Ichazo links Point 4 to Melancholy and Envy; Naranjo stresses oral-frustration aesthetics and self-victimization; Almaas emphasizes lost Origin and essential uniqueness.",
    attribution: "Compendium Editorial Desk"
  },
  {
    type: "5",
    label: "Type 5",
    epithet: "Lucidity / Insularity",
    center: "Head",
    coreFixation: "Insularity & Stinginess",
    virtue: "Lucidity",
    passion: "Avarice",
    defenseMechanism: "Isolation of Affect",
    arrowStress: "7",
    arrowGrowth: "8",
    arrowNote: "When mental reserves run dry, containment cracks into scattered 7-like distraction and restless sampling. Moving into 8 brings concepts straight back into bodily presence and direct assertion.",
    houseSummary: "Type 5 strips experience down to crisp structural models before spending scarce vitality. Its lucidity cuts cleanly through noise, yet the same instinct builds thick walls against intrusion, leaving lived contact perpetually postponed until preparation feels complete.",
    schoolFootnote: "Ichazo associates Point 5 with Stinginess; Naranjo highlights emotional detachment and hoarding of autonomy; Luckovich emphasizes withdrawal from physical overwhelm.",
    attribution: "Compendium Editorial Desk"
  },
  {
    type: "6",
    label: "Type 6",
    epithet: "Verification / Hyper-Vigilance",
    center: "Head",
    coreFixation: "Hyper-Vigilance & Cowardice",
    virtue: "Verification",
    passion: "Fear (Anxiety)",
    defenseMechanism: "Projection",
    arrowStress: "3",
    arrowGrowth: "9",
    arrowNote: "Acute doubt can harden into defensive 3-like posturing, slick justification, or over-performing competence. Accessing 9 quiets worst-case rehearsal enough to let grounded instinct speak.",
    houseSummary: "Type 6 stress-tests assumptions, loyalties, and blind spots before placing weight on them. At its clearest it spots real structural risks others ignore; fixated, it scans ceaselessly for hidden betrayal, turning temporary safety into an endless audit.",
    schoolFootnote: "Ichazo names Point 6 Cowardice and Faith; Naranjo maps phobic, counter-phobic, and rigid-rational subtypes; Riso-Hudson distinguishes ambivalent testing of authority.",
    attribution: "Compendium Editorial Desk"
  },
  {
    type: "7",
    label: "Type 7",
    epithet: "Synthesis / Dispersion",
    center: "Head",
    coreFixation: "Dispersion & Planning",
    virtue: "Synthesis",
    passion: "Gluttony",
    defenseMechanism: "Rationalization",
    arrowStress: "1",
    arrowGrowth: "5",
    arrowNote: "Blocked options trigger sharp 1-like impatience, fault-finding, and rigid resentment over lost freedom. Grounding into 5 slows the loop into quiet depth, focus, and sustained observation.",
    houseSummary: "Type 7 weaves distant concepts and possibilities into lively forward momentum. Beneath optimism runs an allergic recoil from constraint or dead air: keeping every door ajar protects vitality while diluting commitment to any single room.",
    schoolFootnote: "Ichazo links Point 7 to Planning and Gluttony; Naranjo describes opportunistic reframing and charlatanism under stress; Maitri tracks the escape from inner emptiness.",
    attribution: "Compendium Editorial Desk"
  },
  {
    type: "8",
    label: "Type 8",
    epithet: "Sovereignty / Overreach",
    center: "Gut",
    coreFixation: "Overreach & Vengeance",
    virtue: "Sovereignty",
    passion: "Lust (Excess)",
    defenseMechanism: "Denial",
    arrowStress: "5",
    arrowGrowth: "2",
    arrowNote: "Outgunned or exposed, blunt force pulls back into secretive 5-like calculation and armored withdrawal. Softening toward 2 allows direct strength to protect without dominating.",
    houseSummary: "Type 8 reads rooms instantly for leverage, weakness, and deceit. It refuses borrowed authority and confronts resistance head-on, yet escalates faster than necessity dictates whenever vulnerability threatens to register internally.",
    schoolFootnote: "Ichazo frames Point 8 around Vengeance and Excess; Naranjo emphasizes denial of tenderness and punitive autonomy; Chestnut maps the protective, social, and possessive subtypes.",
    attribution: "Compendium Editorial Desk"
  },
  {
    type: "9",
    label: "Type 9",
    epithet: "Receptivity / Inertia",
    center: "Gut",
    coreFixation: "Inertia & Indolence",
    virtue: "Receptivity",
    passion: "Sloth (Acedia)",
    defenseMechanism: "Narcotization",
    arrowStress: "6",
    arrowGrowth: "3",
    arrowNote: "Long-deferred tension fractures into anxious 6-like vigilance, hedging, and worst-case rumination. Stepping into 3 awakens focused self-assertion and clear personal prioritization.",
    houseSummary: "Type 9 absorbs atmosphere effortlessly, sensing multiple angles without forcing an abrupt verdict. Fixated, it preserves equilibrium by dimming sharp personal desire, staying parked inside familiar routine until outside friction forces motion.",
    schoolFootnote: "Ichazo names Point 9 Indolence; Naranjo defines psychological sloth as self-forgetting and resignation; Almaas centers on the loss of essential Presence and Right Action.",
    attribution: "Compendium Editorial Desk"
  }
];
var DEFAULT_WINGS = [
  {
    code: "1w9",
    core: "1",
    wing: "9",
    center: "Gut",
    title: "Measured Idealist",
    pacing: "Deliberate, restrained, and unhurried",
    tone: "Cool, principled, and quietly austere",
    expressionShift: "The 9 wing softens outward sharpness, pulling moral judgment inward toward calm observation, long-horizon reform, and dry impartiality.",
    unchangedCore: "Core 1 Rigorism and Reaction Formation remain intact: inner fault-detection stays active even behind a calm, diplomatic exterior.",
    attribution: "Compendium Editorial Desk"
  },
  {
    code: "1w2",
    core: "1",
    wing: "2",
    center: "Gut",
    title: "Principled Advocate",
    pacing: "Direct, engaged, and interpersonally active",
    tone: "Warm yet firm, corrective, and mission-led",
    expressionShift: "The 2 wing aims standards directly at people and communities, turning quiet perfectionism into hands-on mentorship, advocacy, and active rescue.",
    unchangedCore: "Core 1 Rigorism and Reaction Formation remain intact: relational warmth still operates inside strict boundaries of right and wrong.",
    attribution: "Compendium Editorial Desk"
  },
  {
    code: "2w1",
    core: "2",
    wing: "1",
    center: "Heart",
    title: "Discerning Caretaker",
    pacing: "Composed, dutiful, and structured",
    tone: "Proper, conscientious, and quietly protective",
    expressionShift: "The 1 wing tempers theatrical affection with ethical restraint, channeling relational attunement into dependable service and clear standards of decency.",
    unchangedCore: "Core 2 Indebtedness and Repression remain intact: unspoken expectations of appreciation still anchor the urge to be indispensable.",
    attribution: "Compendium Editorial Desk"
  },
  {
    code: "2w3",
    core: "2",
    wing: "3",
    center: "Heart",
    title: "Magnetic Host",
    pacing: "Brisk, buoyant, and socially agile",
    tone: "Persuasive, charismatic, and image-aware",
    expressionShift: "The 3 wing amplifies social polish and ambition, directing attunement toward visibility, networking, and winning broad admiration.",
    unchangedCore: "Core 2 Indebtedness and Repression remain intact: charm still serves relational leverage while raw personal need stays tucked out of sight.",
    attribution: "Compendium Editorial Desk"
  },
  {
    code: "3w2",
    core: "3",
    wing: "2",
    center: "Heart",
    title: "Engaging Performer",
    pacing: "Energetic, responsive, and people-facing",
    tone: "Affable, encouraging, and crowd-savvy",
    expressionShift: "The 2 wing wraps competence in personal warmth, building momentum through likability, rapport, and visible emotional generosity.",
    unchangedCore: "Core 3 Artifice and Identification remain intact: success metrics still steer how affection and presence are packaged.",
    attribution: "Compendium Editorial Desk"
  },
  {
    code: "3w4",
    core: "3",
    wing: "4",
    center: "Heart",
    title: "Aesthetic Achiever",
    pacing: "Focused, deliberate, and selectively paced",
    tone: "Cultured, intense, and self-consciously distinct",
    expressionShift: "The 4 wing steers ambition away from mass approval toward prestige, signature craft, and curated originality with emotional depth.",
    unchangedCore: "Core 3 Artifice and Identification remain intact: even idiosyncratic style functions as an edited signal of worth and mastery.",
    attribution: "Compendium Editorial Desk"
  },
  {
    code: "4w3",
    core: "4",
    wing: "3",
    center: "Heart",
    title: "Expressive Stylist",
    pacing: "Animated, ambitious, and visibly dramatic",
    tone: "Poised, vivid, and keenly aware of audience impact",
    expressionShift: "The 3 wing pushes interior longing outward into performance, design, and recognized artistic signature rather than private retreat.",
    unchangedCore: "Core 4 Estrangement and Introjection remain intact: external acclaim never fully neutralizes the inner sense of fundamental lack.",
    attribution: "Compendium Editorial Desk"
  },
  {
    code: "4w5",
    core: "4",
    wing: "5",
    center: "Heart",
    title: "Arcane Observer",
    pacing: "Slow, solitary, and deeply inward",
    tone: "Spartan, candid, and unvarnished",
    expressionShift: "The 5 wing strips away social display, pairing emotional particularity with conceptual inquiry, austere symbolism, and guarded privacy.",
    unchangedCore: "Core 4 Estrangement and Introjection remain intact: analysis still orbits personal alienation rather than cool impersonal systems.",
    attribution: "Compendium Editorial Desk"
  },
  {
    code: "5w4",
    core: "5",
    wing: "4",
    center: "Head",
    title: "Iconoclastic Scholar",
    pacing: "Unrushed, reflective, and nonlinear",
    tone: "Moody, literary, and darkly wry",
    expressionShift: "The 4 wing infuses analytic lucidity with aesthetic intuition and personal voice, favoring eccentric depth over purely technical utility.",
    unchangedCore: "Core 5 Insularity and Isolation of Affect remain intact: emotional currents stay carefully examined from behind mental glass.",
    attribution: "Compendium Editorial Desk"
  },
  {
    code: "5w6",
    core: "5",
    wing: "6",
    center: "Head",
    title: "Methodical Analyst",
    pacing: "Steady, tactical, and disciplined",
    tone: "Dry, skeptical, and precision-minded",
    expressionShift: "The 6 wing sharpens empirical testing and systemic troubleshooting, channeling curiosity toward durable frameworks and verifiable proof.",
    unchangedCore: "Core 5 Insularity and Isolation of Affect remain intact: collaboration still stays rationed to protect mental and physical autonomy.",
    attribution: "Compendium Editorial Desk"
  },
  {
    code: "6w5",
    core: "6",
    wing: "5",
    center: "Head",
    title: "Skeptical Sentinel",
    pacing: "Guarded, investigative, and compact",
    tone: "Analytical, cautious, and sharply observant",
    expressionShift: "The 5 wing pulls vigilance into solitary research and quiet distance, testing threats mentally before seeking outside reassurance.",
    unchangedCore: "Core 6 Hyper-Vigilance and Projection remain intact: self-reliance still coexists with chronic rehearsal of unseen risks.",
    attribution: "Compendium Editorial Desk"
  },
  {
    code: "6w7",
    core: "6",
    wing: "7",
    center: "Head",
    title: "Engaged Realist",
    pacing: "Quick, conversational, and socially nimble",
    tone: "Candid, witty, and disarmingly self-deprecating",
    expressionShift: "The 7 wing relieves heavy dread with humor, camaraderie, and nimble option-gathering while keeping loyalties tightly watched.",
    unchangedCore: "Core 6 Hyper-Vigilance and Projection remain intact: levity masks an active radar tracking reliability and shifting alliances.",
    attribution: "Compendium Editorial Desk"
  },
  {
    code: "7w6",
    core: "7",
    wing: "6",
    center: "Head",
    title: "Agile Entertainer",
    pacing: "Fast, restless, and socially keyed-in",
    tone: "Playful, inventive, and warmly collaborative",
    expressionShift: "The 6 wing adds relational loyalty and comedic self-awareness, anchoring bright synthesis inside lively group rapport and shared plans.",
    unchangedCore: "Core 7 Dispersion and Rationalization remain intact: charm and variety still reroute contact away from sustained discomfort.",
    attribution: "Compendium Editorial Desk"
  },
  {
    code: "7w8",
    core: "7",
    wing: "8",
    center: "Head",
    title: "Executive Opportunist",
    pacing: "Assertive, punchy, and forward-charging",
    tone: "Blunt, bold, and unapologetically pragmatic",
    expressionShift: "The 8 wing gives mental speed real-world bite, turning scattered ideas into high-velocity ventures and unhesitating territorial moves.",
    unchangedCore: "Core 7 Dispersion and Rationalization remain intact: sheer force still serves the drive to outrun boredom and limitation.",
    attribution: "Compendium Editorial Desk"
  },
  {
    code: "8w7",
    core: "8",
    wing: "7",
    center: "Gut",
    title: "Audacious Challenger",
    pacing: "Explosive, expansive, and high-tempo",
    tone: "Boisterous, daring, and fiercely candid",
    expressionShift: "The 7 wing multiplies appetite and reach, pushing sovereignty toward grand risks, rapid pivots, and relentless pursuit of intensity.",
    unchangedCore: "Core 8 Overreach and Denial remain intact: constant motion and bravado keep inner fragility firmly locked out of awareness.",
    attribution: "Compendium Editorial Desk"
  },
  {
    code: "8w9",
    core: "8",
    wing: "9",
    center: "Gut",
    title: "Grounded Sovereign",
    pacing: "Steady, weighty, and economically paced",
    tone: "Measured, laconic, and quietly immovable",
    expressionShift: "The 9 wing strips away unnecessary noise, concentrating force into calm endurance, strategic patience, and decisive interventions.",
    unchangedCore: "Core 8 Overreach and Denial remain intact: control remains non-negotiable whenever territory or autonomy is tested.",
    attribution: "Compendium Editorial Desk"
  },
  {
    code: "9w8",
    core: "9",
    wing: "8",
    center: "Gut",
    title: "Stoic Referee",
    pacing: "Even, unhurried, yet capable of sudden firmness",
    tone: "Matter-of-fact, blunt, and unobtrusively solid",
    expressionShift: "The 8 wing supplies sharper boundaries and visceral pushback, pairing receptive calm with unmistakable refusal to be cornered.",
    unchangedCore: "Core 9 Inertia and Narcotization remain intact: energy still conserves itself until friction crosses an internal threshold.",
    attribution: "Compendium Editorial Desk"
  },
  {
    code: "9w1",
    core: "9",
    wing: "1",
    center: "Gut",
    title: "Orderly Peacemaker",
    pacing: "Gentle, steady, and methodically structured",
    tone: "Tactful, lucid, and quietly principled",
    expressionShift: "The 1 wing adds moral proportion and clean aesthetics, shaping receptivity into calm stewardship, fair mediation, and orderly craft.",
    unchangedCore: "Core 9 Inertia and Narcotization remain intact: polite idealism can still defer sharp personal reckoning or decisive conflict.",
    attribution: "Compendium Editorial Desk"
  }
];
var DEFAULT_INSTINCTS = [
  {
    id: "sp",
    code: "SP",
    name: "Self-Preservation",
    primaryArena: "Body rhythm, material buffer, shelter, energy economy, and daily maintenance",
    houseThesis: "Self-Preservation tracks whether resources, health, and physical footing hold steady. It is not mere caution or introversion; it is an automatic vigilance over tangible limits, comfort thresholds, and sustainable stamina.",
    stackingMechanics: "When dominant, practical stability frames every decision before social or erotic bids register. When secondary, it grounds the dominant drive with follow-through. When blind, fatigue, clutter, finances, or bodily neglect accumulate quietly until crisis forces attention.",
    counterTypeTension: "In expressive or aggressive cores, SP dials down outward display and redirects passion into private endurance, self-sufficiency, or quiet grit.",
    blindSpotCost: "Chronic disregard of pacing, sleep, financial buffers, and domestic order, often dismissed as mundane until collapse demands repair.",
    schoolFootnote: "Luckovich emphasizes SP as energy preservation and bodily boundary; Chestnut treats SP subtypes as distinct instinct-modified passions derived from Naranjo\u2019s clinical seminars."
  },
  {
    id: "so",
    code: "SO",
    name: "Social",
    primaryArena: "Belonging, status maps, shared norms, group cohesion, and reciprocal visibility",
    houseThesis: "Social monitors where everyone stands inside the human field. It reads unspoken hierarchy, cultural signals, and alliance shifts automatically, regardless of whether the individual enjoys crowds or prefers solitude.",
    stackingMechanics: "When dominant, collective framing, reputation, and reading the room run constantly in the background. When secondary, it translates private intensity or practicality into legible contribution. When blind, social timing, subtle cues, and long-term reputation management routinely slip past awareness.",
    counterTypeTension: "In withdrawn or defiant cores, SO redirects core fixation toward ideals, public role, or sacrificial contribution, complicating textbook loner stereotypes.",
    blindSpotCost: "Underestimating political friction, failing to maintain networks, or coming across detached from shared context even when intentions are sincere.",
    schoolFootnote: "Luckovich separates SO from extroversion or politics alone, pointing to constant attunement to mutual contribution and relational maps; Naranjo links SO subtypes to collective prestige and participation."
  },
  {
    id: "sx",
    code: "SX",
    name: "Sexual",
    primaryArena: "Erotic charge, sensual desire, attraction, display, merger, and visceral polarity",
    houseThesis: "Sexual is rooted in the erotic drive: bodily arousal, desire, seduction, and the pull to fuse with what electrifies the senses. Beyond literal sex, that erotic voltage spills into fixation, rivalry, and creative obsession, scanning continuously for living heat capable of shattering ordinary distance.",
    stackingMechanics: "When dominant, erotic tension and desire organize attention first; emotional flatness feels deadening, and energy surges around magnetic attraction, pursuit, and charged pairings. When secondary, it lends sensual edge and heat to stability or belonging. When blind, erotic signaling, direct flirtation, and raw bodily polarity are easily muted in favor of polite neutrality.",
    counterTypeTension: "In dutiful or fearful cores, SX overrides restraint with unmistakable erotic display, bold seduction, sharp confrontation, or a fierce hunger for naked honesty and merger.",
    blindSpotCost: "Difficulty radiating erotic presence, initiating sensual pursuit, or staying inside heated attraction and direct desire without retreating into safe detachment.",
    schoolFootnote: "Luckovich grounds SX in biological mating, erotic display, and energetic hooking rather than generic one-to-one bonding; Naranjo and Chestnut trace how erotic hunger bends each passion toward fusion, possession, or rivalry."
  }
];
var DEFAULT_HOUSE_PAGE = {
  eyebrow: "Primary Authority \xB7 Compendium Framework",
  title: "Enneagram of Ideas",
  lead: "This page holds the Compendium\u2019s own structural reading of the Enneagram. Secondary school citations sit below it in Author Perspectives and in collapsed footnotes across the Glossary and Point Table.",
  blocks: [
    {
      id: "house-thesis-1",
      kind: "thesis",
      label: "Thesis I",
      heading: "Structure Precedes Surface Style",
      body: "Personality traits, aesthetic preferences, and career roles are downstream expressions. Every typing decision inside this archive begins with which center reacts first under friction, which fixation defends that center, and which virtue emerges once defensive contraction relaxes.",
      order: 0
    },
    {
      id: "house-thesis-2",
      kind: "principle",
      label: "Principle II",
      heading: "Virtue and Fixation Operate as Paired Polarities",
      body: "Every point carries a functional virtue alongside a structural fixation. Calibration turns into Rigorism when precision forgets grace; Lucidity turns into Insularity when clarity walls out contact. Neither side is moral praise or blame; both describe how attention organizes energy.",
      order: 1
    },
    {
      id: "house-note-3",
      kind: "observation",
      label: "Method Note III",
      heading: "Evidence Over Stereotype",
      body: "A dramatic anecdote shows a moment, never a type. Reliable records track recurring defense patterns, involuntary pacing, center dominance, and blind-spot omissions across ordinary and stressful contexts alike. Wings tilt tone; instincts redirect arena; neither replaces the core fixation.",
      order: 2
    },
    {
      id: "house-note-4",
      kind: "note",
      label: "Hierarchy IV",
      heading: "How the Compendium Framework Relates to Secondary Schools",
      body: "Classic teachers illuminate distinct facets of the map yet contradict one another on terminology, arrow directions, and subtype labels. The Compendium preserves those schools faithfully in Author Perspectives while maintaining one crisp, consistent vocabulary across the Enneagram of Ideas, Glossary, and Point Table.",
      order: 3
    }
  ]
};
var DEFAULT_PERSPECTIVES = [
  {
    id: "ichazo",
    slug: "oscar-ichazo",
    author: "Oscar Ichazo",
    tradition: "Arica Proto-Analysis",
    era: "1970s",
    focusTag: "Origin & Polarity",
    portraitUrl: "",
    framingNote: "Secondary historical reference. Where terms diverge, the Compendium House Page and Virtues & Fixations Glossary take precedence.",
    overview: "Oscar Ichazo synthesized the earliest modern personality Enneagram in Arica, Chile, mapping nine ego fixations alongside nine emotional passions, nine Holy Ideas, and nine stabilizing virtues. His model treated character patterns as specific cognitive errors acquired in early life rather than permanent identity labels.",
    centersView: "Divides the organism into Conservation (Gut), Relation (Heart), and Adaptation (Head) domains anchored in specific somatic points.",
    passionsView: "Maps nine emotional passions (Anger, Pride, Deceit, Envy, Avarice, Fear, Gluttony, Lust, Indolence) as traps of lower ego.",
    fixationsView: "Defines nine cognitive fixations (Resentment through Indolence) paired against nine objective Holy Ideas.",
    virtuesView: "Treats virtues as direct stabilizing qualities recovered once passion loosens its grip.",
    keyWorks: "Interviews with Oscar Ichazo (1982); The Nine Enneagons of the Human Mind (Arica training transcripts); Letters to the Transpersonal Community (1991).",
    tensions: "Ichazo framed the typology inside a broader metaphysical training system and frequently resisted later psychological adaptations. The House framework retains his crisp structural polarity while dropping esoteric terminology that obscures direct observation.",
    houseContrast: "Compendium preserves Ichazo\u2019s crisp polarity between fixation and virtue while replacing dated moral labels with functional structural terms.",
    relatedCores: ["1", "4", "9"],
    customBlocks: []
  },
  {
    id: "naranjo",
    slug: "claudio-naranjo",
    author: "Claudio Naranjo",
    tradition: "SAT / Characterology",
    era: "1970s to 2010s",
    focusTag: "Clinical Character",
    portraitUrl: "",
    framingNote: "Secondary historical reference. Where terms diverge, the Compendium House Page and Virtues & Fixations Glossary take precedence.",
    overview: "Psychiatrist Claudio Naranjo introduced Ichazo\u2019s framework to North America and Europe, translating the nine points into detailed clinical character portraits grounded in Gestalt therapy, psychoanalysis, and defense mechanisms. His workshops also laid the foundation for the twenty-seven instinctual subtype descriptions.",
    centersView: "Links the three centers to clinical defense styles, temperament clusters, and somatic vitality.",
    passionsView: "Places the emotional passion at the diagnostic core of character neurosis, prioritizing affect over behavioral lists.",
    fixationsView: "Connects cognitive distortions directly to psychiatric syndromes and early relational deprivation.",
    virtuesView: "Frames virtue clinically as psychological sobriety emerging when character armor dissolves.",
    keyWorks: "Character and Neurosis: An Integrative View (1994); Transformation Through Insight (1997); Enneatype Structures (1990).",
    tensions: "Naranjo\u2019s clinical language emphasizes extreme pathology and defensive exaggeration, which can cause everyday readers to confuse healthy adaptation with mis-typing. House notes temper his diagnostic edge for balanced archival description.",
    houseContrast: "House notes adopt Naranjo\u2019s anti-cosmetic rigor while tempering overly pathologizing phrasing for neutral archival description.",
    relatedCores: ["2", "6", "8"],
    customBlocks: []
  },
  {
    id: "almaas",
    slug: "a-h-almaas",
    author: "A. H. Almaas",
    tradition: "Diamond Approach",
    era: "1990s to Present",
    focusTag: "Essential Inquiry",
    portraitUrl: "",
    framingNote: "Secondary historical reference. Where terms diverge, the Compendium House Page and Virtues & Fixations Glossary take precedence.",
    overview: "A. H. Almaas (Hameed Ali) brought contemplative depth psychology to the nine points, treating each fixation as a specific misunderstanding of objective reality. Rather than prescribing corrective behaviors, his Diamond Approach investigates the felt sense of deficiency underneath each passion.",
    centersView: "Treats centers as experiential lenses through which essential Being either unfolds or contracts into ego identity.",
    passionsView: "Views passions as reactive compensation triggered when a specific aspect of objective reality feels lost.",
    fixationsView: "Focuses on the specific delusion sustaining each fixation rather than cataloguing outward behaviors.",
    virtuesView: "Emphasizes Holy Ideas and Virtues as innate perceptual clarity obscured rather than absent.",
    keyWorks: "Facets of Unity: The Enneagram of Holy Ideas (1998); Essence with the Elixir of Enlightenment (1998).",
    tensions: "Almaas writes primarily for contemplative practitioners pursuing inner realization rather than comparative typological analysis. The Compendium draws on his precision around delusions while keeping House definitions observable without requiring metaphysical commitment.",
    houseContrast: "House reading aligns closely with treating virtue as intact capacity rather than an artificial ideal to perform.",
    relatedCores: ["4", "5", "9"],
    customBlocks: []
  },
  {
    id: "palmer",
    slug: "helen-palmer",
    author: "Helen Palmer",
    tradition: "Narrative Tradition",
    era: "1988 to Present",
    focusTag: "Attention Habits",
    portraitUrl: "",
    framingNote: "Secondary historical reference. Where terms diverge, the Compendium House Page and Virtues & Fixations Glossary take precedence.",
    overview: "Helen Palmer popularized the Enneagram through panel interviews where people sharing a core type described their inner attention habits directly. Her Narrative Tradition emphasizes lived speech, pacing, and perceptual focus over written questionnaires or diagnostic labeling.",
    centersView: "Frames Gut, Heart, and Head around characteristic shifts of everyday attention and somatic habit.",
    passionsView: "Highlights recurring emotional preoccupations observed in panel interviews.",
    fixationsView: "Maps mental loops through practical interpersonal patterns and blind-spot habits.",
    virtuesView: "Presents virtues as grounded observational freedom available when attention widens.",
    keyWorks: "The Enneagram: Understanding Yourself and the Others in Your Life (1988); The Enneagram in Love and Work (1995).",
    tensions: "Panel testimony captures vivid tone and self-reporting, yet self-typing can blur adjacent types when participants borrow popular archetypes. The Compendium uses attentional cues as supporting evidence alongside sharper structural tests.",
    houseContrast: "Compendium borrows panel-style attention tracking as supplementary evidence while enforcing stricter structural differentiation.",
    relatedCores: ["3", "6", "7"],
    customBlocks: []
  },
  {
    id: "riso-hudson",
    slug: "riso-hudson",
    author: "Riso & Hudson",
    tradition: "Enneagram Institute",
    era: "1987 to Present",
    focusTag: "Levels & Triads",
    portraitUrl: "",
    framingNote: "Secondary historical reference. Where terms diverge, the Compendium House Page and Virtues & Fixations Glossary take precedence.",
    overview: "Don Richard Riso and Russ Hudson built the most widely read contemporary Enneagram curriculum, introducing the nine-level continuum of development alongside accessible triad groupings (Hornevian, Harmonic, and Object Relations). Their books shaped much of the modern English vocabulary around wings and arrow movement.",
    centersView: "Organizes centers around Instinctive (anger), Feeling (shame), and Thinking (fear) triads plus Hornevian and Harmonic groups.",
    passionsView: "Integrates passions inside a nine-level continuum from healthy integration down to entrenched pathology.",
    fixationsView: "Emphasizes core fears, core desires, and ego-type loss of balance across developmental levels.",
    virtuesView: "Links liberation and integration toward the traditional arrow point and balanced wings.",
    keyWorks: "Personality Types (1987, revised 1996); The Wisdom of the Enneagram (1999); Understanding the Enneagram (2000).",
    tensions: "Their broad nine-level ladder and popularized core-fear statements occasionally flatten structural distinctions between core types and wings. The Compendium keeps their triad groupings as secondary cross-checks while favoring tighter Compendium definitions.",
    houseContrast: "Compendium uses Hornevian and Object-Relations grids as cross-checks while keeping House vocabulary leaner than the nine-level ladder.",
    relatedCores: ["1", "3", "7"],
    customBlocks: []
  },
  {
    id: "maitri",
    slug: "sandra-maitri",
    author: "Sandra Maitri",
    tradition: "Spiritual Dimension",
    era: "2000 to Present",
    focusTag: "Essence & Loss",
    portraitUrl: "",
    framingNote: "Secondary historical reference. Where terms diverge, the Compendium House Page and Virtues & Fixations Glossary take precedence.",
    overview: "A senior student of Naranjo and colleague within the Diamond Approach lineage, Sandra Maitri explores how each enneatype emerges from a specific rupture with essential presence. Her writing bridges clinical defense awareness with contemplative attention to felt longing and loss.",
    centersView: "Views centers as pathways through which disconnection from Essence crystallizes into felt loss.",
    passionsView: "Reads passions as chronic emotional aches echoing perceived abandonment or deficiency.",
    fixationsView: "Traces mental fixations to core beliefs about identity and survival.",
    virtuesView: "Frames virtue as natural consequence of reconnecting with the corresponding Holy Idea.",
    keyWorks: "The Spiritual Dimension of the Enneagram (2000); The Enneagram of Passions and Virtues (2005).",
    tensions: "Maitri\u2019s theological and spiritual framing resonates deeply for inner work, though secular researchers may read her language as prescriptive. House entries keep metaphysical premises optional so every reader shares one plain vocabulary.",
    houseContrast: "House notes keep metaphysical claims optional so secular and contemplative researchers share one crisp structural lexicon.",
    relatedCores: ["2", "4", "5"],
    customBlocks: []
  },
  {
    id: "luckovich",
    slug: "john-luckovich",
    author: "John Luckovich",
    tradition: "Instinctual Drive School",
    era: "2020 to Present",
    focusTag: "Instinctual Stacking",
    portraitUrl: "",
    framingNote: "Secondary historical reference. Where terms diverge, the Compendium House Page and Virtues & Fixations Glossary take precedence.",
    overview: "John Luckovich reframed contemporary instinct theory by drawing a crisp boundary between biological survival drives (Self-Preservation, Social, Sexual) and core Enneagram character fixations. His model critiques caricature-driven subtype lists in favor of observing dominant, secondary, and blind instinctual arenas independently.",
    centersView: "Draws a firm line separating survival instincts from core center fixations so neither gets conflated.",
    passionsView: "Treats passion as colored by instinctual energy flow without creating wholly separate mini-types.",
    fixationsView: "Critiques stereotype-heavy subtype profiles in favor of tracking dominant vs. blind survival drives.",
    virtuesView: "Positions presence as noticing raw instinctual urgency without acting out compulsive defense.",
    keyWorks: "The Instinctual Drives and the Enneagram (2021); collaborative lectures on instinctual stacking and blind-spot mechanics.",
    tensions: "Strict decoupling of instincts from subtypes clarifies stacking analysis, yet readers coming from Naranjo or Chestnut may find traditional counter-type contrasts underplayed. The House Library reads both lenses side by side without collapsing them.",
    houseContrast: "House Instinctual Drives adopt Luckovich\u2019s clean separation of stacking mechanics from surface personality stereotypes.",
    relatedCores: ["5", "7", "8"],
    customBlocks: []
  },
  {
    id: "chestnut",
    slug: "beatrice-chestnut",
    author: "Beatrice Chestnut",
    tradition: "Naranjo Subtype Lineage",
    era: "2013 to Present",
    focusTag: "27 Subtypes",
    portraitUrl: "",
    framingNote: "Secondary historical reference. Where terms diverge, the Compendium House Page and Virtues & Fixations Glossary take precedence.",
    overview: "Beatrice Chestnut brought Claudio Naranjo\u2019s twenty-seven subtype portraits to a broad international audience, highlighting counter-type variations where instinctual energy flips a core type\u2019s outward demeanor. Her work gives practical clarity to why two people sharing one core number can appear starkly different on the surface.",
    centersView: "Combines center triads with 27 vivid instinctual subtype portraits rooted in Naranjo\u2019s workshops.",
    passionsView: "Tracks how each passion merges with SP, SO, or SX to yield three sharply distinct expressions per core type.",
    fixationsView: "Highlights counter-type dynamics where instinct flips outward behavior against standard expectations.",
    virtuesView: "Frames growth around naming the subtype\u2019s specific distortion and stepping toward conscious counterbalance.",
    keyWorks: "The Complete Enneagram (2013); The 9 Types of Leadership (2017); The Enneagram Guide to Waking Up (2021, with Uranio Paes).",
    tensions: "Treating the 27 subtypes as sharply bounded character types can obscure core type structure and downplay secondary/blind stacking order. The Compendium preserves her counter-type tension insight while resisting rigid subtype boxing.",
    houseContrast: "Compendium retains Chestnut\u2019s counter-type insight as useful contrast while warning against over-rigid subtype boxing.",
    relatedCores: ["2", "4", "6"],
    customBlocks: []
  }
];
var DEFAULT_GLOSSARY = [
  {
    id: "calibration-1",
    term: "Calibration",
    point: "1",
    center: "Gut",
    role: "Virtue",
    houseDefinition: "Measuring reality, ethics, or craft against an internal standard so errors are corrected before they compound.",
    schoolFootnote: "Ichazo pairs Point 1 with Perfection and Serenity; Naranjo links clear discernment to ethical proportion."
  },
  {
    id: "rigorism-1",
    term: "Rigorism",
    point: "1",
    center: "Gut",
    role: "Fixation",
    houseDefinition: "Strict adherence to rules, form, or moral precision at the expense of flexibility or grace.",
    schoolFootnote: "Corresponds to Ichazo\u2019s Resentment and Riso-Hudson\u2019s punitive inner critic."
  },
  {
    id: "sovereignty-8",
    term: "Sovereignty",
    point: "8",
    center: "Gut",
    role: "Virtue",
    houseDefinition: "Self-rule, bodily autonomy, and unborrowed authority in the face of pressure.",
    schoolFootnote: "Reflects the protective clarity underlying Almaas\u2019s Holy Truth and Ichazo\u2019s Innocence."
  },
  {
    id: "overreach-8",
    term: "Overreach",
    point: "8",
    center: "Gut",
    role: "Fixation",
    houseDefinition: "Pushing force, control, or territory past natural limits; escalating before checking necessity.",
    schoolFootnote: "Maps to Naranjo\u2019s Excess/Lust and Ichazo\u2019s Vengeance fixation."
  },
  {
    id: "receptivity-9",
    term: "Receptivity",
    point: "9",
    center: "Gut",
    role: "Virtue",
    houseDefinition: "Openness to environment, others\u2019 states, and whole-field patterns without immediate resistance.",
    schoolFootnote: "Mirrors the unhurried spaciousness behind Ichazo\u2019s Right Action and Almaas\u2019s Holy Love."
  },
  {
    id: "inertia-9",
    term: "Inertia",
    point: "9",
    center: "Gut",
    role: "Fixation",
    houseDefinition: "Resistance to motion or change; staying parked in comfort, habit, or deferral until forced out.",
    schoolFootnote: "Parallel to Ichazo\u2019s Indolence and Naranjo\u2019s psychological sloth."
  },
  {
    id: "attunement-2",
    term: "Attunement",
    point: "2",
    center: "Heart",
    role: "Virtue",
    houseDefinition: "Perceiving another person\u2019s needs, mood, or relational bids with high sensitivity.",
    schoolFootnote: "Corresponds to the clean empathetic presence beneath Ichazo\u2019s Humility."
  },
  {
    id: "indebtedness-2",
    term: "Indebtedness",
    point: "2",
    center: "Heart",
    role: "Fixation",
    houseDefinition: "Organizing connection around obligation, unspoken favors, or earned belonging.",
    schoolFootnote: "Links to Ichazo\u2019s Flattery and Naranjo\u2019s manipulative Pride."
  },
  {
    id: "efficacy-3",
    term: "Efficacy",
    point: "3",
    center: "Heart",
    role: "Virtue",
    houseDefinition: "Translating goals into visible results, competence, and adaptable execution.",
    schoolFootnote: "Aligns with grounded Veracity when execution serves genuine truth."
  },
  {
    id: "artifice-3",
    term: "Artifice",
    point: "3",
    center: "Heart",
    role: "Fixation",
    houseDefinition: "Curating persona, polish, or presentation to match an audience\u2019s metric of success.",
    schoolFootnote: "Echoes Ichazo\u2019s Vanity and Naranjo\u2019s self-deceiving marketing orientation."
  },
  {
    id: "interiority-4",
    term: "Interiority",
    point: "4",
    center: "Heart",
    role: "Virtue",
    houseDefinition: "Sustained attention to private depth, longing, and symbolic meaning.",
    schoolFootnote: "Parallels Almaas\u2019s Holy Origin and the emotional honesty of Equanimity."
  },
  {
    id: "estrangement-4",
    term: "Estrangement",
    point: "4",
    center: "Heart",
    role: "Fixation",
    houseDefinition: "Experiencing oneself or one\u2019s life as fundamentally apart, missing, or unmirrored.",
    schoolFootnote: "Reflects Ichazo\u2019s Melancholy and Naranjo\u2019s comparative Envy."
  },
  {
    id: "lucidity-5",
    term: "Lucidity",
    point: "5",
    center: "Head",
    role: "Virtue",
    houseDefinition: "Clear, unsentimental diagnosis and conceptual separation from noise.",
    schoolFootnote: "Resonates with Ichazo\u2019s Non-Attachment and Almaas\u2019s Holy Omniscience."
  },
  {
    id: "insularity-5",
    term: "Insularity",
    point: "5",
    center: "Head",
    role: "Fixation",
    houseDefinition: "Sealing off energy, attention, and life space to protect finite reserves from demand.",
    schoolFootnote: "Maps to Ichazo\u2019s Stinginess and Naranjo\u2019s avaricious withdrawal."
  },
  {
    id: "verification-6",
    term: "Verification",
    point: "6",
    center: "Head",
    role: "Virtue",
    houseDefinition: "Testing claims, loyalties, and blind spots before placing weight on them.",
    schoolFootnote: "Expresses the sober discernment underlying Ichazo\u2019s Courage and Faith."
  },
  {
    id: "hyper-vigilance-6",
    term: "Hyper-Vigilance",
    point: "6",
    center: "Head",
    role: "Fixation",
    houseDefinition: "Sustained threat-scanning and mental rehearsal that treats safety as temporary.",
    schoolFootnote: "Corresponds to Ichazo\u2019s Cowardice and Riso-Hudson\u2019s anxious projection."
  },
  {
    id: "synthesis-7",
    term: "Synthesis",
    point: "7",
    center: "Head",
    role: "Virtue",
    houseDefinition: "Connecting disparate ideas, scenarios, and fields into workable forward motion.",
    schoolFootnote: "Pairs with Ichazo\u2019s Sobriety and Holy Plan when curiosity stays anchored."
  },
  {
    id: "dispersion-7",
    term: "Dispersion",
    point: "7",
    center: "Head",
    role: "Fixation",
    houseDefinition: "Spreading focus across options, escapes, or plans to avoid constraint or pain.",
    schoolFootnote: "Reflects Ichazo\u2019s Planning and Naranjo\u2019s Gluttony."
  }
];
var DEFAULT_MATRIX = [
  {
    core: "1",
    center: "Gut",
    pairLabel: "Calibration / Rigorism",
    houseVirtue: "Proportion, ethical discernment, and refining real error before it compounds.",
    houseFixation: "Moral rigidity and veiled resentment when actuality misses the internal rule.",
    schoolFootnote: "Ichazo: Resentment / Serenity. Naranjo: Reaction formation."
  },
  {
    core: "2",
    center: "Heart",
    pairLabel: "Attunement / Indebtedness",
    houseVirtue: "Direct relational responsiveness without keeping an unspoken score.",
    houseFixation: "Securing belonging through favors, compliance, and hidden obligation.",
    schoolFootnote: "Ichazo: Flattery / Humility. Naranjo: Pride."
  },
  {
    core: "3",
    center: "Heart",
    pairLabel: "Efficacy / Artifice",
    houseVirtue: "Competent, candid execution aligned with objective reality.",
    houseFixation: "Editing persona and output to mirror whatever metric buys status.",
    schoolFootnote: "Ichazo: Vanity / Veracity. Naranjo: Deceit."
  },
  {
    core: "4",
    center: "Heart",
    pairLabel: "Interiority / Estrangement",
    houseVirtue: "Unsparing emotional honesty and sustained contact with symbolic depth.",
    houseFixation: "Turning perceived difference into permanent exile and comparative lack.",
    schoolFootnote: "Ichazo: Melancholy / Equanimity. Naranjo: Envy."
  },
  {
    core: "5",
    center: "Head",
    pairLabel: "Lucidity / Insularity",
    houseVirtue: "Unsentimental structural clarity separated cleanly from reactive noise.",
    houseFixation: "Hoarding energy and postponing contact inside barricaded mental models.",
    schoolFootnote: "Ichazo: Stinginess / Non-Attachment. Naranjo: Avarice."
  },
  {
    core: "6",
    center: "Head",
    pairLabel: "Verification / Hyper-Vigilance",
    houseVirtue: "Reliable testing of evidence, structure, and unspoken risk.",
    houseFixation: "Endless threat rehearsal that undermines trust in present ground.",
    schoolFootnote: "Ichazo: Cowardice / Courage. Naranjo: Fear & projection."
  },
  {
    core: "7",
    center: "Head",
    pairLabel: "Synthesis / Dispersion",
    houseVirtue: "Agile integration of distant ideas into durable forward movement.",
    houseFixation: "Keeping every escape hatch ajar to outrun limitation or flatness.",
    schoolFootnote: "Ichazo: Planning / Sobriety. Naranjo: Gluttony."
  },
  {
    core: "8",
    center: "Gut",
    pairLabel: "Sovereignty / Overreach",
    houseVirtue: "Unborrowed authority and direct embodied candor under pressure.",
    houseFixation: "Escalating force and control prematurely to deny vulnerability.",
    schoolFootnote: "Ichazo: Vengeance / Innocence. Naranjo: Lust & denial."
  },
  {
    core: "9",
    center: "Gut",
    pairLabel: "Receptivity / Inertia",
    houseVirtue: "Calm whole-field awareness that takes decisive action when needed.",
    houseFixation: "Dimming sharp personal desire to stay cushioned inside familiar routine.",
    schoolFootnote: "Ichazo: Indolence / Action. Naranjo: Sloth."
  }
];
function normalizeLegacyFrameworkTerms(value) {
  if (Array.isArray(value)) {
    value.forEach(normalizeLegacyFrameworkTerms);
    return;
  }
  if (!value || typeof value !== "object") return;
  const record = value;
  for (const [key, child] of Object.entries(record)) {
    const stableKey = key.toLowerCase();
    if (typeof child === "string" && !["id", "slug", "code", "url", "src", "path"].includes(stableKey) && !stableKey.endsWith("url")) {
      record[key] = child.replace(/\bCompendium House Page\b/gi, "Enneagram of Ideas page").replace(/\bHouse Page\b/gi, "Enneagram of Ideas").replace(/\bHouse Framework\b/gi, "Compendium Framework").replace(/\bHouse Notes\b/gi, "Compendium notes").replace(/\bHouse Note\b/gi, "Compendium Note").replace(/\bHouse Definitions\b/gi, "Compendium definitions").replace(/\bHouse Definition\b/gi, "Compendium definition").replace(/\bHouse Reading\b/gi, "Compendium reading").replace(/\bHouse Vocabulary\b/gi, "Compendium vocabulary").replace(/\bHouse Entries\b/gi, "Compendium entries").replace(/\bHouse Library\b/gi, "Compendium Library").replace(/\bHouse Instinctual Drives\b/gi, "Compendium Instinctual Drives").replace(/\bHouse Thesis\b/gi, "Compendium Thesis").replace(/\bHouse Glossary\b/gi, "Compendium Glossary").replace(/\bHouse Tensions\b/gi, "Compendium Tensions").replace(/\bHouse Virtue Reading\b/gi, "Compendium Virtue Reading").replace(/\bHouse Fixation Reading\b/gi, "Compendium Fixation Reading").replace(/\bHouse\b/gi, "Compendium Framework");
    } else {
      normalizeLegacyFrameworkTerms(child);
    }
  }
}
function cloneDefaults() {
  const defaults = {
    header: { ...DEFAULT_HEADER },
    cardLabels: DEFAULT_CARD_LABELS.map((c) => ({ ...c })),
    triads: DEFAULT_TRIADS.map((system) => ({
      ...system,
      groups: system.groups.map((group) => ({
        ...group,
        points: [...group.points]
      }))
    })),
    coreTypes: DEFAULT_CORE_TYPES.map((c) => ({ ...c })),
    wings: DEFAULT_WINGS.map((w) => ({ ...w })),
    instincts: DEFAULT_INSTINCTS.map((i) => ({ ...i })),
    house: {
      ...DEFAULT_HOUSE_PAGE,
      blocks: DEFAULT_HOUSE_PAGE.blocks.map((b) => ({ ...b }))
    },
    perspectives: DEFAULT_PERSPECTIVES.map((p) => ({ ...p })),
    glossary: DEFAULT_GLOSSARY.map((g) => ({ ...g })),
    matrix: DEFAULT_MATRIX.map((m) => ({ ...m })),
    tritypes: getDefaultTrifixContent()
  };
  normalizeLegacyFrameworkTerms(defaults);
  return defaults;
}
function getDefaultLibraryV2() {
  return cloneDefaults();
}
function safeStr(val, fallback, maxLen = 2e3) {
  if (typeof val !== "string") return fallback;
  const trimmed = val.trim();
  return trimmed ? trimmed.slice(0, maxLen) : fallback;
}
function isCoreType(value) {
  return typeof value === "string" && ["1", "2", "3", "4", "5", "6", "7", "8", "9"].includes(value);
}
function applyLegacyGlossaryArray(target, rawGlossaryGroups) {
  if (!Array.isArray(rawGlossaryGroups)) return target;
  const defs = /* @__PURE__ */ new Map();
  for (const group of rawGlossaryGroups) {
    if (!group || typeof group !== "object") continue;
    const terms = group.terms;
    if (!Array.isArray(terms)) continue;
    for (const term of terms) {
      if (!term || typeof term !== "object") continue;
      const t = term;
      if (typeof t.id === "string" && typeof t.definition === "string" && t.definition.trim()) {
        defs.set(t.id, t.definition.trim().slice(0, 800));
      }
    }
  }
  if (defs.size === 0) return target;
  return target.map(
    (entry) => defs.has(entry.id) ? { ...entry, houseDefinition: defs.get(entry.id) } : entry
  );
}
function sanitizeLibraryV2State(raw) {
  const defaults = cloneDefaults();
  if (!raw || typeof raw !== "object") return defaults;
  const obj = raw;
  if (obj.header && typeof obj.header === "object") {
    const h = obj.header;
    defaults.header = {
      kicker: safeStr(h.kicker, defaults.header.kicker, 120),
      title: safeStr(h.title, defaults.header.title, 120),
      subtitle: safeStr(h.subtitle, defaults.header.subtitle, 360)
    };
  }
  if (Array.isArray(obj.triads)) {
    const patches = /* @__PURE__ */ new Map();
    for (const item of obj.triads) {
      if (item && typeof item === "object" && typeof item.id === "string") {
        patches.set(item.id, item);
      }
    }
    defaults.triads = defaults.triads.map((base) => {
      const patch = patches.get(base.id);
      if (!patch) return base;
      const groupPatches = /* @__PURE__ */ new Map();
      if (Array.isArray(patch.groups)) {
        for (const item of patch.groups) {
          if (item && typeof item === "object" && typeof item.id === "string") {
            groupPatches.set(item.id, item);
          }
        }
      }
      return {
        ...base,
        title: safeStr(patch.title, base.title, 140),
        description: typeof patch.description === "string" ? patch.description.trim().slice(0, 1200) : base.description,
        groups: base.groups.map((group) => {
          const groupPatch = groupPatches.get(group.id);
          if (!groupPatch) return group;
          const points = Array.isArray(groupPatch.points) ? groupPatch.points.filter(isCoreType) : [];
          return {
            ...group,
            label: safeStr(groupPatch.label, group.label, 80),
            points: points.length === 3 && new Set(points).size === 3 ? points : [...group.points],
            description: safeStr(groupPatch.description, group.description, 800)
          };
        })
      };
    });
  }
  if (Array.isArray(obj.coreTypes)) {
    const patchByType = /* @__PURE__ */ new Map();
    for (const item of obj.coreTypes) {
      if (item && typeof item === "object" && typeof item.type === "string") {
        patchByType.set(item.type, item);
      }
    }
    defaults.coreTypes = defaults.coreTypes.map((base) => {
      const p = patchByType.get(base.type);
      if (!p) return base;
      return {
        ...base,
        label: safeStr(p.label, base.label, 60),
        epithet: safeStr(p.epithet, base.epithet, 100),
        coreFixation: safeStr(p.coreFixation, base.coreFixation, 140),
        virtue: safeStr(p.virtue, base.virtue, 80),
        passion: safeStr(p.passion, base.passion, 100),
        defenseMechanism: safeStr(p.defenseMechanism, base.defenseMechanism, 100),
        arrowNote: safeStr(p.arrowNote, base.arrowNote, 600),
        houseSummary: safeStr(p.houseSummary, base.houseSummary, 1e3),
        schoolFootnote: safeStr(p.schoolFootnote, base.schoolFootnote, 600),
        attribution: safeStr(p.attribution, base.attribution, 80)
      };
    });
  }
  if (Array.isArray(obj.wings)) {
    const patchByCode = /* @__PURE__ */ new Map();
    for (const item of obj.wings) {
      if (item && typeof item === "object" && typeof item.code === "string") {
        patchByCode.set(item.code, item);
      }
    }
    defaults.wings = defaults.wings.map((base) => {
      const p = patchByCode.get(base.code);
      if (!p) return base;
      return {
        ...base,
        title: safeStr(p.title, base.title, 100),
        pacing: safeStr(p.pacing, base.pacing, 160),
        tone: safeStr(p.tone, base.tone, 160),
        expressionShift: safeStr(p.expressionShift, base.expressionShift, 600),
        unchangedCore: safeStr(p.unchangedCore, base.unchangedCore, 600),
        attribution: safeStr(p.attribution, base.attribution, 80)
      };
    });
  }
  if (Array.isArray(obj.instincts)) {
    const patchById = /* @__PURE__ */ new Map();
    for (const item of obj.instincts) {
      if (item && typeof item === "object" && typeof item.id === "string") {
        patchById.set(item.id, item);
      }
    }
    defaults.instincts = defaults.instincts.map((base) => {
      const p = patchById.get(base.id);
      if (!p) return base;
      return {
        ...base,
        name: safeStr(p.name, base.name, 80),
        primaryArena: safeStr(p.primaryArena, base.primaryArena, 260),
        houseThesis: safeStr(p.houseThesis, base.houseThesis, 1e3),
        stackingMechanics: safeStr(p.stackingMechanics, base.stackingMechanics, 800),
        counterTypeTension: safeStr(p.counterTypeTension, base.counterTypeTension, 600),
        blindSpotCost: safeStr(p.blindSpotCost, base.blindSpotCost, 500),
        schoolFootnote: safeStr(p.schoolFootnote, base.schoolFootnote, 600)
      };
    });
  }
  if (obj.house && typeof obj.house === "object") {
    const h = obj.house;
    let blocks = defaults.house.blocks;
    if (Array.isArray(h.blocks)) {
      const validKinds = [
        "thesis",
        "principle",
        "note",
        "observation"
      ];
      blocks = h.blocks.filter((x) => Boolean(x && typeof x === "object")).map((x, idx) => ({
        id: safeStr(x.id, `house-block-${idx + 1}`, 80),
        kind: validKinds.includes(x.kind) ? x.kind : "note",
        label: safeStr(x.label, "House Note", 60),
        heading: safeStr(x.heading, "Untitled Note", 180),
        body: safeStr(x.body, "", 2400),
        order: typeof x.order === "number" && Number.isFinite(x.order) ? x.order : idx
      })).sort((a, b) => a.order - b.order).map((b, i) => ({ ...b, order: i }));
    }
    defaults.house = {
      eyebrow: safeStr(h.eyebrow, defaults.house.eyebrow, 120),
      title: safeStr(h.title, defaults.house.title, 140),
      lead: safeStr(h.lead, defaults.house.lead, 500),
      blocks
    };
  }
  if (Array.isArray(obj.perspectives)) {
    const patchById = /* @__PURE__ */ new Map();
    for (const item of obj.perspectives) {
      if (item && typeof item === "object" && typeof item.id === "string") {
        patchById.set(item.id, item);
      }
    }
    defaults.perspectives = defaults.perspectives.map((base) => {
      const p = patchById.get(base.id);
      if (!p) return base;
      const customBlocks = Array.isArray(p.customBlocks) ? p.customBlocks.filter((b) => Boolean(b && typeof b === "object")).map((b, idx) => ({
        id: safeStr(b.id, `${base.id}-block-${idx + 1}`, 64),
        label: safeStr(b.label, "Note", 60),
        heading: safeStr(b.heading, "Untitled Section", 120),
        body: safeStr(b.body, "", 2400),
        order: typeof b.order === "number" && Number.isFinite(b.order) ? b.order : idx
      })).sort((a, b) => a.order - b.order).map((b, i) => ({ ...b, order: i })) : base.customBlocks ?? [];
      const relatedCores = Array.isArray(p.relatedCores) ? p.relatedCores.filter(
        (c) => typeof c === "string" && ["1", "2", "3", "4", "5", "6", "7", "8", "9"].includes(c)
      ) : base.relatedCores ?? [];
      return {
        ...base,
        slug: safeStr(p.slug, base.slug ?? base.id, 80),
        author: safeStr(p.author, base.author, 80),
        tradition: safeStr(p.tradition, base.tradition, 100),
        era: safeStr(p.era, base.era, 60),
        focusTag: safeStr(p.focusTag, base.focusTag ?? "Secondary School", 60),
        portraitUrl: safeStr(p.portraitUrl, base.portraitUrl ?? "", 500),
        framingNote: safeStr(p.framingNote, base.framingNote ?? "", 360),
        overview: safeStr(p.overview, base.overview ?? "", 2400),
        centersView: safeStr(p.centersView, base.centersView, 800),
        passionsView: safeStr(p.passionsView, base.passionsView, 800),
        fixationsView: safeStr(p.fixationsView, base.fixationsView, 800),
        virtuesView: safeStr(p.virtuesView, base.virtuesView, 800),
        keyWorks: safeStr(p.keyWorks, base.keyWorks ?? "", 1200),
        tensions: safeStr(p.tensions, base.tensions ?? "", 1400),
        houseContrast: safeStr(p.houseContrast, base.houseContrast, 800),
        relatedCores,
        customBlocks
      };
    });
  }
  if (Array.isArray(obj.glossary)) {
    const first = obj.glossary[0];
    if (first && typeof first === "object" && "terms" in first) {
      defaults.glossary = applyLegacyGlossaryArray(defaults.glossary, obj.glossary);
    } else {
      const patchById = /* @__PURE__ */ new Map();
      for (const item of obj.glossary) {
        if (item && typeof item === "object" && typeof item.id === "string") {
          patchById.set(item.id, item);
        }
      }
      defaults.glossary = defaults.glossary.map((base) => {
        const p = patchById.get(base.id);
        if (!p) return base;
        return {
          ...base,
          houseDefinition: safeStr(
            p.houseDefinition ?? p.definition,
            base.houseDefinition,
            800
          ),
          schoolFootnote: safeStr(p.schoolFootnote, base.schoolFootnote, 600)
        };
      });
    }
  }
  if (Array.isArray(obj.matrix)) {
    const patchByCore = /* @__PURE__ */ new Map();
    for (const item of obj.matrix) {
      if (item && typeof item === "object" && typeof item.core === "string") {
        patchByCore.set(item.core, item);
      }
    }
    defaults.matrix = defaults.matrix.map((base) => {
      const p = patchByCore.get(base.core);
      if (!p) return base;
      return {
        ...base,
        pairLabel: safeStr(p.pairLabel, base.pairLabel, 100),
        houseVirtue: safeStr(p.houseVirtue, base.houseVirtue, 400),
        houseFixation: safeStr(p.houseFixation, base.houseFixation, 400),
        schoolFootnote: safeStr(p.schoolFootnote, base.schoolFootnote, 400)
      };
    });
  }
  if (Array.isArray(obj.cardLabels)) {
    const patchById = /* @__PURE__ */ new Map();
    for (const item of obj.cardLabels) {
      if (item && typeof item === "object" && typeof item.id === "string") {
        patchById.set(item.id, item);
      }
    }
    defaults.cardLabels = defaults.cardLabels.map((base) => {
      const p = patchById.get(base.id);
      if (!p) return base;
      return {
        ...base,
        label: safeStr(p.label, base.label, 80),
        short: safeStr(p.short, base.short, 32),
        subtitle: safeStr(p.subtitle, base.subtitle, 100)
      };
    });
  }
  if (obj.tritypes && typeof obj.tritypes === "object") {
    defaults.tritypes = sanitizeTrifixContentState(obj.tritypes);
  }
  normalizeLegacyFrameworkTerms(defaults);
  return defaults;
}

// src/lib/fontPairings.ts
var import_react = require("react");
var MONO_CSS = '"IBM Plex Mono", ui-monospace, SFMono-Regular, monospace';
var DEFAULT_GOOGLE_FONTS_URL = "https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;500&family=Newsreader:ital,opsz,wght@0,6..72,400..700;1,6..72,400..600&family=Source+Serif+4:ital,opsz,wght@0,8..60,400..700;1,8..60,400..700&display=swap";
var FONT_PAIRINGS = [
  {
    id: "compendium-default",
    name: "Compendium Classic",
    tagline: "Original broadsheet serif pairing with crisp technical mono metadata.",
    displayLabel: "Newsreader",
    bodyLabel: "Source Serif 4",
    monoLabel: "IBM Plex Mono",
    displayCss: '"Newsreader", "Source Serif 4", Georgia, "Times New Roman", serif',
    bodyCss: '"Source Serif 4", "Newsreader", Georgia, "Times New Roman", serif',
    monoCss: MONO_CSS,
    canvasDisplayStack: '"Newsreader", "Source Serif 4", Georgia, "Times New Roman", serif',
    canvasBodyStack: '"Source Serif 4", "Newsreader", Georgia, "Times New Roman", serif',
    canvasMonoStack: MONO_CSS,
    displayScale: 1,
    bodyScale: 1,
    googleFontsUrl: DEFAULT_GOOGLE_FONTS_URL,
    displayFamilyName: "Newsreader",
    bodyFamilyName: "Source Serif 4"
  },
  {
    id: "broadsheet-chronicle",
    name: "Broadsheet Chronicle",
    tagline: "Literary editorial headline with warm calligraphic Lora text.",
    displayLabel: "Newsreader",
    bodyLabel: "Lora",
    monoLabel: "IBM Plex Mono",
    displayCss: '"Newsreader", "Lora", Georgia, "Times New Roman", serif',
    bodyCss: '"Lora", "Newsreader", Georgia, "Times New Roman", serif',
    monoCss: MONO_CSS,
    canvasDisplayStack: '"Newsreader", "Lora", Georgia, "Times New Roman", serif',
    canvasBodyStack: '"Lora", "Newsreader", Georgia, "Times New Roman", serif',
    canvasMonoStack: MONO_CSS,
    displayScale: 1,
    bodyScale: 0.98,
    googleFontsUrl: "https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;500&family=Lora:ital,wght@0,400..700;1,400..600&family=Newsreader:ital,opsz,wght@0,6..72,400..700;1,6..72,400..600&display=swap",
    displayFamilyName: "Newsreader",
    bodyFamilyName: "Lora"
  },
  {
    id: "morning-dispatch",
    name: "Morning Dispatch",
    tagline: "High-contrast 18th-century display titling paired with grounded Source Serif.",
    displayLabel: "Playfair Display",
    bodyLabel: "Source Serif 4",
    monoLabel: "IBM Plex Mono",
    displayCss: '"Playfair Display", "Source Serif 4", Georgia, "Times New Roman", serif',
    bodyCss: '"Source Serif 4", Georgia, "Times New Roman", serif',
    monoCss: MONO_CSS,
    canvasDisplayStack: '"Playfair Display", "Source Serif 4", Georgia, "Times New Roman", serif',
    canvasBodyStack: '"Source Serif 4", Georgia, "Times New Roman", serif',
    canvasMonoStack: MONO_CSS,
    displayScale: 0.96,
    bodyScale: 1,
    googleFontsUrl: "https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;500&family=Playfair+Display:ital,wght@0,500..700;1,500..700&family=Source+Serif+4:ital,opsz,wght@0,8..60,400..700;1,8..60,400..700&display=swap",
    displayFamilyName: "Playfair Display",
    bodyFamilyName: "Source Serif 4"
  },
  {
    id: "ledger-wire",
    name: "Ledger & Wire",
    tagline: "Structured slab-leaning IBM Plex Serif headings with crisp Newsreader body.",
    displayLabel: "IBM Plex Serif",
    bodyLabel: "Newsreader",
    monoLabel: "IBM Plex Mono",
    displayCss: '"IBM Plex Serif", "Newsreader", Georgia, "Times New Roman", serif',
    bodyCss: '"Newsreader", "IBM Plex Serif", Georgia, "Times New Roman", serif',
    monoCss: MONO_CSS,
    canvasDisplayStack: '"IBM Plex Serif", "Newsreader", Georgia, "Times New Roman", serif',
    canvasBodyStack: '"Newsreader", "IBM Plex Serif", Georgia, "Times New Roman", serif',
    canvasMonoStack: MONO_CSS,
    displayScale: 0.94,
    bodyScale: 1.02,
    googleFontsUrl: "https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;500&family=IBM+Plex+Serif:ital,wght@0,400;0,500;0,600;0,700;1,400;1,600&family=Newsreader:ital,opsz,wght@0,6..72,400..700;1,6..72,400..600&display=swap",
    displayFamilyName: "IBM Plex Serif",
    bodyFamilyName: "Newsreader"
  },
  {
    id: "continental-folio",
    name: "Continental Folio",
    tagline: "Refined archival Garamond display set over sturdy Libre Baskerville copy.",
    displayLabel: "Cormorant Garamond",
    bodyLabel: "Libre Baskerville",
    monoLabel: "IBM Plex Mono",
    displayCss: '"Cormorant Garamond", "Libre Baskerville", Georgia, "Times New Roman", serif',
    bodyCss: '"Libre Baskerville", "Source Serif 4", Georgia, "Times New Roman", serif',
    monoCss: MONO_CSS,
    canvasDisplayStack: '"Cormorant Garamond", "Libre Baskerville", Georgia, "Times New Roman", serif',
    canvasBodyStack: '"Libre Baskerville", "Source Serif 4", Georgia, "Times New Roman", serif',
    canvasMonoStack: MONO_CSS,
    displayScale: 1.06,
    bodyScale: 0.92,
    googleFontsUrl: "https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,500;0,600;0,700;1,500;1,600&family=IBM+Plex+Mono:wght@400;500&family=Libre+Baskerville:ital,wght@0,400;0,700;1,400&display=swap",
    displayFamilyName: "Cormorant Garamond",
    bodyFamilyName: "Libre Baskerville"
  }
];
var FONT_PAIRING_MAP = Object.fromEntries(
  FONT_PAIRINGS.map((p) => [p.id, p])
);
function isFontPairingId(val) {
  return typeof val === "string" && val in FONT_PAIRING_MAP;
}
function sanitizeStudioFontPairingId(val) {
  if (val === "publication") return "publication";
  return isFontPairingId(val) ? val : "publication";
}

// src/lib/carouselStore.ts
var DEFAULT_FEATURING_BACKGROUND_COLOR = "#000000";
var DEFAULT_CAROUSEL_EFFECTS = {
  paperGrain: false,
  vignette: false,
  folioHairlines: false,
  mediaTreatment: "sepia",
  edgeFeather: false,
  transition: "cut",
  transitionDurationSec: 0.45,
  kineticType: "none"
};
var SLIDE_DIM_MIN = 240;
var SLIDE_DIM_MAX = 4096;
var VALID_PRESETS = /* @__PURE__ */ new Set([
  "ig-carousel",
  "ig-story",
  "yt-classic",
  "yt-thumb",
  "yt-short",
  "yt-endcard",
  "custom"
]);
var VALID_MEDIA_FIT_MODES = /* @__PURE__ */ new Set(["cover", "contain", "fill", "crop"]);
function clampSlideDim(raw, fallback) {
  if (typeof raw !== "number" || !Number.isFinite(raw)) return fallback;
  return Math.max(SLIDE_DIM_MIN, Math.min(SLIDE_DIM_MAX, Math.round(raw)));
}
function sanitizeMediaTransform(raw) {
  if (!raw || typeof raw !== "object") return void 0;
  const t = raw;
  const width = typeof t.width === "number" && Number.isFinite(t.width) ? Math.max(32, Math.min(SLIDE_DIM_MAX, Math.round(t.width))) : null;
  const height = typeof t.height === "number" && Number.isFinite(t.height) ? Math.max(32, Math.min(SLIDE_DIM_MAX, Math.round(t.height))) : null;
  if (width === null || height === null) return void 0;
  const x = typeof t.x === "number" && Number.isFinite(t.x) ? Math.max(-SLIDE_DIM_MAX, Math.min(SLIDE_DIM_MAX, Math.round(t.x))) : 0;
  const y = typeof t.y === "number" && Number.isFinite(t.y) ? Math.max(-SLIDE_DIM_MAX, Math.min(SLIDE_DIM_MAX, Math.round(t.y))) : 0;
  const rotationRaw = typeof t.rotation === "number" && Number.isFinite(t.rotation) ? t.rotation : 0;
  const rotation = (Math.round(rotationRaw * 10) / 10 % 360 + 360) % 360;
  return {
    x,
    y,
    width,
    height,
    rotation,
    lockAspect: typeof t.lockAspect === "boolean" ? t.lockAspect : true
  };
}
var VALID_FONT_ROLES = /* @__PURE__ */ new Set(["display", "body", "mono"]);
var VALID_TEXT_ALIGNS = /* @__PURE__ */ new Set(["left", "center", "right"]);
var VALID_FONT_WEIGHTS = /* @__PURE__ */ new Set([400, 500, 600, 700]);
function sanitizeHexOrColor(raw) {
  if (typeof raw !== "string") return void 0;
  const trimmed = raw.trim();
  if (!trimmed) return "";
  if (/^#[0-9a-fA-F]{3,8}$/.test(trimmed)) return trimmed;
  if (/^rgba?\(\s*[\d.\s,%]+\)$/.test(trimmed)) return trimmed;
  return void 0;
}
function sanitizeTextOverride(raw) {
  if (!raw || typeof raw !== "object") return void 0;
  const o = raw;
  const out = {};
  if (typeof o.fontRole === "string" && VALID_FONT_ROLES.has(o.fontRole)) {
    out.fontRole = o.fontRole;
  }
  if (typeof o.fontSize === "number" && Number.isFinite(o.fontSize)) {
    out.fontSize = Math.max(8, Math.min(280, Math.round(o.fontSize * 2) / 2));
  }
  if (typeof o.fontWeight === "number" && VALID_FONT_WEIGHTS.has(o.fontWeight)) {
    out.fontWeight = o.fontWeight;
  }
  if (typeof o.italic === "boolean") out.italic = o.italic;
  if (typeof o.uppercase === "boolean") out.uppercase = o.uppercase;
  const color = sanitizeHexOrColor(o.color);
  if (color !== void 0 && color !== "") out.color = color;
  if (typeof o.align === "string" && VALID_TEXT_ALIGNS.has(o.align)) {
    out.align = o.align;
  }
  if (typeof o.tracking === "number" && Number.isFinite(o.tracking)) {
    out.tracking = Math.max(-4, Math.min(32, Math.round(o.tracking * 2) / 2));
  }
  if (typeof o.lineHeight === "number" && Number.isFinite(o.lineHeight)) {
    out.lineHeight = Math.max(0.8, Math.min(2.6, Math.round(o.lineHeight * 100) / 100));
  }
  const bgColor = sanitizeHexOrColor(o.bgColor);
  if (bgColor !== void 0) out.bgColor = bgColor;
  const borderColor = sanitizeHexOrColor(o.borderColor);
  if (borderColor !== void 0) out.borderColor = borderColor;
  if (typeof o.paddingX === "number" && Number.isFinite(o.paddingX)) {
    out.paddingX = Math.max(0, Math.min(80, Math.round(o.paddingX)));
  }
  if (typeof o.paddingY === "number" && Number.isFinite(o.paddingY)) {
    out.paddingY = Math.max(0, Math.min(80, Math.round(o.paddingY)));
  }
  if (typeof o.x === "number" && Number.isFinite(o.x)) {
    out.x = Math.max(-SLIDE_DIM_MAX, Math.min(SLIDE_DIM_MAX, Math.round(o.x)));
  }
  if (typeof o.y === "number" && Number.isFinite(o.y)) {
    out.y = Math.max(-SLIDE_DIM_MAX, Math.min(SLIDE_DIM_MAX, Math.round(o.y)));
  }
  if (typeof o.width === "number" && Number.isFinite(o.width)) {
    out.width = Math.max(24, Math.min(SLIDE_DIM_MAX, Math.round(o.width)));
  }
  if (typeof o.height === "number" && Number.isFinite(o.height)) {
    out.height = Math.max(16, Math.min(SLIDE_DIM_MAX, Math.round(o.height)));
  }
  if (typeof o.rotation === "number" && Number.isFinite(o.rotation)) {
    let r = Math.round(o.rotation * 10) / 10;
    while (r > 180) r -= 360;
    while (r <= -180) r += 360;
    out.rotation = r;
  }
  if (typeof o.hidden === "boolean") out.hidden = o.hidden;
  return Object.keys(out).length > 0 ? out : void 0;
}
function sanitizeTextOverrides(raw) {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return void 0;
  const src = raw;
  const out = {};
  for (const key of Object.keys(src).slice(0, 48)) {
    const cleanKey = cleanText(key, "", 64);
    if (!cleanKey) continue;
    const cleaned = sanitizeTextOverride(src[key]);
    if (cleaned) out[cleanKey] = cleaned;
  }
  return Object.keys(out).length > 0 ? out : void 0;
}
function sanitizeCustomTextBoxes(raw) {
  if (!Array.isArray(raw)) return void 0;
  const items = [];
  for (const entry of raw.slice(0, 24)) {
    if (!entry || typeof entry !== "object") continue;
    const t = entry;
    const id = cleanText(t.id, "", 64);
    if (!id) continue;
    const fontRole = typeof t.fontRole === "string" && VALID_FONT_ROLES.has(t.fontRole) ? t.fontRole : "display";
    const align = typeof t.align === "string" && VALID_TEXT_ALIGNS.has(t.align) ? t.align : "center";
    const fontWeight = typeof t.fontWeight === "number" && VALID_FONT_WEIGHTS.has(t.fontWeight) ? t.fontWeight : 600;
    const rotationRaw = typeof t.rotation === "number" && Number.isFinite(t.rotation) ? t.rotation : 0;
    let rotation = Math.round(rotationRaw * 10) / 10;
    while (rotation > 180) rotation -= 360;
    while (rotation <= -180) rotation += 360;
    items.push({
      id,
      text: typeof t.text === "string" ? t.text.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "").slice(0, 600) : "Custom Text",
      x: typeof t.x === "number" && Number.isFinite(t.x) ? Math.max(-SLIDE_DIM_MAX, Math.min(SLIDE_DIM_MAX, Math.round(t.x))) : 120,
      y: typeof t.y === "number" && Number.isFinite(t.y) ? Math.max(-SLIDE_DIM_MAX, Math.min(SLIDE_DIM_MAX, Math.round(t.y))) : 120,
      width: typeof t.width === "number" && Number.isFinite(t.width) ? Math.max(24, Math.min(SLIDE_DIM_MAX, Math.round(t.width))) : 420,
      height: typeof t.height === "number" && Number.isFinite(t.height) ? Math.max(16, Math.min(SLIDE_DIM_MAX, Math.round(t.height))) : 64,
      rotation,
      hidden: typeof t.hidden === "boolean" ? t.hidden : false,
      fontRole,
      fontSize: typeof t.fontSize === "number" && Number.isFinite(t.fontSize) ? Math.max(8, Math.min(280, Math.round(t.fontSize * 2) / 2)) : 36,
      fontWeight,
      italic: typeof t.italic === "boolean" ? t.italic : false,
      uppercase: typeof t.uppercase === "boolean" ? t.uppercase : false,
      color: sanitizeHexOrColor(t.color) || "#FCF9F2",
      align,
      tracking: typeof t.tracking === "number" && Number.isFinite(t.tracking) ? Math.max(-4, Math.min(32, Math.round(t.tracking * 2) / 2)) : 0,
      lineHeight: typeof t.lineHeight === "number" && Number.isFinite(t.lineHeight) ? Math.max(0.8, Math.min(2.6, Math.round(t.lineHeight * 100) / 100)) : 1.18,
      bgColor: sanitizeHexOrColor(t.bgColor) ?? "",
      borderColor: sanitizeHexOrColor(t.borderColor) ?? "",
      paddingX: typeof t.paddingX === "number" && Number.isFinite(t.paddingX) ? Math.max(0, Math.min(80, Math.round(t.paddingX))) : 8,
      paddingY: typeof t.paddingY === "number" && Number.isFinite(t.paddingY) ? Math.max(0, Math.min(80, Math.round(t.paddingY))) : 4
    });
  }
  return items.length > 0 ? items : void 0;
}
var VALID_TEMPLATES = /* @__PURE__ */ new Set([
  "cover",
  "single",
  "featuring",
  "comparison",
  "quote",
  "closing",
  "field-note",
  "index-checklist",
  "triad-matrix",
  "before-after",
  "portrait-frame",
  "pull-quote",
  "welcome"
]);
var VALID_TRANSITIONS = /* @__PURE__ */ new Set([
  "cut",
  "cross-dissolve",
  "slide-pan",
  "ken-burns"
]);
var VALID_KINETIC_TYPES = /* @__PURE__ */ new Set([
  "none",
  "line-reveal",
  "underline-wipe"
]);
var VALID_MEDIA_TREATMENTS = /* @__PURE__ */ new Set([
  "none",
  "sepia",
  "duotone",
  "ink-tint"
]);
var VALID_ASPECTS = /* @__PURE__ */ new Set(["4:5", "1:1"]);
var VALID_THEMES = /* @__PURE__ */ new Set(["light", "sepia", "dark"]);
var VALID_3D_FOCUS = /* @__PURE__ */ new Set([
  "hourglass",
  "triangle",
  "hexad",
  "gut",
  "heart",
  "head",
  "1",
  "2",
  "3",
  "4",
  "5",
  "6",
  "7",
  "8",
  "9"
]);
var VALID_3D_ANGLES = /* @__PURE__ */ new Set([
  "three-quarter",
  "top",
  "triad-tilt",
  "node-focus",
  "profile"
]);
var VALID_3D_MOTION = /* @__PURE__ */ new Set([
  "none",
  "slow-orbit",
  "gentle-tilt",
  "node-drift"
]);
function cleanText(value, fallback = "", maxLen = 600) {
  if (typeof value !== "string") return fallback;
  return value.replace(/\u2014/g, ", ").replace(/\u2013/g, "-").replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "").trim().slice(0, maxLen);
}
function makeSlideId() {
  return `slide-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}
function createSlideForTemplate(template, overrides = {}) {
  const base = {
    id: makeSlideId(),
    template,
    eyebrow: "Archival Dispatch",
    headline: "",
    subtitle: "",
    editionTag: "Vol. I \xB7 Archival Edition",
    typeLine: "",
    body: "",
    leftLabel: "Fixation",
    leftHeading: "",
    leftBody: "",
    rightLabel: "Virtue",
    rightHeading: "",
    rightBody: "",
    quote: "",
    attribution: "The Enneagram Compendium",
    prompt: "Continue reading in the full index.",
    footer: "theenneagramcompendium.com",
    staticDurationSec: 3.5,
    featuredEntryId: "",
    featuredCommunityLabel: "COMMUNITY",
    featuredPublicationLabel: "THE ENNEAGRAM COMPENDIUM",
    featuredName: "",
    featuredSubtitle: "",
    featuredCore: "",
    featuredTrifix: "",
    featuredInstincts: "",
    featuredFooterTags: "",
    featuredPortraitUrl: "",
    mediaPanX: 0,
    mediaPanY: 0,
    mediaZoom: 1,
    mediaFitMode: "cover",
    featuringRailVisible: true,
    featuringRailX: 790,
    featuringRailY: 204,
    featuringBackgroundColor: DEFAULT_FEATURING_BACKGROUND_COLOR,
    include3dExhibit: false,
    exhibitFocus: "hourglass",
    exhibitAngle: "three-quarter",
    exhibitMotion: "slow-orbit",
    exhibitGuides: true,
    marginNote: "",
    indexItems: [
      { heading: "Core Attention", detail: "Notice where focus goes automatically under mild pressure." },
      { heading: "Recurring Strategy", detail: "Identify the reflex meant to restore control or belonging." },
      { heading: "Wing Cadence", detail: "Separate stylistic pacing from the root structural defense." },
      { heading: "Restored Capacity", detail: "Track what emerges once urgency softens into clarity." }
    ],
    triadItems: [
      { label: "Axis I", title: "Gut", detail: "Instinctive boundary, autonomy, and visceral steadiness." },
      { label: "Axis II", title: "Heart", detail: "Identity, mirror reflection, and emotional resonance." },
      { label: "Axis III", title: "Head", detail: "Orientation, certainty, and mental mapping." }
    ],
    mediaCaption: "",
    readerCue: "",
    syncHoldToAudio: false
  };
  if (template === "welcome") {
    return {
      ...base,
      eyebrow: "WELCOME TO",
      headline: "Denny",
      subtitle: "THE COMPENDIUM",
      footer: "enneagramcompendium.com",
      featuredCommunityLabel: "COMMUNITY",
      featuredPublicationLabel: "THE ENNEAGRAM COMPENDIUM",
      featuredName: "Denny",
      featuredSubtitle: "Receptivity / Inertia",
      featuredCore: "9w8",
      featuredTrifix: "9w8-6w5-3w2",
      featuredInstincts: "sp/so",
      featuredFooterTags: "[Receptivity / Inertia] \u2192 +Hyper-Vigilance \u2192 +Artifice",
      featuredPortraitUrl: "/assets/aistudio/denny-portrait.png",
      ...overrides
    };
  }
  if (template === "cover") {
    return {
      ...base,
      eyebrow: "Section II \xB7 Reading Notes",
      headline: "Attention Before Behavior",
      subtitle: "How core fixations shape perception long before habit or personality becomes visible.",
      editionTag: "Issue 01 \xB7 Compendium Framework",
      ...overrides
    };
  }
  if (template === "single") {
    return {
      ...base,
      eyebrow: "Archival Record",
      headline: "Record Title",
      typeLine: "Core 4w5 \xB7 459 \xB7 sx/sp",
      subtitle: "Brief characterization or role",
      body: "Add a concise observation on core fixation, wing tilt, and dominant instinctual arena.",
      ...overrides
    };
  }
  if (template === "featuring") {
    return {
      ...base,
      eyebrow: "Featuring",
      headline: "Select a profile",
      featuredCommunityLabel: "COMMUNITY",
      featuredPublicationLabel: "THE ENNEAGRAM COMPENDIUM",
      featuredFooterTags: "FEATURED PROFILE",
      ...overrides
    };
  }
  if (template === "comparison") {
    return {
      ...base,
      eyebrow: "Structural Contrast",
      headline: "Fixation vs. Virtue",
      leftLabel: "Fixation",
      leftHeading: "Resentment",
      leftBody: "Measuring every present moment against an inner ideal of how things ought to stand.",
      rightLabel: "Virtue",
      rightHeading: "Serenity",
      rightBody: "Steady presence that sees imperfection clearly without turning discernment into grievance.",
      ...overrides
    };
  }
  if (template === "quote") {
    return {
      ...base,
      eyebrow: "Compendium Thesis",
      quote: "A wing alters pacing, tone, and outward style, yet the core fixation and defense remain intact.",
      attribution: "Compendium Editorial Desk",
      editionTag: "Structural Note",
      ...overrides
    };
  }
  if (template === "field-note") {
    return {
      ...base,
      eyebrow: "Field Note \xB7 Archival Essay",
      headline: "How Habit Hardens Into Frame",
      subtitle: "Notes on separating surface temperament from structural fixation.",
      body: "Observation begins before interpretation. When tension rises, attention narrows toward one familiar problem\u2014imperfection, rejection, uncertainty\u2014and builds a coherent rationale around it.\n\nReading a profile well means tracking that narrowing reflex across calm and pressured rooms alike. Style shifts freely; the underlying lens holds steady.",
      marginNote: "Key distinction: defense precedes narrative.",
      editionTag: "Essay \xB7 Vol. I",
      ...overrides
    };
  }
  if (template === "index-checklist") {
    return {
      ...base,
      eyebrow: "Archival Index \xB7 Checklist",
      headline: "Four Diagnostic Markers",
      subtitle: "Read the pattern across motivation, defense, and steadiness.",
      editionTag: "Index 01-04",
      ...overrides
    };
  }
  if (template === "triad-matrix") {
    return {
      ...base,
      eyebrow: "Triad / Axis Matrix",
      headline: "Three Centers of Attention",
      subtitle: "Each center organizes perception around a distinct baseline question.",
      editionTag: "Structural Map",
      ...overrides
    };
  }
  if (template === "before-after") {
    return {
      ...base,
      eyebrow: "Defense vs. Restoration",
      headline: "Before & After Awareness",
      leftLabel: "Defense",
      leftHeading: "Contraction",
      leftBody: "Attention locks onto the perceived shortage, repeating the familiar protective stance under stress.",
      rightLabel: "Restoration",
      rightHeading: "Open Capacity",
      rightBody: "The signal is noticed without obeying it immediately, freeing room for measured response.",
      editionTag: "Split Study",
      ...overrides
    };
  }
  if (template === "portrait-frame") {
    return {
      ...base,
      eyebrow: "Archive Plate \xB7 Portrait",
      headline: "Subject Title",
      typeLine: "Core 4w5 \xB7 459 \xB7 sx/sp",
      subtitle: "Historical or contemporary archival frame",
      mediaCaption: "Plate I \xB7 Archival study reproduced for editorial reference.",
      editionTag: "Vol. I \xB7 Plate",
      ...overrides
    };
  }
  if (template === "pull-quote") {
    return {
      ...base,
      eyebrow: "Pull Quote",
      quote: "Temperament describes the instrument; fixation describes the song it refuses to stop playing.",
      attribution: "The Enneagram Compendium",
      subtitle: "Editorial Notes \xB7 Section II",
      editionTag: "Vol. I \xB7 Excerpt",
      ...overrides
    };
  }
  return {
    ...base,
    eyebrow: "End of Dispatch",
    headline: "Read the Full Record",
    prompt: "Browse Core Types, Wings, Instinctual Drives, and catalog comparisons inside The Enneagram Compendium.",
    footer: "theenneagramcompendium.com",
    editionTag: "Save for Reference",
    ...overrides
  };
}
function getDefaultCarouselDeck() {
  return {
    version: 1,
    deckTitle: "Fixation & Virtue Dispatch",
    preset: "ig-carousel",
    aspect: "4:5",
    theme: "light",
    fontPairing: "publication",
    sepiaTone: true,
    classicPillarbox: true,
    showSlideNumbers: true,
    editionHeader: "The Enneagram Compendium",
    issueStamp: "VOL. I / NO. 01",
    handleFooter: "theenneagramcompendium.com",
    videoHoldEdgeSec: 0.5,
    effects: { ...DEFAULT_CAROUSEL_EFFECTS },
    syncDeckToAudio: false,
    slides: [
      createSlideForTemplate("cover", {
        id: "default-01",
        eyebrow: "Broadsheet Dispatch",
        headline: "Nine Fixations, Nine Virtues",
        subtitle: "A structured archival reading on what each core type defends and what steady awareness restores.",
        editionTag: "Vol. I \xB7 Editorial Notes"
      }),
      createSlideForTemplate("single", {
        id: "default-02",
        eyebrow: "Featured Study",
        headline: "Point One: The Idealist Frame",
        typeLine: "Core 1 \xB7 Gut Center \xB7 1w9 / 1w2",
        subtitle: "Fixation: Resentment \xB7 Virtue: Serenity",
        body: "The eye catches misalignment before rest feels permitted. What looks like strictness is often quiet bracing against disorder."
      }),
      createSlideForTemplate("comparison", {
        id: "default-03",
        eyebrow: "Point 1 Contrast",
        headline: "Habit vs. Restoration",
        leftLabel: "Core Fixation",
        leftHeading: "Resentment",
        leftBody: "Quiet irritation when reality falls short of an unspoken standard, driving continual correction.",
        rightLabel: "Restored Virtue",
        rightHeading: "Serenity",
        rightBody: "Clear judgment held without tension, allowing reform to emerge from steadiness rather than grievance."
      }),
      createSlideForTemplate("quote", {
        id: "default-04",
        eyebrow: "Compendium Note",
        quote: "Wings tilt tempo and manner, never the root defense underneath the character structure.",
        attribution: "Compendium Editorial Desk",
        editionTag: "Section II \xB7 Library"
      }),
      createSlideForTemplate("closing", {
        id: "default-05",
        eyebrow: "Further Reading",
        headline: "Explore the Full Index",
        prompt: "Open the Library for Core Types, all 18 wing pairs, Instinctual Drives, and side-by-side catalog comparisons.",
        footer: "theenneagramcompendium.com",
        editionTag: "Archival Edition"
      })
    ],
    updatedAt: null
  };
}
function sanitizeCarouselDeck(input) {
  const defaults = getDefaultCarouselDeck();
  if (!input || typeof input !== "object") return defaults;
  const raw = input;
  const preset = typeof raw.preset === "string" && VALID_PRESETS.has(raw.preset) ? raw.preset : defaults.preset;
  const aspect = typeof raw.aspect === "string" && VALID_ASPECTS.has(raw.aspect) ? raw.aspect : defaults.aspect;
  const theme = typeof raw.theme === "string" && VALID_THEMES.has(raw.theme) ? raw.theme : defaults.theme;
  const rawSlides = Array.isArray(raw.slides) ? raw.slides : [];
  const sanitizedSlides = rawSlides.slice(0, 20).map((item, idx) => {
    if (!item || typeof item !== "object") return null;
    const s = item;
    const template = typeof s.template === "string" && VALID_TEMPLATES.has(s.template) ? s.template : "single";
    const durationRaw = typeof s.staticDurationSec === "number" && Number.isFinite(s.staticDurationSec) ? Math.max(1.5, Math.min(12, s.staticDurationSec)) : 3.5;
    return {
      id: cleanText(s.id, `slide-${idx + 1}`, 64) || `slide-${idx + 1}`,
      template,
      eyebrow: cleanText(s.eyebrow, "", 90),
      headline: cleanText(s.headline, "", 160),
      subtitle: cleanText(s.subtitle, "", 260),
      editionTag: cleanText(s.editionTag, "", 90),
      typeLine: cleanText(s.typeLine, "", 120),
      body: cleanText(s.body, "", 520),
      leftLabel: cleanText(s.leftLabel, "Left", 60),
      leftHeading: cleanText(s.leftHeading, "", 90),
      leftBody: cleanText(s.leftBody, "", 360),
      rightLabel: cleanText(s.rightLabel, "Right", 60),
      rightHeading: cleanText(s.rightHeading, "", 90),
      rightBody: cleanText(s.rightBody, "", 360),
      quote: cleanText(s.quote, "", 420),
      attribution: cleanText(s.attribution, "", 120),
      prompt: cleanText(s.prompt, "", 280),
      footer: cleanText(s.footer, "", 120),
      staticDurationSec: durationRaw,
      featuredEntryId: cleanText(s.featuredEntryId, "", 120),
      featuredCommunityLabel: cleanText(s.featuredCommunityLabel, "COMMUNITY", 60),
      featuredPublicationLabel: cleanText(
        s.featuredPublicationLabel,
        "THE ENNEAGRAM COMPENDIUM",
        80
      ),
      featuredName: cleanText(s.featuredName, "", 100),
      featuredSubtitle: cleanText(s.featuredSubtitle, "", 180),
      featuredCore: cleanText(s.featuredCore, "", 40),
      featuredTrifix: cleanText(s.featuredTrifix, "", 40),
      featuredInstincts: cleanText(s.featuredInstincts, "", 40),
      featuredFooterTags: cleanText(s.featuredFooterTags, "", 120),
      featuredPortraitUrl: cleanText(s.featuredPortraitUrl, "", 1e3),
      mediaPanX: typeof s.mediaPanX === "number" && Number.isFinite(s.mediaPanX) ? Math.max(-1, Math.min(1, s.mediaPanX)) : 0,
      mediaPanY: typeof s.mediaPanY === "number" && Number.isFinite(s.mediaPanY) ? Math.max(-1, Math.min(1, s.mediaPanY)) : 0,
      mediaZoom: typeof s.mediaZoom === "number" && Number.isFinite(s.mediaZoom) ? Math.max(1, Math.min(5, s.mediaZoom)) : 1,
      mediaFitMode: typeof s.mediaFitMode === "string" && VALID_MEDIA_FIT_MODES.has(s.mediaFitMode) ? s.mediaFitMode : "cover",
      mediaTransform: sanitizeMediaTransform(s.mediaTransform),
      useCustomSlideSize: typeof s.useCustomSlideSize === "boolean" ? s.useCustomSlideSize : false,
      slideWidth: typeof s.slideWidth === "number" && Number.isFinite(s.slideWidth) ? clampSlideDim(s.slideWidth, 1080) : void 0,
      slideHeight: typeof s.slideHeight === "number" && Number.isFinite(s.slideHeight) ? clampSlideDim(s.slideHeight, 1350) : void 0,
      featuringRailVisible: typeof s.featuringRailVisible === "boolean" ? s.featuringRailVisible : true,
      featuringRailX: typeof s.featuringRailX === "number" && Number.isFinite(s.featuringRailX) ? Math.max(100, Math.min(820, s.featuringRailX)) : 790,
      featuringRailY: typeof s.featuringRailY === "number" && Number.isFinite(s.featuringRailY) ? Math.max(100, Math.min(1200, s.featuringRailY)) : 204,
      featuringBackgroundColor: typeof s.featuringBackgroundColor === "string" && /^#[0-9a-fA-F]{6}$/.test(s.featuringBackgroundColor) ? s.featuringBackgroundColor.toUpperCase() : DEFAULT_FEATURING_BACKGROUND_COLOR,
      fontPairing: typeof s.fontPairing === "string" && s.fontPairing.trim() !== "" ? sanitizeStudioFontPairingId(s.fontPairing) : void 0,
      include3dExhibit: typeof s.include3dExhibit === "boolean" ? s.include3dExhibit : false,
      exhibitFocus: typeof s.exhibitFocus === "string" && VALID_3D_FOCUS.has(s.exhibitFocus) ? s.exhibitFocus : "hourglass",
      exhibitAngle: typeof s.exhibitAngle === "string" && VALID_3D_ANGLES.has(s.exhibitAngle) ? s.exhibitAngle : "three-quarter",
      exhibitMotion: typeof s.exhibitMotion === "string" && VALID_3D_MOTION.has(s.exhibitMotion) ? s.exhibitMotion : "slow-orbit",
      exhibitGuides: typeof s.exhibitGuides === "boolean" ? s.exhibitGuides : true,
      marginNote: cleanText(s.marginNote, "", 200),
      indexItems: sanitizeIndexItems(s.indexItems),
      triadItems: sanitizeTriadItems(s.triadItems),
      mediaCaption: cleanText(s.mediaCaption, "", 220),
      readerCue: cleanText(s.readerCue, "", 500),
      syncHoldToAudio: typeof s.syncHoldToAudio === "boolean" ? s.syncHoldToAudio : false,
      textOverrides: sanitizeTextOverrides(s.textOverrides),
      customTextBoxes: sanitizeCustomTextBoxes(s.customTextBoxes)
    };
  }).filter((s) => s !== null);
  const edgeHoldRaw = typeof raw.videoHoldEdgeSec === "number" && Number.isFinite(raw.videoHoldEdgeSec) ? Math.max(0, Math.min(1.5, Math.round(raw.videoHoldEdgeSec * 4) / 4)) : defaults.videoHoldEdgeSec;
  return {
    version: 1,
    deckTitle: cleanText(raw.deckTitle, defaults.deckTitle, 100) || defaults.deckTitle,
    preset,
    aspect,
    customWidth: clampSlideDim(raw.customWidth, 1080),
    customHeight: clampSlideDim(raw.customHeight, 1350),
    theme,
    fontPairing: sanitizeStudioFontPairingId(raw.fontPairing),
    sepiaTone: typeof raw.sepiaTone === "boolean" ? raw.sepiaTone : defaults.sepiaTone,
    classicPillarbox: typeof raw.classicPillarbox === "boolean" ? raw.classicPillarbox : defaults.classicPillarbox,
    showSlideNumbers: typeof raw.showSlideNumbers === "boolean" ? raw.showSlideNumbers : defaults.showSlideNumbers,
    editionHeader: cleanText(raw.editionHeader, defaults.editionHeader, 90),
    issueStamp: cleanText(raw.issueStamp, "", 40),
    handleFooter: cleanText(raw.handleFooter, defaults.handleFooter, 90),
    videoHoldEdgeSec: edgeHoldRaw,
    effects: sanitizeEffectsConfig(raw.effects, typeof raw.sepiaTone === "boolean" ? raw.sepiaTone : defaults.sepiaTone),
    syncDeckToAudio: typeof raw.syncDeckToAudio === "boolean" ? raw.syncDeckToAudio : false,
    slides: sanitizedSlides.length > 0 ? sanitizedSlides : defaults.slides,
    updatedAt: typeof raw.updatedAt === "string" ? raw.updatedAt : null
  };
}
function sanitizeIndexItems(raw) {
  const fallback = [
    { heading: "Core Attention", detail: "Notice where focus goes automatically under mild pressure." },
    { heading: "Recurring Strategy", detail: "Identify the reflex meant to restore control or belonging." },
    { heading: "Wing Cadence", detail: "Separate stylistic pacing from the root structural defense." },
    { heading: "Restored Capacity", detail: "Track what emerges once urgency softens into clarity." }
  ];
  if (!Array.isArray(raw)) return fallback;
  const items = raw.slice(0, 4).map((item) => {
    if (!item || typeof item !== "object") return null;
    const obj = item;
    return {
      heading: cleanText(obj.heading, "", 80),
      detail: cleanText(obj.detail, "", 180)
    };
  }).filter((item) => item !== null);
  return items.length > 0 ? items : fallback;
}
function sanitizeTriadItems(raw) {
  const fallback = [
    { label: "Axis I", title: "Gut", detail: "Instinctive boundary, autonomy, and visceral steadiness." },
    { label: "Axis II", title: "Heart", detail: "Identity, mirror reflection, and emotional resonance." },
    { label: "Axis III", title: "Head", detail: "Orientation, certainty, and mental mapping." }
  ];
  if (!Array.isArray(raw)) return fallback;
  const items = raw.slice(0, 3).map((item) => {
    if (!item || typeof item !== "object") return null;
    const obj = item;
    return {
      label: cleanText(obj.label, "", 40),
      title: cleanText(obj.title, "", 70),
      detail: cleanText(obj.detail, "", 200)
    };
  }).filter((item) => item !== null);
  return items.length > 0 ? items : fallback;
}
function sanitizeEffectsConfig(raw, legacySepia) {
  if (!raw || typeof raw !== "object") {
    return {
      ...DEFAULT_CAROUSEL_EFFECTS,
      mediaTreatment: legacySepia ? "sepia" : "none"
    };
  }
  const obj = raw;
  const mediaTreatment = typeof obj.mediaTreatment === "string" && VALID_MEDIA_TREATMENTS.has(obj.mediaTreatment) ? obj.mediaTreatment : legacySepia ? "sepia" : "none";
  const transition = typeof obj.transition === "string" && VALID_TRANSITIONS.has(obj.transition) ? obj.transition : "cut";
  const kineticType = typeof obj.kineticType === "string" && VALID_KINETIC_TYPES.has(obj.kineticType) ? obj.kineticType : "none";
  const transitionDurationSec = typeof obj.transitionDurationSec === "number" && Number.isFinite(obj.transitionDurationSec) ? Math.max(0.2, Math.min(1.2, Math.round(obj.transitionDurationSec * 20) / 20)) : DEFAULT_CAROUSEL_EFFECTS.transitionDurationSec;
  return {
    paperGrain: typeof obj.paperGrain === "boolean" ? obj.paperGrain : false,
    vignette: typeof obj.vignette === "boolean" ? obj.vignette : false,
    folioHairlines: typeof obj.folioHairlines === "boolean" ? obj.folioHairlines : false,
    mediaTreatment,
    edgeFeather: typeof obj.edgeFeather === "boolean" ? obj.edgeFeather : false,
    transition,
    transitionDurationSec,
    kineticType
  };
}
var BATCH_POPULATE_OPTIONS = [
  { id: "center:Gut", group: "Center", label: "Gut Center (8, 9, 1)", subtitle: "Cover + 3 core slides + closing" },
  { id: "center:Heart", group: "Center", label: "Heart Center (2, 3, 4)", subtitle: "Cover + 3 core slides + closing" },
  { id: "center:Head", group: "Center", label: "Head Center (5, 6, 7)", subtitle: "Cover + 3 core slides + closing" },
  { id: "triad:attachment", group: "Triad", label: "Attachment Triad (9, 3, 6)", subtitle: "Object-relations triad sequence" },
  { id: "triad:frustration", group: "Triad", label: "Frustration Triad (1, 4, 7)", subtitle: "Object-relations triad sequence" },
  { id: "triad:rejection", group: "Triad", label: "Rejection Triad (2, 5, 8)", subtitle: "Object-relations triad sequence" },
  { id: "triad:assertive", group: "Triad", label: "Assertive Triad (3, 7, 8)", subtitle: "Hornevian triad sequence" },
  { id: "triad:compliant", group: "Triad", label: "Compliant Triad (1, 2, 6)", subtitle: "Hornevian triad sequence" },
  { id: "triad:withdrawn", group: "Triad", label: "Withdrawn Triad (4, 5, 9)", subtitle: "Hornevian triad sequence" },
  { id: "triad:positive", group: "Triad", label: "Positive Triad (2, 7, 9)", subtitle: "Harmonic triad sequence" },
  { id: "triad:reactive", group: "Triad", label: "Reactive Triad (4, 6, 8)", subtitle: "Harmonic triad sequence" },
  { id: "triad:competency", group: "Triad", label: "Competency Triad (1, 3, 5)", subtitle: "Harmonic triad sequence" },
  ...["1", "2", "3", "4", "5", "6", "7", "8", "9"].map((core) => ({
    id: `wings:${core}`,
    group: "Wing Set",
    label: `Point ${core} Wing Set`,
    subtitle: `Both wings + side-by-side contrast`
  })),
  { id: "instinct:trio", group: "Instinct Trio", label: "Instinctual Drives (SP, SO, SX)", subtitle: "Cover + 3 instinct slides + closing" }
];

// src/db/index.ts
var import_node_postgres = require("drizzle-orm/node-postgres");
var import_pg = __toESM(require("pg"), 1);

// src/server/env.ts
var import_node_fs = __toESM(require("node:fs"), 1);
var import_node_path = __toESM(require("node:path"), 1);
var import_node_url = require("node:url");

// firebase-applet-config.json with { type: 'json' }
var firebase_applet_config_default = {
  projectId: "focal-axe-t8spf",
  appId: "1:241724905899:web:507ce319d978d3b71e5aee",
  apiKey: "AIzaSyAcbtC87LcOnYh2Z-k9HMQZ9Blew5dwujE",
  authDomain: "focal-axe-t8spf.firebaseapp.com",
  firestoreDatabaseId: "ai-studio-7c3ee8d9-926b-4ce9-9fe9-7394c20a8a20",
  storageBucket: "focal-axe-t8spf.firebasestorage.app",
  messagingSenderId: "241724905899",
  measurementId: "",
  oAuthClientId: "241724905899-rl1hlhe4clp74bsh3uf9omjtr3e3ps99.apps.googleusercontent.com",
  recaptchaSiteKey: ""
};

// src/server/env.ts
var import_meta = {};
var DEFAULT_OWNER_EMAIL = "charolettegastrell@gmail.com";
var EMAIL_CHECK_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
var cachedAppletConfig;
function readFirebaseAppletConfig() {
  if (cachedAppletConfig !== void 0) {
    return cachedAppletConfig;
  }
  if (firebase_applet_config_default && typeof firebase_applet_config_default === "object" && "projectId" in firebase_applet_config_default) {
    cachedAppletConfig = firebase_applet_config_default;
    return cachedAppletConfig;
  }
  const candidates = [
    import_node_path.default.resolve(process.cwd(), "firebase-applet-config.json")
  ];
  try {
    if (typeof import_meta?.url === "string" && import_meta.url) {
      const currentDir = import_node_path.default.dirname((0, import_node_url.fileURLToPath)(import_meta.url));
      candidates.push(import_node_path.default.resolve(currentDir, "../../firebase-applet-config.json"));
    }
  } catch {
  }
  for (const candidate of candidates) {
    try {
      if (import_node_fs.default.existsSync(candidate)) {
        const raw = import_node_fs.default.readFileSync(candidate, "utf8");
        cachedAppletConfig = JSON.parse(raw);
        return cachedAppletConfig;
      }
    } catch {
    }
  }
  cachedAppletConfig = null;
  return null;
}
function getServerOwnerEmail() {
  const fromEnv = (process.env.OWNER_EMAIL ?? process.env.VITE_OWNER_EMAIL ?? "").trim();
  return fromEnv || DEFAULT_OWNER_EMAIL;
}
function getFirebaseProjectId() {
  const fromEnv = (process.env.FIREBASE_PROJECT_ID ?? process.env.VITE_FIREBASE_PROJECT_ID ?? "").trim();
  if (fromEnv) return fromEnv;
  return readFirebaseAppletConfig()?.projectId?.trim() ?? "";
}
function parseBooleanEnv(raw) {
  if (!raw) return void 0;
  const normalized = raw.trim().toLowerCase();
  if (normalized === "true" || normalized === "1" || normalized === "yes") return true;
  if (normalized === "false" || normalized === "0" || normalized === "no") return false;
  return void 0;
}
function getDatabaseUrlFromEnv() {
  const isVercel = process.env.VERCEL === "1" || Boolean(process.env.VERCEL_ENV);
  const candidates = isVercel ? [
    ["DATABASE_URL", process.env.DATABASE_URL],
    ["POSTGRES_PRISMA_URL", process.env.POSTGRES_PRISMA_URL],
    ["POSTGRES_URL", process.env.POSTGRES_URL],
    ["POSTGRES_URL_NON_POOLING", process.env.POSTGRES_URL_NON_POOLING]
  ] : [
    ["DATABASE_URL", process.env.DATABASE_URL],
    ["POSTGRES_URL", process.env.POSTGRES_URL],
    ["POSTGRES_PRISMA_URL", process.env.POSTGRES_PRISMA_URL],
    ["POSTGRES_URL_NON_POOLING", process.env.POSTGRES_URL_NON_POOLING]
  ];
  for (const [key, raw] of candidates) {
    const trimmed = (raw ?? "").trim();
    if (!trimmed) continue;
    if (trimmed.includes("USER:PASSWORD@HOST") || trimmed.includes("CHANGE_ME") || /YOUR[-_]DATABASE[-_]PASSWORD/i.test(trimmed)) {
      continue;
    }
    return { url: trimmed, key };
  }
  return { url: "", key: "" };
}
function hasDiscreteSqlVars() {
  return Boolean(
    (process.env.SQL_HOST ?? "").trim() && (process.env.SQL_DB_NAME ?? "").trim() && (process.env.SQL_USER ?? "").trim() && (process.env.SQL_PASSWORD ?? "").trim()
  );
}
function isDatabaseConfigured() {
  if (hasDiscreteSqlVars()) return true;
  return Boolean(getDatabaseUrlFromEnv().url);
}
function getDatabaseConnectionSummary() {
  const required = ["SQL_HOST", "SQL_DB_NAME", "SQL_USER", "SQL_PASSWORD"];
  const missingVars = required.filter((k) => !(process.env[k] ?? "").trim());
  if (missingVars.length === 0) {
    return { configured: true, source: "SQL_VARS", envKey: "SQL_HOST", missingVars: [] };
  }
  const { url, key } = getDatabaseUrlFromEnv();
  if (url) {
    return { configured: true, source: "DATABASE_URL", envKey: key, missingVars: [] };
  }
  return { configured: false, source: "none", envKey: "", missingVars };
}
function normalizeOrigin(raw) {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const withScheme = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  try {
    const url = new URL(withScheme);
    if (url.protocol !== "http:" && url.protocol !== "https:") return null;
    return url.origin;
  } catch {
    return null;
  }
}
function getAllowedCorsOrigins() {
  const allowed = /* @__PURE__ */ new Set();
  const singleSources = [
    process.env.APP_URL,
    process.env.VERCEL_URL,
    process.env.VERCEL_BRANCH_URL,
    process.env.VERCEL_PROJECT_PRODUCTION_URL
  ];
  for (const candidate of singleSources) {
    if (!candidate) continue;
    const origin = normalizeOrigin(candidate);
    if (origin) allowed.add(origin);
  }
  const extraList = (process.env.ALLOWED_ORIGINS ?? "").split(",");
  for (const item of extraList) {
    const origin = normalizeOrigin(item);
    if (origin) allowed.add(origin);
  }
  return allowed;
}
function isOriginAllowed(origin, requestHost) {
  if (!origin) return true;
  let parsed;
  try {
    parsed = new URL(origin);
  } catch {
    return false;
  }
  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    return false;
  }
  if (requestHost && parsed.host.toLowerCase() === requestHost.toLowerCase()) {
    return true;
  }
  const isProd = process.env.NODE_ENV === "production";
  const isVercel = process.env.VERCEL === "1" || Boolean(process.env.VERCEL_ENV);
  if (!isProd && (parsed.hostname === "localhost" || parsed.hostname === "127.0.0.1" || parsed.hostname.endsWith(".localhost"))) {
    return true;
  }
  const explicit = getAllowedCorsOrigins();
  if (explicit.has(parsed.origin)) {
    return true;
  }
  const allowVercelPreviews = parseBooleanEnv(process.env.ALLOW_VERCEL_PREVIEW_ORIGINS) ?? isVercel;
  if (allowVercelPreviews && parsed.protocol === "https:" && parsed.hostname.endsWith(".vercel.app")) {
    return true;
  }
  return false;
}
function validateServerEnv() {
  const isProduction = process.env.NODE_ENV === "production";
  const isVercel = process.env.VERCEL === "1" || Boolean(process.env.VERCEL_ENV);
  const errors = [];
  const warnings = [];
  const dbInfo = getDatabaseConnectionSummary();
  if (!dbInfo.configured) {
    errors.push(
      `Database not configured. Set DATABASE_URL (recommended for Vercel/Neon/Supabase) or all of: ${dbInfo.missingVars.join(", ")}.`
    );
  }
  const firebaseProjectId = getFirebaseProjectId();
  if (!firebaseProjectId) {
    errors.push(
      "Firebase project ID missing. Set FIREBASE_PROJECT_ID (or provide firebase-applet-config.json)."
    );
  }
  const ownerEmail = getServerOwnerEmail();
  if (!EMAIL_CHECK_REGEX.test(ownerEmail)) {
    errors.push(`OWNER_EMAIL ("${ownerEmail}") is not a valid email address.`);
  }
  const serviceAccountRaw = (process.env.FIREBASE_SERVICE_ACCOUNT_JSON ?? "").trim();
  if (serviceAccountRaw) {
    try {
      const jsonText = serviceAccountRaw.startsWith("{") ? serviceAccountRaw : Buffer.from(serviceAccountRaw, "base64").toString("utf8");
      const parsed = JSON.parse(jsonText);
      if (!parsed.client_email || !parsed.private_key) {
        errors.push(
          "FIREBASE_SERVICE_ACCOUNT_JSON is missing client_email or private_key."
        );
      }
    } catch {
      errors.push(
        "FIREBASE_SERVICE_ACCOUNT_JSON is neither valid JSON nor base64-encoded service account JSON."
      );
    }
  } else if (Boolean((process.env.FIREBASE_CLIENT_EMAIL ?? "").trim()) !== Boolean((process.env.FIREBASE_PRIVATE_KEY ?? "").trim())) {
    errors.push(
      "Both FIREBASE_CLIENT_EMAIL and FIREBASE_PRIVATE_KEY must be set together when using discrete service account credentials."
    );
  }
  const appUrl = (process.env.APP_URL ?? "").trim();
  if (appUrl && !appUrl.startsWith("MY_") && !normalizeOrigin(appUrl)) {
    warnings.push(`APP_URL ("${appUrl}") is not a valid http(s) URL and will be ignored.`);
  }
  if (isVercel && !process.env.DATABASE_URL && process.env.SQL_SSL === void 0) {
    warnings.push(
      "Running on Vercel with discrete SQL_* variables and unset SQL_SSL; TLS is enabled by default for non-local hosts."
    );
  }
  return {
    ok: errors.length === 0,
    isProduction,
    isVercel,
    databaseConfigured: dbInfo.configured,
    databaseSource: dbInfo.source,
    firebaseProjectId,
    ownerEmail,
    errors,
    warnings
  };
}
var envLoggedOnce = false;
function assertOrLogServerEnv(options) {
  const result = validateServerEnv();
  if (!envLoggedOnce) {
    envLoggedOnce = true;
    for (const warn of result.warnings) {
      console.warn(`[CONFIG WARNING] ${warn}`);
    }
    if (!result.ok) {
      const details = result.errors.map((e) => `  - ${e}`).join("\n");
      console.error(`[CONFIG ERROR] Server environment check failed:
${details}`);
    }
  }
  if (!result.ok && options?.throwOnDevError && !result.isProduction && !result.isVercel) {
    throw new Error(
      `Invalid development environment configuration:
${result.errors.map((e) => ` - ${e}`).join("\n")}
Copy .env.example to .env and fill in your credentials.`
    );
  }
  return result;
}

// src/db/schema.ts
var schema_exports = {};
__export(schema_exports, {
  adminInvites: () => adminInvites,
  admins: () => admins,
  customSections: () => customSections,
  entries: () => entries,
  entryVideoNotes: () => entryVideoNotes,
  libraryContent: () => libraryContent,
  lineageAuthors: () => lineageAuthors,
  sectionPosts: () => sectionPosts,
  siteIconOverrides: () => siteIconOverrides,
  siteSettings: () => siteSettings,
  studioDecks: () => studioDecks,
  studioTemplates: () => studioTemplates,
  submissions: () => submissions,
  typingNext: () => typingNext,
  uploadedImages: () => uploadedImages,
  users: () => users,
  videoTranscripts: () => videoTranscripts,
  writingSubmissions: () => writingSubmissions
});
var import_pg_core = require("drizzle-orm/pg-core");
var users = (0, import_pg_core.pgTable)("users", {
  uid: (0, import_pg_core.text)("uid").primaryKey(),
  email: (0, import_pg_core.text)("email").notNull(),
  displayName: (0, import_pg_core.text)("display_name").notNull().default(""),
  photoURL: (0, import_pg_core.text)("photo_url").notNull().default(""),
  createdAt: (0, import_pg_core.timestamp)("created_at", { withTimezone: true, mode: "string" }).notNull().defaultNow(),
  lastLoginAt: (0, import_pg_core.timestamp)("last_login_at", { withTimezone: true, mode: "string" }).notNull().defaultNow()
});
var admins = (0, import_pg_core.pgTable)("admins", {
  uid: (0, import_pg_core.text)("uid").primaryKey(),
  email: (0, import_pg_core.text)("email").notNull(),
  displayName: (0, import_pg_core.text)("display_name").notNull().default(""),
  photoURL: (0, import_pg_core.text)("photo_url").notNull().default(""),
  grantedBy: (0, import_pg_core.text)("granted_by").notNull(),
  grantedAt: (0, import_pg_core.timestamp)("granted_at", { withTimezone: true, mode: "string" }).notNull().defaultNow()
});
var adminInvites = (0, import_pg_core.pgTable)("admin_invites", {
  emailHash: (0, import_pg_core.text)("email_hash").primaryKey(),
  email: (0, import_pg_core.text)("email").notNull().unique(),
  addedBy: (0, import_pg_core.text)("added_by").notNull(),
  createdAt: (0, import_pg_core.timestamp)("created_at", { withTimezone: true, mode: "string" }).notNull().defaultNow()
});
var entries = (0, import_pg_core.pgTable)("entries", {
  id: (0, import_pg_core.text)("id").primaryKey(),
  name: (0, import_pg_core.text)("name").notNull(),
  subtitle: (0, import_pg_core.text)("subtitle").notNull().default(""),
  category: (0, import_pg_core.text)("category").notNull().default("Other"),
  imageUrl: (0, import_pg_core.text)("image_url").notNull().default(""),
  core: (0, import_pg_core.text)("core").notNull(),
  wing: (0, import_pg_core.text)("wing").notNull().default(""),
  trifix: (0, import_pg_core.text)("trifix").notNull(),
  trifixWings: (0, import_pg_core.text)("trifix_wings").notNull().default(""),
  instincts: (0, import_pg_core.text)("instincts").notNull(),
  expandedInstincts: (0, import_pg_core.text)("expanded_instincts").notNull().default(""),
  typingVideoUrl: (0, import_pg_core.text)("typing_video_url").notNull().default(""),
  videoTimestamps: (0, import_pg_core.text)("video_timestamps").notNull().default("[]"),
  coreEvidence: (0, import_pg_core.text)("core_evidence").notNull().default(""),
  trifixEvidence: (0, import_pg_core.text)("trifix_evidence").notNull().default(""),
  subtypeNotes: (0, import_pg_core.text)("subtype_notes").notNull().default(""),
  sourceCredit: (0, import_pg_core.text)("source_credit").notNull().default(""),
  notes: (0, import_pg_core.text)("notes").notNull().default(""),
  visibility: (0, import_pg_core.text)("visibility").notNull().default("published"),
  verificationStatus: (0, import_pg_core.text)("verification_status").notNull().default(""),
  createdBy: (0, import_pg_core.text)("created_by").notNull(),
  updatedBy: (0, import_pg_core.text)("updated_by").notNull(),
  createdAt: (0, import_pg_core.timestamp)("created_at", { withTimezone: true, mode: "string" }).notNull().defaultNow(),
  updatedAt: (0, import_pg_core.timestamp)("updated_at", { withTimezone: true, mode: "string" }).notNull().defaultNow()
});
var entryVideoNotes = (0, import_pg_core.pgTable)(
  "entry_video_notes",
  {
    id: (0, import_pg_core.text)("id").primaryKey(),
    entryId: (0, import_pg_core.text)("entry_id").notNull().references(() => entries.id, { onDelete: "cascade" }),
    videoKey: (0, import_pg_core.text)("video_key").notNull(),
    videoUrl: (0, import_pg_core.text)("video_url").notNull(),
    title: (0, import_pg_core.text)("title").notNull().default(""),
    triadSummary: (0, import_pg_core.text)("triad_summary").notNull().default(""),
    notes: (0, import_pg_core.text)("notes").notNull().default(""),
    timestamps: (0, import_pg_core.text)("timestamps").notNull().default("[]"),
    createdBy: (0, import_pg_core.text)("created_by").notNull(),
    createdByName: (0, import_pg_core.text)("created_by_name").notNull().default("Editor"),
    updatedBy: (0, import_pg_core.text)("updated_by").notNull(),
    createdAt: (0, import_pg_core.timestamp)("created_at", { withTimezone: true, mode: "string" }).notNull().defaultNow(),
    updatedAt: (0, import_pg_core.timestamp)("updated_at", { withTimezone: true, mode: "string" }).notNull().defaultNow()
  },
  (table) => [
    (0, import_pg_core.uniqueIndex)("entry_video_notes_entry_video_user_idx").on(
      table.entryId,
      table.videoKey,
      table.createdBy
    )
  ]
);
var submissions = (0, import_pg_core.pgTable)("submissions", {
  id: (0, import_pg_core.text)("id").primaryKey(),
  name: (0, import_pg_core.text)("name").notNull(),
  subtitle: (0, import_pg_core.text)("subtitle").notNull().default(""),
  category: (0, import_pg_core.text)("category").notNull().default("Other"),
  imageUrl: (0, import_pg_core.text)("image_url").notNull().default(""),
  core: (0, import_pg_core.text)("core").notNull(),
  wing: (0, import_pg_core.text)("wing").notNull().default(""),
  trifix: (0, import_pg_core.text)("trifix").notNull(),
  trifixWings: (0, import_pg_core.text)("trifix_wings").notNull().default(""),
  instincts: (0, import_pg_core.text)("instincts").notNull(),
  expandedInstincts: (0, import_pg_core.text)("expanded_instincts").notNull().default(""),
  typingVideoUrl: (0, import_pg_core.text)("typing_video_url").notNull().default(""),
  subtypeNotes: (0, import_pg_core.text)("subtype_notes").notNull().default(""),
  sourceCredit: (0, import_pg_core.text)("source_credit").notNull().default(""),
  notes: (0, import_pg_core.text)("notes").notNull().default(""),
  submitterNote: (0, import_pg_core.text)("submitter_note").notNull().default(""),
  status: (0, import_pg_core.text)("status").notNull().default("pending"),
  createdAt: (0, import_pg_core.timestamp)("created_at", { withTimezone: true, mode: "string" }).notNull().defaultNow()
});
var writingSubmissions = (0, import_pg_core.pgTable)("writing_submissions", {
  id: (0, import_pg_core.text)("id").primaryKey(),
  authorName: (0, import_pg_core.text)("author_name").notNull(),
  email: (0, import_pg_core.text)("email").notNull(),
  category: (0, import_pg_core.text)("category").notNull(),
  title: (0, import_pg_core.text)("title").notNull(),
  body: (0, import_pg_core.text)("body").notNull().default(""),
  documentUrl: (0, import_pg_core.text)("document_url").notNull().default(""),
  authorBio: (0, import_pg_core.text)("author_bio").notNull().default(""),
  socialHandle: (0, import_pg_core.text)("social_handle").notNull().default(""),
  status: (0, import_pg_core.text)("status").notNull().default("pending"),
  editorNotes: (0, import_pg_core.text)("editor_notes").notNull().default(""),
  createdAt: (0, import_pg_core.timestamp)("created_at", { withTimezone: true, mode: "string" }).notNull().defaultNow()
});
var typingNext = (0, import_pg_core.pgTable)("typing_next", {
  id: (0, import_pg_core.text)("id").primaryKey(),
  name: (0, import_pg_core.text)("name").notNull(),
  imageUrl: (0, import_pg_core.text)("image_url").notNull().default(""),
  createdBy: (0, import_pg_core.text)("created_by").notNull(),
  createdAt: (0, import_pg_core.timestamp)("created_at", { withTimezone: true, mode: "string" }).notNull().defaultNow()
});
var uploadedImages = (0, import_pg_core.pgTable)("uploaded_images", {
  id: (0, import_pg_core.text)("id").primaryKey(),
  mimeType: (0, import_pg_core.text)("mime_type").notNull(),
  byteSize: (0, import_pg_core.integer)("byte_size").notNull(),
  dataBase64: (0, import_pg_core.text)("data_base64").notNull(),
  createdBy: (0, import_pg_core.text)("created_by").notNull().default("public"),
  createdAt: (0, import_pg_core.timestamp)("created_at", { withTimezone: true, mode: "string" }).notNull().defaultNow()
});
var customSections = (0, import_pg_core.pgTable)("custom_sections", {
  id: (0, import_pg_core.text)("id").primaryKey(),
  slug: (0, import_pg_core.text)("slug").notNull().unique(),
  title: (0, import_pg_core.text)("title").notNull(),
  description: (0, import_pg_core.text)("description").notNull().default(""),
  sortOrder: (0, import_pg_core.integer)("sort_order").notNull().default(0),
  hidden: (0, import_pg_core.boolean)("hidden").notNull().default(false),
  createdBy: (0, import_pg_core.text)("created_by").notNull(),
  createdAt: (0, import_pg_core.timestamp)("created_at", { withTimezone: true, mode: "string" }).notNull().defaultNow(),
  updatedAt: (0, import_pg_core.timestamp)("updated_at", { withTimezone: true, mode: "string" }).notNull().defaultNow()
});
var sectionPosts = (0, import_pg_core.pgTable)("section_posts", {
  id: (0, import_pg_core.text)("id").primaryKey(),
  sectionId: (0, import_pg_core.text)("section_id").notNull().references(() => customSections.id, { onDelete: "cascade" }),
  title: (0, import_pg_core.text)("title").notNull(),
  subtitle: (0, import_pg_core.text)("subtitle").notNull().default(""),
  coverImageUrl: (0, import_pg_core.text)("cover_image_url").notNull().default(""),
  content: (0, import_pg_core.text)("content").notNull().default(""),
  authorName: (0, import_pg_core.text)("author_name").notNull().default(""),
  tags: (0, import_pg_core.text)("tags").notNull().default(""),
  visibility: (0, import_pg_core.text)("visibility").notNull().default("published"),
  createdBy: (0, import_pg_core.text)("created_by").notNull(),
  updatedBy: (0, import_pg_core.text)("updated_by").notNull(),
  publishedAt: (0, import_pg_core.timestamp)("published_at", { withTimezone: true, mode: "string" }),
  createdAt: (0, import_pg_core.timestamp)("created_at", { withTimezone: true, mode: "string" }).notNull().defaultNow(),
  updatedAt: (0, import_pg_core.timestamp)("updated_at", { withTimezone: true, mode: "string" }).notNull().defaultNow()
});
var siteSettings = (0, import_pg_core.pgTable)("site_settings", {
  id: (0, import_pg_core.text)("id").primaryKey(),
  siteTitle: (0, import_pg_core.text)("site_title").notNull().default("The Enneagram Compendium"),
  pageLabels: (0, import_pg_core.text)("page_labels").notNull().default("{}"),
  editionLabel: (0, import_pg_core.text)("edition_label").notNull().default("Vol. I \xB7 Archival Edition"),
  editionBanner: (0, import_pg_core.text)("edition_banner").notNull().default("Character, Trifix & Instinctive Record"),
  announcementEnabled: (0, import_pg_core.boolean)("announcement_enabled").notNull().default(false),
  announcementText: (0, import_pg_core.text)("announcement_text").notNull().default(""),
  defaultSort: (0, import_pg_core.text)("default_sort").notNull().default("type"),
  defaultLayout: (0, import_pg_core.text)("default_layout").notNull().default("grid"),
  defaultGroupByCore: (0, import_pg_core.boolean)("default_group_by_core").notNull().default(true),
  defaultVisibility: (0, import_pg_core.text)("default_visibility").notNull().default("published"),
  showFeaturedSpotlight: (0, import_pg_core.boolean)("show_featured_spotlight").notNull().default(true),
  featuredEntryId: (0, import_pg_core.text)("featured_entry_id").notNull().default(""),
  showTypingNext: (0, import_pg_core.boolean)("show_typing_next").notNull().default(true),
  allowPublicCardDownload: (0, import_pg_core.boolean)("allow_public_card_download").notNull().default(true),
  submissionsOpen: (0, import_pg_core.boolean)("submissions_open").notNull().default(true),
  requireAuthForSubmissions: (0, import_pg_core.boolean)("require_auth_for_submissions").notNull().default(false),
  allowPublicImageUploads: (0, import_pg_core.boolean)("allow_public_image_uploads").notNull().default(true),
  aboutAlignment: (0, import_pg_core.text)("about_alignment").notNull().default("left"),
  aboutTitle: (0, import_pg_core.text)("about_title").notNull().default("About"),
  aboutSubtitle: (0, import_pg_core.text)("about_subtitle").notNull().default(""),
  aboutContent: (0, import_pg_core.text)("about_content").notNull().default(""),
  hiddenPages: (0, import_pg_core.text)("hidden_pages").notNull().default("[]"),
  updatedBy: (0, import_pg_core.text)("updated_by").notNull().default(""),
  updatedAt: (0, import_pg_core.timestamp)("updated_at", { withTimezone: true, mode: "string" }).notNull().defaultNow()
});
var libraryContent = (0, import_pg_core.pgTable)("library_content", {
  id: (0, import_pg_core.text)("id").primaryKey(),
  data: (0, import_pg_core.text)("data").notNull(),
  updatedBy: (0, import_pg_core.text)("updated_by").notNull().default(""),
  updatedAt: (0, import_pg_core.timestamp)("updated_at", { withTimezone: true, mode: "string" }).notNull().defaultNow()
});
var siteIconOverrides = (0, import_pg_core.pgTable)("site_icon_overrides", {
  id: (0, import_pg_core.text)("id").primaryKey(),
  data: (0, import_pg_core.text)("data").notNull().default("{}"),
  updatedBy: (0, import_pg_core.text)("updated_by").notNull().default(""),
  updatedAt: (0, import_pg_core.timestamp)("updated_at", { withTimezone: true, mode: "string" }).notNull().defaultNow()
});
var lineageAuthors = (0, import_pg_core.pgTable)("lineage_authors", {
  id: (0, import_pg_core.text)("id").primaryKey(),
  sortOrder: (0, import_pg_core.integer)("sort_order").notNull().default(0),
  period: (0, import_pg_core.text)("period").notNull(),
  authorName: (0, import_pg_core.text)("author_name").notNull(),
  roleTitle: (0, import_pg_core.text)("role_title").notNull(),
  summary: (0, import_pg_core.text)("summary").notNull().default(""),
  eraFocus: (0, import_pg_core.text)("era_focus").notNull().default("Process & Cosmology"),
  isMajorShift: (0, import_pg_core.boolean)("is_major_shift").notNull().default(false),
  portraitUrl: (0, import_pg_core.text)("portrait_url").notNull().default(""),
  portraitFocal: (0, import_pg_core.text)("portrait_focal").notNull().default("face"),
  principalSources: (0, import_pg_core.text)("principal_sources").notNull().default(""),
  definition: (0, import_pg_core.text)("definition").notNull().default(""),
  foundationalConcepts: (0, import_pg_core.text)("foundational_concepts").notNull().default(""),
  methodology: (0, import_pg_core.text)("methodology").notNull().default(""),
  process: (0, import_pg_core.text)("process").notNull().default(""),
  contributionAndLimitations: (0, import_pg_core.text)("contribution_and_limitations").notNull().default(""),
  createdBy: (0, import_pg_core.text)("created_by").notNull().default("seed"),
  updatedBy: (0, import_pg_core.text)("updated_by").notNull().default("seed"),
  createdAt: (0, import_pg_core.timestamp)("created_at", { withTimezone: true, mode: "string" }).notNull().defaultNow(),
  updatedAt: (0, import_pg_core.timestamp)("updated_at", { withTimezone: true, mode: "string" }).notNull().defaultNow()
});
var studioDecks = (0, import_pg_core.pgTable)("studio_decks", {
  id: (0, import_pg_core.text)("id").primaryKey(),
  title: (0, import_pg_core.text)("title").notNull(),
  preset: (0, import_pg_core.text)("preset").notNull().default("ig-carousel"),
  aspect: (0, import_pg_core.text)("aspect").notNull().default("4:5"),
  theme: (0, import_pg_core.text)("theme").notNull().default("light"),
  slideCount: (0, import_pg_core.integer)("slide_count").notNull().default(1),
  deckData: (0, import_pg_core.text)("deck_data").notNull(),
  createdBy: (0, import_pg_core.text)("created_by").notNull(),
  createdByName: (0, import_pg_core.text)("created_by_name").notNull().default("Editor"),
  updatedBy: (0, import_pg_core.text)("updated_by").notNull(),
  createdAt: (0, import_pg_core.timestamp)("created_at", { withTimezone: true, mode: "string" }).notNull().defaultNow(),
  updatedAt: (0, import_pg_core.timestamp)("updated_at", { withTimezone: true, mode: "string" }).notNull().defaultNow()
});
var studioTemplates = (0, import_pg_core.pgTable)("studio_templates", {
  id: (0, import_pg_core.text)("id").primaryKey(),
  name: (0, import_pg_core.text)("name").notNull(),
  category: (0, import_pg_core.text)("category").notNull().default("single"),
  description: (0, import_pg_core.text)("description").notNull().default(""),
  preset: (0, import_pg_core.text)("preset").notNull().default("ig-carousel"),
  theme: (0, import_pg_core.text)("theme").notNull().default("light"),
  slideData: (0, import_pg_core.text)("slide_data").notNull(),
  createdBy: (0, import_pg_core.text)("created_by").notNull(),
  createdByName: (0, import_pg_core.text)("created_by_name").notNull().default("Editor"),
  updatedBy: (0, import_pg_core.text)("updated_by").notNull(),
  createdAt: (0, import_pg_core.timestamp)("created_at", { withTimezone: true, mode: "string" }).notNull().defaultNow(),
  updatedAt: (0, import_pg_core.timestamp)("updated_at", { withTimezone: true, mode: "string" }).notNull().defaultNow()
});
var videoTranscripts = (0, import_pg_core.pgTable)("video_transcripts", {
  videoKey: (0, import_pg_core.text)("video_key").primaryKey(),
  videoUrl: (0, import_pg_core.text)("video_url").notNull(),
  title: (0, import_pg_core.text)("title").notNull().default(""),
  source: (0, import_pg_core.text)("source").notNull().default("captions"),
  language: (0, import_pg_core.text)("language").notNull().default("en"),
  segmentsJson: (0, import_pg_core.text)("segments_json").notNull().default("[]"),
  fullText: (0, import_pg_core.text)("full_text").notNull().default(""),
  createdBy: (0, import_pg_core.text)("created_by").notNull().default(""),
  createdAt: (0, import_pg_core.timestamp)("created_at", { withTimezone: true, mode: "string" }).notNull().defaultNow(),
  updatedAt: (0, import_pg_core.timestamp)("updated_at", { withTimezone: true, mode: "string" }).notNull().defaultNow()
});

// src/db/index.ts
var EXPECTED_IDLE_DISCONNECT_CODES = /* @__PURE__ */ new Set([
  "ECONNRESET",
  "ECONNABORTED",
  "EPIPE",
  "ETIMEDOUT",
  "ECONNREFUSED",
  "EAI_AGAIN",
  "ENOTFOUND",
  "53300",
  "57P01",
  "57P02",
  "57P03",
  "57P04",
  "08000",
  "08001",
  "08003",
  "08004",
  "08006"
]);
function isTransientPgError(error) {
  if (!error || typeof error !== "object") return false;
  const err = error;
  const code = typeof err.code === "string" ? err.code : "";
  const msg = typeof err.message === "string" ? err.message : "";
  if (code && EXPECTED_IDLE_DISCONNECT_CODES.has(code)) {
    return true;
  }
  if (msg.includes("Connection terminated unexpectedly") || msg.includes("Connection terminated") || msg.includes("Connection ended unexpectedly") || msg.includes("Client has encountered a connection error") || msg.includes("connection timeout") || msg.includes("timeout exceeded when trying to connect") || msg.includes("the database system is starting up") || msg.includes("terminating connection due to administrator command")) {
    return true;
  }
  return err.cause ? isTransientPgError(err.cause) : false;
}
function isExpectedIdleDisconnect(err) {
  return isTransientPgError(err);
}
function isLocalDbHost(host) {
  const normalized = (host ?? "").trim().toLowerCase();
  return !normalized || normalized.startsWith("/") || normalized === "localhost" || normalized === "127.0.0.1" || normalized === "::1";
}
function readOptionalCaCert() {
  const raw = (process.env.SQL_CA_CERT ?? "").trim();
  if (!raw) return void 0;
  if (raw.includes("BEGIN CERTIFICATE")) {
    return raw.replace(/\\n/g, "\n");
  }
  try {
    const decoded = Buffer.from(raw, "base64").toString("utf8");
    if (decoded.includes("BEGIN CERTIFICATE")) {
      return decoded;
    }
  } catch {
  }
  return void 0;
}
function resolvePostgresSslConfig(connectionString, host) {
  const ca = readOptionalCaCert();
  const override = (process.env.SQL_SSL ?? "").trim().toLowerCase();
  if (override === "false" || override === "0" || override === "disable") {
    return false;
  }
  if (override === "no-verify") {
    return { rejectUnauthorized: false };
  }
  if (override === "verify" || override === "verify-full" || override === "strict") {
    return { rejectUnauthorized: true, ...ca ? { ca } : {} };
  }
  if (override === "true" || override === "1" || override === "require") {
    return ca ? { rejectUnauthorized: true, ca } : { rejectUnauthorized: false };
  }
  if (connectionString) {
    try {
      const parsed = new URL(connectionString);
      const sslMode = parsed.searchParams.get("sslmode")?.toLowerCase();
      if (sslMode === "disable") return false;
      if (sslMode === "verify-full" || sslMode === "verify-ca") {
        return { rejectUnauthorized: true, ...ca ? { ca } : {} };
      }
      if (sslMode) {
        return ca ? { rejectUnauthorized: true, ca } : { rejectUnauthorized: false };
      }
      if (!isLocalDbHost(parsed.hostname)) {
        return ca ? { rejectUnauthorized: true, ca } : { rejectUnauthorized: false };
      }
      return false;
    } catch {
    }
  }
  const isVercel = process.env.VERCEL === "1" || Boolean(process.env.VERCEL_ENV);
  if ((isVercel || process.env.NODE_ENV === "production") && !isLocalDbHost(host)) {
    return ca ? { rejectUnauthorized: true, ca } : { rejectUnauthorized: false };
  }
  return false;
}
function stripSslModeParam(rawUrl) {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.searchParams.has("sslmode")) {
      parsed.searchParams.delete("sslmode");
      return parsed.toString();
    }
    return rawUrl;
  } catch {
    return rawUrl;
  }
}
function buildPoolConfig() {
  const isVercel = process.env.VERCEL === "1" || Boolean(process.env.VERCEL_ENV);
  const baseConfig = {
    max: isVercel ? 5 : 10,
    idleTimeoutMillis: isVercel ? 1e4 : 2e4,
    connectionTimeoutMillis: 15e3,
    allowExitOnIdle: isVercel,
    keepAlive: true,
    keepAliveInitialDelayMillis: 5e3
  };
  if (hasDiscreteSqlVars()) {
    const rawHost = (process.env.SQL_HOST ?? "").trim();
    const isUnixSocket = rawHost.startsWith("/");
    const port2 = Number(process.env.SQL_PORT);
    return {
      ...baseConfig,
      host: rawHost,
      ...!isUnixSocket && Number.isFinite(port2) && port2 > 0 ? { port: port2 } : {},
      database: process.env.SQL_DB_NAME,
      user: process.env.SQL_USER,
      password: process.env.SQL_PASSWORD,
      ssl: isUnixSocket ? false : resolvePostgresSslConfig(void 0, rawHost)
    };
  }
  const rawConnectionString = getDatabaseUrlFromEnv().url;
  if (rawConnectionString) {
    const ssl = resolvePostgresSslConfig(rawConnectionString);
    return {
      ...baseConfig,
      connectionString: stripSslModeParam(rawConnectionString),
      ssl
    };
  }
  const port = Number(process.env.SQL_PORT);
  return {
    ...baseConfig,
    host: process.env.SQL_HOST,
    ...Number.isFinite(port) && port > 0 ? { port } : {},
    database: process.env.SQL_DB_NAME,
    user: process.env.SQL_USER,
    password: process.env.SQL_PASSWORD,
    ssl: resolvePostgresSslConfig(void 0, process.env.SQL_HOST)
  };
}
function getPool() {
  if (!global._postgresPool) {
    const newPool = new import_pg.default.Pool(buildPoolConfig());
    newPool.on("error", (err) => {
      if (isExpectedIdleDisconnect(err)) {
        return;
      }
      console.error("[DB POOL ERROR] Unexpected pool error:", err.message);
    });
    global._postgresPool = newPool;
  }
  return global._postgresPool;
}
var pool = getPool();
var db = (0, import_node_postgres.drizzle)(pool, { schema: schema_exports });

// src/db/repository.ts
function extractPgErrorCode(error) {
  let current = error;
  for (let depth = 0; depth < 5 && current && typeof current === "object"; depth += 1) {
    const obj = current;
    if (typeof obj.code === "string" && obj.code) {
      return obj.code;
    }
    current = obj.cause;
  }
  return void 0;
}
var DbQueryError = class extends Error {
  constructor(label, cause) {
    super("Database request failed. Please try again.", { cause });
    this.name = "DbQueryError";
    this.pgCode = extractPgErrorCode(cause);
    this.isTransient = isTransientPgError(cause);
  }
};
async function runDbQuery(label, fn) {
  const retryDelays = [200, 600, 1400];
  let lastError;
  for (let attempt = 0; attempt <= retryDelays.length; attempt += 1) {
    try {
      return await fn();
    } catch (error) {
      lastError = error;
      if (attempt < retryDelays.length && isTransientPgError(error)) {
        await new Promise((resolve) => setTimeout(resolve, retryDelays[attempt]));
        continue;
      }
      break;
    }
  }
  console.error(`[DB ERROR] ${label}:`, lastError);
  throw new DbQueryError(label, lastError);
}
function hashEmailSha256(email) {
  return import_node_crypto.default.createHash("sha256").update(email.trim().toLowerCase()).digest("hex");
}
function safePhotoUrl(raw) {
  if (!raw) return "";
  return getSafeImageSrc(raw) ?? "";
}
function mapEntryRow(row) {
  return {
    id: row.id,
    name: row.name,
    subtitle: row.subtitle,
    category: CATEGORIES.includes(row.category) ? row.category : "Other",
    imageUrl: safePhotoUrl(row.imageUrl),
    core: CORE_TYPES.includes(row.core) ? row.core : "9",
    wing: CORE_TYPES.includes(row.wing) ? row.wing : "",
    trifix: row.trifix,
    trifixWings: row.trifixWings,
    instincts: INSTINCTS.includes(row.instincts) ? row.instincts : "sp/so",
    expandedInstincts: row.expandedInstincts,
    typingVideoUrl: getSafeHref(row.typingVideoUrl) ?? "",
    videoTimestamps: sanitizeVideoTimestamps(row.videoTimestamps),
    videoNotes: [],
    coreEvidence: row.coreEvidence ?? "",
    trifixEvidence: row.trifixEvidence ?? "",
    subtypeNotes: row.subtypeNotes,
    sourceCredit: row.sourceCredit,
    notes: row.notes,
    visibility: VISIBILITIES.includes(row.visibility) ? row.visibility : "published",
    ...VERIFICATION_STATUSES.includes(row.verificationStatus) ? { verificationStatus: row.verificationStatus } : {},
    createdBy: row.createdBy,
    updatedBy: row.updatedBy,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt
  };
}
function mapVideoNoteRow(row) {
  return {
    id: row.id,
    entryId: row.entryId,
    videoKey: row.videoKey,
    videoUrl: getSafeHref(row.videoUrl) ?? "",
    title: row.title ?? "",
    triadSummary: row.triadSummary ?? "",
    notes: row.notes ?? "",
    timestamps: sanitizeVideoTimestamps(row.timestamps),
    createdBy: row.createdBy,
    createdByName: row.createdByName || "Editor",
    updatedBy: row.updatedBy,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt
  };
}
async function attachVideoNotesToEntries(items) {
  if (items.length === 0) return items;
  const ids = items.map((item) => item.id);
  const noteRows = await runDbQuery(
    "attachVideoNotesToEntries",
    () => db.select().from(entryVideoNotes).where((0, import_drizzle_orm.inArray)(entryVideoNotes.entryId, ids)).orderBy((0, import_drizzle_orm.desc)(entryVideoNotes.updatedAt))
  );
  const byEntryId = /* @__PURE__ */ new Map();
  for (const row of noteRows) {
    const mapped = mapVideoNoteRow(row);
    const list = byEntryId.get(mapped.entryId);
    if (list) {
      list.push(mapped);
    } else {
      byEntryId.set(mapped.entryId, [mapped]);
    }
  }
  return items.map((item) => ({
    ...item,
    videoNotes: byEntryId.get(item.id) ?? []
  }));
}
function mapSubmissionRow(row) {
  const status = row.status === "approved" || row.status === "rejected" ? row.status : "pending";
  return {
    id: row.id,
    name: row.name,
    subtitle: row.subtitle,
    category: CATEGORIES.includes(row.category) ? row.category : "Other",
    imageUrl: safePhotoUrl(row.imageUrl),
    core: CORE_TYPES.includes(row.core) ? row.core : "",
    wing: CORE_TYPES.includes(row.wing) ? row.wing : "",
    trifix: row.trifix,
    trifixWings: row.trifixWings,
    instincts: INSTINCTS.includes(row.instincts) ? row.instincts : "",
    expandedInstincts: row.expandedInstincts,
    typingVideoUrl: getSafeHref(row.typingVideoUrl) ?? "",
    subtypeNotes: row.subtypeNotes,
    sourceCredit: row.sourceCredit,
    notes: row.notes,
    submitterNote: row.submitterNote,
    status,
    createdAt: row.createdAt
  };
}
async function upsertUserProfile(params) {
  const email = stripControlChars(params.email).trim().slice(0, FIELD_LIMITS.emailMax);
  const displayName = stripControlChars(params.displayName).trim().slice(0, FIELD_LIMITS.displayNameMax);
  const photoURL = safePhotoUrl(params.photoURL);
  const now = (/* @__PURE__ */ new Date()).toISOString();
  await runDbQuery(
    "upsertUserProfile",
    () => db.insert(users).values({
      uid: params.uid,
      email,
      displayName,
      photoURL,
      createdAt: now,
      lastLoginAt: now
    }).onConflictDoUpdate({
      target: users.uid,
      set: {
        email,
        displayName,
        photoURL,
        lastLoginAt: now
      }
    })
  );
}
async function checkIsAdminInDb(uid, email) {
  return runDbQuery("checkIsAdminInDb", async () => {
    const adminRows = await db.select({ uid: admins.uid }).from(admins).where((0, import_drizzle_orm.eq)(admins.uid, uid)).limit(1);
    if (adminRows.length > 0) return true;
    if (email) {
      const emailHash = hashEmailSha256(email);
      const inviteRows = await db.select({ emailHash: adminInvites.emailHash }).from(adminInvites).where((0, import_drizzle_orm.eq)(adminInvites.emailHash, emailHash)).limit(1);
      return inviteRows.length > 0;
    }
    return false;
  });
}
async function listEntries(includeNonPublished) {
  const rows = await runDbQuery(
    "listEntries",
    () => includeNonPublished ? db.select().from(entries).orderBy((0, import_drizzle_orm.desc)(entries.updatedAt)).limit(500) : db.select().from(entries).where((0, import_drizzle_orm.eq)(entries.visibility, "published")).orderBy((0, import_drizzle_orm.desc)(entries.updatedAt)).limit(500)
  );
  const mapped = rows.map(mapEntryRow).sort(compareEntriesByTypeOrder);
  return attachVideoNotesToEntries(mapped);
}
async function getEntryById(entryId) {
  const rows = await runDbQuery(
    "getEntryById",
    () => db.select().from(entries).where((0, import_drizzle_orm.eq)(entries.id, entryId)).limit(1)
  );
  if (!rows[0]) return null;
  const [enriched] = await attachVideoNotesToEntries([mapEntryRow(rows[0])]);
  return enriched ?? null;
}
async function createEntry(input, actorUid) {
  const clean = sanitizeEntryInput(input);
  const { videoTimestamps, coreEvidence, trifixEvidence, ...rest } = clean;
  const id = import_node_crypto.default.randomUUID();
  const now = (/* @__PURE__ */ new Date()).toISOString();
  const rows = await runDbQuery(
    "createEntry",
    () => db.insert(entries).values({
      id,
      ...rest,
      videoTimestamps: JSON.stringify(videoTimestamps ?? []),
      coreEvidence: coreEvidence ?? "",
      trifixEvidence: trifixEvidence ?? "",
      createdBy: actorUid,
      updatedBy: actorUid,
      createdAt: now,
      updatedAt: now
    }).returning()
  );
  return mapEntryRow(rows[0]);
}
async function updateEntry(entryId, input, actorUid) {
  const clean = sanitizeEntryInput(input);
  const { videoTimestamps, coreEvidence, trifixEvidence, ...rest } = clean;
  const now = (/* @__PURE__ */ new Date()).toISOString();
  const rows = await runDbQuery(
    "updateEntry",
    () => db.update(entries).set({
      ...rest,
      videoTimestamps: JSON.stringify(videoTimestamps ?? []),
      coreEvidence: coreEvidence ?? "",
      trifixEvidence: trifixEvidence ?? "",
      updatedBy: actorUid,
      updatedAt: now
    }).where((0, import_drizzle_orm.eq)(entries.id, entryId)).returning()
  );
  if (!rows[0]) return null;
  const [enriched] = await attachVideoNotesToEntries([mapEntryRow(rows[0])]);
  return enriched ?? null;
}
async function importEntriesBackup(items, actorUid) {
  const now = (/* @__PURE__ */ new Date()).toISOString();
  return runDbQuery("importEntriesBackup", async () => {
    let importedCount = 0;
    for (const item of items) {
      const clean = sanitizeEntryInput(item.input);
      const { videoTimestamps, coreEvidence, trifixEvidence, ...rest } = clean;
      const id = item.id && item.id.trim() ? item.id.trim() : import_node_crypto.default.randomUUID();
      const createdBy = (item.createdBy ?? "").trim() || actorUid;
      const updatedBy = (item.updatedBy ?? "").trim() || actorUid;
      const createdAt = item.createdAt && !Number.isNaN(Date.parse(item.createdAt)) ? new Date(item.createdAt).toISOString() : now;
      const updatedAt = item.updatedAt && !Number.isNaN(Date.parse(item.updatedAt)) ? new Date(item.updatedAt).toISOString() : now;
      await db.insert(entries).values({
        id,
        ...rest,
        videoTimestamps: JSON.stringify(videoTimestamps ?? []),
        coreEvidence: coreEvidence ?? "",
        trifixEvidence: trifixEvidence ?? "",
        createdBy,
        updatedBy,
        createdAt,
        updatedAt
      }).onConflictDoUpdate({
        target: entries.id,
        set: {
          ...rest,
          videoTimestamps: JSON.stringify(videoTimestamps ?? []),
          coreEvidence: coreEvidence ?? "",
          trifixEvidence: trifixEvidence ?? "",
          updatedBy,
          updatedAt
        }
      });
      if (Array.isArray(item.videoNotes)) {
        for (const rawNote of item.videoNotes) {
          const cleanNote = sanitizeVideoNoteFileInput(rawNote);
          const videoKey = getVideoKey(cleanNote.videoUrl);
          if (!videoKey || !cleanNote.videoUrl) continue;
          const noteId = rawNote.id && rawNote.id.trim() ? rawNote.id.trim() : import_node_crypto.default.randomUUID();
          const noteCreatedAt = rawNote.createdAt && !Number.isNaN(Date.parse(rawNote.createdAt)) ? new Date(rawNote.createdAt).toISOString() : now;
          const noteUpdatedAt = rawNote.updatedAt && !Number.isNaN(Date.parse(rawNote.updatedAt)) ? new Date(rawNote.updatedAt).toISOString() : now;
          const noteOwnerUid = (rawNote.createdBy ?? "").trim() || actorUid;
          const noteOwnerName = (rawNote.createdByName ?? "").trim().slice(0, 120) || "Editor";
          await db.insert(entryVideoNotes).values({
            id: noteId,
            entryId: id,
            videoKey,
            videoUrl: cleanNote.videoUrl,
            title: cleanNote.title,
            triadSummary: cleanNote.triadSummary ?? "",
            notes: cleanNote.notes,
            timestamps: JSON.stringify(cleanNote.timestamps ?? []),
            createdBy: noteOwnerUid,
            createdByName: noteOwnerName,
            updatedBy: (rawNote.updatedBy ?? "").trim() || actorUid,
            createdAt: noteCreatedAt,
            updatedAt: noteUpdatedAt
          }).onConflictDoUpdate({
            target: [entryVideoNotes.entryId, entryVideoNotes.videoKey, entryVideoNotes.createdBy],
            set: {
              videoUrl: cleanNote.videoUrl,
              title: cleanNote.title,
              triadSummary: cleanNote.triadSummary ?? "",
              notes: cleanNote.notes,
              timestamps: JSON.stringify(cleanNote.timestamps ?? []),
              createdByName: noteOwnerName,
              updatedBy: (rawNote.updatedBy ?? "").trim() || actorUid,
              updatedAt: noteUpdatedAt
            }
          });
        }
      }
      importedCount += 1;
    }
    return { importedCount };
  });
}
async function upsertEntryVideoNote(entryId, input, actorUid, actorName = "Editor") {
  const clean = sanitizeVideoNoteFileInput(input);
  const videoKey = getVideoKey(clean.videoUrl);
  if (!videoKey || !clean.videoUrl) {
    throw new Error("A valid http(s) video URL is required.");
  }
  const safeActorName = actorName.trim().slice(0, 120) || "Editor";
  const now = (/* @__PURE__ */ new Date()).toISOString();
  const newId = import_node_crypto.default.randomUUID();
  const serializedTimestamps = JSON.stringify(clean.timestamps ?? []);
  return runDbQuery("upsertEntryVideoNote", async () => {
    const rows = await db.insert(entryVideoNotes).values({
      id: newId,
      entryId,
      videoKey,
      videoUrl: clean.videoUrl,
      title: clean.title,
      triadSummary: clean.triadSummary ?? "",
      notes: clean.notes,
      timestamps: serializedTimestamps,
      createdBy: actorUid,
      createdByName: safeActorName,
      updatedBy: actorUid,
      createdAt: now,
      updatedAt: now
    }).onConflictDoUpdate({
      target: [entryVideoNotes.entryId, entryVideoNotes.videoKey, entryVideoNotes.createdBy],
      set: {
        videoUrl: clean.videoUrl,
        title: clean.title,
        triadSummary: clean.triadSummary ?? "",
        notes: clean.notes,
        timestamps: serializedTimestamps,
        createdByName: safeActorName,
        updatedBy: actorUid,
        updatedAt: now
      }
    }).returning();
    const entryRows = await db.select({ typingVideoUrl: entries.typingVideoUrl, updatedBy: entries.updatedBy }).from(entries).where((0, import_drizzle_orm.eq)(entries.id, entryId)).limit(1);
    const currentVideoUrl = entryRows[0]?.typingVideoUrl ?? "";
    const currentVideoKey = currentVideoUrl ? getVideoKey(currentVideoUrl) : null;
    if (!currentVideoUrl.trim() || currentVideoKey === videoKey && entryRows[0]?.updatedBy === actorUid) {
      await db.update(entries).set({
        typingVideoUrl: clean.videoUrl,
        videoTimestamps: serializedTimestamps,
        updatedBy: actorUid,
        updatedAt: now
      }).where((0, import_drizzle_orm.eq)(entries.id, entryId));
    }
    return mapVideoNoteRow(rows[0]);
  });
}
async function deleteEntryVideoNote(entryId, noteId, actorUid, isOwner = false) {
  return runDbQuery("deleteEntryVideoNote", async () => {
    const existingRows = await db.select().from(entryVideoNotes).where((0, import_drizzle_orm.and)((0, import_drizzle_orm.eq)(entryVideoNotes.id, noteId), (0, import_drizzle_orm.eq)(entryVideoNotes.entryId, entryId))).limit(1);
    const existing = existingRows[0];
    if (!existing) return "not_found";
    if (!isOwner && existing.createdBy !== actorUid) {
      return "forbidden";
    }
    const condition = isOwner ? (0, import_drizzle_orm.and)((0, import_drizzle_orm.eq)(entryVideoNotes.id, noteId), (0, import_drizzle_orm.eq)(entryVideoNotes.entryId, entryId)) : (0, import_drizzle_orm.and)(
      (0, import_drizzle_orm.eq)(entryVideoNotes.id, noteId),
      (0, import_drizzle_orm.eq)(entryVideoNotes.entryId, entryId),
      (0, import_drizzle_orm.eq)(entryVideoNotes.createdBy, actorUid)
    );
    const deletedRows = await db.delete(entryVideoNotes).where(condition).returning();
    const deleted = deletedRows[0];
    if (!deleted) return "not_found";
    const entryRows = await db.select({ typingVideoUrl: entries.typingVideoUrl }).from(entries).where((0, import_drizzle_orm.eq)(entries.id, entryId)).limit(1);
    const currentVideoUrl = entryRows[0]?.typingVideoUrl ?? "";
    const currentVideoKey = currentVideoUrl ? getVideoKey(currentVideoUrl) : null;
    const now = (/* @__PURE__ */ new Date()).toISOString();
    if (currentVideoKey && currentVideoKey === deleted.videoKey) {
      const remainingRows = await db.select().from(entryVideoNotes).where((0, import_drizzle_orm.eq)(entryVideoNotes.entryId, entryId)).orderBy((0, import_drizzle_orm.desc)(entryVideoNotes.updatedAt)).limit(1);
      const nextPrimary = remainingRows[0];
      await db.update(entries).set({
        typingVideoUrl: nextPrimary ? nextPrimary.videoUrl : "",
        videoTimestamps: nextPrimary ? nextPrimary.timestamps : "[]",
        updatedBy: actorUid,
        updatedAt: now
      }).where((0, import_drizzle_orm.eq)(entries.id, entryId));
    }
    return "deleted";
  });
}
async function setEntryVisibility(entryId, visibility, actorUid) {
  const now = (/* @__PURE__ */ new Date()).toISOString();
  const rows = await runDbQuery(
    "setEntryVisibility",
    () => db.update(entries).set({
      visibility,
      updatedBy: actorUid,
      updatedAt: now
    }).where((0, import_drizzle_orm.eq)(entries.id, entryId)).returning({ id: entries.id })
  );
  return rows.length > 0;
}
async function deleteEntry(entryId) {
  const rows = await runDbQuery(
    "deleteEntry",
    () => db.delete(entries).where((0, import_drizzle_orm.eq)(entries.id, entryId)).returning({ id: entries.id })
  );
  return rows.length > 0;
}
async function batchSetEntryVisibility(entryIds, visibility, actorUid) {
  if (entryIds.length === 0) return 0;
  const now = (/* @__PURE__ */ new Date()).toISOString();
  const rows = await runDbQuery(
    "batchSetEntryVisibility",
    () => db.update(entries).set({
      visibility,
      updatedBy: actorUid,
      updatedAt: now
    }).where((0, import_drizzle_orm.inArray)(entries.id, entryIds)).returning({ id: entries.id })
  );
  return rows.length;
}
async function batchDeleteEntries(entryIds) {
  if (entryIds.length === 0) return 0;
  const rows = await runDbQuery(
    "batchDeleteEntries",
    () => db.delete(entries).where((0, import_drizzle_orm.inArray)(entries.id, entryIds)).returning({ id: entries.id })
  );
  return rows.length;
}
async function createSubmission(input) {
  const clean = sanitizeSubmissionInput(input);
  const id = import_node_crypto.default.randomUUID();
  const now = (/* @__PURE__ */ new Date()).toISOString();
  await runDbQuery(
    "createSubmission",
    () => db.insert(submissions).values({
      id,
      ...clean,
      status: "pending",
      createdAt: now
    })
  );
  return id;
}
async function listSubmissions() {
  const rows = await runDbQuery(
    "listSubmissions",
    () => db.select().from(submissions).orderBy((0, import_drizzle_orm.desc)(submissions.createdAt)).limit(200)
  );
  return rows.map(mapSubmissionRow);
}
async function updateSubmissionStatus(submissionId, status) {
  const rows = await runDbQuery(
    "updateSubmissionStatus",
    () => db.update(submissions).set({ status }).where((0, import_drizzle_orm.eq)(submissions.id, submissionId)).returning({ id: submissions.id })
  );
  return rows.length > 0;
}
async function deleteSubmission(submissionId) {
  const rows = await runDbQuery(
    "deleteSubmission",
    () => db.delete(submissions).where((0, import_drizzle_orm.eq)(submissions.id, submissionId)).returning({ id: submissions.id })
  );
  return rows.length > 0;
}
function stripUnsafeTextBytes(raw) {
  return raw.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "");
}
function isUndefinedColumnError(err) {
  if (!err || typeof err !== "object") return false;
  const e = err;
  if (e.code === "42703") return true;
  return e.cause ? isUndefinedColumnError(e.cause) : false;
}
async function createWritingSubmission(input) {
  const id = `ws-${import_node_crypto.default.randomUUID()}`;
  const now = (/* @__PURE__ */ new Date()).toISOString();
  await runDbQuery(
    "createWritingSubmission",
    () => db.insert(writingSubmissions).values({
      id,
      authorName: stripUnsafeTextBytes(input.authorName),
      email: stripUnsafeTextBytes(input.email),
      category: input.category,
      title: stripUnsafeTextBytes(input.title),
      body: stripUnsafeTextBytes(input.body),
      documentUrl: stripUnsafeTextBytes(input.documentUrl),
      authorBio: stripUnsafeTextBytes(input.authorBio),
      socialHandle: stripUnsafeTextBytes(input.socialHandle),
      status: "pending",
      createdAt: now
    })
  );
  return id;
}
async function listWritingSubmissions() {
  try {
    const rows = await runDbQuery(
      "listWritingSubmissions",
      () => db.select().from(writingSubmissions).orderBy((0, import_drizzle_orm.desc)(writingSubmissions.createdAt)).limit(200)
    );
    return rows.map((row) => ({
      id: row.id,
      authorName: row.authorName,
      email: row.email,
      category: row.category === "poetic" ? "poetic" : "academic",
      title: row.title,
      body: row.body,
      documentUrl: row.documentUrl,
      authorBio: row.authorBio,
      socialHandle: row.socialHandle,
      status: row.status === "reviewing" || row.status === "accepted" || row.status === "declined" ? row.status : "pending",
      editorNotes: row.editorNotes ?? "",
      createdAt: row.createdAt
    }));
  } catch (error) {
    if (!isUndefinedColumnError(error)) {
      throw error;
    }
    const rows = await runDbQuery(
      "listWritingSubmissionsLegacy",
      () => db.select({
        id: writingSubmissions.id,
        authorName: writingSubmissions.authorName,
        email: writingSubmissions.email,
        category: writingSubmissions.category,
        title: writingSubmissions.title,
        body: writingSubmissions.body,
        documentUrl: writingSubmissions.documentUrl,
        authorBio: writingSubmissions.authorBio,
        socialHandle: writingSubmissions.socialHandle,
        status: writingSubmissions.status,
        createdAt: writingSubmissions.createdAt
      }).from(writingSubmissions).orderBy((0, import_drizzle_orm.desc)(writingSubmissions.createdAt)).limit(200)
    );
    return rows.map((row) => ({
      id: row.id,
      authorName: row.authorName,
      email: row.email,
      category: row.category === "poetic" ? "poetic" : "academic",
      title: row.title,
      body: row.body,
      documentUrl: row.documentUrl,
      authorBio: row.authorBio,
      socialHandle: row.socialHandle,
      status: row.status === "reviewing" || row.status === "accepted" || row.status === "declined" ? row.status : "pending",
      editorNotes: "",
      createdAt: row.createdAt
    }));
  }
}
async function listFeaturedWritingSubmissions() {
  const rows = await runDbQuery(
    "listFeaturedWritingSubmissions",
    () => db.select({
      id: writingSubmissions.id,
      authorName: writingSubmissions.authorName,
      category: writingSubmissions.category,
      title: writingSubmissions.title,
      body: writingSubmissions.body,
      documentUrl: writingSubmissions.documentUrl,
      authorBio: writingSubmissions.authorBio,
      socialHandle: writingSubmissions.socialHandle,
      createdAt: writingSubmissions.createdAt
    }).from(writingSubmissions).where((0, import_drizzle_orm.eq)(writingSubmissions.status, "accepted")).orderBy((0, import_drizzle_orm.desc)(writingSubmissions.createdAt)).limit(200)
  );
  return rows.map((row) => ({
    id: row.id,
    authorName: row.authorName,
    category: row.category === "poetic" ? "poetic" : "academic",
    title: row.title,
    body: row.body,
    documentUrl: getSafeHref(row.documentUrl) ?? "",
    authorBio: row.authorBio,
    socialHandle: row.socialHandle,
    createdAt: row.createdAt
  }));
}
async function updateWritingSubmissionStatus(submissionId, status, editorNotes) {
  const patch = {};
  if (status !== void 0) patch.status = status;
  if (editorNotes !== void 0) {
    patch.editorNotes = stripUnsafeTextBytes(editorNotes).trim().slice(0, 2e3);
  }
  if (Object.keys(patch).length === 0) return false;
  const rows = await runDbQuery(
    "updateWritingSubmissionStatus",
    () => db.update(writingSubmissions).set(patch).where((0, import_drizzle_orm.eq)(writingSubmissions.id, submissionId)).returning({ id: writingSubmissions.id })
  );
  return rows.length > 0;
}
async function deleteWritingSubmission(submissionId) {
  const rows = await runDbQuery(
    "deleteWritingSubmission",
    () => db.delete(writingSubmissions).where((0, import_drizzle_orm.eq)(writingSubmissions.id, submissionId)).returning({ id: writingSubmissions.id })
  );
  return rows.length > 0;
}
async function listRegisteredUsers() {
  return runDbQuery(
    "listRegisteredUsers",
    () => db.select().from(users).orderBy((0, import_drizzle_orm.desc)(users.lastLoginAt)).limit(200)
  );
}
async function listAdmins() {
  return runDbQuery(
    "listAdmins",
    () => db.select().from(admins).orderBy((0, import_drizzle_orm.desc)(admins.grantedAt)).limit(100)
  );
}
async function grantAdminByUid(targetUid, ownerUid) {
  return runDbQuery("grantAdminByUid", async () => {
    const userRows = await db.select().from(users).where((0, import_drizzle_orm.eq)(users.uid, targetUid)).limit(1);
    const target = userRows[0];
    if (!target) return null;
    const now = (/* @__PURE__ */ new Date()).toISOString();
    const rows = await db.insert(admins).values({
      uid: target.uid,
      email: target.email.slice(0, FIELD_LIMITS.emailMax),
      displayName: target.displayName.slice(0, FIELD_LIMITS.displayNameMax),
      photoURL: safePhotoUrl(target.photoURL),
      grantedBy: ownerUid,
      grantedAt: now
    }).onConflictDoUpdate({
      target: admins.uid,
      set: {
        email: target.email.slice(0, FIELD_LIMITS.emailMax),
        displayName: target.displayName.slice(0, FIELD_LIMITS.displayNameMax),
        photoURL: safePhotoUrl(target.photoURL),
        grantedBy: ownerUid,
        grantedAt: now
      }
    }).returning();
    return rows[0] ?? null;
  });
}
async function revokeAdmin(targetUid) {
  const rows = await runDbQuery(
    "revokeAdmin",
    () => db.delete(admins).where((0, import_drizzle_orm.eq)(admins.uid, targetUid)).returning({ uid: admins.uid })
  );
  return rows.length > 0;
}
async function listAdminInvites() {
  return runDbQuery(
    "listAdminInvites",
    () => db.select().from(adminInvites).orderBy((0, import_drizzle_orm.desc)(adminInvites.createdAt)).limit(100)
  );
}
async function addAdminInvite(rawEmail, ownerUid) {
  const normalized = rawEmail.trim().toLowerCase().slice(0, FIELD_LIMITS.emailMax);
  const emailHash = hashEmailSha256(normalized);
  const now = (/* @__PURE__ */ new Date()).toISOString();
  const rows = await runDbQuery(
    "addAdminInvite",
    () => db.insert(adminInvites).values({
      emailHash,
      email: normalized,
      addedBy: ownerUid,
      createdAt: now
    }).onConflictDoUpdate({
      target: adminInvites.emailHash,
      set: {
        email: normalized,
        addedBy: ownerUid
      }
    }).returning()
  );
  return rows[0];
}
async function removeAdminInvite(emailHash) {
  const rows = await runDbQuery(
    "removeAdminInvite",
    () => db.delete(adminInvites).where((0, import_drizzle_orm.eq)(adminInvites.emailHash, emailHash)).returning({ emailHash: adminInvites.emailHash })
  );
  return rows.length > 0;
}
async function listTypingNext() {
  const rows = await runDbQuery(
    "listTypingNext",
    () => db.select().from(typingNext).orderBy((0, import_drizzle_orm.desc)(typingNext.createdAt)).limit(50)
  );
  return rows.map((row) => ({
    ...row,
    imageUrl: safePhotoUrl(row.imageUrl)
  }));
}
async function getTypingNextById(itemId) {
  const rows = await runDbQuery(
    "getTypingNextById",
    () => db.select().from(typingNext).where((0, import_drizzle_orm.eq)(typingNext.id, itemId)).limit(1)
  );
  const row = rows[0];
  if (!row) return null;
  return {
    ...row,
    imageUrl: safePhotoUrl(row.imageUrl)
  };
}
async function createTypingNext(input, actorUid) {
  const clean = sanitizeTypingNextInput(input);
  const id = import_node_crypto.default.randomUUID();
  const now = (/* @__PURE__ */ new Date()).toISOString();
  const rows = await runDbQuery(
    "createTypingNext",
    () => db.insert(typingNext).values({
      id,
      name: clean.name,
      imageUrl: clean.imageUrl,
      createdBy: actorUid,
      createdAt: now
    }).returning()
  );
  return rows[0];
}
async function updateTypingNext(itemId, input) {
  const clean = sanitizeTypingNextInput(input);
  const rows = await runDbQuery(
    "updateTypingNext",
    () => db.update(typingNext).set({
      name: clean.name,
      imageUrl: clean.imageUrl
    }).where((0, import_drizzle_orm.eq)(typingNext.id, itemId)).returning()
  );
  return rows[0] ?? null;
}
async function deleteTypingNext(itemId) {
  const rows = await runDbQuery(
    "deleteTypingNext",
    () => db.delete(typingNext).where((0, import_drizzle_orm.eq)(typingNext.id, itemId)).returning({ id: typingNext.id })
  );
  return rows.length > 0;
}
async function createUploadedImage(params) {
  const id = import_node_crypto.default.randomUUID();
  const now = (/* @__PURE__ */ new Date()).toISOString();
  const dataBase64 = params.buffer.toString("base64");
  const byteSize = params.buffer.byteLength;
  await runDbQuery(
    "createUploadedImage",
    () => db.insert(uploadedImages).values({
      id,
      mimeType: params.mimeType,
      byteSize,
      dataBase64,
      createdBy: params.createdBy,
      createdAt: now
    })
  );
  return {
    id,
    url: `/api/images/${id}`,
    mimeType: params.mimeType,
    byteSize
  };
}
async function getUploadedImageById(imageId) {
  const rows = await runDbQuery(
    "getUploadedImageById",
    () => db.select({
      id: uploadedImages.id,
      mimeType: uploadedImages.mimeType,
      dataBase64: uploadedImages.dataBase64
    }).from(uploadedImages).where((0, import_drizzle_orm.eq)(uploadedImages.id, imageId)).limit(1)
  );
  const row = rows[0];
  if (!row) return null;
  return {
    id: row.id,
    mimeType: row.mimeType,
    buffer: Buffer.from(row.dataBase64, "base64")
  };
}
function mapSectionPostRow(row) {
  return {
    id: row.id,
    sectionId: row.sectionId,
    title: row.title,
    subtitle: row.subtitle,
    coverImageUrl: safePhotoUrl(row.coverImageUrl),
    content: row.content,
    authorName: row.authorName,
    tags: row.tags,
    visibility: VISIBILITIES.includes(row.visibility) ? row.visibility : "published",
    createdBy: row.createdBy,
    updatedBy: row.updatedBy,
    publishedAt: row.publishedAt,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt
  };
}
async function generateUniqueSectionSlug(title, excludeId) {
  const base = slugifySectionTitle(title);
  const existingRows = await db.select({ id: customSections.id, slug: customSections.slug }).from(customSections).limit(200);
  const used = new Set(
    existingRows.filter((row) => row.id !== excludeId).map((row) => row.slug.toLowerCase())
  );
  if (!used.has(base)) return base;
  for (let suffix = 2; suffix < 1e3; suffix += 1) {
    const candidate = `${base.slice(0, Math.max(1, FIELD_LIMITS.sectionSlugMax - 4))}-${suffix}`;
    if (!used.has(candidate)) return candidate;
  }
  return `${base.slice(0, 24)}-${import_node_crypto.default.randomBytes(3).toString("hex")}`;
}
async function listCustomSections(includeNonPublished) {
  return runDbQuery("listCustomSections", async () => {
    const sectionRows = await (includeNonPublished ? db.select().from(customSections).orderBy((0, import_drizzle_orm.asc)(customSections.sortOrder), (0, import_drizzle_orm.asc)(customSections.createdAt)).limit(50) : db.select().from(customSections).where((0, import_drizzle_orm.eq)(customSections.hidden, false)).orderBy((0, import_drizzle_orm.asc)(customSections.sortOrder), (0, import_drizzle_orm.asc)(customSections.createdAt)).limit(50));
    const countRows = await (includeNonPublished ? db.select({
      sectionId: sectionPosts.sectionId,
      count: import_drizzle_orm.sql`count(*)::int`
    }).from(sectionPosts).groupBy(sectionPosts.sectionId) : db.select({
      sectionId: sectionPosts.sectionId,
      count: import_drizzle_orm.sql`count(*)::int`
    }).from(sectionPosts).where((0, import_drizzle_orm.eq)(sectionPosts.visibility, "published")).groupBy(sectionPosts.sectionId));
    const counts = new Map(countRows.map((row) => [row.sectionId, Number(row.count) || 0]));
    return sectionRows.map((row) => ({
      id: row.id,
      slug: row.slug,
      title: row.title,
      description: row.description,
      sortOrder: row.sortOrder,
      hidden: Boolean(row.hidden),
      postCount: counts.get(row.id) ?? 0,
      createdBy: row.createdBy,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt
    }));
  });
}
async function getCustomSectionById(sectionId) {
  return runDbQuery("getCustomSectionById", async () => {
    const rows = await db.select().from(customSections).where((0, import_drizzle_orm.eq)(customSections.id, sectionId)).limit(1);
    const row = rows[0];
    if (!row) return null;
    return {
      id: row.id,
      slug: row.slug,
      title: row.title,
      description: row.description,
      sortOrder: row.sortOrder,
      hidden: Boolean(row.hidden),
      postCount: 0,
      createdBy: row.createdBy,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt
    };
  });
}
async function createCustomSection(input, actorUid) {
  const clean = sanitizeSectionInput(input);
  const id = import_node_crypto.default.randomUUID();
  const now = (/* @__PURE__ */ new Date()).toISOString();
  return runDbQuery("createCustomSection", async () => {
    const slug = await generateUniqueSectionSlug(clean.title);
    const existingCountRows = await db.select({ count: import_drizzle_orm.sql`count(*)::int` }).from(customSections);
    const defaultOrder = Number(existingCountRows[0]?.count ?? 0);
    const sortOrder = input.sortOrder !== void 0 && Number.isFinite(input.sortOrder) ? clean.sortOrder : defaultOrder;
    const rows = await db.insert(customSections).values({
      id,
      slug,
      title: clean.title,
      description: clean.description,
      sortOrder,
      hidden: clean.hidden,
      createdBy: actorUid,
      createdAt: now,
      updatedAt: now
    }).returning();
    return {
      ...rows[0],
      postCount: 0
    };
  });
}
async function updateCustomSection(sectionId, input) {
  const clean = sanitizeSectionInput(input);
  const now = (/* @__PURE__ */ new Date()).toISOString();
  return runDbQuery("updateCustomSection", async () => {
    const existingRows = await db.select().from(customSections).where((0, import_drizzle_orm.eq)(customSections.id, sectionId)).limit(1);
    const existing = existingRows[0];
    if (!existing) return null;
    const slug = existing.title !== clean.title ? await generateUniqueSectionSlug(clean.title, sectionId) : existing.slug;
    const sortOrder = input.sortOrder !== void 0 && Number.isFinite(input.sortOrder) ? clean.sortOrder : existing.sortOrder;
    const hidden = input.hidden !== void 0 ? clean.hidden : Boolean(existing.hidden);
    const rows = await db.update(customSections).set({
      slug,
      title: clean.title,
      description: clean.description,
      sortOrder,
      hidden,
      updatedAt: now
    }).where((0, import_drizzle_orm.eq)(customSections.id, sectionId)).returning();
    const countRows = await db.select({ count: import_drizzle_orm.sql`count(*)::int` }).from(sectionPosts).where((0, import_drizzle_orm.eq)(sectionPosts.sectionId, sectionId));
    return {
      ...rows[0],
      postCount: Number(countRows[0]?.count ?? 0)
    };
  });
}
async function deleteCustomSection(sectionId) {
  const rows = await runDbQuery(
    "deleteCustomSection",
    () => db.delete(customSections).where((0, import_drizzle_orm.eq)(customSections.id, sectionId)).returning({ id: customSections.id })
  );
  return rows.length > 0;
}
async function listSectionPosts(sectionId, includeNonPublished) {
  const rows = await runDbQuery(
    "listSectionPosts",
    () => includeNonPublished ? db.select().from(sectionPosts).where((0, import_drizzle_orm.eq)(sectionPosts.sectionId, sectionId)).orderBy((0, import_drizzle_orm.desc)(sectionPosts.updatedAt)).limit(200) : db.select().from(sectionPosts).where(
      (0, import_drizzle_orm.and)(
        (0, import_drizzle_orm.eq)(sectionPosts.sectionId, sectionId),
        (0, import_drizzle_orm.eq)(sectionPosts.visibility, "published")
      )
    ).orderBy((0, import_drizzle_orm.desc)(sectionPosts.publishedAt), (0, import_drizzle_orm.desc)(sectionPosts.updatedAt)).limit(200)
  );
  return rows.map(mapSectionPostRow);
}
async function getSectionPostById(postId) {
  const rows = await runDbQuery(
    "getSectionPostById",
    () => db.select().from(sectionPosts).where((0, import_drizzle_orm.eq)(sectionPosts.id, postId)).limit(1)
  );
  return rows[0] ? mapSectionPostRow(rows[0]) : null;
}
async function createSectionPost(sectionId, input, actorUid) {
  const clean = sanitizeSectionPostInput(input);
  const id = import_node_crypto.default.randomUUID();
  const now = (/* @__PURE__ */ new Date()).toISOString();
  const publishedAt = clean.visibility === "published" ? now : null;
  const rows = await runDbQuery(
    "createSectionPost",
    () => db.insert(sectionPosts).values({
      id,
      sectionId,
      ...clean,
      publishedAt,
      createdBy: actorUid,
      updatedBy: actorUid,
      createdAt: now,
      updatedAt: now
    }).returning()
  );
  return mapSectionPostRow(rows[0]);
}
async function updateSectionPost(postId, input, actorUid) {
  const clean = sanitizeSectionPostInput(input);
  const now = (/* @__PURE__ */ new Date()).toISOString();
  return runDbQuery("updateSectionPost", async () => {
    const existingRows = await db.select({ publishedAt: sectionPosts.publishedAt }).from(sectionPosts).where((0, import_drizzle_orm.eq)(sectionPosts.id, postId)).limit(1);
    const existing = existingRows[0];
    if (!existing) return null;
    const publishedAt = clean.visibility === "published" ? existing.publishedAt ?? now : existing.publishedAt;
    const rows = await db.update(sectionPosts).set({
      ...clean,
      publishedAt,
      updatedBy: actorUid,
      updatedAt: now
    }).where((0, import_drizzle_orm.eq)(sectionPosts.id, postId)).returning();
    return rows[0] ? mapSectionPostRow(rows[0]) : null;
  });
}
async function deleteSectionPost(postId) {
  const rows = await runDbQuery(
    "deleteSectionPost",
    () => db.delete(sectionPosts).where((0, import_drizzle_orm.eq)(sectionPosts.id, postId)).returning({ id: sectionPosts.id })
  );
  return rows.length > 0;
}
var SITE_SETTINGS_ID = "default";
function parseHiddenPages(raw) {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((v) => typeof v === "string") : [];
  } catch {
    return [];
  }
}
function parsePageLabels(raw) {
  if (!raw) return { ...DEFAULT_SITE_SETTINGS.pageLabels };
  try {
    return sanitizePageLabels(JSON.parse(raw));
  } catch {
    return { ...DEFAULT_SITE_SETTINGS.pageLabels };
  }
}
function mapSiteSettingsRow(row) {
  return {
    siteTitle: row.siteTitle || DEFAULT_SITE_SETTINGS.siteTitle,
    pageLabels: parsePageLabels(row.pageLabels),
    editionLabel: row.editionLabel || DEFAULT_SITE_SETTINGS.editionLabel,
    editionBanner: row.editionBanner,
    announcementEnabled: row.announcementEnabled,
    announcementText: row.announcementText,
    defaultSort: SORT_MODES.includes(row.defaultSort) ? row.defaultSort : DEFAULT_SITE_SETTINGS.defaultSort,
    defaultLayout: LAYOUT_MODES.includes(row.defaultLayout) ? row.defaultLayout : DEFAULT_SITE_SETTINGS.defaultLayout,
    defaultGroupByCore: row.defaultGroupByCore,
    defaultVisibility: VISIBILITIES.includes(row.defaultVisibility) ? row.defaultVisibility : DEFAULT_SITE_SETTINGS.defaultVisibility,
    showFeaturedSpotlight: row.showFeaturedSpotlight,
    featuredEntryId: row.featuredEntryId,
    showTypingNext: row.showTypingNext,
    allowPublicCardDownload: row.allowPublicCardDownload,
    submissionsOpen: row.submissionsOpen,
    requireAuthForSubmissions: row.requireAuthForSubmissions,
    allowPublicImageUploads: row.allowPublicImageUploads,
    aboutAlignment: ABOUT_TEXT_ALIGNMENTS.includes(
      row.aboutAlignment
    ) ? row.aboutAlignment : DEFAULT_SITE_SETTINGS.aboutAlignment,
    aboutTitle: row.aboutTitle || DEFAULT_SITE_SETTINGS.aboutTitle,
    aboutSubtitle: row.aboutSubtitle ?? "",
    aboutContent: row.aboutContent ?? "",
    hiddenPages: parseHiddenPages(row.hiddenPages),
    updatedBy: row.updatedBy,
    updatedAt: row.updatedAt
  };
}
async function getSiteSettings() {
  return runDbQuery("getSiteSettings", async () => {
    const rows = await db.select().from(siteSettings).where((0, import_drizzle_orm.eq)(siteSettings.id, SITE_SETTINGS_ID)).limit(1);
    return rows[0] ? mapSiteSettingsRow(rows[0]) : { ...DEFAULT_SITE_SETTINGS };
  });
}
async function updateSiteSettings(input, actorUid) {
  const clean = sanitizeSiteSettingsInput(input);
  const { hiddenPages, pageLabels, ...restClean } = clean;
  const hiddenPagesJson = JSON.stringify(hiddenPages);
  const pageLabelsJson = JSON.stringify(pageLabels);
  const now = (/* @__PURE__ */ new Date()).toISOString();
  const rows = await runDbQuery(
    "updateSiteSettings",
    () => db.insert(siteSettings).values({
      id: SITE_SETTINGS_ID,
      ...restClean,
      hiddenPages: hiddenPagesJson,
      pageLabels: pageLabelsJson,
      updatedBy: actorUid,
      updatedAt: now
    }).onConflictDoUpdate({
      target: siteSettings.id,
      set: {
        ...restClean,
        hiddenPages: hiddenPagesJson,
        pageLabels: pageLabelsJson,
        updatedBy: actorUid,
        updatedAt: now
      }
    }).returning()
  );
  return rows[0] ? mapSiteSettingsRow(rows[0]) : { ...DEFAULT_SITE_SETTINGS };
}
var SITE_ICON_OVERRIDES_ID = "default";
function parseSiteIconOverrides(raw) {
  if (!raw) return {};
  let parsed;
  try {
    parsed = JSON.parse(raw);
  } catch {
    throw new Error("Stored site icon overrides are not valid JSON.");
  }
  if (!isValidIconOverrides(parsed)) {
    throw new Error("Stored site icon overrides are invalid.");
  }
  return sanitizeIconOverrides(parsed);
}
async function getSiteIconOverrides() {
  return runDbQuery("getSiteIconOverrides", async () => {
    const rows = await db.select({ data: siteIconOverrides.data }).from(siteIconOverrides).where((0, import_drizzle_orm.eq)(siteIconOverrides.id, SITE_ICON_OVERRIDES_ID)).limit(1);
    return rows[0] ? { overrides: parseSiteIconOverrides(rows[0].data), configured: true } : { overrides: {}, configured: false };
  });
}
async function updateSiteIconOverrides(overrides, actorUid) {
  if (!isValidIconOverrides(overrides)) {
    throw new Error("The site icon overrides are invalid.");
  }
  const clean = sanitizeIconOverrides(overrides);
  const now = (/* @__PURE__ */ new Date()).toISOString();
  const rows = await runDbQuery(
    "updateSiteIconOverrides",
    () => db.insert(siteIconOverrides).values({
      id: SITE_ICON_OVERRIDES_ID,
      data: JSON.stringify(clean),
      updatedBy: actorUid,
      updatedAt: now
    }).onConflictDoUpdate({
      target: siteIconOverrides.id,
      set: {
        data: JSON.stringify(clean),
        updatedBy: actorUid,
        updatedAt: now
      }
    }).returning({ data: siteIconOverrides.data })
  );
  return rows[0] ? parseSiteIconOverrides(rows[0].data) : clean;
}
var LIBRARY_CONTENT_ID = "default";
async function getLibraryContent() {
  return runDbQuery("getLibraryContent", async () => {
    const rows = await db.select({ data: libraryContent.data }).from(libraryContent).where((0, import_drizzle_orm.eq)(libraryContent.id, LIBRARY_CONTENT_ID)).limit(1);
    if (!rows[0]) return null;
    return sanitizeLibraryV2State(JSON.parse(rows[0].data));
  });
}
async function updateLibraryContent(input, actorUid) {
  const clean = sanitizeLibraryV2State(input);
  const now = (/* @__PURE__ */ new Date()).toISOString();
  await runDbQuery(
    "updateLibraryContent",
    () => db.insert(libraryContent).values({
      id: LIBRARY_CONTENT_ID,
      data: JSON.stringify(clean),
      updatedBy: actorUid,
      updatedAt: now
    }).onConflictDoUpdate({
      target: libraryContent.id,
      set: {
        data: JSON.stringify(clean),
        updatedBy: actorUid,
        updatedAt: now
      }
    })
  );
  return clean;
}
async function getAdminOverviewStats() {
  return runDbQuery("getAdminOverviewStats", async () => {
    const [
      entryGroups,
      submissionGroups,
      sectionCounts,
      postCounts,
      imageStats,
      userCounts,
      adminCounts,
      inviteCounts
    ] = await Promise.all([
      db.select({
        visibility: entries.visibility,
        count: import_drizzle_orm.sql`count(*)::int`
      }).from(entries).groupBy(entries.visibility),
      db.select({
        status: submissions.status,
        count: import_drizzle_orm.sql`count(*)::int`
      }).from(submissions).groupBy(submissions.status),
      db.select({ count: import_drizzle_orm.sql`count(*)::int` }).from(customSections),
      db.select({ count: import_drizzle_orm.sql`count(*)::int` }).from(sectionPosts),
      db.select({
        count: import_drizzle_orm.sql`count(*)::int`,
        bytes: import_drizzle_orm.sql`coalesce(sum(${uploadedImages.byteSize}), 0)::bigint`
      }).from(uploadedImages),
      db.select({ count: import_drizzle_orm.sql`count(*)::int` }).from(users),
      db.select({ count: import_drizzle_orm.sql`count(*)::int` }).from(admins),
      db.select({ count: import_drizzle_orm.sql`count(*)::int` }).from(adminInvites)
    ]);
    const entryMap = new Map(entryGroups.map((r) => [r.visibility, Number(r.count) || 0]));
    const published = entryMap.get("published") ?? 0;
    const draft = entryMap.get("draft") ?? 0;
    const archived = entryMap.get("archived") ?? 0;
    const subMap = new Map(submissionGroups.map((r) => [r.status, Number(r.count) || 0]));
    const pending = subMap.get("pending") ?? 0;
    const approved = subMap.get("approved") ?? 0;
    const rejected = subMap.get("rejected") ?? 0;
    return {
      entries: {
        total: published + draft + archived,
        published,
        draft,
        archived
      },
      submissions: {
        total: pending + approved + rejected,
        pending,
        approved,
        rejected
      },
      sectionsCount: Number(sectionCounts[0]?.count ?? 0),
      postsCount: Number(postCounts[0]?.count ?? 0),
      uploadedImagesCount: Number(imageStats[0]?.count ?? 0),
      uploadedImagesBytes: Number(imageStats[0]?.bytes ?? 0),
      usersCount: Number(userCounts[0]?.count ?? 0),
      adminsCount: Number(adminCounts[0]?.count ?? 0),
      invitesCount: Number(inviteCounts[0]?.count ?? 0)
    };
  });
}
var IMAGE_ID_FROM_URL_REGEX = /^\/api\/images\/([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})$/i;
var IMAGE_ID_IN_TEXT_REGEX = /\/api\/images\/([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})/gi;
async function pruneOrphanedUploadedImages() {
  return runDbQuery("pruneOrphanedUploadedImages", async () => {
    const [
      entryUrls,
      submissionUrls,
      typingNextUrls,
      postUrls,
      lineageUrls,
      postContents,
      aboutRows
    ] = await Promise.all([
      db.select({ url: entries.imageUrl }).from(entries),
      db.select({ url: submissions.imageUrl }).from(submissions),
      db.select({ url: typingNext.imageUrl }).from(typingNext),
      db.select({ url: sectionPosts.coverImageUrl }).from(sectionPosts),
      db.select({ url: lineageAuthors.portraitUrl }).from(lineageAuthors),
      db.select({ text: sectionPosts.content }).from(sectionPosts),
      db.select({ text: siteSettings.aboutContent }).from(siteSettings)
    ]);
    const referencedIds = /* @__PURE__ */ new Set();
    for (const row of [
      ...entryUrls,
      ...submissionUrls,
      ...typingNextUrls,
      ...postUrls,
      ...lineageUrls
    ]) {
      const match = IMAGE_ID_FROM_URL_REGEX.exec((row.url ?? "").trim());
      if (match?.[1]) {
        referencedIds.add(match[1].toLowerCase());
      }
    }
    for (const row of [...postContents, ...aboutRows]) {
      const text2 = row.text ?? "";
      if (!text2) continue;
      IMAGE_ID_IN_TEXT_REGEX.lastIndex = 0;
      let match;
      while ((match = IMAGE_ID_IN_TEXT_REGEX.exec(text2)) !== null) {
        if (match[1]) {
          referencedIds.add(match[1].toLowerCase());
        }
      }
    }
    const cutoffIso = new Date(Date.now() - 60 * 60 * 1e3).toISOString();
    const keepIds = [...referencedIds];
    const deleted = await db.delete(uploadedImages).where(
      keepIds.length > 0 ? (0, import_drizzle_orm.and)(
        (0, import_drizzle_orm.notInArray)(uploadedImages.id, keepIds),
        (0, import_drizzle_orm.lt)(uploadedImages.createdAt, cutoffIso)
      ) : (0, import_drizzle_orm.lt)(uploadedImages.createdAt, cutoffIso)
    ).returning({ id: uploadedImages.id, byteSize: uploadedImages.byteSize });
    return {
      deletedCount: deleted.length,
      reclaimedBytes: deleted.reduce((sum, item) => sum + (Number(item.byteSize) || 0), 0)
    };
  });
}
function mapLineageAuthorRow(row) {
  const eraFocus = LINEAGE_ERA_FOCUSES.includes(row.eraFocus) ? row.eraFocus : "Process & Cosmology";
  const portraitFocal = PORTRAIT_FOCAL_POINTS.includes(row.portraitFocal) ? row.portraitFocal : "face";
  return {
    id: row.id,
    sortOrder: Number.isFinite(row.sortOrder) ? row.sortOrder : 0,
    period: row.period,
    authorName: row.authorName,
    roleTitle: row.roleTitle,
    summary: row.summary ?? "",
    eraFocus,
    isMajorShift: Boolean(row.isMajorShift),
    portraitUrl: row.portraitUrl ? getSafeLineagePortraitSrc(row.portraitUrl) ?? "" : "",
    portraitFocal,
    principalSources: row.principalSources ?? "",
    definition: row.definition ?? "",
    foundationalConcepts: row.foundationalConcepts ?? "",
    methodology: row.methodology ?? "",
    process: row.process ?? "",
    contributionAndLimitations: row.contributionAndLimitations ?? "",
    createdBy: row.createdBy,
    updatedBy: row.updatedBy,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt
  };
}
async function listLineageAuthors() {
  return runDbQuery("listLineageAuthors", async () => {
    let rows = await db.select().from(lineageAuthors).orderBy((0, import_drizzle_orm.asc)(lineageAuthors.sortOrder), (0, import_drizzle_orm.asc)(lineageAuthors.createdAt)).limit(FIELD_LIMITS.lineageMaxAuthors);
    if (rows.length === 0) {
      const now = (/* @__PURE__ */ new Date()).toISOString();
      await db.insert(lineageAuthors).values(
        LINEAGE_SEED_AUTHORS.map((item) => ({
          id: item.id,
          sortOrder: item.sortOrder,
          period: item.period,
          authorName: item.authorName,
          roleTitle: item.roleTitle,
          summary: item.summary,
          eraFocus: item.eraFocus,
          isMajorShift: item.isMajorShift,
          portraitUrl: item.portraitUrl,
          portraitFocal: item.portraitFocal,
          principalSources: item.principalSources,
          definition: item.definition,
          foundationalConcepts: item.foundationalConcepts,
          methodology: item.methodology,
          process: item.process,
          contributionAndLimitations: item.contributionAndLimitations,
          createdBy: "seed",
          updatedBy: "seed",
          createdAt: now,
          updatedAt: now
        }))
      ).onConflictDoNothing();
      rows = await db.select().from(lineageAuthors).orderBy((0, import_drizzle_orm.asc)(lineageAuthors.sortOrder), (0, import_drizzle_orm.asc)(lineageAuthors.createdAt)).limit(FIELD_LIMITS.lineageMaxAuthors);
    }
    return rows.map(mapLineageAuthorRow);
  });
}
async function createLineageAuthor(input, actorUid) {
  const clean = sanitizeLineageAuthorInput(input);
  const id = `lineage-${import_node_crypto.default.randomUUID()}`;
  const now = (/* @__PURE__ */ new Date()).toISOString();
  return runDbQuery("createLineageAuthor", async () => {
    const maxRows = await db.select({ maxOrder: import_drizzle_orm.sql`coalesce(max(${lineageAuthors.sortOrder}), -1)::int` }).from(lineageAuthors);
    const sortOrder = Number(maxRows[0]?.maxOrder ?? -1) + 1;
    const rows = await db.insert(lineageAuthors).values({
      id,
      sortOrder,
      ...clean,
      createdBy: actorUid,
      updatedBy: actorUid,
      createdAt: now,
      updatedAt: now
    }).returning();
    return mapLineageAuthorRow(rows[0]);
  });
}
async function updateLineageAuthor(authorId, input, actorUid) {
  const clean = sanitizeLineageAuthorInput(input);
  const now = (/* @__PURE__ */ new Date()).toISOString();
  const rows = await runDbQuery(
    "updateLineageAuthor",
    () => db.update(lineageAuthors).set({
      ...clean,
      updatedBy: actorUid,
      updatedAt: now
    }).where((0, import_drizzle_orm.eq)(lineageAuthors.id, authorId)).returning()
  );
  return rows[0] ? mapLineageAuthorRow(rows[0]) : null;
}
async function deleteLineageAuthor(authorId) {
  const rows = await runDbQuery(
    "deleteLineageAuthor",
    () => db.delete(lineageAuthors).where((0, import_drizzle_orm.eq)(lineageAuthors.id, authorId)).returning({ id: lineageAuthors.id })
  );
  return rows.length > 0;
}
async function reorderLineageAuthors(orderedIds, actorUid) {
  const now = (/* @__PURE__ */ new Date()).toISOString();
  return runDbQuery("reorderLineageAuthors", async () => {
    await db.transaction(async (tx) => {
      const existing = await tx.select({ id: lineageAuthors.id }).from(lineageAuthors).orderBy((0, import_drizzle_orm.asc)(lineageAuthors.sortOrder), (0, import_drizzle_orm.asc)(lineageAuthors.createdAt));
      const existingSet = new Set(existing.map((r) => r.id));
      const seen = /* @__PURE__ */ new Set();
      const finalOrder = [];
      for (const id of orderedIds) {
        if (existingSet.has(id) && !seen.has(id)) {
          seen.add(id);
          finalOrder.push(id);
        }
      }
      for (const row of existing) {
        if (!seen.has(row.id)) {
          finalOrder.push(row.id);
        }
      }
      for (let i = 0; i < finalOrder.length; i += 1) {
        await tx.update(lineageAuthors).set({ sortOrder: i, updatedBy: actorUid, updatedAt: now }).where((0, import_drizzle_orm.eq)(lineageAuthors.id, finalOrder[i]));
      }
    });
    const rows = await db.select().from(lineageAuthors).orderBy((0, import_drizzle_orm.asc)(lineageAuthors.sortOrder), (0, import_drizzle_orm.asc)(lineageAuthors.createdAt)).limit(FIELD_LIMITS.lineageMaxAuthors);
    return rows.map(mapLineageAuthorRow);
  });
}
async function replaceLineageAuthors(items, actorUid) {
  const now = (/* @__PURE__ */ new Date()).toISOString();
  const sanitized = items.slice(0, FIELD_LIMITS.lineageMaxAuthors).map(sanitizeLineageAuthorInput);
  return runDbQuery("replaceLineageAuthors", async () => {
    await db.transaction(async (tx) => {
      await tx.delete(lineageAuthors);
      if (sanitized.length > 0) {
        await tx.insert(lineageAuthors).values(
          sanitized.map((item, idx) => ({
            id: `lineage-${import_node_crypto.default.randomUUID()}`,
            sortOrder: idx,
            ...item,
            createdBy: actorUid,
            updatedBy: actorUid,
            createdAt: now,
            updatedAt: now
          }))
        );
      }
    });
    const rows = await db.select().from(lineageAuthors).orderBy((0, import_drizzle_orm.asc)(lineageAuthors.sortOrder), (0, import_drizzle_orm.asc)(lineageAuthors.createdAt)).limit(FIELD_LIMITS.lineageMaxAuthors);
    return rows.map(mapLineageAuthorRow);
  });
}
async function resetLineageAuthorsToSeed(actorUid) {
  const now = (/* @__PURE__ */ new Date()).toISOString();
  return runDbQuery("resetLineageAuthorsToSeed", async () => {
    await db.transaction(async (tx) => {
      await tx.delete(lineageAuthors);
      await tx.insert(lineageAuthors).values(
        LINEAGE_SEED_AUTHORS.map((item) => ({
          id: item.id,
          sortOrder: item.sortOrder,
          period: item.period,
          authorName: item.authorName,
          roleTitle: item.roleTitle,
          summary: item.summary,
          eraFocus: item.eraFocus,
          isMajorShift: item.isMajorShift,
          portraitUrl: item.portraitUrl,
          portraitFocal: item.portraitFocal,
          principalSources: item.principalSources,
          definition: item.definition,
          foundationalConcepts: item.foundationalConcepts,
          methodology: item.methodology,
          process: item.process,
          contributionAndLimitations: item.contributionAndLimitations,
          createdBy: actorUid,
          updatedBy: actorUid,
          createdAt: now,
          updatedAt: now
        }))
      );
    });
    const rows = await db.select().from(lineageAuthors).orderBy((0, import_drizzle_orm.asc)(lineageAuthors.sortOrder), (0, import_drizzle_orm.asc)(lineageAuthors.createdAt)).limit(FIELD_LIMITS.lineageMaxAuthors);
    return rows.map(mapLineageAuthorRow);
  });
}
function toEpochMs(value) {
  if (!value) return Date.now();
  const parsed = Date.parse(value);
  return Number.isFinite(parsed) ? parsed : Date.now();
}
function safeParseJsonObject(raw) {
  try {
    return JSON.parse(raw);
  } catch {
    return {};
  }
}
function mapStudioDeckRow(row) {
  const deckData = sanitizeCarouselDeck(safeParseJsonObject(row.deckData));
  return {
    id: row.id,
    title: row.title.trim() || deckData.deckTitle || "Untitled Deck",
    preset: deckData.preset,
    aspect: deckData.aspect,
    theme: deckData.theme,
    slideCount: deckData.slides.length,
    deckData,
    createdBy: row.createdBy,
    createdByName: row.createdByName || "Editor",
    updatedBy: row.updatedBy,
    createdAtMs: toEpochMs(row.createdAt),
    updatedAtMs: toEpochMs(row.updatedAt)
  };
}
function mapStudioTemplateRow(row) {
  const parsed = safeParseJsonObject(row.slideData);
  const deck = sanitizeCarouselDeck({
    slides: [parsed],
    preset: row.preset,
    theme: row.theme
  });
  const slideData = deck.slides[0];
  return {
    id: row.id,
    name: row.name.trim() || "Saved Template",
    category: slideData.template,
    description: row.description ?? "",
    preset: deck.preset,
    theme: deck.theme,
    slideData,
    createdBy: row.createdBy,
    createdByName: row.createdByName || "Editor",
    updatedBy: row.updatedBy,
    createdAtMs: toEpochMs(row.createdAt),
    updatedAtMs: toEpochMs(row.updatedAt)
  };
}
async function listStudioDecks() {
  const rows = await runDbQuery(
    "listStudioDecks",
    () => db.select().from(studioDecks).orderBy((0, import_drizzle_orm.desc)(studioDecks.updatedAt)).limit(50)
  );
  return rows.map(mapStudioDeckRow);
}
async function createStudioDeck(deckInput, titleInput, actorUid, actorName) {
  const sanitized = sanitizeCarouselDeck(deckInput);
  const title = stripControlChars(titleInput ?? sanitized.deckTitle ?? "Untitled Deck").trim().slice(0, 120) || "Untitled Deck";
  const normalizedDeck = {
    ...sanitized,
    deckTitle: title
  };
  const serialized = JSON.stringify(normalizedDeck);
  if (Buffer.byteLength(serialized, "utf8") > 15e5) {
    throw new Error("STUDIO_PAYLOAD_TOO_LARGE");
  }
  const now = (/* @__PURE__ */ new Date()).toISOString();
  const id = `deck-${import_node_crypto.default.randomUUID()}`;
  const cleanActorName = stripControlChars(actorName || "Editor").trim().slice(0, 120) || "Editor";
  const rows = await runDbQuery(
    "createStudioDeck",
    () => db.insert(studioDecks).values({
      id,
      title,
      preset: normalizedDeck.preset,
      aspect: normalizedDeck.aspect,
      theme: normalizedDeck.theme,
      slideCount: normalizedDeck.slides.length,
      deckData: serialized,
      createdBy: actorUid,
      createdByName: cleanActorName,
      updatedBy: actorUid,
      createdAt: now,
      updatedAt: now
    }).returning()
  );
  return mapStudioDeckRow(rows[0]);
}
async function updateStudioDeck(deckId, deckInput, titleInput, actorUid) {
  const sanitized = sanitizeCarouselDeck(deckInput);
  const title = stripControlChars(titleInput ?? sanitized.deckTitle ?? "Untitled Deck").trim().slice(0, 120) || "Untitled Deck";
  const normalizedDeck = {
    ...sanitized,
    deckTitle: title
  };
  const serialized = JSON.stringify(normalizedDeck);
  if (Buffer.byteLength(serialized, "utf8") > 15e5) {
    throw new Error("STUDIO_PAYLOAD_TOO_LARGE");
  }
  const now = (/* @__PURE__ */ new Date()).toISOString();
  const rows = await runDbQuery(
    "updateStudioDeck",
    () => db.update(studioDecks).set({
      title,
      preset: normalizedDeck.preset,
      aspect: normalizedDeck.aspect,
      theme: normalizedDeck.theme,
      slideCount: normalizedDeck.slides.length,
      deckData: serialized,
      updatedBy: actorUid,
      updatedAt: now
    }).where((0, import_drizzle_orm.eq)(studioDecks.id, deckId)).returning()
  );
  return rows[0] ? mapStudioDeckRow(rows[0]) : null;
}
async function deleteStudioDeck(deckId) {
  const rows = await runDbQuery(
    "deleteStudioDeck",
    () => db.delete(studioDecks).where((0, import_drizzle_orm.eq)(studioDecks.id, deckId)).returning({ id: studioDecks.id })
  );
  return rows.length > 0;
}
async function listStudioTemplates() {
  const rows = await runDbQuery(
    "listStudioTemplates",
    () => db.select().from(studioTemplates).orderBy((0, import_drizzle_orm.desc)(studioTemplates.updatedAt)).limit(50)
  );
  return rows.map(mapStudioTemplateRow);
}
async function createStudioTemplate(input, actorUid, actorName) {
  const cleanName = stripControlChars(input.name || "").trim().slice(0, 80);
  if (!cleanName) {
    throw new Error("STUDIO_TEMPLATE_NAME_REQUIRED");
  }
  const description = stripControlChars(input.description ?? "").trim().slice(0, 240);
  const sanitizedDeck = sanitizeCarouselDeck({
    slides: [input.slide],
    preset: input.preset,
    theme: input.theme
  });
  const slideData = sanitizedDeck.slides[0];
  const serialized = JSON.stringify(slideData);
  if (Buffer.byteLength(serialized, "utf8") > 15e5) {
    throw new Error("STUDIO_PAYLOAD_TOO_LARGE");
  }
  const now = (/* @__PURE__ */ new Date()).toISOString();
  const id = `tpl-${import_node_crypto.default.randomUUID()}`;
  const cleanActorName = stripControlChars(actorName || "Editor").trim().slice(0, 120) || "Editor";
  const rows = await runDbQuery(
    "createStudioTemplate",
    () => db.insert(studioTemplates).values({
      id,
      name: cleanName,
      category: slideData.template,
      description,
      preset: sanitizedDeck.preset,
      theme: sanitizedDeck.theme,
      slideData: serialized,
      createdBy: actorUid,
      createdByName: cleanActorName,
      updatedBy: actorUid,
      createdAt: now,
      updatedAt: now
    }).returning()
  );
  return mapStudioTemplateRow(rows[0]);
}
async function deleteStudioTemplate(templateId) {
  const rows = await runDbQuery(
    "deleteStudioTemplate",
    () => db.delete(studioTemplates).where((0, import_drizzle_orm.eq)(studioTemplates.id, templateId)).returning({ id: studioTemplates.id })
  );
  return rows.length > 0;
}
async function listEditorSummaries() {
  const rows = await runDbQuery(
    "listEditorSummaries",
    () => db.select({
      uid: admins.uid,
      displayName: admins.displayName,
      email: admins.email
    }).from(admins).orderBy((0, import_drizzle_orm.asc)(admins.displayName)).limit(100)
  );
  return rows.map((row) => ({
    uid: row.uid,
    displayName: row.displayName?.trim() || (row.email ? row.email.split("@")[0] : "") || "Editor"
  }));
}
function mapVideoTranscriptRow(row) {
  let segments = [];
  try {
    const parsed = JSON.parse(row.segmentsJson);
    if (Array.isArray(parsed)) {
      segments = parsed.filter(
        (seg) => Boolean(seg && typeof seg === "object" && typeof seg.text === "string")
      );
    }
  } catch {
    segments = [];
  }
  const source = row.source === "generated" || row.source === "audio" ? row.source : "captions";
  return {
    videoKey: row.videoKey,
    videoUrl: row.videoUrl,
    title: row.title,
    source,
    language: row.language || "en",
    segments,
    fullText: row.fullText,
    createdBy: row.createdBy,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt
  };
}
async function getVideoTranscriptByKey(videoKey) {
  try {
    const rows = await runDbQuery(
      "getVideoTranscriptByKey",
      () => db.select().from(videoTranscripts).where((0, import_drizzle_orm.eq)(videoTranscripts.videoKey, videoKey)).limit(1)
    );
    return rows[0] ? mapVideoTranscriptRow(rows[0]) : null;
  } catch (err) {
    if (extractPgErrorCode(err) === "42P01") return null;
    throw err;
  }
}
async function upsertVideoTranscript(input) {
  const now = (/* @__PURE__ */ new Date()).toISOString();
  const safeSegments = JSON.stringify(input.segments.slice(0, 1500));
  const cleanTitle = stripControlChars(input.title || "").trim().slice(0, 200);
  const cleanLang = stripControlChars(input.language || "en").trim().slice(0, 24) || "en";
  const fallbackRecord = {
    videoKey: input.videoKey,
    videoUrl: input.videoUrl,
    title: cleanTitle,
    source: input.source,
    language: cleanLang,
    segments: input.segments,
    fullText: input.fullText,
    createdBy: input.createdBy,
    createdAt: now,
    updatedAt: now
  };
  try {
    const rows = await runDbQuery(
      "upsertVideoTranscript",
      () => db.insert(videoTranscripts).values({
        videoKey: input.videoKey,
        videoUrl: input.videoUrl,
        title: cleanTitle,
        source: input.source,
        language: cleanLang,
        segmentsJson: safeSegments,
        fullText: input.fullText,
        createdBy: input.createdBy,
        createdAt: now,
        updatedAt: now
      }).onConflictDoUpdate({
        target: videoTranscripts.videoKey,
        set: {
          videoUrl: input.videoUrl,
          title: cleanTitle,
          source: input.source,
          language: cleanLang,
          segmentsJson: safeSegments,
          fullText: input.fullText,
          createdBy: input.createdBy,
          updatedAt: now
        }
      }).returning()
    );
    return rows[0] ? mapVideoTranscriptRow(rows[0]) : fallbackRecord;
  } catch (err) {
    if (extractPgErrorCode(err) === "42P01") return fallbackRecord;
    throw err;
  }
}

// src/server/videoTranscript.ts
var import_genai = require("@google/genai");
function resolveGeminiApiKey() {
  const candidates = [
    process.env.GEMINI_API_KEY,
    process.env.GOOGLE_API_KEY,
    process.env.GOOGLE_GENERATIVE_AI_API_KEY,
    process.env.GOOGLE_GENAI_API_KEY,
    process.env.GEMINI_KEY
  ];
  for (const raw of candidates) {
    if (typeof raw !== "string") continue;
    const cleaned = raw.trim().replace(/^['"]|['"]$/g, "").trim();
    if (!cleaned || /^MY_GEMINI_API_KEY$/i.test(cleaned) || /^CHANGE_ME/i.test(cleaned)) {
      continue;
    }
    return cleaned;
  }
  return "";
}
var cachedKey = "";
var cachedAi = null;
var cachedAudioAi = null;
function getGeminiClient() {
  const apiKey = resolveGeminiApiKey();
  if (!apiKey) return null;
  if (cachedAi && cachedKey === apiKey) return cachedAi;
  cachedKey = apiKey;
  cachedAi = new import_genai.GoogleGenAI({
    apiKey,
    httpOptions: { headers: { "User-Agent": "aistudio-build" } }
  });
  cachedAudioAi = new import_genai.GoogleGenAI({
    apiKey,
    apiVersion: "v1beta",
    httpOptions: { headers: { "User-Agent": "aistudio-build" } }
  });
  return cachedAi;
}
function getAudioGeminiClient() {
  if (!getGeminiClient()) return null;
  return cachedAudioAi;
}
function isTranscriptGenerationAvailable() {
  return Boolean(resolveGeminiApiKey());
}
function rethrowClassifiedGeminiError(error) {
  if (error instanceof Error) {
    if (error.message === "TRANSCRIPT_AI_UNAVAILABLE" || error.message === "INVALID_VIDEO_URL" || error.message === "NO_SPEECH_DETECTED" || error.message === "TRANSCRIPT_EMPTY_RESPONSE" || error.message === "TRANSCRIPT_PARSE_FAILED") {
      throw error;
    }
    const text2 = `${error.name} ${error.message}`.toUpperCase();
    if (text2.includes("API_KEY_INVALID") || text2.includes("PERMISSION_DENIED") || text2.includes("API KEY NOT VALID")) {
      throw new Error("TRANSCRIPT_API_KEY_INVALID");
    }
    if (text2.includes("RESOURCE_EXHAUSTED") || text2.includes("429") || text2.includes("QUOTA")) {
      throw new Error("TRANSCRIPT_QUOTA_EXCEEDED");
    }
  }
  throw error;
}
function decodeHtmlEntities(input) {
  return input.replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").replace(/&#x([0-9a-f]+);/gi, (_m, hex) => {
    const code = Number.parseInt(hex, 16);
    return Number.isFinite(code) ? String.fromCodePoint(code) : "";
  }).replace(/&#(\d+);/g, (_m, dec) => {
    const code = Number.parseInt(dec, 10);
    return Number.isFinite(code) ? String.fromCodePoint(code) : "";
  });
}
function cleanSegmentText(raw) {
  return stripControlChars(decodeHtmlEntities(raw)).replace(/\s+/g, " ").trim();
}
function normalizeTranscriptSegments(rawSegments) {
  const result = [];
  for (const item of rawSegments) {
    const text2 = cleanSegmentText(item.text || "");
    if (!text2) continue;
    const rawTime = (item.time ?? "").trim();
    const parsedSeconds = typeof item.startSeconds === "number" && Number.isFinite(item.startSeconds) && item.startSeconds >= 0 ? Math.floor(item.startSeconds) : parseTimestampToSeconds(rawTime);
    const time = rawTime && parsedSeconds !== null ? formatSecondsToTimestamp(parsedSeconds) : parsedSeconds !== null ? formatSecondsToTimestamp(parsedSeconds) : rawTime || "00:00";
    const speaker = item.speaker ? stripControlChars(item.speaker).trim().slice(0, 60) : void 0;
    result.push({
      time,
      startSeconds: parsedSeconds,
      ...speaker ? { speaker } : {},
      text: text2
    });
    if (result.length >= 1500) break;
  }
  return result;
}
function buildFullTranscriptText(segments) {
  return segments.map((seg) => seg.speaker ? `${seg.speaker}: ${seg.text}` : seg.text).join("\n").trim();
}
async function fetchYouTubeVideoTitle(youtubeId) {
  try {
    const oembedUrl = `https://www.youtube.com/oembed?url=${encodeURIComponent(`https://www.youtube.com/watch?v=${youtubeId}`)}&format=json`;
    const res = await fetch(oembedUrl, { signal: AbortSignal.timeout(5e3) });
    if (!res.ok) return "";
    const data = await res.json();
    return typeof data.title === "string" ? stripControlChars(data.title).trim().slice(0, 160) : "";
  } catch {
    return "";
  }
}
function pickPreferredCaptionTrack(tracks) {
  if (!Array.isArray(tracks) || tracks.length === 0) return null;
  const englishManual = tracks.find(
    (t) => t.baseUrl && /^en(-|$)/i.test(t.languageCode ?? "") && t.kind !== "asr"
  );
  if (englishManual) return englishManual;
  const englishAny = tracks.find((t) => t.baseUrl && /^en(-|$)/i.test(t.languageCode ?? ""));
  if (englishAny) return englishAny;
  return tracks.find((t) => Boolean(t.baseUrl)) ?? null;
}
function parseJson3Captions(rawJson) {
  try {
    const parsed = JSON.parse(rawJson);
    const rawList = [];
    for (const ev of parsed.events ?? []) {
      const text2 = (ev.segs ?? []).map((s) => s.utf8 ?? "").join("");
      const cleaned = cleanSegmentText(text2);
      if (!cleaned) continue;
      const startSeconds = typeof ev.tStartMs === "number" && Number.isFinite(ev.tStartMs) ? Math.max(0, Math.floor(ev.tStartMs / 1e3)) : null;
      rawList.push({
        time: startSeconds !== null ? formatSecondsToTimestamp(startSeconds) : "00:00",
        startSeconds,
        text: cleaned
      });
    }
    return normalizeTranscriptSegments(rawList);
  } catch {
    return [];
  }
}
function parseXmlCaptions(xml) {
  const segments = [];
  const regex = /<text\b[^>]*start="([\d.]+)"[^>]*>([\s\S]*?)<\/text>/gi;
  let match;
  while ((match = regex.exec(xml)) !== null) {
    const startSec = Number.parseFloat(match[1]);
    const text2 = cleanSegmentText(match[2].replace(/<[^>]+>/g, " "));
    if (!text2) continue;
    const startSeconds = Number.isFinite(startSec) ? Math.max(0, Math.floor(startSec)) : null;
    segments.push({
      time: startSeconds !== null ? formatSecondsToTimestamp(startSeconds) : "00:00",
      startSeconds,
      text: text2
    });
  }
  return normalizeTranscriptSegments(segments);
}
function parseVttOrSrtCaptions(raw) {
  const lines = raw.replace(/\r\n?/g, "\n").split("\n");
  const results = [];
  let currentTime = null;
  let currentSeconds = null;
  let buffer = [];
  const flush = () => {
    if (buffer.length > 0) {
      const text2 = cleanSegmentText(buffer.join(" ").replace(/<[^>]+>/g, " "));
      if (text2) {
        results.push({
          time: currentTime ?? "00:00",
          startSeconds: currentSeconds,
          text: text2
        });
      }
      buffer = [];
    }
  };
  for (const line of lines) {
    const trimmed = line.trim();
    const tsMatch = trimmed.match(/^(?:(\d{1,2}):)?(\d{1,2}):(\d{2})(?:[.,]\d{1,3})?\s*-->/);
    if (tsMatch) {
      flush();
      const hrs = tsMatch[1] ? Number.parseInt(tsMatch[1], 10) : 0;
      const mins = Number.parseInt(tsMatch[2], 10);
      const secs = Number.parseInt(tsMatch[3], 10);
      currentSeconds = hrs * 3600 + mins * 60 + secs;
      currentTime = formatSecondsToTimestamp(currentSeconds);
      continue;
    }
    if (!trimmed) {
      flush();
      continue;
    }
    if (trimmed === "WEBVTT" || /^\d+$/.test(trimmed) || trimmed.startsWith("NOTE") || trimmed.startsWith("Kind:") || trimmed.startsWith("Language:")) {
      continue;
    }
    buffer.push(trimmed);
  }
  flush();
  return normalizeTranscriptSegments(results);
}
function extractCaptionTracksFromHtml(html) {
  const marker = '"captionTracks":';
  const markerIdx = html.indexOf(marker);
  if (markerIdx < 0) return [];
  const startBracket = html.indexOf("[", markerIdx + marker.length);
  if (startBracket < 0) return [];
  let depth = 0;
  let inString = false;
  let escaped = false;
  for (let i = startBracket; i < html.length && i < startBracket + 2e5; i += 1) {
    const ch = html[i];
    if (escaped) {
      escaped = false;
      continue;
    }
    if (ch === "\\" && inString) {
      escaped = true;
      continue;
    }
    if (ch === '"') {
      inString = !inString;
      continue;
    }
    if (inString) continue;
    if (ch === "[") depth += 1;
    else if (ch === "]") {
      depth -= 1;
      if (depth === 0) {
        try {
          const parsed = JSON.parse(html.slice(startBracket, i + 1));
          return Array.isArray(parsed) ? parsed : [];
        } catch {
          return [];
        }
      }
    }
  }
  return [];
}
async function tryFetchExistingCaptions(videoUrl) {
  const safeUrl = getSafeHref(videoUrl);
  if (!safeUrl) return null;
  const youtubeId = extractYouTubeId(safeUrl);
  if (!youtubeId) {
    if (/\.(vtt|srt)(\?|$)/i.test(safeUrl)) {
      try {
        const res = await fetch(safeUrl, { signal: AbortSignal.timeout(7e3) });
        if (res.ok) {
          const text2 = await res.text();
          const segments = parseVttOrSrtCaptions(text2);
          if (segments.length > 0) {
            return { title: "", language: "en", segments };
          }
        }
      } catch {
        return null;
      }
    }
    return null;
  }
  const titlePromise = fetchYouTubeVideoTitle(youtubeId);
  let tracks = [];
  try {
    const watchRes = await fetch(`https://www.youtube.com/watch?v=${youtubeId}&hl=en`, {
      headers: {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
        "Accept-Language": "en-US,en;q=0.9"
      },
      signal: AbortSignal.timeout(8e3)
    });
    if (watchRes.ok) {
      const html = await watchRes.text();
      tracks = extractCaptionTracksFromHtml(html);
    }
  } catch {
  }
  const chosen = pickPreferredCaptionTrack(tracks);
  if (chosen?.baseUrl) {
    try {
      const sep = chosen.baseUrl.includes("?") ? "&" : "?";
      const capRes = await fetch(`${chosen.baseUrl}${sep}fmt=json3`, {
        signal: AbortSignal.timeout(7e3)
      });
      if (capRes.ok) {
        const body = await capRes.text();
        const segments = body.trim().startsWith("{") ? parseJson3Captions(body) : parseXmlCaptions(body);
        if (segments.length > 0) {
          return {
            title: await titlePromise,
            language: chosen.languageCode || "en",
            segments
          };
        }
      }
    } catch {
    }
  }
  for (const lang of ["en", "en-US"]) {
    try {
      const timedRes = await fetch(
        `https://www.youtube.com/api/timedtext?v=${youtubeId}&lang=${lang}&fmt=json3`,
        { signal: AbortSignal.timeout(5e3) }
      );
      if (timedRes.ok) {
        const body = await timedRes.text();
        if (body.trim()) {
          const segments = body.trim().startsWith("{") ? parseJson3Captions(body) : parseXmlCaptions(body);
          if (segments.length > 0) {
            return {
              title: await titlePromise,
              language: lang,
              segments
            };
          }
        }
      }
    } catch {
    }
  }
  return null;
}
async function generateTranscriptForVideoUrl(videoUrl) {
  const ai = getGeminiClient();
  if (!ai) {
    throw new Error("TRANSCRIPT_AI_UNAVAILABLE");
  }
  const safeUrl = getSafeHref(videoUrl);
  if (!safeUrl) {
    throw new Error("INVALID_VIDEO_URL");
  }
  const youtubeId = extractYouTubeId(safeUrl);
  const canonicalVideoUrl = youtubeId ? `https://www.youtube.com/watch?v=${youtubeId}` : safeUrl;
  const knownTitle = youtubeId ? await fetchYouTubeVideoTitle(youtubeId) : "";
  try {
    const interaction = await ai.interactions.create({
      model: "gemini-helium",
      input: [
        { type: "video", uri: canonicalVideoUrl },
        {
          type: "text",
          text: "Provide a verbatim, word-for-word transcript of all spoken dialogue in this video so the user can copy-paste exactly what was said. Break it into natural sentence or utterance segments with accurate [mm:ss] timestamps. Do not summarize, paraphrase, or skip spoken words. Include speaker name/label only when multiple speakers talk."
        }
      ],
      system_instruction: "You are an exact verbatim speech transcriber. Output clean JSON matching the requested schema with exact spoken words and accurate timestamps.",
      response_format: {
        type: "text",
        mime_type: "application/json",
        schema: {
          type: "object",
          properties: {
            language: { type: "string" },
            segments: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  time: { type: "string", description: "Timestamp like 00:15 or 1:04:22" },
                  speaker: { type: "string", description: "Optional speaker label if distinct speakers" },
                  text: { type: "string", description: "Exact verbatim spoken text" }
                },
                required: ["time", "text"]
              }
            }
          },
          required: ["segments"]
        }
      },
      store: false
    });
    const rawText = (interaction.output_text ?? "").trim();
    if (!rawText) {
      throw new Error("TRANSCRIPT_EMPTY_RESPONSE");
    }
    let parsed;
    try {
      parsed = JSON.parse(rawText);
    } catch {
      throw new Error("TRANSCRIPT_PARSE_FAILED");
    }
    const normalized = normalizeTranscriptSegments(
      (parsed.segments ?? []).map((seg) => ({
        time: seg.time,
        speaker: seg.speaker,
        text: seg.text ?? ""
      }))
    );
    if (normalized.length === 0) {
      throw new Error("NO_SPEECH_DETECTED");
    }
    return {
      title: knownTitle,
      language: (parsed.language || "en").trim().slice(0, 24) || "en",
      segments: normalized
    };
  } catch (error) {
    rethrowClassifiedGeminiError(error);
  }
}
async function transcribeUploadedAudioBase64(base64Data, mimeType) {
  const audioAi = getAudioGeminiClient();
  if (!audioAi) {
    throw new Error("TRANSCRIPT_AI_UNAVAILABLE");
  }
  try {
    const interaction = await audioAi.interactions.create({
      model: "gemini-3.5-transcribe",
      input: [
        {
          type: "audio",
          data: base64Data,
          mime_type: mimeType
        },
        {
          type: "text",
          text: 'Transcribe the exact spoken words verbatim. If natural breaks exist, format each line cleanly as "[mm:ss] exact spoken text".'
        }
      ],
      store: false
    });
    const rawText = (interaction.output_text ?? "").trim();
    if (!rawText) {
      throw new Error("NO_SPEECH_DETECTED");
    }
    const lines = rawText.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
    const parsedLines = lines.map((line) => {
      const match = line.match(/^\[?(\d{1,2}:\d{2}(?::\d{2})?)\]?\s*[-–—:]?\s*(.+)$/);
      if (match) {
        return { time: match[1], text: match[2] };
      }
      return { time: "00:00", text: line };
    });
    const segments = normalizeTranscriptSegments(parsedLines);
    if (segments.length === 0) {
      throw new Error("NO_SPEECH_DETECTED");
    }
    return {
      language: "en",
      segments
    };
  } catch (error) {
    rethrowClassifiedGeminiError(error);
  }
}

// src/lib/featuredSubmissionsStore.ts
var WRITING_SUBMISSION_STATUSES = [
  "pending",
  "reviewing",
  "accepted",
  "declined"
];
var WRITING_SUBMISSION_LIMITS = {
  authorNameMin: 1,
  authorNameMax: 120,
  emailMin: 3,
  emailMax: 320,
  titleMin: 1,
  titleMax: 160,
  bodyMax: 1e5,
  documentUrlMax: 1e3,
  authorBioMax: 280,
  socialHandleMax: 100,
  editorNotesMax: 2e3
};
var EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
function isValidHttpsUrl(raw) {
  if (!/^https:\/\/[^\s]+$/i.test(raw)) return false;
  try {
    const parsed = new URL(raw);
    return parsed.protocol === "https:" && Boolean(parsed.hostname) && !parsed.username && !parsed.password;
  } catch {
    return false;
  }
}
function asCleanString(value) {
  if (typeof value !== "string") return "";
  return value.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "");
}
function normalizeDocumentUrl(raw) {
  const cleaned = asCleanString(raw).trim().slice(0, WRITING_SUBMISSION_LIMITS.documentUrlMax);
  if (!cleaned) return "";
  if (!/^[a-z][a-z0-9+.-]*:/i.test(cleaned) && !/\s/.test(cleaned) && /^[^\s/]+\.[^\s/]{2,}(\/.*)?$/i.test(cleaned)) {
    return `https://${cleaned}`.slice(0, WRITING_SUBMISSION_LIMITS.documentUrlMax);
  }
  return cleaned;
}
function sanitizeWritingSubmission(raw) {
  return {
    authorName: asCleanString(raw.authorName).trim().slice(0, WRITING_SUBMISSION_LIMITS.authorNameMax),
    email: asCleanString(raw.email).trim().slice(0, WRITING_SUBMISSION_LIMITS.emailMax),
    category: raw.category === "poetic" ? "poetic" : "academic",
    title: asCleanString(raw.title).trim().slice(0, WRITING_SUBMISSION_LIMITS.titleMax),
    body: asCleanString(raw.body).trim().slice(0, WRITING_SUBMISSION_LIMITS.bodyMax),
    documentUrl: normalizeDocumentUrl(raw.documentUrl ?? ""),
    authorBio: asCleanString(raw.authorBio).trim().slice(0, WRITING_SUBMISSION_LIMITS.authorBioMax),
    socialHandle: asCleanString(raw.socialHandle).trim().slice(0, WRITING_SUBMISSION_LIMITS.socialHandleMax)
  };
}
function validateWritingSubmission(raw) {
  const authorName = asCleanString(raw.authorName).trim();
  const email = asCleanString(raw.email).trim();
  const title = asCleanString(raw.title).trim();
  const body = asCleanString(raw.body).trim();
  const documentUrl = asCleanString(raw.documentUrl).trim();
  const authorBio = asCleanString(raw.authorBio).trim();
  const socialHandle = asCleanString(raw.socialHandle).trim();
  const errors = {};
  if (authorName.length < WRITING_SUBMISSION_LIMITS.authorNameMin) {
    errors.authorName = "Enter your name or moniker.";
  } else if (authorName.length > WRITING_SUBMISSION_LIMITS.authorNameMax) {
    errors.authorName = `Maximum ${WRITING_SUBMISSION_LIMITS.authorNameMax} characters.`;
  }
  if (!email) {
    errors.email = "Enter an email address so we can contact you.";
  } else if (email.length < WRITING_SUBMISSION_LIMITS.emailMin || email.length > WRITING_SUBMISSION_LIMITS.emailMax || !EMAIL_PATTERN.test(email)) {
    errors.email = "Enter a valid email address.";
  }
  if (raw.category !== "academic" && raw.category !== "poetic") {
    errors.category = "Choose either Academic or Poetic.";
  }
  if (title.length < WRITING_SUBMISSION_LIMITS.titleMin) {
    errors.title = "Enter a title for your piece.";
  } else if (title.length > WRITING_SUBMISSION_LIMITS.titleMax) {
    errors.title = `Maximum ${WRITING_SUBMISSION_LIMITS.titleMax} characters.`;
  }
  if (body.length > WRITING_SUBMISSION_LIMITS.bodyMax) {
    errors.content = `Writing body cannot exceed ${WRITING_SUBMISSION_LIMITS.bodyMax.toLocaleString()} characters.`;
  }
  if (documentUrl.length > WRITING_SUBMISSION_LIMITS.documentUrlMax) {
    errors.documentUrl = `Maximum ${WRITING_SUBMISSION_LIMITS.documentUrlMax} characters.`;
  } else if (documentUrl && !isValidHttpsUrl(documentUrl)) {
    errors.documentUrl = "Use a valid https:// document link.";
  }
  if (!body && !documentUrl) {
    errors.content = "Paste your writing below or provide an external https:// document link.";
  }
  if (authorBio.length > WRITING_SUBMISSION_LIMITS.authorBioMax) {
    errors.authorBio = `Maximum ${WRITING_SUBMISSION_LIMITS.authorBioMax} characters.`;
  }
  if (socialHandle.length > WRITING_SUBMISSION_LIMITS.socialHandleMax) {
    errors.socialHandle = `Maximum ${WRITING_SUBMISSION_LIMITS.socialHandleMax} characters.`;
  }
  return errors;
}

// src/lib/firebase-admin.ts
var import_node_crypto2 = __toESM(require("node:crypto"), 1);
var GOOGLE_CERTS_URL = "https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com";
var cachedCerts = null;
async function fetchGooglePublicCerts() {
  const now = Date.now();
  if (cachedCerts && cachedCerts.expiresAt > now) {
    return cachedCerts.certs;
  }
  const res = await fetch(GOOGLE_CERTS_URL, {
    signal: AbortSignal.timeout(8e3)
  });
  if (!res.ok) {
    throw new Error(`Failed to fetch Firebase public certificates (${res.status})`);
  }
  const certs = await res.json();
  const cacheControl = res.headers.get("cache-control") ?? "";
  const maxAgeMatch = /max-age=(\d+)/i.exec(cacheControl);
  const maxAgeSec = maxAgeMatch ? Math.min(Number(maxAgeMatch[1]), 86400) : 3600;
  cachedCerts = {
    certs,
    expiresAt: now + Math.max(60, maxAgeSec) * 1e3
  };
  return certs;
}
function base64UrlDecode(segment) {
  const normalized = segment.replace(/-/g, "+").replace(/_/g, "/");
  const padded = normalized + "=".repeat((4 - normalized.length % 4) % 4);
  return Buffer.from(padded, "base64");
}
function makeAuthError(code, message) {
  const err = new Error(message);
  err.code = code;
  return err;
}
async function verifyFirebaseIdTokenWithCrypto(token) {
  const projectId = getFirebaseProjectId();
  if (!projectId) {
    throw makeAuthError("auth/invalid-project", "Firebase project ID is not configured.");
  }
  const parts = token.split(".");
  if (parts.length !== 3) {
    throw makeAuthError("auth/argument-error", "Malformed Firebase ID token.");
  }
  const [headerB64, payloadB64, signatureB64] = parts;
  let header;
  let payload;
  try {
    header = JSON.parse(base64UrlDecode(headerB64).toString("utf8"));
    payload = JSON.parse(base64UrlDecode(payloadB64).toString("utf8"));
  } catch {
    throw makeAuthError("auth/argument-error", "Invalid JWT encoding.");
  }
  if (header.alg !== "RS256" || typeof header.kid !== "string" || !header.kid) {
    throw makeAuthError("auth/argument-error", "Unsupported JWT header.");
  }
  const nowSec = Math.floor(Date.now() / 1e3);
  const exp = typeof payload.exp === "number" ? payload.exp : 0;
  const iat = typeof payload.iat === "number" ? payload.iat : 0;
  const authTime = typeof payload.auth_time === "number" ? payload.auth_time : 0;
  const aud = typeof payload.aud === "string" ? payload.aud : "";
  const iss = typeof payload.iss === "string" ? payload.iss : "";
  const sub = typeof payload.sub === "string" ? payload.sub : "";
  if (exp <= nowSec) {
    throw makeAuthError("auth/id-token-expired", "Firebase ID token has expired.");
  }
  if (iat > nowSec + 300) {
    throw makeAuthError("auth/argument-error", "Firebase ID token issued in the future.");
  }
  if (authTime > nowSec + 300) {
    throw makeAuthError("auth/argument-error", "Firebase ID token auth_time is in the future.");
  }
  if (aud !== projectId) {
    throw makeAuthError("auth/argument-error", "Firebase ID token audience mismatch.");
  }
  if (iss !== `https://securetoken.google.com/${projectId}`) {
    throw makeAuthError("auth/argument-error", "Firebase ID token issuer mismatch.");
  }
  if (!sub || sub.length > 128) {
    throw makeAuthError("auth/argument-error", "Firebase ID token subject is invalid.");
  }
  const certs = await fetchGooglePublicCerts();
  const certPem = certs[header.kid];
  if (!certPem) {
    throw makeAuthError("auth/argument-error", "Unknown Firebase signing key ID.");
  }
  const signingInput = `${headerB64}.${payloadB64}`;
  const signature = base64UrlDecode(signatureB64);
  const verified = import_node_crypto2.default.verify(
    "RSA-SHA256",
    Buffer.from(signingInput, "utf8"),
    certPem,
    signature
  );
  if (!verified) {
    throw makeAuthError("auth/argument-error", "Invalid Firebase ID token signature.");
  }
  return {
    ...payload,
    uid: sub,
    email: typeof payload.email === "string" ? payload.email : void 0,
    email_verified: payload.email_verified === true,
    name: typeof payload.name === "string" ? payload.name : void 0,
    picture: typeof payload.picture === "string" ? payload.picture : void 0
  };
}
var adminAuth = {
  verifyIdToken: verifyFirebaseIdTokenWithCrypto
};

// src/middleware/auth.ts
function extractBearerToken(req) {
  const header = req.headers.authorization;
  if (!header || !header.startsWith("Bearer ")) return null;
  const token = header.slice("Bearer ".length).trim();
  return token || null;
}
async function verifyRequestToken(req) {
  const token = extractBearerToken(req);
  if (!token) return { status: "missing" };
  try {
    const decoded = await adminAuth.verifyIdToken(token);
    const nameVal = typeof decoded.name === "string" ? decoded.name : "";
    const picVal = typeof decoded.picture === "string" ? decoded.picture : "";
    return {
      status: "ok",
      user: {
        uid: decoded.uid,
        email: typeof decoded.email === "string" ? decoded.email : null,
        emailVerified: decoded.email_verified === true,
        displayName: nameVal,
        photoURL: picVal
      }
    };
  } catch (error) {
    const code = error && typeof error === "object" && "code" in error ? String(error.code) : "";
    if (code === "auth/id-token-expired") {
      return { status: "expired" };
    }
    if (code === "auth/id-token-revoked") {
      return { status: "revoked" };
    }
    console.error("Auth verification failed:", code || (error instanceof Error ? error.message : "unknown"));
    return { status: "invalid" };
  }
}
function sendUnauthorized(res, status) {
  if (status === "missing") {
    res.status(401).json({ error: "Authentication required", code: "auth_required" });
    return;
  }
  if (status === "expired") {
    res.status(401).json({
      error: "Your session expired. Please sign in again.",
      code: "session_expired"
    });
    return;
  }
  if (status === "revoked") {
    res.status(401).json({
      error: "Your session was revoked. Please sign in again.",
      code: "session_revoked"
    });
    return;
  }
  res.status(401).json({
    error: "Invalid authentication token. Please sign in again.",
    code: "invalid_token"
  });
}
function isVerifiedOwner(authUser) {
  if (!authUser || !authUser.email || !authUser.emailVerified) return false;
  return authUser.email.toLowerCase() === getServerOwnerEmail().toLowerCase();
}
async function resolveUserRoles(authUser) {
  if (!authUser || !authUser.emailVerified) {
    return { isOwner: false, isAdmin: false };
  }
  const ownerFlag = isVerifiedOwner(authUser);
  if (ownerFlag) {
    return { isOwner: true, isAdmin: true };
  }
  const adminFlag = await checkIsAdminInDb(authUser.uid, authUser.email);
  return { isOwner: false, isAdmin: adminFlag };
}
async function requireAuth(req, res, next) {
  try {
    const result = await verifyRequestToken(req);
    if (result.status !== "ok") {
      sendUnauthorized(res, result.status);
      return;
    }
    req.authUser = result.user;
    next();
  } catch (error) {
    console.error("Auth verification error:", error);
    res.status(401).json({ error: "Authentication check failed", code: "auth_failed" });
  }
}
async function optionalAuth(req, _res, next) {
  try {
    const result = await verifyRequestToken(req);
    req.authUser = result.status === "ok" ? result.user : null;
  } catch {
    req.authUser = null;
  }
  next();
}
async function requireEditor(req, res, next) {
  try {
    const result = await verifyRequestToken(req);
    if (result.status !== "ok") {
      sendUnauthorized(res, result.status);
      return;
    }
    const { isOwner, isAdmin } = await resolveUserRoles(result.user);
    if (!isOwner && !isAdmin) {
      res.status(403).json({
        error: "Editor permissions required for this action.",
        code: "forbidden_editor"
      });
      return;
    }
    req.authUser = result.user;
    next();
  } catch (error) {
    console.error("Editor authorization error:", error);
    next(error);
  }
}
async function requireOwner(req, res, next) {
  try {
    const result = await verifyRequestToken(req);
    if (result.status !== "ok") {
      sendUnauthorized(res, result.status);
      return;
    }
    if (!isVerifiedOwner(result.user)) {
      res.status(403).json({
        error: "Owner permissions required for this action.",
        code: "forbidden_owner"
      });
      return;
    }
    req.authUser = result.user;
    next();
  } catch (error) {
    console.error("Owner authorization error:", error);
    next(error);
  }
}

// src/db/ensureSchema.ts
var schemaPromise = null;
var SCHEMA_STATEMENTS = [
  `CREATE TABLE IF NOT EXISTS "admin_invites" (
    "email_hash" text PRIMARY KEY NOT NULL,
    "email" text NOT NULL,
    "added_by" text NOT NULL,
    "created_at" timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT "admin_invites_email_unique" UNIQUE("email")
  )`,
  `CREATE TABLE IF NOT EXISTS "admins" (
    "uid" text PRIMARY KEY NOT NULL,
    "email" text NOT NULL,
    "display_name" text DEFAULT '' NOT NULL,
    "photo_url" text DEFAULT '' NOT NULL,
    "granted_by" text NOT NULL,
    "granted_at" timestamp with time zone DEFAULT now() NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS "custom_sections" (
    "id" text PRIMARY KEY NOT NULL,
    "slug" text NOT NULL,
    "title" text NOT NULL,
    "description" text DEFAULT '' NOT NULL,
    "sort_order" integer DEFAULT 0 NOT NULL,
    "hidden" boolean DEFAULT false NOT NULL,
    "created_by" text NOT NULL,
    "created_at" timestamp with time zone DEFAULT now() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT "custom_sections_slug_unique" UNIQUE("slug")
  )`,
  `CREATE TABLE IF NOT EXISTS "entries" (
    "id" text PRIMARY KEY NOT NULL,
    "name" text NOT NULL,
    "subtitle" text DEFAULT '' NOT NULL,
    "category" text DEFAULT 'Other' NOT NULL,
    "image_url" text DEFAULT '' NOT NULL,
    "core" text NOT NULL,
    "wing" text DEFAULT '' NOT NULL,
    "trifix" text NOT NULL,
    "trifix_wings" text DEFAULT '' NOT NULL,
    "instincts" text NOT NULL,
    "expanded_instincts" text DEFAULT '' NOT NULL,
    "typing_video_url" text DEFAULT '' NOT NULL,
    "video_timestamps" text DEFAULT '[]' NOT NULL,
    "core_evidence" text DEFAULT '' NOT NULL,
    "trifix_evidence" text DEFAULT '' NOT NULL,
    "subtype_notes" text DEFAULT '' NOT NULL,
    "source_credit" text DEFAULT '' NOT NULL,
    "notes" text DEFAULT '' NOT NULL,
    "visibility" text DEFAULT 'published' NOT NULL,
    "verification_status" text DEFAULT '' NOT NULL,
    "created_by" text NOT NULL,
    "updated_by" text NOT NULL,
    "created_at" timestamp with time zone DEFAULT now() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT now() NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS "entry_video_notes" (
    "id" text PRIMARY KEY NOT NULL,
    "entry_id" text NOT NULL,
    "video_key" text NOT NULL,
    "video_url" text NOT NULL,
    "title" text DEFAULT '' NOT NULL,
    "triad_summary" text DEFAULT '' NOT NULL,
    "notes" text DEFAULT '' NOT NULL,
    "timestamps" text DEFAULT '[]' NOT NULL,
    "created_by" text NOT NULL,
    "created_by_name" text DEFAULT 'Editor' NOT NULL,
    "updated_by" text NOT NULL,
    "created_at" timestamp with time zone DEFAULT now() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT now() NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS "lineage_authors" (
    "id" text PRIMARY KEY NOT NULL,
    "sort_order" integer DEFAULT 0 NOT NULL,
    "period" text NOT NULL,
    "author_name" text NOT NULL,
    "role_title" text NOT NULL,
    "summary" text DEFAULT '' NOT NULL,
    "era_focus" text DEFAULT 'Process & Cosmology' NOT NULL,
    "is_major_shift" boolean DEFAULT false NOT NULL,
    "portrait_url" text DEFAULT '' NOT NULL,
    "portrait_focal" text DEFAULT 'face' NOT NULL,
    "principal_sources" text DEFAULT '' NOT NULL,
    "definition" text DEFAULT '' NOT NULL,
    "foundational_concepts" text DEFAULT '' NOT NULL,
    "methodology" text DEFAULT '' NOT NULL,
    "process" text DEFAULT '' NOT NULL,
    "contribution_and_limitations" text DEFAULT '' NOT NULL,
    "created_by" text DEFAULT 'seed' NOT NULL,
    "updated_by" text DEFAULT 'seed' NOT NULL,
    "created_at" timestamp with time zone DEFAULT now() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT now() NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS "section_posts" (
    "id" text PRIMARY KEY NOT NULL,
    "section_id" text NOT NULL,
    "title" text NOT NULL,
    "subtitle" text DEFAULT '' NOT NULL,
    "cover_image_url" text DEFAULT '' NOT NULL,
    "content" text DEFAULT '' NOT NULL,
    "author_name" text DEFAULT '' NOT NULL,
    "tags" text DEFAULT '' NOT NULL,
    "visibility" text DEFAULT 'published' NOT NULL,
    "created_by" text NOT NULL,
    "updated_by" text NOT NULL,
    "published_at" timestamp with time zone,
    "created_at" timestamp with time zone DEFAULT now() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT now() NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS "site_settings" (
    "id" text PRIMARY KEY NOT NULL,
    "site_title" text DEFAULT 'The Enneagram Compendium' NOT NULL,
    "page_labels" text DEFAULT '{}' NOT NULL,
    "edition_label" text DEFAULT 'Vol. I \xB7 Archival Edition' NOT NULL,
    "edition_banner" text DEFAULT 'Character, Trifix & Instinctive Record' NOT NULL,
    "announcement_enabled" boolean DEFAULT false NOT NULL,
    "announcement_text" text DEFAULT '' NOT NULL,
    "default_sort" text DEFAULT 'type' NOT NULL,
    "default_layout" text DEFAULT 'grid' NOT NULL,
    "default_group_by_core" boolean DEFAULT true NOT NULL,
    "default_visibility" text DEFAULT 'published' NOT NULL,
    "show_featured_spotlight" boolean DEFAULT true NOT NULL,
    "featured_entry_id" text DEFAULT '' NOT NULL,
    "show_typing_next" boolean DEFAULT true NOT NULL,
    "allow_public_card_download" boolean DEFAULT true NOT NULL,
    "submissions_open" boolean DEFAULT true NOT NULL,
    "require_auth_for_submissions" boolean DEFAULT false NOT NULL,
    "allow_public_image_uploads" boolean DEFAULT false NOT NULL,
    "about_alignment" text DEFAULT 'left' NOT NULL,
    "about_title" text DEFAULT 'About' NOT NULL,
    "about_subtitle" text DEFAULT '' NOT NULL,
    "about_content" text DEFAULT '' NOT NULL,
    "hidden_pages" text DEFAULT '[]' NOT NULL,
    "updated_by" text DEFAULT '' NOT NULL,
    "updated_at" timestamp with time zone DEFAULT now() NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS "library_content" (
    "id" text PRIMARY KEY NOT NULL,
    "data" text NOT NULL,
    "updated_by" text DEFAULT '' NOT NULL,
    "updated_at" timestamp with time zone DEFAULT now() NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS "site_icon_overrides" (
    "id" text PRIMARY KEY NOT NULL,
    "data" text DEFAULT '{}' NOT NULL,
    "updated_by" text DEFAULT '' NOT NULL,
    "updated_at" timestamp with time zone DEFAULT now() NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS "submissions" (
    "id" text PRIMARY KEY NOT NULL,
    "name" text NOT NULL,
    "subtitle" text DEFAULT '' NOT NULL,
    "category" text DEFAULT 'Other' NOT NULL,
    "image_url" text DEFAULT '' NOT NULL,
    "core" text NOT NULL,
    "wing" text DEFAULT '' NOT NULL,
    "trifix" text NOT NULL,
    "trifix_wings" text DEFAULT '' NOT NULL,
    "instincts" text NOT NULL,
    "expanded_instincts" text DEFAULT '' NOT NULL,
    "typing_video_url" text DEFAULT '' NOT NULL,
    "subtype_notes" text DEFAULT '' NOT NULL,
    "source_credit" text DEFAULT '' NOT NULL,
    "notes" text DEFAULT '' NOT NULL,
    "submitter_note" text DEFAULT '' NOT NULL,
    "status" text DEFAULT 'pending' NOT NULL,
    "created_at" timestamp with time zone DEFAULT now() NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS "writing_submissions" (
    "id" text PRIMARY KEY NOT NULL,
    "author_name" text NOT NULL,
    "email" text NOT NULL,
    "category" text NOT NULL,
    "title" text NOT NULL,
    "body" text DEFAULT '' NOT NULL,
    "document_url" text DEFAULT '' NOT NULL,
    "author_bio" text DEFAULT '' NOT NULL,
    "social_handle" text DEFAULT '' NOT NULL,
    "status" text DEFAULT 'pending' NOT NULL,
    "editor_notes" text DEFAULT '' NOT NULL,
    "created_at" timestamp with time zone DEFAULT now() NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS "typing_next" (
    "id" text PRIMARY KEY NOT NULL,
    "name" text NOT NULL,
    "image_url" text DEFAULT '' NOT NULL,
    "created_by" text NOT NULL,
    "created_at" timestamp with time zone DEFAULT now() NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS "uploaded_images" (
    "id" text PRIMARY KEY NOT NULL,
    "mime_type" text NOT NULL,
    "byte_size" integer NOT NULL,
    "data_base64" text NOT NULL,
    "created_by" text DEFAULT 'public' NOT NULL,
    "created_at" timestamp with time zone DEFAULT now() NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS "users" (
    "uid" text PRIMARY KEY NOT NULL,
    "email" text NOT NULL,
    "display_name" text DEFAULT '' NOT NULL,
    "photo_url" text DEFAULT '' NOT NULL,
    "created_at" timestamp with time zone DEFAULT now() NOT NULL,
    "last_login_at" timestamp with time zone DEFAULT now() NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS "studio_decks" (
    "id" text PRIMARY KEY NOT NULL,
    "title" text NOT NULL,
    "preset" text DEFAULT 'ig-carousel' NOT NULL,
    "aspect" text DEFAULT '4:5' NOT NULL,
    "theme" text DEFAULT 'light' NOT NULL,
    "slide_count" integer DEFAULT 1 NOT NULL,
    "deck_data" text NOT NULL,
    "created_by" text NOT NULL,
    "created_by_name" text DEFAULT 'Editor' NOT NULL,
    "updated_by" text NOT NULL,
    "created_at" timestamp with time zone DEFAULT now() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT now() NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS "studio_templates" (
    "id" text PRIMARY KEY NOT NULL,
    "name" text NOT NULL,
    "category" text DEFAULT 'single' NOT NULL,
    "description" text DEFAULT '' NOT NULL,
    "preset" text DEFAULT 'ig-carousel' NOT NULL,
    "theme" text DEFAULT 'light' NOT NULL,
    "slide_data" text NOT NULL,
    "created_by" text NOT NULL,
    "created_by_name" text DEFAULT 'Editor' NOT NULL,
    "updated_by" text NOT NULL,
    "created_at" timestamp with time zone DEFAULT now() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT now() NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS "video_transcripts" (
    "video_key" text PRIMARY KEY NOT NULL,
    "video_url" text NOT NULL,
    "title" text DEFAULT '' NOT NULL,
    "source" text DEFAULT 'captions' NOT NULL,
    "language" text DEFAULT 'en' NOT NULL,
    "segments_json" text DEFAULT '[]' NOT NULL,
    "full_text" text DEFAULT '' NOT NULL,
    "created_by" text DEFAULT '' NOT NULL,
    "created_at" timestamp with time zone DEFAULT now() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT now() NOT NULL
  )`,
  `DO $$
  BEGIN
    IF NOT EXISTS (
      SELECT 1 FROM pg_constraint WHERE conname = 'entry_video_notes_entry_id_entries_id_fk'
    ) THEN
      ALTER TABLE "entry_video_notes"
        ADD CONSTRAINT "entry_video_notes_entry_id_entries_id_fk"
        FOREIGN KEY ("entry_id") REFERENCES "public"."entries"("id") ON DELETE cascade ON UPDATE no action;
    END IF;
    IF NOT EXISTS (
      SELECT 1 FROM pg_constraint WHERE conname = 'section_posts_section_id_custom_sections_id_fk'
    ) THEN
      ALTER TABLE "section_posts"
        ADD CONSTRAINT "section_posts_section_id_custom_sections_id_fk"
        FOREIGN KEY ("section_id") REFERENCES "public"."custom_sections"("id") ON DELETE cascade ON UPDATE no action;
    END IF;
  END $$`,
  `CREATE UNIQUE INDEX IF NOT EXISTS "entry_video_notes_entry_video_user_idx"
    ON "entry_video_notes" USING btree ("entry_id", "video_key", "created_by")`
];
async function getMissingMigrations() {
  const { rows } = await pool.query(
    `SELECT table_name, column_name
     FROM information_schema.columns
     WHERE table_schema = 'public'
       AND table_name IN ('entries', 'entry_video_notes', 'site_settings', 'custom_sections', 'library_content', 'site_icon_overrides', 'studio_decks', 'studio_templates', 'writing_submissions', 'video_transcripts')`
  );
  const colsByTable = /* @__PURE__ */ new Map();
  for (const row of rows) {
    let set = colsByTable.get(row.table_name);
    if (!set) {
      set = /* @__PURE__ */ new Set();
      colsByTable.set(row.table_name, set);
    }
    set.add(row.column_name);
  }
  const missing = [];
  if (!colsByTable.get("entries")?.has("verification_status")) {
    missing.push(
      `ALTER TABLE "entries" ADD COLUMN IF NOT EXISTS "verification_status" text DEFAULT '' NOT NULL`
    );
  }
  if (!colsByTable.get("custom_sections")?.has("hidden")) {
    missing.push(
      'ALTER TABLE "custom_sections" ADD COLUMN IF NOT EXISTS "hidden" boolean DEFAULT false NOT NULL'
    );
  }
  if (!colsByTable.get("site_settings")?.has("about_alignment")) {
    missing.push(
      `ALTER TABLE "site_settings" ADD COLUMN IF NOT EXISTS "about_alignment" text DEFAULT 'left' NOT NULL`
    );
  }
  if (!colsByTable.get("site_settings")?.has("hidden_pages")) {
    missing.push(
      `ALTER TABLE "site_settings" ADD COLUMN IF NOT EXISTS "hidden_pages" text DEFAULT '[]' NOT NULL`
    );
  }
  if (!colsByTable.get("site_settings")?.has("page_labels")) {
    missing.push(
      `ALTER TABLE "site_settings" ADD COLUMN IF NOT EXISTS "page_labels" text DEFAULT '{}' NOT NULL`
    );
  }
  if (!colsByTable.has("library_content")) {
    missing.push(`CREATE TABLE IF NOT EXISTS "library_content" (
      "id" text PRIMARY KEY NOT NULL,
      "data" text NOT NULL,
      "updated_by" text DEFAULT '' NOT NULL,
      "updated_at" timestamp with time zone DEFAULT now() NOT NULL
    )`);
  }
  if (!colsByTable.has("site_icon_overrides")) {
    missing.push(`CREATE TABLE IF NOT EXISTS "site_icon_overrides" (
      "id" text PRIMARY KEY NOT NULL,
      "data" text DEFAULT '{}' NOT NULL,
      "updated_by" text DEFAULT '' NOT NULL,
      "updated_at" timestamp with time zone DEFAULT now() NOT NULL
    )`);
  }
  if (!colsByTable.has("studio_decks")) {
    missing.push(`CREATE TABLE IF NOT EXISTS "studio_decks" (
      "id" text PRIMARY KEY NOT NULL,
      "title" text NOT NULL,
      "preset" text DEFAULT 'ig-carousel' NOT NULL,
      "aspect" text DEFAULT '4:5' NOT NULL,
      "theme" text DEFAULT 'light' NOT NULL,
      "slide_count" integer DEFAULT 1 NOT NULL,
      "deck_data" text NOT NULL,
      "created_by" text NOT NULL,
      "created_by_name" text DEFAULT 'Editor' NOT NULL,
      "updated_by" text NOT NULL,
      "created_at" timestamp with time zone DEFAULT now() NOT NULL,
      "updated_at" timestamp with time zone DEFAULT now() NOT NULL
    )`);
  }
  if (!colsByTable.has("studio_templates")) {
    missing.push(`CREATE TABLE IF NOT EXISTS "studio_templates" (
      "id" text PRIMARY KEY NOT NULL,
      "name" text NOT NULL,
      "category" text DEFAULT 'single' NOT NULL,
      "description" text DEFAULT '' NOT NULL,
      "preset" text DEFAULT 'ig-carousel' NOT NULL,
      "theme" text DEFAULT 'light' NOT NULL,
      "slide_data" text NOT NULL,
      "created_by" text NOT NULL,
      "created_by_name" text DEFAULT 'Editor' NOT NULL,
      "updated_by" text NOT NULL,
      "created_at" timestamp with time zone DEFAULT now() NOT NULL,
      "updated_at" timestamp with time zone DEFAULT now() NOT NULL
    )`);
  }
  if (!colsByTable.has("writing_submissions")) {
    missing.push(`CREATE TABLE IF NOT EXISTS "writing_submissions" (
      "id" text PRIMARY KEY NOT NULL,
      "author_name" text NOT NULL,
      "email" text NOT NULL,
      "category" text NOT NULL,
      "title" text NOT NULL,
      "body" text DEFAULT '' NOT NULL,
      "document_url" text DEFAULT '' NOT NULL,
      "author_bio" text DEFAULT '' NOT NULL,
      "social_handle" text DEFAULT '' NOT NULL,
      "status" text DEFAULT 'pending' NOT NULL,
      "editor_notes" text DEFAULT '' NOT NULL,
      "created_at" timestamp with time zone DEFAULT now() NOT NULL
    )`);
  } else if (!colsByTable.get("writing_submissions")?.has("editor_notes")) {
    missing.push(
      `ALTER TABLE "writing_submissions" ADD COLUMN IF NOT EXISTS "editor_notes" text DEFAULT '' NOT NULL`
    );
  }
  if (!colsByTable.has("video_transcripts")) {
    missing.push(`CREATE TABLE IF NOT EXISTS "video_transcripts" (
      "video_key" text PRIMARY KEY NOT NULL,
      "video_url" text NOT NULL,
      "title" text DEFAULT '' NOT NULL,
      "source" text DEFAULT 'captions' NOT NULL,
      "language" text DEFAULT 'en' NOT NULL,
      "segments_json" text DEFAULT '[]' NOT NULL,
      "full_text" text DEFAULT '' NOT NULL,
      "created_by" text DEFAULT '' NOT NULL,
      "created_at" timestamp with time zone DEFAULT now() NOT NULL,
      "updated_at" timestamp with time zone DEFAULT now() NOT NULL
    )`);
  }
  if (colsByTable.has("entry_video_notes") && !colsByTable.get("entry_video_notes")?.has("created_by_name")) {
    missing.push(
      `ALTER TABLE "entry_video_notes" ADD COLUMN IF NOT EXISTS "created_by_name" text DEFAULT 'Editor' NOT NULL`
    );
  }
  if (colsByTable.has("entry_video_notes")) {
    const idxRes = await pool.query(
      `SELECT indexname FROM pg_indexes
       WHERE schemaname = 'public' AND tablename = 'entry_video_notes'`
    );
    const indexNames = new Set(idxRes.rows.map((r) => r.indexname));
    if (indexNames.has("entry_video_notes_entry_video_key_idx")) {
      missing.push(`DROP INDEX IF EXISTS "entry_video_notes_entry_video_key_idx"`);
    }
    if (!indexNames.has("entry_video_notes_entry_video_user_idx")) {
      missing.push(
        `CREATE UNIQUE INDEX IF NOT EXISTS "entry_video_notes_entry_video_user_idx"
         ON "entry_video_notes" USING btree ("entry_id", "video_key", "created_by")`
      );
    }
  }
  return missing;
}
async function queryWithRetry(fn) {
  const retryDelays = [150, 450];
  let lastError;
  for (let attempt = 0; attempt <= retryDelays.length; attempt += 1) {
    try {
      return await fn();
    } catch (error) {
      lastError = error;
      if (attempt < retryDelays.length && isTransientPgError(error)) {
        await new Promise((resolve) => setTimeout(resolve, retryDelays[attempt]));
        continue;
      }
      throw error;
    }
  }
  throw lastError;
}
function isIgnorableMigrationError(err) {
  if (!err || typeof err !== "object") return false;
  const code = err.code;
  return code === "42501" || code === "42P07" || code === "42701" || code === "23505";
}
async function ensureDatabaseSchema() {
  if (!schemaPromise) {
    schemaPromise = (async () => {
      let tablesExist = false;
      try {
        await queryWithRetry(() => pool.query("SELECT 1 FROM site_settings LIMIT 1"));
        tablesExist = true;
      } catch (err) {
        const pgErr = err;
        if (pgErr?.code !== "42P01") {
          throw err;
        }
      }
      if (!tablesExist) {
        for (const stmt of SCHEMA_STATEMENTS) {
          await queryWithRetry(() => pool.query(stmt));
        }
        return;
      }
      const missingMigrations = await queryWithRetry(() => getMissingMigrations());
      for (const stmt of missingMigrations) {
        try {
          await queryWithRetry(() => pool.query(stmt));
        } catch (err) {
          if (isIgnorableMigrationError(err)) {
            console.warn(
              "[DB SCHEMA] Skipped DDL migration (likely DML-only role or concurrent race):",
              err.message ?? err
            );
            continue;
          }
          throw err;
        }
      }
    })().catch((err) => {
      schemaPromise = null;
      throw err;
    });
  }
  return schemaPromise;
}

// src/lib/seoRoutes.ts
var import_meta2 = {};
var DEFAULT_CANONICAL_ORIGIN = "https://enneagramcompendium.com";
function normalizeCanonicalOrigin(raw) {
  const trimmed = (raw ?? "").trim();
  if (!trimmed || trimmed.startsWith("MY_")) return null;
  const withScheme = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  try {
    const parsed = new URL(withScheme);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") return null;
    if (isAiStudioOrLocalHostname(parsed.hostname)) return null;
    return parsed.origin.replace(/\/+$/, "");
  } catch {
    return null;
  }
}
function isAiStudioOrLocalHostname(hostname) {
  const host = hostname.trim().toLowerCase().replace(/^\[|\]$/g, "");
  if (!host) return true;
  if (host === "localhost" || host === "127.0.0.1" || host === "0.0.0.0" || host === "::1" || host.endsWith(".local") || host.endsWith(".localhost")) {
    return true;
  }
  if (host.startsWith("ais-dev-") || host.startsWith("ais-pre-") || host.endsWith(".run.app") || host.endsWith(".aistudio.google.com")) {
    return true;
  }
  return false;
}
function resolveCanonicalOrigin(candidates) {
  const viteCanonical = typeof import_meta2 !== "undefined" && typeof import_meta2.env?.VITE_CANONICAL_ORIGIN === "string" ? import_meta2.env?.VITE_CANONICAL_ORIGIN : void 0;
  const list = [
    candidates?.canonicalOrigin,
    viteCanonical,
    candidates?.productionUrl,
    candidates?.appUrl
  ];
  for (const item of list) {
    const normalized = normalizeCanonicalOrigin(item);
    if (normalized) return normalized;
  }
  return DEFAULT_CANONICAL_ORIGIN;
}

// src/server/seoHtml.ts
function escapeHtml(raw) {
  return raw.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}
function getServerCanonicalOrigin() {
  return resolveCanonicalOrigin({
    canonicalOrigin: process.env.CANONICAL_ORIGIN,
    productionUrl: process.env.VERCEL_PROJECT_PRODUCTION_URL,
    appUrl: process.env.APP_URL
  });
}
function extractRequestHost(req) {
  const raw = req.headers["x-forwarded-host"] || req.headers.host || "";
  const first = Array.isArray(raw) ? raw[0] : raw;
  return first.split(",")[0].trim();
}
function extractRequestHostname(req) {
  const host = extractRequestHost(req);
  if (!host) return "";
  if (host.startsWith("[")) {
    const end = host.indexOf("]");
    return end > 0 ? host.slice(1, end).toLowerCase() : host.toLowerCase();
  }
  return host.split(":")[0].toLowerCase();
}
function extractRequestProtocol(req) {
  const raw = req.headers["x-forwarded-proto"] || req.protocol || "http";
  const first = Array.isArray(raw) ? raw[0] : String(raw);
  return first.split(",")[0].trim().toLowerCase();
}
function buildRobotsTxt(canonicalOrigin) {
  const lines = [
    "User-agent: *",
    "Allow: /",
    "Allow: /library",
    "Allow: /types",
    "Allow: /instincts",
    "Allow: /trifix",
    "Allow: /triads",
    "Allow: /wings",
    "Allow: /ideas",
    "Allow: /perspectives",
    "Allow: /lineage",
    "Allow: /compare",
    "Allow: /about",
    "Allow: /get-featured",
    "Allow: /entry/",
    "Allow: /section/",
    "Disallow: /api/",
    "Disallow: /tool",
    "Disallow: /typing",
    "Disallow: /desk",
    "Disallow: /studio",
    "Disallow: /typing-manager",
    "Disallow: /admins",
    "Disallow: /*?*view=tool",
    "Disallow: /*?*view=typing",
    "Disallow: /*?*view=desk",
    "Disallow: /*?*view=studio",
    "Disallow: /*?*view=typing-manager",
    "Disallow: /*?*view=admins",
    "Disallow: /*?*view=queue",
    "Disallow: /*?*view=drafts",
    "Disallow: /*?*view=archive",
    "Disallow: /*?*q=",
    "Disallow: /*?*core=",
    "Disallow: /*?*trifix=",
    "Disallow: /*?*instinct=",
    "Disallow: /*?*expanded=",
    "Disallow: /*?*cat=",
    "Disallow: /*?*triad=",
    "Disallow: /*?*video=",
    "",
    `Sitemap: ${canonicalOrigin}/sitemap.xml`,
    ""
  ];
  return lines.join("\n");
}
function toIsoDate(value) {
  if (!value) return void 0;
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return void 0;
  return parsed.toISOString();
}
async function buildDynamicSitemapXml(canonicalOrigin) {
  const urls = [
    { loc: `${canonicalOrigin}/`, changefreq: "daily", priority: "1.0" },
    { loc: `${canonicalOrigin}/library`, changefreq: "weekly", priority: "0.9" },
    { loc: `${canonicalOrigin}/types`, changefreq: "weekly", priority: "0.8" },
    ...["1", "2", "3", "4", "5", "6", "7", "8", "9"].map((t) => ({
      loc: `${canonicalOrigin}/types/${t}`,
      changefreq: "weekly",
      priority: "0.8"
    })),
    { loc: `${canonicalOrigin}/instincts`, changefreq: "weekly", priority: "0.8" },
    ...["sp", "so", "sx"].map((inst) => ({
      loc: `${canonicalOrigin}/instincts/${inst}`,
      changefreq: "weekly",
      priority: "0.8"
    })),
    { loc: `${canonicalOrigin}/trifix`, changefreq: "weekly", priority: "0.8" },
    { loc: `${canonicalOrigin}/triads`, changefreq: "monthly", priority: "0.7" },
    { loc: `${canonicalOrigin}/wings`, changefreq: "monthly", priority: "0.7" },
    { loc: `${canonicalOrigin}/ideas`, changefreq: "monthly", priority: "0.7" },
    { loc: `${canonicalOrigin}/perspectives`, changefreq: "monthly", priority: "0.7" },
    { loc: `${canonicalOrigin}/lineage`, changefreq: "monthly", priority: "0.8" },
    { loc: `${canonicalOrigin}/compare`, changefreq: "weekly", priority: "0.6" },
    { loc: `${canonicalOrigin}/about`, changefreq: "monthly", priority: "0.8" },
    { loc: `${canonicalOrigin}/get-featured`, changefreq: "monthly", priority: "0.8" }
  ];
  let library = getDefaultLibraryV2();
  try {
    const dbLib = await getLibraryContent();
    if (dbLib) library = dbLib;
  } catch {
  }
  for (const perspective of library.perspectives) {
    const slug = (perspective.slug || perspective.id || "").trim();
    if (slug) {
      urls.push({
        loc: `${canonicalOrigin}/perspectives/${encodeURIComponent(slug)}`,
        changefreq: "monthly",
        priority: "0.6"
      });
    }
  }
  try {
    const sections = await listCustomSections(false);
    for (const sec of sections) {
      if (!sec.hidden && sec.slug) {
        urls.push({
          loc: `${canonicalOrigin}/section/${encodeURIComponent(sec.slug)}`,
          lastmod: toIsoDate(sec.createdAt),
          changefreq: "weekly",
          priority: "0.7"
        });
      }
    }
  } catch {
  }
  try {
    const publishedEntries = await listEntries(false);
    for (const entry of publishedEntries) {
      if (entry.category === "Fictional Characters") continue;
      urls.push({
        loc: `${canonicalOrigin}/entry/${encodeURIComponent(entry.id)}`,
        lastmod: toIsoDate(entry.updatedAt || entry.createdAt),
        changefreq: "weekly",
        priority: "0.7"
      });
    }
  } catch {
  }
  const seen = /* @__PURE__ */ new Set();
  const body = urls.filter((item) => {
    if (seen.has(item.loc)) return false;
    seen.add(item.loc);
    return true;
  }).map((item) => {
    const lastmodTag = item.lastmod ? `
    <lastmod>${escapeHtml(item.lastmod)}</lastmod>` : "";
    return `  <url>
    <loc>${escapeHtml(item.loc)}</loc>${lastmodTag}
    <changefreq>${item.changefreq}</changefreq>
    <priority>${item.priority}</priority>
  </url>`;
  }).join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${body}
</urlset>
`;
}

// src/server/createApp.ts
var EMAIL_HASH_REGEX = /^[a-f0-9]{64}$/;
var SUBMISSION_STATUSES = ["pending", "approved", "rejected"];
var UPLOADED_IMAGE_UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
function isValidId(id) {
  return typeof id === "string" && id.length > 0 && id.length <= FIELD_LIMITS.idMax && ID_REGEX.test(id);
}
function asString(value) {
  return typeof value === "string" ? value : "";
}
function parseSiteSettingsBody(body) {
  const b = body && typeof body === "object" ? body : {};
  return {
    siteTitle: asString(b.siteTitle),
    editionLabel: asString(b.editionLabel),
    editionBanner: asString(b.editionBanner),
    announcementEnabled: Boolean(b.announcementEnabled),
    announcementText: asString(b.announcementText),
    defaultSort: asString(b.defaultSort),
    defaultLayout: asString(b.defaultLayout),
    defaultGroupByCore: typeof b.defaultGroupByCore === "boolean" ? b.defaultGroupByCore : void 0,
    defaultVisibility: asString(b.defaultVisibility),
    showFeaturedSpotlight: typeof b.showFeaturedSpotlight === "boolean" ? b.showFeaturedSpotlight : void 0,
    featuredEntryId: asString(b.featuredEntryId),
    showTypingNext: typeof b.showTypingNext === "boolean" ? b.showTypingNext : void 0,
    allowPublicCardDownload: typeof b.allowPublicCardDownload === "boolean" ? b.allowPublicCardDownload : void 0,
    submissionsOpen: typeof b.submissionsOpen === "boolean" ? b.submissionsOpen : void 0,
    requireAuthForSubmissions: typeof b.requireAuthForSubmissions === "boolean" ? b.requireAuthForSubmissions : void 0,
    allowPublicImageUploads: typeof b.allowPublicImageUploads === "boolean" ? b.allowPublicImageUploads : void 0,
    aboutAlignment: asString(b.aboutAlignment),
    aboutTitle: asString(b.aboutTitle),
    aboutSubtitle: asString(b.aboutSubtitle),
    aboutContent: asString(b.aboutContent)
  };
}
function parseEntryBody(body) {
  const b = body && typeof body === "object" ? body : {};
  return {
    name: asString(b.name),
    subtitle: asString(b.subtitle),
    category: asString(b.category),
    imageUrl: asString(b.imageUrl),
    core: asString(b.core),
    wing: asString(b.wing),
    trifix: asString(b.trifix),
    trifixWings: asString(b.trifixWings),
    instincts: asString(b.instincts),
    expandedInstincts: asString(b.expandedInstincts),
    typingVideoUrl: asString(b.typingVideoUrl),
    videoTimestamps: Array.isArray(b.videoTimestamps) ? b.videoTimestamps : [],
    coreEvidence: asString(b.coreEvidence),
    trifixEvidence: asString(b.trifixEvidence),
    subtypeNotes: asString(b.subtypeNotes),
    sourceCredit: asString(b.sourceCredit),
    notes: asString(b.notes),
    visibility: asString(b.visibility),
    verificationStatus: isVerificationStatus(asString(b.verificationStatus).trim()) ? asString(b.verificationStatus).trim() : ""
  };
}
function parseVideoNoteBody(body) {
  const b = body && typeof body === "object" ? body : {};
  return {
    videoUrl: asString(b.videoUrl),
    title: asString(b.title),
    triadSummary: asString(b.triadSummary),
    notes: asString(b.notes),
    timestamps: Array.isArray(b.timestamps) ? b.timestamps : []
  };
}
function parseSubmissionBody(body) {
  const b = body && typeof body === "object" ? body : {};
  return {
    name: asString(b.name),
    subtitle: asString(b.subtitle),
    category: asString(b.category),
    imageUrl: asString(b.imageUrl),
    core: asString(b.core),
    wing: asString(b.wing),
    trifix: asString(b.trifix),
    trifixWings: asString(b.trifixWings),
    instincts: asString(b.instincts),
    expandedInstincts: asString(b.expandedInstincts),
    typingVideoUrl: asString(b.typingVideoUrl),
    subtypeNotes: asString(b.subtypeNotes),
    sourceCredit: asString(b.sourceCredit),
    notes: asString(b.notes),
    submitterNote: asString(b.submitterNote)
  };
}
function parseTypingNextBody(body) {
  const b = body && typeof body === "object" ? body : {};
  return {
    name: asString(b.name),
    imageUrl: asString(b.imageUrl)
  };
}
function parseCustomSectionBody(body) {
  const b = body && typeof body === "object" ? body : {};
  const sortOrderRaw = b.sortOrder;
  const sortOrder = typeof sortOrderRaw === "number" && Number.isFinite(sortOrderRaw) ? Math.trunc(sortOrderRaw) : void 0;
  return {
    title: asString(b.title),
    description: asString(b.description),
    ...sortOrder !== void 0 ? { sortOrder } : {}
  };
}
function parseSectionPostBody(body) {
  const b = body && typeof body === "object" ? body : {};
  return {
    title: asString(b.title),
    subtitle: asString(b.subtitle),
    coverImageUrl: asString(b.coverImageUrl),
    content: asString(b.content),
    authorName: asString(b.authorName),
    tags: asString(b.tags),
    visibility: asString(b.visibility)
  };
}
function parseLineageAuthorBody(body) {
  const b = body && typeof body === "object" ? body : {};
  return {
    period: asString(b.period),
    authorName: asString(b.authorName),
    roleTitle: asString(b.roleTitle),
    summary: asString(b.summary),
    eraFocus: asString(b.eraFocus),
    isMajorShift: Boolean(b.isMajorShift),
    portraitUrl: asString(b.portraitUrl),
    portraitFocal: asString(b.portraitFocal),
    principalSources: asString(b.principalSources),
    definition: asString(b.definition),
    foundationalConcepts: asString(b.foundationalConcepts),
    methodology: asString(b.methodology),
    process: asString(b.process),
    contributionAndLimitations: asString(b.contributionAndLimitations)
  };
}
function isPrivateOrDisallowedIp(rawIp) {
  const ip = rawIp.toLowerCase().replace(/^\[|\]$/g, "");
  if (ip.startsWith("::ffff:")) {
    const mapped = ip.slice("::ffff:".length);
    if (import_node_net.default.isIPv4(mapped)) {
      return isPrivateOrDisallowedIp(mapped);
    }
  }
  if (import_node_net.default.isIPv4(ip)) {
    const [a, b] = ip.split(".").map(Number);
    if (a === 0 || a === 10 || a === 127) return true;
    if (a === 100 && b >= 64 && b <= 127) return true;
    if (a === 169 && b === 254) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a >= 224) return true;
    return false;
  }
  if (import_node_net.default.isIPv6(ip)) {
    if (ip === "::" || ip === "::1") return true;
    if (ip.startsWith("fc") || ip.startsWith("fd")) return true;
    if (/^fe[89ab]/.test(ip)) return true;
    if (ip.startsWith("ff")) return true;
    return false;
  }
  return true;
}
async function validatePublicImageUrl(rawUrl) {
  const safeUrl = parseSafeHttpUrl(rawUrl, { blockPrivateImageHosts: true });
  if (!safeUrl) return null;
  const parsed = new URL(safeUrl);
  const host = parsed.hostname.replace(/^\[|\]$/g, "");
  if (import_node_net.default.isIP(host)) {
    return isPrivateOrDisallowedIp(host) ? null : safeUrl;
  }
  try {
    const records = await import_promises.default.lookup(host, { all: true, verbatim: true });
    if (records.length === 0) return null;
    if (records.some((r) => isPrivateOrDisallowedIp(r.address))) return null;
    return safeUrl;
  } catch {
    return null;
  }
}
var ALLOWED_IMAGE_MIME_TYPES = /* @__PURE__ */ new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
  "image/gif",
  "image/avif"
]);
var GENERIC_BINARY_MIME_TYPES = /* @__PURE__ */ new Set(["", "application/octet-stream", "binary/octet-stream"]);
var MAX_PORTRAIT_BYTES = 5 * 1024 * 1024;
var PORTRAIT_CACHE_MAX_ENTRIES = 120;
var PORTRAIT_CACHE_MAX_BYTES = 25 * 1024 * 1024;
var PORTRAIT_CACHE_TTL_MS = 15 * 60 * 1e3;
var PORTRAIT_ERROR_COOLDOWN_MS = 10 * 1e3;
var PORTRAIT_USER_AGENTS = [
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
  "EnneagramDatabase/1.0 (PortraitFetcher)"
];
var portraitCache = /* @__PURE__ */ new Map();
var portraitFailCooldown = /* @__PURE__ */ new Map();
var portraitCacheBytes = 0;
function evictPortraitCacheIfNeeded(incomingBytes) {
  const now = Date.now();
  for (const [key, entry] of portraitCache) {
    if (entry.expiresAt <= now) {
      portraitCacheBytes -= entry.buffer.byteLength;
      portraitCache.delete(key);
    }
  }
  while (portraitCache.size > 0 && (portraitCache.size >= PORTRAIT_CACHE_MAX_ENTRIES || portraitCacheBytes + incomingBytes > PORTRAIT_CACHE_MAX_BYTES)) {
    const oldestKey = portraitCache.keys().next().value;
    if (oldestKey === void 0) break;
    const oldest = portraitCache.get(oldestKey);
    if (oldest) portraitCacheBytes -= oldest.buffer.byteLength;
    portraitCache.delete(oldestKey);
  }
}
function sniffRasterImageMime(buffer) {
  if (buffer.byteLength < 12) return null;
  if (buffer[0] === 255 && buffer[1] === 216 && buffer[2] === 255) {
    return "image/jpeg";
  }
  if (buffer[0] === 137 && buffer[1] === 80 && buffer[2] === 78 && buffer[3] === 71 && buffer[4] === 13 && buffer[5] === 10 && buffer[6] === 26 && buffer[7] === 10) {
    return "image/png";
  }
  if (buffer[0] === 71 && buffer[1] === 73 && buffer[2] === 70 && buffer[3] === 56 && (buffer[4] === 55 || buffer[4] === 57) && buffer[5] === 97) {
    return "image/gif";
  }
  if (buffer.subarray(0, 4).toString("ascii") === "RIFF" && buffer.subarray(8, 12).toString("ascii") === "WEBP") {
    return "image/webp";
  }
  if (buffer.subarray(4, 8).toString("ascii") === "ftyp") {
    const brand = buffer.subarray(8, 12).toString("ascii");
    if (brand === "avif" || brand === "avis") {
      return "image/avif";
    }
  }
  return null;
}
async function fetchSinglePortraitAttempt(initialUrl, userAgent) {
  try {
    let currentUrl = await validatePublicImageUrl(initialUrl);
    for (let hop = 0; hop <= 4 && currentUrl; hop += 1) {
      const response = await fetch(currentUrl, {
        redirect: "manual",
        signal: AbortSignal.timeout(9e3),
        headers: {
          Accept: "image/avif,image/webp,image/png,image/jpeg,image/gif,*/*;q=0.5",
          "User-Agent": userAgent
        }
      });
      if (response.status >= 300 && response.status < 400) {
        const location = response.headers.get("location");
        if (!location) return { result: null, retryable: false };
        const nextRaw = new URL(location, currentUrl).toString();
        currentUrl = await validatePublicImageUrl(nextRaw);
        continue;
      }
      if (!response.ok) {
        const retryable = response.status === 403 || response.status === 408 || response.status === 429 || response.status >= 500;
        return { result: null, retryable };
      }
      const rawType = (response.headers.get("content-type") ?? "").split(";")[0].trim().toLowerCase();
      const isAllowedHeader = ALLOWED_IMAGE_MIME_TYPES.has(rawType);
      const isGenericHeader = GENERIC_BINARY_MIME_TYPES.has(rawType);
      if (!isAllowedHeader && !isGenericHeader) {
        return { result: null, retryable: false };
      }
      const contentLength = Number(response.headers.get("content-length") ?? 0);
      if (contentLength > MAX_PORTRAIT_BYTES) return { result: null, retryable: false };
      if (!response.body) return { result: null, retryable: true };
      const reader = response.body.getReader();
      const chunks = [];
      let totalBytes = 0;
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        if (value) {
          totalBytes += value.byteLength;
          if (totalBytes > MAX_PORTRAIT_BYTES) {
            await reader.cancel().catch(() => void 0);
            return { result: null, retryable: false };
          }
          chunks.push(value);
        }
      }
      const buffer = Buffer.concat(chunks);
      if (buffer.byteLength === 0) return { result: null, retryable: true };
      const sniffed = sniffRasterImageMime(buffer);
      if (isGenericHeader) {
        if (!sniffed) return { result: null, retryable: false };
        return { result: { buffer, contentType: sniffed }, retryable: false };
      }
      const contentType = rawType === "image/jpg" ? "image/jpeg" : rawType;
      return { result: { buffer, contentType: sniffed ?? contentType }, retryable: false };
    }
    return { result: null, retryable: false };
  } catch {
    return { result: null, retryable: true };
  }
}
async function fetchValidatedPortraitImage(initialUrl) {
  const now = Date.now();
  const cached = portraitCache.get(initialUrl);
  if (cached && cached.expiresAt > now) {
    portraitCache.delete(initialUrl);
    portraitCache.set(initialUrl, cached);
    return { buffer: cached.buffer, contentType: cached.contentType };
  }
  if (cached) {
    portraitCacheBytes -= cached.buffer.byteLength;
    portraitCache.delete(initialUrl);
  }
  const cooldownUntil = portraitFailCooldown.get(initialUrl);
  if (cooldownUntil && cooldownUntil > now) {
    return null;
  }
  for (let attempt = 0; attempt < PORTRAIT_USER_AGENTS.length; attempt += 1) {
    if (attempt > 0) {
      await new Promise((resolve) => setTimeout(resolve, 350));
    }
    const { result, retryable } = await fetchSinglePortraitAttempt(
      initialUrl,
      PORTRAIT_USER_AGENTS[attempt]
    );
    if (result) {
      portraitFailCooldown.delete(initialUrl);
      evictPortraitCacheIfNeeded(result.buffer.byteLength);
      if (result.buffer.byteLength <= PORTRAIT_CACHE_MAX_BYTES) {
        portraitCache.set(initialUrl, {
          buffer: result.buffer,
          contentType: result.contentType,
          expiresAt: Date.now() + PORTRAIT_CACHE_TTL_MS
        });
        portraitCacheBytes += result.buffer.byteLength;
      }
      return result;
    }
    if (!retryable) break;
  }
  if (portraitFailCooldown.size > 500) {
    portraitFailCooldown.clear();
  }
  portraitFailCooldown.set(initialUrl, Date.now() + PORTRAIT_ERROR_COOLDOWN_MS);
  return null;
}
async function resolveStoredOrRemotePortrait(imageUrl) {
  const localPath = parseSafeUploadedImagePath(imageUrl);
  if (localPath) {
    const imageId = localPath.slice("/api/images/".length);
    const cacheKey = `uploaded:${imageId}`;
    const now = Date.now();
    const cached = portraitCache.get(cacheKey);
    if (cached && cached.expiresAt > now) {
      portraitCache.delete(cacheKey);
      portraitCache.set(cacheKey, cached);
      return { buffer: cached.buffer, contentType: cached.contentType };
    }
    const stored = await getUploadedImageById(imageId);
    if (!stored) return null;
    const verifiedMime = sniffRasterImageMime(stored.buffer) ?? stored.mimeType;
    evictPortraitCacheIfNeeded(stored.buffer.byteLength);
    if (stored.buffer.byteLength <= PORTRAIT_CACHE_MAX_BYTES) {
      portraitCache.set(cacheKey, {
        buffer: stored.buffer,
        contentType: verifiedMime,
        expiresAt: now + PORTRAIT_CACHE_TTL_MS
      });
      portraitCacheBytes += stored.buffer.byteLength;
    }
    return { buffer: stored.buffer, contentType: verifiedMime };
  }
  return fetchValidatedPortraitImage(imageUrl);
}
function createRateLimiter(options) {
  const buckets = /* @__PURE__ */ new Map();
  const cleanupTimer = setInterval(() => {
    const cutoff = Date.now() - options.windowMs;
    for (const [key, timestamps] of buckets) {
      const kept = timestamps.filter((ts) => ts > cutoff);
      if (kept.length === 0) {
        buckets.delete(key);
      } else {
        buckets.set(key, kept);
      }
    }
  }, options.windowMs);
  cleanupTimer.unref?.();
  return (req, res, next) => {
    const now = Date.now();
    const cutoff = now - options.windowMs;
    const key = req.ip || req.socket.remoteAddress || "unknown";
    const existing = (buckets.get(key) ?? []).filter((ts) => ts > cutoff);
    if (existing.length >= options.max) {
      const retryAfterSec = Math.max(1, Math.ceil((existing[0] + options.windowMs - now) / 1e3));
      res.set("Retry-After", String(retryAfterSec));
      res.status(429).json({ error: options.message });
      return;
    }
    existing.push(now);
    buckets.set(key, existing);
    next();
  };
}
function createApp() {
  const app = (0, import_express.default)();
  app.disable("x-powered-by");
  app.set("trust proxy", 1);
  app.use((_req, res, next) => {
    res.set("X-Content-Type-Options", "nosniff");
    res.set("Referrer-Policy", "strict-origin-when-cross-origin");
    res.set("Permissions-Policy", "camera=(), microphone=(self), geolocation=()");
    res.set("Cross-Origin-Opener-Policy", "same-origin-allow-popups");
    next();
  });
  app.use((req, res, next) => {
    if (process.env.DISABLE_CANONICAL_REDIRECT === "true") {
      next();
      return;
    }
    const isProd = process.env.NODE_ENV === "production" || process.env.VERCEL === "1";
    if (!isProd || req.method !== "GET" && req.method !== "HEAD") {
      next();
      return;
    }
    if (req.path.startsWith("/api/") || req.path === "/api" || req.path.startsWith("/__/auth/") || /\.(js|css|mjs|map|png|jpg|jpeg|webp|gif|svg|ico|woff2?|ttf|eot|glb|gltf|json|txt|xml)$/i.test(
      req.path
    )) {
      next();
      return;
    }
    const canonicalOrigin = getServerCanonicalOrigin();
    const reqHostname = extractRequestHostname(req);
    if (!reqHostname || isAiStudioOrLocalHostname(reqHostname)) {
      next();
      return;
    }
    try {
      const canonicalUrl = new URL(canonicalOrigin);
      const canonicalHost = canonicalUrl.hostname.toLowerCase();
      const canonicalProto = canonicalUrl.protocol.replace(/:$/, "").toLowerCase();
      const reqProto = extractRequestProtocol(req);
      const stripWww = (h) => h.startsWith("www.") ? h.slice(4) : h;
      const isSameDomainSibling = stripWww(reqHostname) === stripWww(canonicalHost);
      const explicitCanonical = Boolean(process.env.CANONICAL_ORIGIN?.trim());
      const hostMismatch = explicitCanonical ? reqHostname !== canonicalHost : !isSameDomainSibling;
      if (hostMismatch || canonicalProto === "https" && reqProto !== "https") {
        res.redirect(301, `${canonicalOrigin}${req.originalUrl || "/"}`);
        return;
      }
    } catch {
    }
    next();
  });
  const handleRobotsTxt = (_req, res) => {
    const canonicalOrigin = getServerCanonicalOrigin();
    res.set("Content-Type", "text/plain; charset=utf-8");
    res.set("Cache-Control", "public, max-age=3600, stale-while-revalidate=86400");
    res.status(200).send(buildRobotsTxt(canonicalOrigin));
  };
  const handleSitemapXml = async (_req, res) => {
    try {
      if (isDatabaseConfigured()) {
        await ensureDatabaseSchema().catch(() => void 0);
      }
      const canonicalOrigin = getServerCanonicalOrigin();
      const xml = await buildDynamicSitemapXml(canonicalOrigin);
      res.set("Content-Type", "application/xml; charset=utf-8");
      res.set("Cache-Control", "public, max-age=300, stale-while-revalidate=3600");
      res.status(200).send(xml);
    } catch (error) {
      console.error("[SITEMAP ERROR]:", error);
      const canonicalOrigin = getServerCanonicalOrigin();
      res.set("Content-Type", "application/xml; charset=utf-8");
      res.status(200).send(`<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url><loc>${canonicalOrigin}/</loc></url>
</urlset>
`);
    }
  };
  app.get(["/robots.txt", "/api/robots"], handleRobotsTxt);
  app.get(["/sitemap.xml", "/api/sitemap"], handleSitemapXml);
  app.get("/api/index", (req, res, next) => {
    if (req.query.__route === "robots") {
      handleRobotsTxt(req, res);
      return;
    }
    if (req.query.__route === "sitemap") {
      void handleSitemapXml(req, res);
      return;
    }
    next();
  });
  app.use("/api", (req, res, next) => {
    const origin = req.headers.origin;
    const hostHeader = req.headers["x-forwarded-host"] || req.headers.host;
    const requestHost = Array.isArray(hostHeader) ? hostHeader[0] : hostHeader;
    if (origin) {
      if (isOriginAllowed(origin, requestHost)) {
        res.set("Access-Control-Allow-Origin", origin);
        res.set("Vary", "Origin");
        res.set("Access-Control-Allow-Methods", "GET, POST, PUT, PATCH, DELETE, OPTIONS");
        res.set("Access-Control-Allow-Headers", "Content-Type, Authorization");
        res.set("Access-Control-Max-Age", "86400");
      } else if (req.method === "OPTIONS") {
        res.status(403).json({ error: "Origin not allowed" });
        return;
      }
    }
    if (req.method === "OPTIONS") {
      res.status(204).end();
      return;
    }
    next();
  });
  const defaultJsonParser = import_express.default.json({ limit: "150kb" });
  const writingSubmissionsJsonParser = import_express.default.json({ limit: "1mb" });
  const libraryContentJsonParser = import_express.default.json({ limit: "1mb" });
  const iconOverridesJsonParser = import_express.default.json({ limit: "1mb" });
  const studioJsonParser = import_express.default.json({ limit: "2mb" });
  const audioTranscriptJsonParser = import_express.default.json({ limit: "24mb" });
  app.use((req, res, next) => {
    const normalizedPath = req.path.length > 1 ? req.path.replace(/\/+$/, "") : req.path;
    if (normalizedPath === "/api/admin/entries/import" || normalizedPath === "/api/admin/library-content" || normalizedPath === "/api/admin/icons" || normalizedPath === "/api/writing-submissions" || normalizedPath === "/api/video-transcript/transcribe-audio" || normalizedPath === "/api/studio/decks" || normalizedPath.startsWith("/api/studio/decks/") || normalizedPath === "/api/studio/templates" || normalizedPath.startsWith("/api/studio/templates/")) {
      next();
      return;
    }
    defaultJsonParser(req, res, next);
  });
  const generalApiLimiter = createRateLimiter({
    windowMs: 60 * 1e3,
    max: 180,
    message: "Too many requests. Please slow down and try again."
  });
  const portraitLimiter = createRateLimiter({
    windowMs: 60 * 1e3,
    max: 600,
    message: "Too many portrait requests. Please wait a moment and try again."
  });
  const submissionLimiter = createRateLimiter({
    windowMs: 15 * 60 * 1e3,
    max: 10,
    message: "Too many typing requests submitted. Please wait a few minutes before sending another."
  });
  const writingSubmissionLimiter = createRateLimiter({
    windowMs: 15 * 60 * 1e3,
    max: 10,
    message: "Too many writing submissions sent. Please wait a few minutes before sending another."
  });
  const adminWriteLimiter = createRateLimiter({
    windowMs: 60 * 1e3,
    max: 30,
    message: "Too many admin changes. Please wait a moment and try again."
  });
  const publicUploadLimiter = createRateLimiter({
    windowMs: 15 * 60 * 1e3,
    max: 12,
    message: "Too many images uploaded. Please wait a few minutes and try again."
  });
  const adminUploadLimiter = createRateLimiter({
    windowMs: 60 * 1e3,
    max: 60,
    message: "Too many image uploads. Please slow down and try again."
  });
  function isPortraitRoute(reqPath, method) {
    return (method === "GET" || method === "HEAD") && (/^\/(entries|typing-next|posts)\/[^/]+\/portrait$/.test(reqPath) || /^\/images\/[^/]+$/.test(reqPath));
  }
  app.use("/api", (req, res, next) => {
    if (!isPortraitRoute(req.path, req.method)) {
      res.set("Cache-Control", "no-store, no-cache, must-revalidate, proxy-revalidate");
      res.set("Pragma", "no-cache");
      res.set("Expires", "0");
    }
    next();
  });
  app.use("/api", (req, res, next) => {
    if (isPortraitRoute(req.path, req.method)) {
      portraitLimiter(req, res, next);
      return;
    }
    generalApiLimiter(req, res, next);
  });
  app.use(["/api/admin", "/api/studio"], (req, res, next) => {
    if (req.method !== "GET" && req.method !== "HEAD") {
      adminWriteLimiter(req, res, next);
      return;
    }
    next();
  });
  app.get("/api/health", async (_req, res) => {
    const envStatus = validateServerEnv();
    let dbPingOk = false;
    let dbErrorCode = null;
    let dbTablesOk = false;
    let dbTableErrorCode = null;
    if (envStatus.databaseConfigured) {
      try {
        await pool.query("SELECT 1");
        dbPingOk = true;
        try {
          await ensureDatabaseSchema();
          await pool.query("SELECT 1 FROM site_settings LIMIT 1");
          dbTablesOk = true;
        } catch (tableErr) {
          const pgTableErr = tableErr;
          dbTableErrorCode = typeof pgTableErr?.code === "string" && pgTableErr.code ? pgTableErr.code : typeof pgTableErr?.name === "string" && pgTableErr.name ? pgTableErr.name : "unknown";
        }
      } catch (err) {
        const pgErr = err;
        dbErrorCode = typeof pgErr?.code === "string" && pgErr.code ? pgErr.code : typeof pgErr?.name === "string" && pgErr.name ? pgErr.name : "unknown";
      }
    }
    const allOk = envStatus.ok && dbPingOk && dbTablesOk;
    const dbSummary = getDatabaseConnectionSummary();
    res.status(allOk ? 200 : 503).json({
      ok: allOk,
      databaseConfigured: envStatus.databaseConfigured,
      databaseConnected: dbPingOk,
      databaseTablesReady: dbTablesOk,
      ...dbSummary.envKey ? { dbEnvKey: dbSummary.envKey } : {},
      ...dbErrorCode ? { dbErrorCode } : {},
      ...dbTableErrorCode ? { dbTableErrorCode } : {},
      firebaseConfigured: Boolean(envStatus.firebaseProjectId),
      vercelEnv: process.env.VERCEL_ENV ?? null
    });
  });
  app.use("/api", async (req, res, next) => {
    if (req.path === "/health") {
      next();
      return;
    }
    if (!isDatabaseConfigured()) {
      res.status(503).json({
        error: "Database is not configured for this deployment.",
        code: "db_not_configured"
      });
      return;
    }
    try {
      await ensureDatabaseSchema();
      next();
    } catch (error) {
      next(error);
    }
  });
  app.post(
    "/api/images",
    optionalAuth,
    async (req, res, next) => {
      try {
        const roles = await resolveUserRoles(req.authUser);
        if (roles.isOwner || roles.isAdmin) {
          adminUploadLimiter(req, res, next);
          return;
        }
        const settings = await getSiteSettings();
        if (!settings.allowPublicImageUploads && (!req.authUser || !req.authUser.emailVerified)) {
          res.status(401).json({ error: "Please sign in with Google before uploading images." });
          return;
        }
        publicUploadLimiter(req, res, next);
      } catch (error) {
        next(error);
      }
    },
    import_express.default.raw({ type: () => true, limit: MAX_UPLOAD_IMAGE_BYTES }),
    async (req, res, next) => {
      try {
        if (!Buffer.isBuffer(req.body) || req.body.byteLength === 0) {
          res.status(400).json({ error: "Select an image file to upload." });
          return;
        }
        const detectedMime = sniffRasterImageMime(req.body);
        if (!detectedMime || !ALLOWED_IMAGE_MIME_TYPES.has(detectedMime)) {
          res.status(400).json({ error: "Only PNG, JPEG, WebP, GIF, or AVIF images are allowed." });
          return;
        }
        const saved = await createUploadedImage({
          mimeType: detectedMime,
          buffer: req.body,
          createdBy: req.authUser?.uid ?? "public"
        });
        res.status(201).json(saved);
      } catch (error) {
        next(error);
      }
    }
  );
  app.get("/api/images/:id", async (req, res, next) => {
    try {
      const id = req.params.id;
      if (typeof id !== "string" || !UPLOADED_IMAGE_UUID_REGEX.test(id)) {
        res.status(400).json({ error: "Invalid image ID" });
        return;
      }
      const image = await resolveStoredOrRemotePortrait(`/api/images/${id}`);
      if (!image) {
        res.status(404).json({ error: "Image not found" });
        return;
      }
      res.set("Content-Type", image.contentType);
      res.set("Content-Disposition", "inline");
      res.set("X-Content-Type-Options", "nosniff");
      res.set("Cache-Control", "public, max-age=31536000, immutable");
      res.send(image.buffer);
    } catch (error) {
      next(error);
    }
  });
  app.get("/api/me", requireAuth, async (req, res, next) => {
    try {
      const authUser = req.authUser;
      if (authUser.email && authUser.emailVerified) {
        await upsertUserProfile({
          uid: authUser.uid,
          email: authUser.email,
          displayName: authUser.displayName,
          photoURL: authUser.photoURL
        });
      }
      const roles = await resolveUserRoles(authUser);
      res.json({
        ...roles,
        emailVerified: authUser.emailVerified,
        uid: authUser.uid,
        email: authUser.email
      });
    } catch (error) {
      next(error);
    }
  });
  app.get("/api/entries", optionalAuth, async (req, res, next) => {
    try {
      const { isOwner, isAdmin } = await resolveUserRoles(req.authUser);
      const canEdit = isOwner || isAdmin;
      const items = await listEntries(canEdit);
      res.json({ entries: items });
    } catch (error) {
      next(error);
    }
  });
  app.get("/api/entries/:id", optionalAuth, async (req, res, next) => {
    try {
      const id = req.params.id;
      if (!isValidId(id)) {
        res.status(400).json({ error: "Invalid entry ID" });
        return;
      }
      const entry = await getEntryById(id);
      if (!entry) {
        res.status(404).json({ error: "Entry not found" });
        return;
      }
      if (entry.visibility !== "published") {
        const { isOwner, isAdmin } = await resolveUserRoles(req.authUser);
        if (!isOwner && !isAdmin) {
          res.status(404).json({ error: "Entry not found" });
          return;
        }
      }
      res.json({ entry });
    } catch (error) {
      next(error);
    }
  });
  app.get("/api/entries/:id/portrait", optionalAuth, async (req, res, next) => {
    try {
      const id = req.params.id;
      if (!isValidId(id)) {
        res.status(400).json({ error: "Invalid entry ID" });
        return;
      }
      const entry = await getEntryById(id);
      if (!entry) {
        res.status(404).json({ error: "Entry not found" });
        return;
      }
      if (entry.visibility !== "published") {
        const { isOwner, isAdmin } = await resolveUserRoles(req.authUser);
        if (!isOwner && !isAdmin) {
          res.status(404).json({ error: "Entry not found" });
          return;
        }
      }
      if (!entry.imageUrl) {
        res.status(404).json({ error: "No portrait configured" });
        return;
      }
      const fetched = await resolveStoredOrRemotePortrait(entry.imageUrl);
      if (!fetched) {
        res.status(502).json({ error: "Could not load portrait image" });
        return;
      }
      res.set("Content-Type", fetched.contentType);
      res.set("Content-Disposition", "inline");
      res.set("X-Content-Type-Options", "nosniff");
      res.set(
        "Cache-Control",
        entry.visibility === "published" ? "public, max-age=3600, stale-while-revalidate=86400" : "private, max-age=1800"
      );
      res.send(fetched.buffer);
    } catch (error) {
      next(error);
    }
  });
  app.post("/api/entries", requireEditor, async (req, res, next) => {
    try {
      const input = parseEntryBody(req.body);
      const validationErrors = validateEntryInput(input);
      if (Object.keys(validationErrors).length > 0) {
        res.status(400).json({ error: "Validation failed", details: validationErrors });
        return;
      }
      const created = await createEntry(input, req.authUser.uid);
      res.status(201).json({ entry: created });
    } catch (error) {
      next(error);
    }
  });
  app.put("/api/entries/:id", requireEditor, async (req, res, next) => {
    try {
      const id = req.params.id;
      if (!isValidId(id)) {
        res.status(400).json({ error: "Invalid entry ID" });
        return;
      }
      const input = parseEntryBody(req.body);
      const validationErrors = validateEntryInput(input);
      if (Object.keys(validationErrors).length > 0) {
        res.status(400).json({ error: "Validation failed", details: validationErrors });
        return;
      }
      const updated = await updateEntry(id, input, req.authUser.uid);
      if (!updated) {
        res.status(404).json({ error: "Entry not found" });
        return;
      }
      res.json({ entry: updated });
    } catch (error) {
      next(error);
    }
  });
  app.patch("/api/entries/:id/visibility", requireEditor, async (req, res, next) => {
    try {
      const id = req.params.id;
      if (!isValidId(id)) {
        res.status(400).json({ error: "Invalid entry ID" });
        return;
      }
      const visibility = req.body?.visibility;
      if (!VISIBILITIES.includes(visibility)) {
        res.status(400).json({ error: "Invalid visibility value" });
        return;
      }
      const updated = await setEntryVisibility(id, visibility, req.authUser.uid);
      if (!updated) {
        res.status(404).json({ error: "Entry not found" });
        return;
      }
      res.json({ ok: true });
    } catch (error) {
      next(error);
    }
  });
  app.post("/api/entries/batch-visibility", requireEditor, async (req, res, next) => {
    try {
      const rawIds = req.body?.ids;
      const visibility = req.body?.visibility;
      if (!Array.isArray(rawIds) || rawIds.length === 0 || rawIds.length > 500 || !rawIds.every(isValidId) || !VISIBILITIES.includes(visibility)) {
        res.status(400).json({ error: "Invalid batch update request" });
        return;
      }
      const uniqueIds = [...new Set(rawIds)];
      const count = await batchSetEntryVisibility(
        uniqueIds,
        visibility,
        req.authUser.uid
      );
      res.json({ updated: count });
    } catch (error) {
      next(error);
    }
  });
  app.post("/api/entries/batch-delete", requireEditor, async (req, res, next) => {
    try {
      const rawIds = req.body?.ids;
      if (!Array.isArray(rawIds) || rawIds.length === 0 || rawIds.length > 500 || !rawIds.every(isValidId)) {
        res.status(400).json({ error: "Invalid batch delete request" });
        return;
      }
      const uniqueIds = [...new Set(rawIds)];
      const count = await batchDeleteEntries(uniqueIds);
      res.json({ deleted: count });
    } catch (error) {
      next(error);
    }
  });
  app.delete("/api/entries/:id", requireEditor, async (req, res, next) => {
    try {
      const id = req.params.id;
      if (!isValidId(id)) {
        res.status(400).json({ error: "Invalid entry ID" });
        return;
      }
      const deleted = await deleteEntry(id);
      if (!deleted) {
        res.status(404).json({ error: "Entry not found" });
        return;
      }
      res.json({ ok: true });
    } catch (error) {
      next(error);
    }
  });
  async function handleUpsertVideoNote(req, res, next) {
    try {
      const entryId = req.params.id;
      if (!isValidId(entryId)) {
        res.status(400).json({ error: "Invalid entry ID" });
        return;
      }
      const existingEntry = await getEntryById(entryId);
      if (!existingEntry) {
        res.status(404).json({ error: "Entry not found" });
        return;
      }
      const input = parseVideoNoteBody(req.body);
      const validationErrors = validateVideoNoteFileInput(input);
      if (Object.keys(validationErrors).length > 0) {
        res.status(400).json({ error: "Validation failed", details: validationErrors });
        return;
      }
      const actorName = (req.authUser?.displayName || req.authUser?.email || "Editor").slice(0, 120);
      const videoNote = await upsertEntryVideoNote(entryId, input, req.authUser.uid, actorName);
      res.status(req.method === "POST" ? 201 : 200).json({ videoNote });
    } catch (error) {
      next(error);
    }
  }
  app.post("/api/entries/:id/video-notes", requireEditor, handleUpsertVideoNote);
  app.put("/api/entries/:id/video-notes", requireEditor, handleUpsertVideoNote);
  app.delete(
    "/api/entries/:id/video-notes/:noteId",
    requireEditor,
    async (req, res, next) => {
      try {
        const entryId = req.params.id;
        const noteId = req.params.noteId;
        if (!isValidId(entryId) || !isValidId(noteId)) {
          res.status(400).json({ error: "Invalid identifier" });
          return;
        }
        const deleteResult = await deleteEntryVideoNote(
          entryId,
          noteId,
          req.authUser.uid,
          isVerifiedOwner(req.authUser)
        );
        if (deleteResult === "not_found") {
          res.status(404).json({ error: "Video note file not found" });
          return;
        }
        if (deleteResult === "forbidden") {
          res.status(403).json({ error: "You can only delete your own video note files." });
          return;
        }
        res.json({ ok: true });
      } catch (error) {
        next(error);
      }
    }
  );
  app.get(
    "/api/video-transcript",
    optionalAuth,
    async (req, res, next) => {
      try {
        const rawUrl = typeof req.query.url === "string" ? req.query.url.trim() : "";
        const safeUrl = parseSafeHttpUrl(rawUrl);
        if (!safeUrl) {
          res.status(400).json({ error: "Provide a valid video or YouTube URL." });
          return;
        }
        const videoKey = getVideoKey(safeUrl);
        if (!videoKey) {
          res.status(400).json({ error: "Could not resolve video identifier." });
          return;
        }
        const forceCaptionsRefresh = req.query.refresh === "1";
        if (!forceCaptionsRefresh) {
          const cached = await getVideoTranscriptByKey(videoKey);
          if (cached && cached.segments.length > 0) {
            res.json({
              status: "ready",
              transcript: cached,
              canGenerate: isTranscriptGenerationAvailable()
            });
            return;
          }
        }
        const existing = await tryFetchExistingCaptions(safeUrl);
        if (existing && existing.segments.length > 0) {
          const fullText = buildFullTranscriptText(existing.segments);
          const saved = await upsertVideoTranscript({
            videoKey,
            videoUrl: safeUrl,
            title: existing.title,
            source: "captions",
            language: existing.language,
            segments: existing.segments,
            fullText,
            createdBy: "captions"
          });
          res.json({
            status: "ready",
            transcript: saved,
            canGenerate: isTranscriptGenerationAvailable()
          });
          return;
        }
        const ytId = extractYouTubeId(safeUrl);
        const videoTitle = ytId ? await fetchYouTubeVideoTitle(ytId) : "";
        res.json({
          status: "missing",
          videoKey,
          videoUrl: safeUrl,
          videoTitle,
          canGenerate: isTranscriptGenerationAvailable()
        });
      } catch (error) {
        next(error);
      }
    }
  );
  app.post(
    "/api/video-transcript/generate",
    requireEditor,
    async (req, res, next) => {
      try {
        const rawUrl = typeof req.body?.url === "string" ? req.body.url.trim() : "";
        const safeUrl = parseSafeHttpUrl(rawUrl);
        if (!safeUrl) {
          res.status(400).json({ error: "Provide a valid video or YouTube URL." });
          return;
        }
        const videoKey = getVideoKey(safeUrl);
        if (!videoKey) {
          res.status(400).json({ error: "Could not resolve video identifier." });
          return;
        }
        const forceRegenerate = Boolean(req.body?.force);
        if (!forceRegenerate) {
          const cached = await getVideoTranscriptByKey(videoKey);
          if (cached && cached.segments.length > 0) {
            res.json({ status: "ready", transcript: cached, canGenerate: true });
            return;
          }
        }
        const generated = await generateTranscriptForVideoUrl(safeUrl);
        const fullText = buildFullTranscriptText(generated.segments);
        const saved = await upsertVideoTranscript({
          videoKey,
          videoUrl: safeUrl,
          title: generated.title,
          source: "generated",
          language: generated.language,
          segments: generated.segments,
          fullText,
          createdBy: req.authUser.uid
        });
        res.json({
          status: "ready",
          transcript: saved,
          canGenerate: true
        });
      } catch (error) {
        const msg = error instanceof Error ? error.message : "";
        if (msg === "TRANSCRIPT_AI_UNAVAILABLE") {
          res.status(503).json({
            error: "Gemini API key is not configured on this server. Add GEMINI_API_KEY in Settings > Secrets (or your hosting environment) to create transcripts."
          });
          return;
        }
        if (msg === "TRANSCRIPT_API_KEY_INVALID") {
          res.status(403).json({
            error: "The configured GEMINI_API_KEY was rejected. Check Settings > Secrets for a valid API key."
          });
          return;
        }
        if (msg === "TRANSCRIPT_QUOTA_EXCEEDED") {
          res.status(429).json({
            error: "Gemini transcription quota is temporarily exhausted. Try again shortly or use a billed key."
          });
          return;
        }
        if (msg === "NO_SPEECH_DETECTED") {
          res.status(422).json({ error: "No spoken dialogue could be extracted from this video." });
          return;
        }
        next(error);
      }
    }
  );
  app.post(
    "/api/video-transcript/transcribe-audio",
    audioTranscriptJsonParser,
    requireEditor,
    async (req, res, next) => {
      try {
        const rawUrl = typeof req.body?.url === "string" ? req.body.url.trim() : "";
        const parsedSafe = parseSafeHttpUrl(rawUrl);
        const safeUrl = parsedSafe || `local:${req.authUser.uid}`;
        const videoKey = (parsedSafe ? getVideoKey(parsedSafe) : null) || `local:${Date.now()}`;
        const base64Data = typeof req.body?.audioBase64 === "string" ? req.body.audioBase64.trim() : "";
        const mimeType = typeof req.body?.mimeType === "string" ? req.body.mimeType.trim() : "";
        const title = typeof req.body?.title === "string" ? req.body.title.trim().slice(0, 160) : "";
        if (!base64Data || !mimeType || !/^(audio|video)\/[a-z0-9.+-]+$/i.test(mimeType)) {
          res.status(400).json({ error: "Provide valid audio or video file data to transcribe." });
          return;
        }
        if (Buffer.byteLength(base64Data, "base64") > 16 * 1024 * 1024) {
          res.status(413).json({ error: "Audio/video clip exceeds 16 MB upload limit." });
          return;
        }
        const result = await transcribeUploadedAudioBase64(base64Data, mimeType);
        const fullText = buildFullTranscriptText(result.segments);
        const saved = await upsertVideoTranscript({
          videoKey,
          videoUrl: safeUrl,
          title,
          source: "audio",
          language: result.language,
          segments: result.segments,
          fullText,
          createdBy: req.authUser.uid
        });
        res.json({
          status: "ready",
          transcript: saved,
          canGenerate: true
        });
      } catch (error) {
        const msg = error instanceof Error ? error.message : "";
        if (msg === "TRANSCRIPT_AI_UNAVAILABLE") {
          res.status(503).json({
            error: "Gemini API key is not configured on this server. Add GEMINI_API_KEY in Settings > Secrets to transcribe uploaded clips."
          });
          return;
        }
        if (msg === "TRANSCRIPT_API_KEY_INVALID") {
          res.status(403).json({
            error: "The configured GEMINI_API_KEY was rejected. Check Settings > Secrets for a valid API key."
          });
          return;
        }
        if (msg === "TRANSCRIPT_QUOTA_EXCEEDED") {
          res.status(429).json({
            error: "Gemini transcription quota is temporarily exhausted. Try again shortly."
          });
          return;
        }
        if (msg === "NO_SPEECH_DETECTED") {
          res.status(422).json({ error: "No spoken dialogue detected in that clip." });
          return;
        }
        next(error);
      }
    }
  );
  app.get("/api/settings", async (_req, res, next) => {
    try {
      const settings = await getSiteSettings();
      res.json({ settings });
    } catch (error) {
      next(error);
    }
  });
  app.get("/api/icons", async (_req, res, next) => {
    try {
      res.json(await getSiteIconOverrides());
    } catch (error) {
      next(error);
    }
  });
  app.get("/api/library-content", async (_req, res, next) => {
    try {
      const content = await getLibraryContent();
      res.json({ content });
    } catch (error) {
      next(error);
    }
  });
  app.post(
    "/api/submissions",
    optionalAuth,
    submissionLimiter,
    async (req, res, next) => {
      try {
        const [settings, roles] = await Promise.all([
          getSiteSettings(),
          resolveUserRoles(req.authUser)
        ]);
        const isEditor = roles.isOwner || roles.isAdmin;
        if (!settings.submissionsOpen && !isEditor) {
          res.status(403).json({ error: "Typing requests are currently paused." });
          return;
        }
        if (settings.requireAuthForSubmissions && !isEditor && (!req.authUser || !req.authUser.emailVerified)) {
          res.status(401).json({ error: "Please sign in with Google before submitting a typing request." });
          return;
        }
        const input = parseSubmissionBody(req.body);
        const validationErrors = validateSubmissionInput(input);
        if (Object.keys(validationErrors).length > 0) {
          res.status(400).json({ error: "Validation failed", details: validationErrors });
          return;
        }
        const id = await createSubmission(input);
        res.status(201).json({ id });
      } catch (error) {
        next(error);
      }
    }
  );
  app.get("/api/submissions", requireEditor, async (_req, res, next) => {
    try {
      const items = await listSubmissions();
      res.json({ submissions: items });
    } catch (error) {
      next(error);
    }
  });
  app.patch("/api/submissions/:id", requireEditor, async (req, res, next) => {
    try {
      const id = req.params.id;
      if (!isValidId(id)) {
        res.status(400).json({ error: "Invalid submission ID" });
        return;
      }
      const status = req.body?.status;
      if (!SUBMISSION_STATUSES.includes(status)) {
        res.status(400).json({ error: "Invalid submission status" });
        return;
      }
      const updated = await updateSubmissionStatus(id, status);
      if (!updated) {
        res.status(404).json({ error: "Submission not found" });
        return;
      }
      res.json({ ok: true });
    } catch (error) {
      next(error);
    }
  });
  app.delete("/api/submissions/:id", requireEditor, async (req, res, next) => {
    try {
      const id = req.params.id;
      if (!isValidId(id)) {
        res.status(400).json({ error: "Invalid submission ID" });
        return;
      }
      const deleted = await deleteSubmission(id);
      if (!deleted) {
        res.status(404).json({ error: "Submission not found" });
        return;
      }
      res.json({ ok: true });
    } catch (error) {
      next(error);
    }
  });
  app.post(
    "/api/writing-submissions",
    writingSubmissionsJsonParser,
    writingSubmissionLimiter,
    async (req, res, next) => {
      try {
        if (!req.body || typeof req.body !== "object" || Array.isArray(req.body)) {
          res.status(400).json({ error: "Submission body must be a JSON object." });
          return;
        }
        const rawBody = req.body;
        const rawInput = {
          authorName: typeof rawBody.authorName === "string" ? rawBody.authorName : "",
          email: typeof rawBody.email === "string" ? rawBody.email : "",
          category: rawBody.category === "poetic" || rawBody.category === "academic" ? rawBody.category : void 0,
          title: typeof rawBody.title === "string" ? rawBody.title : "",
          body: typeof rawBody.body === "string" ? rawBody.body : "",
          documentUrl: typeof rawBody.documentUrl === "string" ? rawBody.documentUrl : "",
          authorBio: typeof rawBody.authorBio === "string" ? rawBody.authorBio : "",
          socialHandle: typeof rawBody.socialHandle === "string" ? rawBody.socialHandle : ""
        };
        const validationErrors = validateWritingSubmission(rawInput);
        if (Object.keys(validationErrors).length > 0) {
          res.status(400).json({ error: "Validation failed", details: validationErrors });
          return;
        }
        const clean = sanitizeWritingSubmission(rawInput);
        const id = await createWritingSubmission(clean);
        res.status(201).json({ id });
      } catch (error) {
        next(error);
      }
    }
  );
  app.get(
    "/api/writing-submissions/featured",
    async (_req, res, next) => {
      try {
        const pieces = await listFeaturedWritingSubmissions();
        res.json({ pieces });
      } catch (error) {
        next(error);
      }
    }
  );
  app.get(
    "/api/writing-submissions",
    requireEditor,
    async (_req, res, next) => {
      try {
        const items = await listWritingSubmissions();
        res.json({ submissions: items });
      } catch (error) {
        next(error);
      }
    }
  );
  app.patch(
    "/api/writing-submissions/:id",
    requireEditor,
    async (req, res, next) => {
      try {
        const id = req.params.id;
        if (!isValidId(id)) {
          res.status(400).json({ error: "Invalid submission ID" });
          return;
        }
        const rawStatus = req.body?.status;
        const rawNotes = req.body?.editorNotes;
        const hasStatus = rawStatus !== void 0;
        const hasNotes = rawNotes !== void 0;
        if (!hasStatus && !hasNotes) {
          res.status(400).json({ error: "Provide a status or editor notes to update" });
          return;
        }
        let nextStatus;
        if (hasStatus) {
          if (!WRITING_SUBMISSION_STATUSES.includes(rawStatus)) {
            res.status(400).json({ error: "Invalid submission status" });
            return;
          }
          nextStatus = rawStatus;
        }
        let nextNotes;
        if (hasNotes) {
          if (typeof rawNotes !== "string") {
            res.status(400).json({ error: "Editor notes must be text" });
            return;
          }
          nextNotes = rawNotes.trim().slice(0, WRITING_SUBMISSION_LIMITS.editorNotesMax);
        }
        const updated = await updateWritingSubmissionStatus(id, nextStatus, nextNotes);
        if (!updated) {
          res.status(404).json({ error: "Submission not found" });
          return;
        }
        res.json({ ok: true });
      } catch (error) {
        next(error);
      }
    }
  );
  app.delete(
    "/api/writing-submissions/:id",
    requireEditor,
    async (req, res, next) => {
      try {
        const id = req.params.id;
        if (!isValidId(id)) {
          res.status(400).json({ error: "Invalid submission ID" });
          return;
        }
        const deleted = await deleteWritingSubmission(id);
        if (!deleted) {
          res.status(404).json({ error: "Submission not found" });
          return;
        }
        res.json({ ok: true });
      } catch (error) {
        next(error);
      }
    }
  );
  app.get("/api/typing-next", async (_req, res, next) => {
    try {
      const items = await listTypingNext();
      res.json({ items });
    } catch (error) {
      next(error);
    }
  });
  app.get("/api/typing-next/:id/portrait", async (req, res, next) => {
    try {
      const id = req.params.id;
      if (!isValidId(id)) {
        res.status(400).json({ error: "Invalid item ID" });
        return;
      }
      const item = await getTypingNextById(id);
      if (!item) {
        res.status(404).json({ error: "Item not found" });
        return;
      }
      if (!item.imageUrl) {
        res.status(404).json({ error: "No portrait configured" });
        return;
      }
      const fetched = await resolveStoredOrRemotePortrait(item.imageUrl);
      if (!fetched) {
        res.status(502).json({ error: "Could not load portrait image" });
        return;
      }
      res.set("Content-Type", fetched.contentType);
      res.set("Content-Disposition", "inline");
      res.set("X-Content-Type-Options", "nosniff");
      res.set("Cache-Control", "public, max-age=3600, stale-while-revalidate=86400");
      res.send(fetched.buffer);
    } catch (error) {
      next(error);
    }
  });
  app.post("/api/typing-next", requireEditor, async (req, res, next) => {
    try {
      const input = parseTypingNextBody(req.body);
      const validationErrors = validateTypingNextInput(input);
      if (Object.keys(validationErrors).length > 0) {
        res.status(400).json({ error: "Validation failed", details: validationErrors });
        return;
      }
      const item = await createTypingNext(input, req.authUser.uid);
      res.status(201).json({ item });
    } catch (error) {
      next(error);
    }
  });
  app.put("/api/typing-next/:id", requireEditor, async (req, res, next) => {
    try {
      const id = req.params.id;
      if (!isValidId(id)) {
        res.status(400).json({ error: "Invalid item ID" });
        return;
      }
      const input = parseTypingNextBody(req.body);
      const validationErrors = validateTypingNextInput(input);
      if (Object.keys(validationErrors).length > 0) {
        res.status(400).json({ error: "Validation failed", details: validationErrors });
        return;
      }
      const item = await updateTypingNext(id, input);
      if (!item) {
        res.status(404).json({ error: "Item not found" });
        return;
      }
      res.json({ item });
    } catch (error) {
      next(error);
    }
  });
  app.delete("/api/typing-next/:id", requireEditor, async (req, res, next) => {
    try {
      const id = req.params.id;
      if (!isValidId(id)) {
        res.status(400).json({ error: "Invalid item ID" });
        return;
      }
      const deleted = await deleteTypingNext(id);
      if (!deleted) {
        res.status(404).json({ error: "Item not found" });
        return;
      }
      res.json({ ok: true });
    } catch (error) {
      next(error);
    }
  });
  app.get("/api/sections", optionalAuth, async (req, res, next) => {
    try {
      const ownerView = isVerifiedOwner(req.authUser);
      const sections = await listCustomSections(ownerView);
      res.json({ sections });
    } catch (error) {
      next(error);
    }
  });
  app.post("/api/sections", requireOwner, async (req, res, next) => {
    try {
      const input = parseCustomSectionBody(req.body);
      const validationErrors = validateSectionInput(input);
      if (Object.keys(validationErrors).length > 0) {
        res.status(400).json({ error: "Validation failed", details: validationErrors });
        return;
      }
      const section = await createCustomSection(input, req.authUser.uid);
      res.status(201).json({ section });
    } catch (error) {
      next(error);
    }
  });
  app.put("/api/sections/:id", requireOwner, async (req, res, next) => {
    try {
      const id = req.params.id;
      if (!isValidId(id)) {
        res.status(400).json({ error: "Invalid section ID" });
        return;
      }
      const input = parseCustomSectionBody(req.body);
      const validationErrors = validateSectionInput(input);
      if (Object.keys(validationErrors).length > 0) {
        res.status(400).json({ error: "Validation failed", details: validationErrors });
        return;
      }
      const section = await updateCustomSection(id, input);
      if (!section) {
        res.status(404).json({ error: "Section not found" });
        return;
      }
      res.json({ section });
    } catch (error) {
      next(error);
    }
  });
  app.delete("/api/sections/:id", requireOwner, async (req, res, next) => {
    try {
      const id = req.params.id;
      if (!isValidId(id)) {
        res.status(400).json({ error: "Invalid section ID" });
        return;
      }
      const deleted = await deleteCustomSection(id);
      if (!deleted) {
        res.status(404).json({ error: "Section not found" });
        return;
      }
      res.json({ ok: true });
    } catch (error) {
      next(error);
    }
  });
  app.get("/api/sections/:id/posts", optionalAuth, async (req, res, next) => {
    try {
      const sectionId = req.params.id;
      if (!isValidId(sectionId)) {
        res.status(400).json({ error: "Invalid section ID" });
        return;
      }
      const section = await getCustomSectionById(sectionId);
      if (!section) {
        res.status(404).json({ error: "Section not found" });
        return;
      }
      const ownerView = isVerifiedOwner(req.authUser);
      const posts = await listSectionPosts(sectionId, ownerView);
      res.json({ posts });
    } catch (error) {
      next(error);
    }
  });
  app.post("/api/sections/:id/posts", requireOwner, async (req, res, next) => {
    try {
      const sectionId = req.params.id;
      if (!isValidId(sectionId)) {
        res.status(400).json({ error: "Invalid section ID" });
        return;
      }
      const section = await getCustomSectionById(sectionId);
      if (!section) {
        res.status(404).json({ error: "Section not found" });
        return;
      }
      const input = parseSectionPostBody(req.body);
      const validationErrors = validateSectionPostInput(input);
      if (Object.keys(validationErrors).length > 0) {
        res.status(400).json({ error: "Validation failed", details: validationErrors });
        return;
      }
      const post = await createSectionPost(sectionId, input, req.authUser.uid);
      res.status(201).json({ post });
    } catch (error) {
      next(error);
    }
  });
  app.get("/api/posts/:id/portrait", optionalAuth, async (req, res, next) => {
    try {
      const id = req.params.id;
      if (!isValidId(id)) {
        res.status(400).json({ error: "Invalid post ID" });
        return;
      }
      const post = await getSectionPostById(id);
      if (!post) {
        res.status(404).json({ error: "Post not found" });
        return;
      }
      if (post.visibility !== "published" && !isVerifiedOwner(req.authUser)) {
        res.status(404).json({ error: "Post not found" });
        return;
      }
      if (!post.coverImageUrl) {
        res.status(404).json({ error: "No cover image configured" });
        return;
      }
      const fetched = await resolveStoredOrRemotePortrait(post.coverImageUrl);
      if (!fetched) {
        res.status(502).json({ error: "Could not load cover image" });
        return;
      }
      res.set("Content-Type", fetched.contentType);
      res.set("Content-Disposition", "inline");
      res.set("X-Content-Type-Options", "nosniff");
      res.set(
        "Cache-Control",
        post.visibility === "published" ? "public, max-age=3600, stale-while-revalidate=86400" : "private, max-age=1800"
      );
      res.send(fetched.buffer);
    } catch (error) {
      next(error);
    }
  });
  app.put("/api/posts/:id", requireOwner, async (req, res, next) => {
    try {
      const id = req.params.id;
      if (!isValidId(id)) {
        res.status(400).json({ error: "Invalid post ID" });
        return;
      }
      const input = parseSectionPostBody(req.body);
      const validationErrors = validateSectionPostInput(input);
      if (Object.keys(validationErrors).length > 0) {
        res.status(400).json({ error: "Validation failed", details: validationErrors });
        return;
      }
      const post = await updateSectionPost(id, input, req.authUser.uid);
      if (!post) {
        res.status(404).json({ error: "Post not found" });
        return;
      }
      res.json({ post });
    } catch (error) {
      next(error);
    }
  });
  app.delete("/api/posts/:id", requireOwner, async (req, res, next) => {
    try {
      const id = req.params.id;
      if (!isValidId(id)) {
        res.status(400).json({ error: "Invalid post ID" });
        return;
      }
      const deleted = await deleteSectionPost(id);
      if (!deleted) {
        res.status(404).json({ error: "Post not found" });
        return;
      }
      res.json({ ok: true });
    } catch (error) {
      next(error);
    }
  });
  app.get("/api/editors", requireEditor, async (req, res, next) => {
    try {
      const list = await listEditorSummaries();
      const map = /* @__PURE__ */ new Map();
      for (const item of list) {
        if (item.uid) map.set(item.uid, item.displayName);
      }
      if (req.authUser?.uid && !map.has(req.authUser.uid)) {
        map.set(
          req.authUser.uid,
          req.authUser.displayName?.trim() || req.authUser.email?.split("@")[0] || "Editor"
        );
      }
      const editors = [...map.entries()].map(([uid, displayName]) => ({
        uid,
        displayName
      }));
      res.json({ editors });
    } catch (error) {
      next(error);
    }
  });
  app.get("/api/admin/directory", requireOwner, async (_req, res, next) => {
    try {
      const [registeredUsers, adminList, inviteList] = await Promise.all([
        listRegisteredUsers(),
        listAdmins(),
        listAdminInvites()
      ]);
      res.json({
        users: registeredUsers,
        admins: adminList,
        invites: inviteList
      });
    } catch (error) {
      next(error);
    }
  });
  app.post("/api/admin/grants", requireOwner, async (req, res, next) => {
    try {
      const targetUid = typeof req.body?.uid === "string" ? req.body.uid.trim() : "";
      if (!isValidId(targetUid)) {
        res.status(400).json({ error: "Invalid user ID" });
        return;
      }
      const grant = await grantAdminByUid(targetUid, req.authUser.uid);
      if (!grant) {
        res.status(404).json({ error: "User not found" });
        return;
      }
      res.status(201).json({ admin: grant });
    } catch (error) {
      next(error);
    }
  });
  app.delete("/api/admin/grants/:uid", requireOwner, async (req, res, next) => {
    try {
      const targetUid = req.params.uid;
      if (!isValidId(targetUid)) {
        res.status(400).json({ error: "Invalid user ID" });
        return;
      }
      const removed = await revokeAdmin(targetUid);
      if (!removed) {
        res.status(404).json({ error: "Admin grant not found" });
        return;
      }
      res.json({ ok: true });
    } catch (error) {
      next(error);
    }
  });
  app.post("/api/admin/invites", requireOwner, async (req, res, next) => {
    try {
      const rawEmail = typeof req.body?.email === "string" ? req.body.email.trim().toLowerCase() : "";
      if (rawEmail.length < FIELD_LIMITS.emailMin || rawEmail.length > FIELD_LIMITS.emailMax || !EMAIL_REGEX.test(rawEmail)) {
        res.status(400).json({ error: "Enter a valid email address." });
        return;
      }
      if (rawEmail === getServerOwnerEmail().toLowerCase()) {
        res.status(400).json({ error: "This email is already the owner." });
        return;
      }
      const invite = await addAdminInvite(rawEmail, req.authUser.uid);
      res.status(201).json({ invite });
    } catch (error) {
      next(error);
    }
  });
  app.delete("/api/admin/invites/:emailHash", requireOwner, async (req, res, next) => {
    try {
      const emailHash = req.params.emailHash;
      if (typeof emailHash !== "string" || !EMAIL_HASH_REGEX.test(emailHash)) {
        res.status(400).json({ error: "Invalid invite identifier" });
        return;
      }
      const removed = await removeAdminInvite(emailHash);
      if (!removed) {
        res.status(404).json({ error: "Invite not found" });
        return;
      }
      res.json({ ok: true });
    } catch (error) {
      next(error);
    }
  });
  app.put("/api/admin/settings", requireOwner, async (req, res, next) => {
    try {
      const parsed = parseSiteSettingsBody(req.body);
      const validationErrors = validateSiteSettingsInput(parsed);
      if (Object.keys(validationErrors).length > 0) {
        res.status(400).json({ error: "Validation failed", details: validationErrors });
        return;
      }
      const clean = sanitizeSiteSettingsInput(parsed);
      const updated = await updateSiteSettings(clean, req.authUser.uid);
      res.json({ settings: updated });
    } catch (error) {
      next(error);
    }
  });
  app.put(
    "/api/admin/icons",
    iconOverridesJsonParser,
    requireOwner,
    async (req, res, next) => {
      try {
        const overrides = req.body?.overrides;
        if (!isValidIconOverrides(overrides)) {
          res.status(400).json({ error: "Invalid site icon overrides." });
          return;
        }
        const updated = await updateSiteIconOverrides(overrides, req.authUser.uid);
        res.json({ overrides: updated });
      } catch (error) {
        next(error);
      }
    }
  );
  app.put(
    "/api/admin/library-content",
    libraryContentJsonParser,
    requireOwner,
    async (req, res, next) => {
      try {
        const content = sanitizeLibraryV2State(req.body);
        const updated = await updateLibraryContent(content, req.authUser.uid);
        res.json({ content: updated });
      } catch (error) {
        next(error);
      }
    }
  );
  app.get("/api/admin/overview", requireOwner, async (_req, res, next) => {
    try {
      const stats = await getAdminOverviewStats();
      res.json({ stats });
    } catch (error) {
      next(error);
    }
  });
  app.post("/api/admin/maintenance/prune-images", requireOwner, async (_req, res, next) => {
    try {
      const result = await pruneOrphanedUploadedImages();
      res.json(result);
    } catch (error) {
      next(error);
    }
  });
  app.post(
    "/api/admin/entries/import",
    requireOwner,
    import_express.default.json({ limit: "2mb" }),
    async (req, res, next) => {
      try {
        const rawEntries = Array.isArray(req.body?.entries) ? req.body.entries : null;
        if (!rawEntries || rawEntries.length === 0) {
          res.status(400).json({ error: "Provide a non-empty entries array." });
          return;
        }
        if (rawEntries.length > 1e3) {
          res.status(400).json({ error: "Maximum 1000 entries per import." });
          return;
        }
        const prepared = [];
        for (let i = 0; i < rawEntries.length; i += 1) {
          const rawItem = rawEntries[i];
          const parsedInput = parseEntryBody(rawItem);
          const errs = validateEntryInput(parsedInput);
          if (Object.keys(errs).length > 0) {
            res.status(400).json({
              error: `Entry #${i + 1} (${parsedInput.name || "unnamed"}) failed validation: ${Object.values(errs)[0]}`,
              details: errs
            });
            return;
          }
          const rawId = typeof rawItem?.id === "string" && isValidId(rawItem.id) ? rawItem.id : void 0;
          const rawNotes = Array.isArray(rawItem?.videoNotes) ? rawItem.videoNotes.map((n) => {
            const obj = n && typeof n === "object" ? n : {};
            return {
              id: typeof obj.id === "string" && isValidId(obj.id) ? obj.id : void 0,
              ...parseVideoNoteBody(obj),
              createdBy: typeof obj.createdBy === "string" ? obj.createdBy : void 0,
              createdByName: typeof obj.createdByName === "string" ? obj.createdByName : void 0,
              updatedBy: typeof obj.updatedBy === "string" ? obj.updatedBy : void 0,
              createdAt: typeof obj.createdAt === "string" ? obj.createdAt : null,
              updatedAt: typeof obj.updatedAt === "string" ? obj.updatedAt : null
            };
          }) : void 0;
          prepared.push({
            id: rawId,
            input: parsedInput,
            createdBy: typeof rawItem?.createdBy === "string" ? rawItem.createdBy : void 0,
            updatedBy: typeof rawItem?.updatedBy === "string" ? rawItem.updatedBy : void 0,
            createdAt: typeof rawItem?.createdAt === "string" ? rawItem.createdAt : null,
            updatedAt: typeof rawItem?.updatedAt === "string" ? rawItem.updatedAt : null,
            videoNotes: rawNotes
          });
        }
        const result = await importEntriesBackup(prepared, req.authUser.uid);
        res.json(result);
      } catch (error) {
        next(error);
      }
    }
  );
  app.get("/api/lineage", async (_req, res, next) => {
    try {
      const authors = await listLineageAuthors();
      res.json({ authors });
    } catch (error) {
      next(error);
    }
  });
  app.post("/api/admin/lineage", requireOwner, async (req, res, next) => {
    try {
      const raw = parseLineageAuthorBody(req.body);
      const validationErrors = validateLineageAuthorInput(raw);
      if (Object.keys(validationErrors).length > 0) {
        res.status(400).json({ error: "Validation failed", details: validationErrors });
        return;
      }
      const author = await createLineageAuthor(sanitizeLineageAuthorInput(raw), req.authUser.uid);
      res.status(201).json({ author });
    } catch (error) {
      next(error);
    }
  });
  app.post("/api/admin/lineage/reorder", requireOwner, async (req, res, next) => {
    try {
      const rawIds = req.body?.orderedIds;
      if (!Array.isArray(rawIds) || rawIds.length === 0 || rawIds.length > FIELD_LIMITS.lineageMaxAuthors || !rawIds.every(isValidId)) {
        res.status(400).json({ error: "Invalid author order payload" });
        return;
      }
      const authors = await reorderLineageAuthors(rawIds, req.authUser.uid);
      res.json({ authors });
    } catch (error) {
      next(error);
    }
  });
  app.post("/api/admin/lineage/import", requireOwner, async (req, res, next) => {
    try {
      const rawList = req.body?.authors;
      if (!Array.isArray(rawList) || rawList.length === 0) {
        res.status(400).json({ error: "Provide a non-empty authors array to import." });
        return;
      }
      if (rawList.length > FIELD_LIMITS.lineageMaxAuthors) {
        res.status(400).json({ error: `Maximum ${FIELD_LIMITS.lineageMaxAuthors} authors allowed.` });
        return;
      }
      const cleaned = [];
      for (let i = 0; i < rawList.length; i += 1) {
        const parsed = parseLineageAuthorBody(rawList[i]);
        const errs = validateLineageAuthorInput(parsed);
        if (Object.keys(errs).length > 0) {
          res.status(400).json({
            error: `Entry #${i + 1} failed validation: ${Object.values(errs)[0]}`,
            details: errs
          });
          return;
        }
        cleaned.push(sanitizeLineageAuthorInput(parsed));
      }
      const authors = await replaceLineageAuthors(cleaned, req.authUser.uid);
      res.json({ authors });
    } catch (error) {
      next(error);
    }
  });
  app.post("/api/admin/lineage/reset", requireOwner, async (req, res, next) => {
    try {
      const authors = await resetLineageAuthorsToSeed(req.authUser.uid);
      res.json({ authors });
    } catch (error) {
      next(error);
    }
  });
  app.put("/api/admin/lineage/:id", requireOwner, async (req, res, next) => {
    try {
      const id = req.params.id;
      if (!isValidId(id)) {
        res.status(400).json({ error: "Invalid author ID" });
        return;
      }
      const raw = parseLineageAuthorBody(req.body);
      const validationErrors = validateLineageAuthorInput(raw);
      if (Object.keys(validationErrors).length > 0) {
        res.status(400).json({ error: "Validation failed", details: validationErrors });
        return;
      }
      const updated = await updateLineageAuthor(
        id,
        sanitizeLineageAuthorInput(raw),
        req.authUser.uid
      );
      if (!updated) {
        res.status(404).json({ error: "Author entry not found" });
        return;
      }
      res.json({ author: updated });
    } catch (error) {
      next(error);
    }
  });
  app.delete("/api/admin/lineage/:id", requireOwner, async (req, res, next) => {
    try {
      const id = req.params.id;
      if (!isValidId(id)) {
        res.status(400).json({ error: "Invalid author ID" });
        return;
      }
      const deleted = await deleteLineageAuthor(id);
      if (!deleted) {
        res.status(404).json({ error: "Author entry not found" });
        return;
      }
      res.json({ ok: true });
    } catch (error) {
      next(error);
    }
  });
  app.get(
    "/api/studio/decks",
    requireEditor,
    async (_req, res, next) => {
      try {
        const decks = await listStudioDecks();
        res.json({ decks });
      } catch (error) {
        next(error);
      }
    }
  );
  app.post(
    "/api/studio/decks",
    studioJsonParser,
    requireEditor,
    async (req, res, next) => {
      try {
        const rawBody = req.body && typeof req.body === "object" ? req.body : {};
        const rawDeck = rawBody.deck;
        if (!rawDeck || typeof rawDeck !== "object") {
          res.status(400).json({ error: "Deck payload is required." });
          return;
        }
        const rawSlides = rawDeck.slides;
        if (!Array.isArray(rawSlides) || rawSlides.length < 1 || rawSlides.length > 20) {
          res.status(400).json({ error: "Decks must contain between 1 and 20 slides." });
          return;
        }
        const title = typeof rawBody.title === "string" ? rawBody.title : void 0;
        const actorName = req.authUser?.displayName || req.authUser?.email || "Editor";
        const deck = await createStudioDeck(rawDeck, title, req.authUser.uid, actorName);
        res.status(201).json({ deck });
      } catch (error) {
        if (error instanceof Error && error.message === "STUDIO_PAYLOAD_TOO_LARGE") {
          res.status(413).json({
            error: "This deck exceeds the 1.5 MB cloud storage limit. Remove extra layers or split it into two decks."
          });
          return;
        }
        next(error);
      }
    }
  );
  app.put(
    "/api/studio/decks/:id",
    studioJsonParser,
    requireEditor,
    async (req, res, next) => {
      try {
        const id = req.params.id;
        if (!isValidId(id)) {
          res.status(400).json({ error: "Invalid cloud deck ID" });
          return;
        }
        const rawBody = req.body && typeof req.body === "object" ? req.body : {};
        const rawDeck = rawBody.deck;
        if (!rawDeck || typeof rawDeck !== "object") {
          res.status(400).json({ error: "Deck payload is required." });
          return;
        }
        const rawSlides = rawDeck.slides;
        if (!Array.isArray(rawSlides) || rawSlides.length < 1 || rawSlides.length > 20) {
          res.status(400).json({ error: "Decks must contain between 1 and 20 slides." });
          return;
        }
        const title = typeof rawBody.title === "string" ? rawBody.title : void 0;
        const deck = await updateStudioDeck(id, rawDeck, title, req.authUser.uid);
        if (!deck) {
          res.status(404).json({ error: "Cloud deck not found" });
          return;
        }
        res.json({ deck });
      } catch (error) {
        if (error instanceof Error && error.message === "STUDIO_PAYLOAD_TOO_LARGE") {
          res.status(413).json({
            error: "This deck exceeds the 1.5 MB cloud storage limit. Remove extra layers or split it into two decks."
          });
          return;
        }
        next(error);
      }
    }
  );
  app.delete(
    "/api/studio/decks/:id",
    requireEditor,
    async (req, res, next) => {
      try {
        const id = req.params.id;
        if (!isValidId(id)) {
          res.status(400).json({ error: "Invalid cloud deck ID" });
          return;
        }
        const deleted = await deleteStudioDeck(id);
        if (!deleted) {
          res.status(404).json({ error: "Cloud deck not found" });
          return;
        }
        res.json({ ok: true });
      } catch (error) {
        next(error);
      }
    }
  );
  app.get(
    "/api/studio/templates",
    requireEditor,
    async (_req, res, next) => {
      try {
        const templates = await listStudioTemplates();
        res.json({ templates });
      } catch (error) {
        next(error);
      }
    }
  );
  app.post(
    "/api/studio/templates",
    studioJsonParser,
    requireEditor,
    async (req, res, next) => {
      try {
        const rawBody = req.body && typeof req.body === "object" ? req.body : {};
        const slide = rawBody.slide;
        if (!slide || typeof slide !== "object") {
          res.status(400).json({ error: "Slide payload is required." });
          return;
        }
        const name = typeof rawBody.name === "string" ? rawBody.name : "";
        const description = typeof rawBody.description === "string" ? rawBody.description : "";
        const preset = typeof rawBody.preset === "string" ? rawBody.preset : void 0;
        const theme = typeof rawBody.theme === "string" ? rawBody.theme : void 0;
        const actorName = req.authUser?.displayName || req.authUser?.email || "Editor";
        const template = await createStudioTemplate(
          { slide, name, description, preset, theme },
          req.authUser.uid,
          actorName
        );
        res.status(201).json({ template });
      } catch (error) {
        if (error instanceof Error && error.message === "STUDIO_TEMPLATE_NAME_REQUIRED") {
          res.status(400).json({ error: "Give the template a name before saving." });
          return;
        }
        if (error instanceof Error && error.message === "STUDIO_PAYLOAD_TOO_LARGE") {
          res.status(413).json({ error: "This template exceeds the cloud storage limit." });
          return;
        }
        next(error);
      }
    }
  );
  app.delete(
    "/api/studio/templates/:id",
    requireEditor,
    async (req, res, next) => {
      try {
        const id = req.params.id;
        if (!isValidId(id)) {
          res.status(400).json({ error: "Invalid cloud template ID" });
          return;
        }
        const deleted = await deleteStudioTemplate(id);
        if (!deleted) {
          res.status(404).json({ error: "Cloud template not found" });
          return;
        }
        res.json({ ok: true });
      } catch (error) {
        next(error);
      }
    }
  );
  app.use("/api", (_req, res) => {
    res.status(404).json({ error: "API route not found" });
  });
  app.use("/api", (err, req, res, _next) => {
    if (err && typeof err === "object") {
      const bodyErr = err;
      if (bodyErr.type === "entity.too.large" || bodyErr.status === 413) {
        res.status(413).json({ error: "Request payload too large" });
        return;
      }
      if (bodyErr.type === "entity.parse.failed" || err instanceof SyntaxError && bodyErr.status === 400) {
        res.status(400).json({ error: "Invalid JSON payload" });
        return;
      }
    }
    const pgCode = err instanceof DbQueryError ? err.pgCode : err && typeof err === "object" && "code" in err && typeof err.code === "string" ? err.code : void 0;
    const transient = err instanceof DbQueryError && err.isTransient || isTransientPgError(err);
    if (pgCode === "22021" || pgCode === "22001" || pgCode === "23502") {
      console.warn(`[API INPUT ERROR] ${req.method} ${req.path} (pg=${pgCode})`);
      res.status(400).json({
        error: "Submitted text contains unsupported characters or exceeds storage limits.",
        code: "invalid_input"
      });
      return;
    }
    if (pgCode === "42P01" || pgCode === "42703") {
      console.error(`[API SCHEMA ERROR] ${req.method} ${req.path} (pg=${pgCode}):`, err);
      res.status(503).json({
        error: "Database schema update is required before this feature can respond.",
        code: "db_schema_outdated"
      });
      return;
    }
    if (transient) {
      console.error(`[API DB UNAVAILABLE] ${req.method} ${req.path} (pg=${pgCode ?? "none"}):`, err);
      res.status(503).json({
        error: "Database is temporarily unavailable. Please try again in a moment.",
        code: "db_unavailable"
      });
      return;
    }
    console.error(`[API ERROR] ${req.method} ${req.path}:`, err);
    res.status(500).json({ error: "Internal server error" });
  });
  return app;
}

// src/server/vercelEntry.ts
var cachedApp = null;
function getExpressApp() {
  if (!cachedApp) {
    assertOrLogServerEnv({ throwOnDevError: false });
    cachedApp = createApp();
  }
  return cachedApp;
}
function handler(req, res) {
  try {
    const app = getExpressApp();
    return app(req, res);
  } catch (error) {
    console.error("[VERCEL API BOOT ERROR]:", error);
    if (!res.headersSent) {
      res.status(500).json({
        error: "Server failed to initialize. Check Vercel function logs and environment variables.",
        code: "server_boot_error"
      });
    }
  }
}
