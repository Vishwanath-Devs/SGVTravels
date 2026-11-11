
const GOOGLE_SHEET_CSV_URL =
  "https://docs.google.com/spreadsheets/d/e/2PACX-1vSKpzWl0g980tk-VakFVHvt67Zw6l8m4EN6Coqrj--QG-cb9eBrSrkAIkN3CJSbmON4zUlj6z-UH5-7/pub?gid=0&single=true&output=csv";

const packages = [];

function parseCSV(text) {
  const rows = [];
  let row = [];
  let cell = "";
  let quoted = false;

  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    const next = text[i + 1];

    if (char === '"' && quoted && next === '"') {
      cell += '"';
      i++;
    } else if (char === '"') {
      quoted = !quoted;
    } else if (char === "," && !quoted) {
      row.push(cell.trim());
      cell = "";
    } else if ((char === "\n" || char === "\r") && !quoted) {
      if (char === "\r" && next === "\n") i++;

      row.push(cell.trim());

      if (row.some((value) => value !== "")) {
        rows.push(row);
      }

      row = [];
      cell = "";
    } else {
      cell += char;
    }
  }

  row.push(cell.trim());

  if (row.some((value) => value !== "")) {
    rows.push(row);
  }

  if (!rows.length) return [];

  const headers = rows[0].map((header) =>
    header
      .replace(/^\uFEFF/, "")
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "_")
      .replace(/^_|_$/g, "")
  );

  return rows.slice(1).map((values) => {
    const item = {};

    headers.forEach((header, index) => {
      item[header] = (values[index] ?? "").trim();
    });

    return item;
  });
}

function getValue(row, names, fallback = "") {
  for (const name of names) {
    const value = row[name];

    if (
      value !== undefined &&
      value !== null &&
      String(value).trim() !== ""
    ) {
      return String(value).trim();
    }
  }

  return fallback;
}

// Supports all four Google Sheets dropdown options.
function normalizeStatus(value) {
  const status = String(value || "")
    .trim()
    .toLowerCase()
    .replace(/[\s-]+/g, "_");

  const statusMap = {
    completed: "completed",
    complete: "completed",
    finished: "completed",
    closed: "completed",
    past: "completed",

    ongoing: "ongoing",
    on_going: "ongoing",
    in_progress: "ongoing",
    running: "ongoing",

    next_trip: "next_trip",
    nexttrip: "next_trip",

    upcoming: "upcoming",
    available: "upcoming",
    active: "upcoming",
    open: "upcoming",
    planned: "upcoming",
  };

  return statusMap[status] || "upcoming";
}

function parseGallery(value, image) {
  if (!value) return image ? [image] : [];

  try {
    const parsed = JSON.parse(value);

    if (Array.isArray(parsed)) {
      const result = parsed
        .map((item) => String(item).trim())
        .filter(Boolean);

      return result.length ? result : image ? [image] : [];
    }
  } catch {
    // Use pipe-separated image URLs.
  }

  const images = value
    .split("|")
    .map((item) => item.trim())
    .filter(Boolean);

  return images.length ? images : image ? [image] : [];
}

function mapSheetPackage(row, index) {
  const image = getValue(row, [
    "image",
    "photo_url",
    "image_url",
    "package_image",
    "photo",
  ]);

  const galleryValue = getValue(row, [
    "gallery",
    "images",
    "gallery_images",
  ]);

  return {
    id: getValue(row, ["id"], String(index + 1)),

    name: getValue(row, [
      "name",
      "package_name",
      "title",
    ]),

    destination: getValue(row, [
      "destination",
      "location",
      "place",
    ]),

    duration: getValue(row, ["duration"]),

    travel_date: getValue(row, [
      "travel_date",
      "date",
      "departure_date",
    ]),

    price: getValue(row, ["price", "amount"]),

    status: normalizeStatus(
      getValue(row, [
        "status",
        "package_status",
        "trip_status",
      ])
    ),

    image,

    gallery: parseGallery(galleryValue, image),

    description: getValue(row, [
      "description",
      "details",
    ]),

    contact_number: getValue(row, [
      "contact_number",
      "contact",
      "phone",
    ]),
  };
}

export async function loadPackages() {
  const response = await fetch(GOOGLE_SHEET_CSV_URL, {
    cache: "no-store",
  });

  if (!response.ok) {
    throw new Error("Unable to load Google Sheets packages.");
  }

  const csvText = await response.text();
  const rows = parseCSV(csvText);

  if (!rows.length) {
    throw new Error("No package data found in Google Sheets.");
  }

  const sheetPackages = rows
    .map((row, index) => mapSheetPackage(row, index))
    .filter((item) => item.name.trim() !== "");

  if (!sheetPackages.length) {
    throw new Error("No valid packages found in Google Sheets.");
  }

  console.log(
    "SGV Travels - Google Sheets packages:",
    sheetPackages
  );

  return sheetPackages;
}

export default packages;
