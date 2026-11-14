
const GOOGLE_SHEET_CSV_URL =
  "https://docs.google.com/spreadsheets/d/e/2PACX-1vSKpzWl0g980tk-VakFVHvt67Zw6l8m4EN6Coqrj--QG-cb9eBrSrkAIkN3CJSbmON4zUlj6z-UH5-7/pub?gid=0&single=true&output=csv";

const packages = [];

/* =========================================
   CSV PARSER
========================================= */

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

/* =========================================
   GET VALUE
========================================= */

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

/* =========================================
   NORMALIZE PACKAGE STATUS
========================================= */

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

/* =========================================
   PARSE GALLERY FIELD

   Supports:
   - JSON arrays
   - Pipe-separated URLs
   - Newline-separated URLs
========================================= */

function parseGallery(value) {
  if (!value) return [];

  const cleanValue = String(value).trim();

  if (!cleanValue) return [];

  try {
    const parsed = JSON.parse(cleanValue);

    if (Array.isArray(parsed)) {
      return parsed
        .map((item) => String(item).trim())
        .filter(Boolean);
    }
  } catch {
    // Continue with separated URL parsing.
  }

  return cleanValue
    .split(/[|\n\r]+/)
    .map((item) => item.trim())
    .filter(Boolean);
}

/* =========================================
   COLLECT ALL PACKAGE PHOTOS

   Main column:
   photo_url

   Additional columns:
   photo_url_2
   photo_url_3
   photo_url_4
   ...
   photo_url_20

   Also supports:
   image_url_2, photo_2, image_2,
   gallery_image_2, etc.
========================================= */

function getPackageImages(row) {
  const images = [];

  // First image from the existing photo_url column.
  const mainImage = getValue(row, [
    "photo_url",
    "image",
    "image_url",
    "package_image",
    "photo",
  ]);

  if (mainImage) {
    images.push(mainImage);
  }

  // Existing gallery/images columns.
  const galleryValue = getValue(row, [
    "gallery",
    "images",
    "gallery_images",
  ]);

  images.push(...parseGallery(galleryValue));

  // Automatically find numbered photo columns.
  const numberedPhotoColumns = Object.entries(row)
    .map(([key, value]) => {
      const match = key.match(
        /^(?:photo_url|image_url|photo|image|gallery_image|gallery_url)_(\d+)$/
      );

      if (!match || !value || !String(value).trim()) {
        return null;
      }

      return {
        number: Number(match[1]),
        url: String(value).trim(),
      };
    })
    .filter(Boolean)
    .sort((a, b) => a.number - b.number);

  numberedPhotoColumns.forEach((photo) => {
    images.push(photo.url);
  });

  // Remove duplicate URLs and empty values.
  return [...new Set(images.filter(Boolean))];
}

/* =========================================
   MAP GOOGLE SHEET ROW TO PACKAGE
========================================= */

function mapSheetPackage(row, index) {
  const gallery = getPackageImages(row);

  const image = gallery[0] || "";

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

    // First image for existing package card compatibility.
    image,

    // All images for package gallery.
    gallery,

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

/* =========================================
   LOAD PACKAGES FROM GOOGLE SHEETS
========================================= */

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
