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
  editionLabelMax: 60,
  editionBannerMax: 120,
  announcementTextMax: 320,
  evidenceMax: 1500,
  timestampTimeMax: 16,
  timestampLabelMax: 140,
  timestampNoteMax: 300,
  videoTimestampsMaxCount: 25,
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
    const val = stripControlChars(item).trim().slice(0, 32);
    if (!val) continue;
    const canonical = ALL_TRIAD_POINTS.find((pt) => pt.toLowerCase() === val.toLowerCase()) ?? null;
    if (!canonical || seen.has(canonical)) continue;
    seen.add(canonical);
    cleaned.push(canonical);
    if (cleaned.length >= ALL_TRIAD_POINTS.length) break;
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
    visibility: VISIBILITIES.includes(input.visibility) ? input.visibility : "published"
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
var DEFAULT_SITE_SETTINGS = {
  siteTitle: "The Enneagram Compendium",
  editionLabel: "Vol. I \xB7 Archival Edition",
  editionBanner: "Character, Trifix & Instinctive Record",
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
  aboutTitle: "An Empirical Archive for Enneagram Structure",
  aboutSubtitle: "An independent Enneagram research archive by Charlene (Sinvesintra), featuring an in-development Tool and original work integrating the planar Enneagram into a diamond hourglass model for structural pattern discovery.",
  aboutContent: [
    "The Enneagram Compendium is a research archive created by Charlene (Sinvesintra) that applies comparative and observational methodology to Enneagram typology. Rather than relying on self-report inventories or fixed archetypes, the project documents public figures, fictional characters, and community cases as structured records, mapping core type, wings, trifixes, instinctual stackings, and compartmentalized dynamics against observable evidence.",
    "",
    "Its companion instrument, the Tool, is currently under development as an analytical workbench for side-by-side triad evaluation, video playback, timestamped cue logging, and cross-case comparison. Alongside documented lineage, the archive incorporates original theoretical work, including a model that integrates the planar Enneagram into a diamond hourglass figure. By keeping annotations auditable and separating primary sources from later interpretations, the Compendium is designed to test structural hypotheses, surface recurring patterns, and refine the model as new data emerges.",
    "",
    "---",
    "",
    "## Core Dimensions",
    "",
    "- **The Compendium:** Indexed case records across categories, cores, wings, trifixes, instinctual stackings, and timestamped notes.",
    "- **The Tool (In Development):** A planned bench for Centers, Object-Relations, Hornevian, and Harmonic triads, media playback, and side-by-side comparison.",
    "- **Original Modeling:** Research notes integrating the planar Enneagram into a diamond hourglass geometry to examine structural symmetry and tension.",
    "- **The Methodology:** Treat historical lineage as source data rather than dogma, and log edge cases that challenge or refine existing structural claims.",
    "",
    "## Masthead Note",
    "",
    "> Created by Charlene (Sinvesintra), The Enneagram Compendium pairs a structured case archive with an in-development analytical Tool for triad mapping, instinctual stackings, and timestamped video review. Its methodology prioritizes reproducible observation, cross-school comparison, and hypothesis testing, including original research extending the planar Enneagram into a diamond hourglass model."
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

// src/db/index.ts
var import_node_postgres = require("drizzle-orm/node-postgres");
var import_pg = __toESM(require("pg"), 1);

// src/server/env.ts
var import_node_fs = __toESM(require("node:fs"), 1);
var import_node_path = __toESM(require("node:path"), 1);
var import_node_url = require("node:url");

// firebase-applet-config.json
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
    if (trimmed.includes("USER:PASSWORD@HOST") || trimmed.includes("CHANGE_ME")) continue;
    return { url: trimmed, key };
  }
  return { url: "", key: "" };
}
function isDatabaseConfigured() {
  if (getDatabaseUrlFromEnv().url) return true;
  return Boolean(
    (process.env.SQL_HOST ?? "").trim() && (process.env.SQL_DB_NAME ?? "").trim() && (process.env.SQL_USER ?? "").trim() && (process.env.SQL_PASSWORD ?? "").trim()
  );
}
function getDatabaseConnectionSummary() {
  const { url, key } = getDatabaseUrlFromEnv();
  if (url) {
    return { configured: true, source: "DATABASE_URL", envKey: key, missingVars: [] };
  }
  const required = ["SQL_HOST", "SQL_DB_NAME", "SQL_USER", "SQL_PASSWORD"];
  const missingVars = required.filter((k) => !(process.env[k] ?? "").trim());
  if (missingVars.length === 0) {
    return { configured: true, source: "SQL_VARS", envKey: "SQL_HOST", missingVars: [] };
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
  lineageAuthors: () => lineageAuthors,
  sectionPosts: () => sectionPosts,
  siteSettings: () => siteSettings,
  submissions: () => submissions,
  typingNext: () => typingNext,
  uploadedImages: () => uploadedImages,
  users: () => users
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
    updatedBy: (0, import_pg_core.text)("updated_by").notNull(),
    createdAt: (0, import_pg_core.timestamp)("created_at", { withTimezone: true, mode: "string" }).notNull().defaultNow(),
    updatedAt: (0, import_pg_core.timestamp)("updated_at", { withTimezone: true, mode: "string" }).notNull().defaultNow()
  },
  (table) => [
    (0, import_pg_core.uniqueIndex)("entry_video_notes_entry_video_key_idx").on(table.entryId, table.videoKey)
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
  aboutTitle: (0, import_pg_core.text)("about_title").notNull().default("About"),
  aboutSubtitle: (0, import_pg_core.text)("about_subtitle").notNull().default(""),
  aboutContent: (0, import_pg_core.text)("about_content").notNull().default(""),
  hiddenPages: (0, import_pg_core.text)("hidden_pages").notNull().default("[]"),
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

// src/db/index.ts
var EXPECTED_IDLE_DISCONNECT_CODES = /* @__PURE__ */ new Set([
  "ECONNRESET",
  "EPIPE",
  "ETIMEDOUT",
  "57P01",
  "57P02",
  "57P03",
  "08000",
  "08003",
  "08006"
]);
function isExpectedIdleDisconnect(err) {
  if (err.code && EXPECTED_IDLE_DISCONNECT_CODES.has(err.code)) {
    return true;
  }
  const msg = err.message ?? "";
  return msg.includes("Connection terminated unexpectedly") || msg.includes("Connection terminated") || msg.includes("terminating connection due to administrator command");
}
function isLocalDbHost(host) {
  const normalized = (host ?? "").trim().toLowerCase();
  return !normalized || normalized === "localhost" || normalized === "127.0.0.1" || normalized === "::1";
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
  const rawConnectionString = getDatabaseUrlFromEnv().url;
  const baseConfig = {
    max: isVercel ? 5 : 10,
    idleTimeoutMillis: 2e4,
    connectionTimeoutMillis: 15e3,
    keepAlive: true,
    keepAliveInitialDelayMillis: 5e3
  };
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
function isTransientConnectionError(error) {
  if (!error || typeof error !== "object") return false;
  const err = error;
  const code = err.code ?? "";
  const message = err.message ?? "";
  if (code === "ECONNRESET" || code === "EPIPE" || code === "ETIMEDOUT" || code === "ECONNREFUSED" || code === "EAI_AGAIN" || code === "ENOTFOUND" || code === "53300" || code === "57P01" || code === "57P02" || code === "57P03" || code === "08000" || code === "08003" || code === "08006") {
    return true;
  }
  if (message.includes("Connection terminated unexpectedly") || message.includes("Connection ended unexpectedly") || message.includes("Client has encountered a connection error") || message.includes("connection timeout") || message.includes("timeout exceeded when trying to connect") || message.includes("the database system is starting up") || message.includes("terminating connection due to administrator command")) {
    return true;
  }
  return err.cause ? isTransientConnectionError(err.cause) : false;
}
async function runDbQuery(label, fn) {
  const retryDelays = [200, 600, 1400];
  let lastError;
  for (let attempt = 0; attempt <= retryDelays.length; attempt += 1) {
    try {
      return await fn();
    } catch (error) {
      lastError = error;
      if (attempt < retryDelays.length && isTransientConnectionError(error)) {
        await new Promise((resolve) => setTimeout(resolve, retryDelays[attempt]));
        continue;
      }
      break;
    }
  }
  console.error(`[DB ERROR] ${label}:`, lastError);
  throw new Error("Database request failed. Please try again.", { cause: lastError });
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
          await db.insert(entryVideoNotes).values({
            id: noteId,
            entryId: id,
            videoKey,
            videoUrl: cleanNote.videoUrl,
            title: cleanNote.title,
            triadSummary: cleanNote.triadSummary ?? "",
            notes: cleanNote.notes,
            timestamps: JSON.stringify(cleanNote.timestamps ?? []),
            createdBy: (rawNote.createdBy ?? "").trim() || actorUid,
            updatedBy: (rawNote.updatedBy ?? "").trim() || actorUid,
            createdAt: noteCreatedAt,
            updatedAt: noteUpdatedAt
          }).onConflictDoUpdate({
            target: [entryVideoNotes.entryId, entryVideoNotes.videoKey],
            set: {
              videoUrl: cleanNote.videoUrl,
              title: cleanNote.title,
              triadSummary: cleanNote.triadSummary ?? "",
              notes: cleanNote.notes,
              timestamps: JSON.stringify(cleanNote.timestamps ?? []),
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
async function upsertEntryVideoNote(entryId, input, actorUid) {
  const clean = sanitizeVideoNoteFileInput(input);
  const videoKey = getVideoKey(clean.videoUrl);
  if (!videoKey || !clean.videoUrl) {
    throw new Error("A valid http(s) video URL is required.");
  }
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
      updatedBy: actorUid,
      createdAt: now,
      updatedAt: now
    }).onConflictDoUpdate({
      target: [entryVideoNotes.entryId, entryVideoNotes.videoKey],
      set: {
        videoUrl: clean.videoUrl,
        title: clean.title,
        triadSummary: clean.triadSummary ?? "",
        notes: clean.notes,
        timestamps: serializedTimestamps,
        updatedBy: actorUid,
        updatedAt: now
      }
    }).returning();
    const entryRows = await db.select({ typingVideoUrl: entries.typingVideoUrl }).from(entries).where((0, import_drizzle_orm.eq)(entries.id, entryId)).limit(1);
    const currentVideoUrl = entryRows[0]?.typingVideoUrl ?? "";
    const currentVideoKey = currentVideoUrl ? getVideoKey(currentVideoUrl) : null;
    if (!currentVideoUrl.trim() || currentVideoKey === videoKey) {
      await db.update(entries).set({
        typingVideoUrl: clean.videoUrl,
        videoTimestamps: serializedTimestamps,
        updatedBy: actorUid,
        updatedAt: now
      }).where((0, import_drizzle_orm.eq)(entries.id, entryId));
    } else {
      await db.update(entries).set({
        updatedBy: actorUid,
        updatedAt: now
      }).where((0, import_drizzle_orm.eq)(entries.id, entryId));
    }
    return mapVideoNoteRow(rows[0]);
  });
}
async function deleteEntryVideoNote(entryId, noteId, actorUid) {
  return runDbQuery("deleteEntryVideoNote", async () => {
    const deletedRows = await db.delete(entryVideoNotes).where((0, import_drizzle_orm.and)((0, import_drizzle_orm.eq)(entryVideoNotes.id, noteId), (0, import_drizzle_orm.eq)(entryVideoNotes.entryId, entryId))).returning();
    const deleted = deletedRows[0];
    if (!deleted) return false;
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
    } else {
      await db.update(entries).set({
        updatedBy: actorUid,
        updatedAt: now
      }).where((0, import_drizzle_orm.eq)(entries.id, entryId));
    }
    return true;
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
function mapSiteSettingsRow(row) {
  return {
    siteTitle: row.siteTitle || DEFAULT_SITE_SETTINGS.siteTitle,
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
  const { hiddenPages, ...restClean } = clean;
  const hiddenPagesJson = JSON.stringify(hiddenPages);
  const now = (/* @__PURE__ */ new Date()).toISOString();
  const rows = await runDbQuery(
    "updateSiteSettings",
    () => db.insert(siteSettings).values({
      id: SITE_SETTINGS_ID,
      ...restClean,
      hiddenPages: hiddenPagesJson,
      updatedBy: actorUid,
      updatedAt: now
    }).onConflictDoUpdate({
      target: siteSettings.id,
      set: {
        ...restClean,
        hiddenPages: hiddenPagesJson,
        updatedBy: actorUid,
        updatedAt: now
      }
    }).returning()
  );
  return rows[0] ? mapSiteSettingsRow(rows[0]) : { ...DEFAULT_SITE_SETTINGS };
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
    "about_title" text DEFAULT 'About' NOT NULL,
    "about_subtitle" text DEFAULT '' NOT NULL,
    "about_content" text DEFAULT '' NOT NULL,
    "hidden_pages" text DEFAULT '[]' NOT NULL,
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
  `CREATE UNIQUE INDEX IF NOT EXISTS "entry_video_notes_entry_video_key_idx"
    ON "entry_video_notes" USING btree ("entry_id", "video_key")`
];
async function ensureDatabaseSchema() {
  if (!schemaPromise) {
    schemaPromise = (async () => {
      let tablesExist = false;
      try {
        await pool.query("SELECT 1 FROM site_settings LIMIT 1");
        tablesExist = true;
      } catch (err) {
        const pgErr = err;
        if (pgErr?.code !== "42P01") {
          throw err;
        }
      }
      if (!tablesExist) {
        for (const stmt of SCHEMA_STATEMENTS) {
          await pool.query(stmt);
        }
      } else {
        await pool.query(
          'ALTER TABLE "custom_sections" ADD COLUMN IF NOT EXISTS "hidden" boolean DEFAULT false NOT NULL'
        );
        await pool.query(
          `ALTER TABLE "site_settings" ADD COLUMN IF NOT EXISTS "hidden_pages" text DEFAULT '[]' NOT NULL`
        );
      }
    })().catch((err) => {
      schemaPromise = null;
      throw err;
    });
  }
  return schemaPromise;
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
    visibility: asString(b.visibility)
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
    res.set("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
    res.set("Cross-Origin-Opener-Policy", "same-origin-allow-popups");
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
  app.use((req, res, next) => {
    if (req.path === "/api/admin/entries/import") {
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
  app.use("/api/admin", (req, res, next) => {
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
      const videoNote = await upsertEntryVideoNote(entryId, input, req.authUser.uid);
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
        const deleted = await deleteEntryVideoNote(entryId, noteId, req.authUser.uid);
        if (!deleted) {
          res.status(404).json({ error: "Video note file not found" });
          return;
        }
        res.json({ ok: true });
      } catch (error) {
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
  app.use("/api", (_req, res) => {
    res.status(404).json({ error: "API route not found" });
  });
  app.use("/api", (err, _req, res, _next) => {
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
    console.error("[API ERROR]:", err);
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
