import { useEffect, useState } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  CalendarDays,
  CheckCircle2,
  Clock3,
  Compass,
  MapPin,
  Menu,
  Phone,
  ShieldCheck,
  TrainFront,
  BusFront,
  Plane,
  X,
  ChevronLeft,
  ChevronRight,
  Images,
  MessageCircle,
} from "lucide-react";
import packages, { loadPackages } from "./data/packages";
import logo from "./img/logo.png";
/* =========================================
   SGV TRAVELS CONFIGURATION
========================================= */
const TRAVEL_CONTACT_NUMBER = "9353720254";
const COMPANY_NAME = "SRI GURU VISHWANATHESHWARA TRAVELS";
const INSTAGRAM_URL = "https://www.instagram.com/vishwa_tours.54?psln=bzU5a3A5cGszN3No";

/* =========================================
   GOOGLE REVIEWS CONFIGURATION
========================================= */
// Create a Google Reviews widget with Elfsight, then paste only its widget ID here.
// Example format: 12345678-1234-1234-1234-123456789abc
const ELFSIGHT_REVIEWS_WIDGET_ID = "PASTE_YOUR_ELFSIGHT_WIDGET_ID_HERE";
const GOOGLE_BUSINESS_PROFILE_URL = "https://maps.app.goo.gl/AiFoemXdRYBngaW3A?g_st=ac";
/* =========================================
   GOOGLE SHEETS GALLERY CONFIGURATION
========================================= */
// Paste the published CSV URL of the GALLERY Google Sheet here.
// The sheet must be published to the web and its first row must contain: Image Link
const GALLERY_SHEET_CSV_URL = "https://docs.google.com/spreadsheets/d/e/2PACX-1vSvj0y_QJHTFvCr2FnEel2ZR30gBpVpbvMtA8mHCJteTXQR2L29HH1U9savVD5H6NAPxWn6omI85ULx/pub?gid=0&single=true&output=csv";

function getDriveFileId(value) {
  const input = String(value || "").trim();
  if (!input) return "";

  const patterns = [
    /drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]+)/i,
    /drive\.google\.com\/uc\?(?:[^#]*&)?id=([a-zA-Z0-9_-]+)/i,
    /drive\.google\.com\/open\?(?:[^#]*&)?id=([a-zA-Z0-9_-]+)/i,
    /lh3\.googleusercontent\.com\/d\/([a-zA-Z0-9_-]+)/i,
    /[?&]id=([a-zA-Z0-9_-]+)/i,
  ];

  for (const pattern of patterns) {
    const match = input.match(pattern);
    if (match) return match[1];
  }
  return "";
}

function getDisplayImageUrl(value) {
  const input = String(value || "").trim();
  if (!input) return "";

  const fileId = getDriveFileId(input);
  if (fileId) {
    // Use Google's direct image host for embedding in website <img> elements.
    // Drive files must be shared as "Anyone with the link – Viewer".
    return `https://lh3.googleusercontent.com/d/${encodeURIComponent(fileId)}=w1600`;
  }

  // Remove common wrapping quotes/angle brackets copied from documents or chats.
  return input.replace(/^<|>$/g, "").replace(/^['"]|['"]$/g, "").trim();
}

function handleGalleryImageError(event) {
  const image = event.currentTarget;
  const fileId = getDriveFileId(image.currentSrc || image.src);
  if (!fileId) {
    image.onerror = null;
    return;
  }

  const fallbackUrls = [
    `https://drive.google.com/thumbnail?id=${encodeURIComponent(fileId)}&sz=w1600`,
    `https://drive.google.com/uc?export=view&id=${encodeURIComponent(fileId)}`,
  ];
  const fallbackIndex = Number(image.dataset.fallbackIndex || 0);

  if (fallbackIndex < fallbackUrls.length) {
    image.dataset.fallbackIndex = String(fallbackIndex + 1);
    image.src = fallbackUrls[fallbackIndex];
  } else {
    image.onerror = null;
  }
}

function getGalleryCSVUrl(value) {
  const input = String(value || "").trim();
  if (!input || input.includes("PASTE_PUBLISHED_GALLERY_SHEET_CSV_URL_HERE")) {
    return "";
  }

  // Accept a Google Sheets published-to-web URL ending in /pubhtml as well.
  if (input.includes("/pubhtml")) {
    return input.replace("/pubhtml", "/pub") + (input.includes("?") ? "&output=csv" : "?output=csv");
  }

  // Also accept a normal Google Sheets edit/share URL and convert it to CSV export.
  const sheetMatch = input.match(/docs\.google\.com\/spreadsheets\/d\/([a-zA-Z0-9_-]+)/);
  if (sheetMatch && input.includes("/edit")) {
    const gidMatch = input.match(/[?&#]gid=(\d+)/);
    return `https://docs.google.com/spreadsheets/d/${sheetMatch[1]}/export?format=csv${gidMatch ? `&gid=${gidMatch[1]}` : ""}`;
  }

  return input;
}

function parseGalleryCSV(csv) {
  const rows = [];
  let row = [];
  let value = "";
  let quoted = false;

  for (let i = 0; i < csv.length; i += 1) {
    const char = csv[i];
    const next = csv[i + 1];

    if (char === '"' && quoted && next === '"') {
      value += '"';
      i += 1;
    } else if (char === '"') {
      quoted = !quoted;
    } else if (char === "," && !quoted) {
      row.push(value.trim());
      value = "";
    } else if ((char === "\n" || char === "\r") && !quoted) {
      if (char === "\r" && next === "\n") i += 1;
      row.push(value.trim());
      if (row.some((cell) => cell !== "")) rows.push(row);
      row = [];
      value = "";
    } else {
      value += char;
    }
  }

  row.push(value.trim());
  if (row.some((cell) => cell !== "")) rows.push(row);
  if (rows.length < 2) return [];

  const headers = rows[0].map((header) => header.trim().toLowerCase().replace(/[_-]+/g, " "));
  const findColumn = (...names) => headers.findIndex((header) => names.includes(header));
  const imageColumn = findColumn("image link", "image url", "image", "photo link", "photo url", "photo");
  const captionColumn = findColumn("caption", "title", "name");
  const destinationColumn = findColumn("destination", "place", "location");

  if (imageColumn === -1) {
    throw new Error('Gallery sheet needs a column named "Image Link".');
  }

  return rows.slice(1).map((cells, index) => {
    const imageUrl = getDisplayImageUrl(cells[imageColumn]);
    return {
      id: `${imageUrl}-${index}`,
      imageUrl,
      caption: captionColumn >= 0 ? cells[captionColumn] || "" : "",
      destination: destinationColumn >= 0 ? cells[destinationColumn] || "" : "",
    };
  }).filter((photo) => photo.imageUrl);
}

async function loadGalleryPhotos() {
  const csvUrl = getGalleryCSVUrl(GALLERY_SHEET_CSV_URL);
  if (!csvUrl) return [];

  const response = await fetch(csvUrl, { cache: "no-store" });
  if (!response.ok) {
    throw new Error(`Gallery sheet request failed (${response.status}).`);
  }

  const csv = await response.text();
  if (csv.trim().startsWith("<!DOCTYPE html") || csv.trim().startsWith("<html")) {
    throw new Error("Google Sheets returned a web page instead of CSV. Publish the gallery sheet to the web as CSV.");
  }
  return parseGalleryCSV(csv);
}

/* =========================================
   WEBSITE TRANSLATIONS
========================================= */
const translations = {
  en: {
    language: "Language",
    home: "Home",
    about: "About Us",
    packages: "Pilgrimage Tours",
    services: "Services",
    gallery: "Gallery",
    contact: "Contact",
    enquireNow: "Plan Your Yatra",
    brandName: "SRI GURU VISHWANATHESHWARA TRAVELS",
    brandShort: "SGV TRAVELS",
    yourJourney: "ॐ A JOURNEY OF FAITH AND DEVOTION ॐ",
    nextTrip: "Your sacred journey",
    startsHere: "begins with us",
    welcomeText: "With the blessings of the Divine, let every journey bring peace to your heart and happiness to your family. Travel with faith, comfort and devotion.",
    welcomeBlessing: "May every step of your journey be blessed with divine grace.",
    exploreJourneys: "Explore Sacred Journeys",
    exploreExperience: "FAITH · DEVOTION · DIVINE EXPERIENCES",
    discoverAdventure: "DISCOVER SACRED DESTINATIONS",
    findJourney: "Every pilgrimage",
    worthTaking: "begins with faith.",
    heroText: "From ancient temples to holy pilgrimage destinations, we bring you thoughtfully organised journeys filled with devotion, comfort and memorable experiences.",
    explorePackages: "Explore Tour Packages",
    findDestination: "YOUR PATH TO SACRED DESTINATIONS",
    exploreWithSGV: "TRAVEL WITH FAITH",
    goodCompany: "Sacred destinations. Peaceful journeys. Divine memories.",
    discoverStory: "Discover Our Story",
    exploreWithUs: "EXPLORE OUR PILGRIMAGE TOURS",
    availablePackages: "Discover Our Tour Packages",
    packagesDescription: "Explore our organised pilgrimage tours and devotional journeys to sacred temples and spiritual destinations.",
    loadingPackages: "Loading available tour packages...",
    tryAgain: "Try Again",
    noPackages: "No tour packages are currently available. Please check back soon or contact us for your pilgrimage plans.",
    sendEnquiry: "Send an Enquiry",
    packageImageUnavailable: "Package image unavailable",
    photo: "photo",
    packagePrice: "TOUR PACKAGE PRICE",
    viewDetails: "View Details",
    aboutSGV: "ABOUT SRI GURU VISHWANATHESHWARA TRAVEL",
    travelTogether: "Travel with devotion.",
    discoverMore: "Return with blessings.",
    aboutText: "At Sri Guru Vishwanatheshwara Travel, we believe that every pilgrimage is more than just a journey. It is an opportunity to seek divine blessings, experience spiritual peace and create beautiful memories with family and fellow devotees. We organise pilgrimage tours with care, comfort and dedication, helping travellers visit sacred temples and spiritual destinations.",
    getInTouch: "Get in Touch",
    travelMadeEasier: "YOUR JOURNEY, OUR RESPONSIBILITY",
    travelAssistance: "Travel Services",
    servicesDescription: "We are here to make your pilgrimage journey comfortable and convenient, from travel planning to transport assistance.",
    busBooking: "Bus Booking Assistance",
    busDescription: "Travel together with family and fellow devotees. Contact our team for bus travel arrangements for your pilgrimage.",
    trainBooking: "Train Booking Assistance",
    trainDescription: "Planning a spiritual journey by train? Contact our team for assistance with your railway travel requirements.",
    sendAnEnquiry: "Send an Enquiry",
    callNow: "Call Now",
    transportNote: "Transport services are enquiry-based and subject to availability. This is not a live ticket booking service.",
    travelInspiration: "SACRED PLACES AND BEAUTIFUL MEMORIES",
    placesExplore: "Glimpses of Divine Destinations",
    galleryDescription: "Every temple has a story, every sacred place brings peace, and every pilgrimage creates memories to cherish.",
    moreImages: "More Images",
    backToTravel: "Back to SGV Travels",
    allTravelPhotos: "Travel Memories",
    galleryLoading: "Loading gallery...",
    planNextTrip: "BEGIN YOUR PILGRIMAGE",
    tellUs: "Where would",
    wantToGo: "you like to seek blessings?",
    bookingDescription: "Planning a visit to a sacred temple or pilgrimage destination? Share your travel requirements and let our team help organise your journey.",
    personalAssistance: "Personal assistance from our travel organisers",
    sendAnEnquiryTitle: "Plan Your Sacred Journey",
    shareDetails: "Share your details and pilgrimage travel requirements.",
    yourName: "Your Name",
    enterName: "Enter your name",
    phoneNumber: "Phone Number",
    enterPhone: "Enter your phone number",
    tourService: "Tour Package / Service",
    selectPackage: "Select a tour package or service",
    busTrain: "Bus / Train Assistance",
    otherEnquiry: "Other Enquiry",
    travellers: "Number of Travellers",
    message: "Your Message",
    travelPlans: "Tell us about your pilgrimage plans, destination or preferred travel dates...",
    submitting: "Submitting...",
    submitEnquiry: "Submit Enquiry on WhatsApp",
    enquirySentTo: "WhatsApp will open with your enquiry details. Review the message and tap Send to contact our team.",
    thankYou: "Thank You!",
    enquirySuccess: "Your enquiry has been submitted successfully. Our team will contact you soon to help plan your journey.",
    submitAnother: "Submit Another Enquiry",
    planJourney: "Your Sacred Journey Awaits",
    contactText: "May your journey be filled with devotion, peace and divine blessings. Contact us to plan your next pilgrimage.",
    contactText2: "Share your travel requirements and our team will be happy to assist you.",
    exploreExperienceRemember: "Travel with Faith. Journey with Devotion. Return with Blessings.",
    allRights: "All rights reserved.",
    contactDates: "Contact for dates",
    contactPrice: "Contact for price",
    destinationNotSpecified: "Destination not specified",
    contactDetails: "Contact for details",
    untitledPackage: "Untitled package",
    upcoming: "Upcoming",
    ongoing: "Ongoing",
    completed: "Completed",
    nextTripStatus: "Next Trip",
    selectStatus: "Select a package status to explore tours",
    backToStatuses: "Change Status",
    noStatusPackages: "No packages found in this category.",
    allPackages: "All Packages",
    pilgrimage: "Pilgrimage",
    honeymoon: "Honeymoon",
    family: "Family",
    friendsGroup: "Friends & Group",
    domestic: "Domestic",
    customized: "Customized",
    packageDetails: "Tour Package Details",
    contactSGV: "Contact Our Travel Team",
    packageContact: "Package Contact Number",
    call: "Call",
    enquireAboutPackage: "Enquire About This Tour",
    confirmDetails: "Contact Sri Guru Vishwanatheshwara Travel to confirm tour dates, availability and final pricing.",
    previousPhoto: "Previous photo",
    nextPhoto: "Next photo",
    close: "Close",
    selectedPackage: "Selected Package",
    selectedService: "Selected Service",
    other: "Other Enquiry",
    busTrainService: "Bus / Train Assistance",
    unableLoad: "Unable to load tour packages.",
    invalidData: "Invalid package data received.",
    connectionError: "Could not connect to the packages server.",
    submitError: "Your enquiry could not be submitted. Please try again.",
    connectionSubmitError: "Could not connect to Sri Guru Vishwanatheshwara Travel. Please check your connection and try again.",
    footerTagline: "A JOURNEY OF FAITH AND DEVOTION",
    footerCountry: "SRI GURU VISHWANATHESHWARA TRAVEL — INDIA",
    footerBlessing: "May the blessings of the Divine guide every journey.",
    welcomeSubtitle: "A trusted companion for your sacred journeys.",
    devotionalLine: "With divine blessings, every destination becomes a beautiful experience.",
    flightBooking: "Flight Booking Assistance",
    flightDescription: "Planning to travel by air? Share your route and travel details. Our team will contact you to assist with flight options and booking enquiries.",
    flightService: "Flight Booking Assistance",
    fromCity: "From (Departure City)",
    toCity: "To (Destination City)",
    departureDate: "Departure Date",
    tripType: "Trip Type",
    oneWay: "One Way",
    roundTrip: "Round Trip",
    returnDate: "Return Date",
    travelClass: "Travel Class",
    economy: "Economy",
    premiumEconomy: "Premium Economy",
    business: "Business",
    firstClass: "First Class",
    flightDetails: "Enter your flight travel details.",
    chooseTripType: "Select trip type",
  },
  kn: {
    language: "language",
    home: "ಮುಖಪುಟ",
    about: "ನಮ್ಮ ಬಗ್ಗೆ",
    packages: "ಯಾತ್ರಾ ಪ್ಯಾಕೇಜ್‌ಗಳು",
    services: "ಸೇವೆಗಳು",
    gallery: "ಚಿತ್ರಗಳು",
    contact: "ಸಂಪರ್ಕಿಸಿ",
    enquireNow: "ಯಾತ್ರೆಗಾಗಿ ವಿಚಾರಿಸಿ",
    brandName: "ಶ್ರೀ ಗುರು ವಿಶ್ವನಾಥೇಶ್ವರ ಟ್ರಾವೆಲ್ಸ್",
    brandShort: "SGV TRAVELS",
    yourJourney: "ॐ ಭಕ್ತಿ ಮತ್ತು ನಂಬಿಕೆಯ ಪವಿತ್ರ ಯಾತ್ರೆ ॐ",
    nextTrip: "ನಿಮ್ಮ ಪವಿತ್ರ ಯಾತ್ರೆ",
    startsHere: "ಇಲ್ಲಿಂದ ಆರಂಭವಾಗಲಿ",
    welcomeText: "ದೈವಿಕ ಆಶೀರ್ವಾದದೊಂದಿಗೆ ನಿಮ್ಮ ಪ್ರತಿಯೊಂದು ಪ್ರಯಾಣವೂ ಶಾಂತಿ, ಸಂತೋಷ ಮತ್ತು ಸುಂದರ ನೆನಪುಗಳನ್ನು ತರಲಿ. ಭಕ್ತಿ, ನಂಬಿಕೆ ಮತ್ತು ಆರಾಮದಾಯಕ ಪ್ರಯಾಣದೊಂದಿಗೆ ನಮ್ಮ ಜೊತೆ ಸಾಗಿರಿ.",
    welcomeBlessing: "ನಿಮ್ಮ ಪ್ರತಿಯೊಂದು ಹೆಜ್ಜೆಯ ಮೇಲೂ ದೇವರ ಕೃಪೆ ಇರಲಿ.",
    exploreJourneys: "ಪವಿತ್ರ ಯಾತ್ರೆಗಳನ್ನು ನೋಡಿ",
    exploreExperience: "ಭಕ್ತಿ · ನಂಬಿಕೆ · ದೈವಿಕ ಅನುಭವ",
    discoverAdventure: "ಪವಿತ್ರ ಸ್ಥಳಗಳನ್ನು ಅನ್ವೇಷಿಸಿ",
    findJourney: "ಪ್ರತಿಯೊಂದು ಪವಿತ್ರ ಯಾತ್ರೆ",
    worthTaking: "ಭಕ್ತಿಯಿಂದ ಆರಂಭವಾಗುತ್ತದೆ.",
    heroText: "ಪ್ರಸಿದ್ಧ ದೇವಾಲಯಗಳಿಂದ ಪವಿತ್ರ ಯಾತ್ರಾ ಸ್ಥಳಗಳವರೆಗೆ, ಭಕ್ತಿ, ಆರಾಮ ಮತ್ತು ಸುಂದರ ಅನುಭವಗಳಿಂದ ಕೂಡಿದ ಪ್ರಯಾಣವನ್ನು ನಮ್ಮೊಂದಿಗೆ ಅನುಭವಿಸಿ.",
    explorePackages: "ಯಾತ್ರಾ ಪ್ಯಾಕೇಜ್‌ಗಳನ್ನು ನೋಡಿ",
    findDestination: "ನಿಮ್ಮ ಪವಿತ್ರ ಯಾತ್ರೆಯ ತಾಣ",
    exploreWithSGV: "ಭಕ್ತಿಯೊಂದಿಗೆ ಪ್ರಯಾಣಿಸಿ",
    goodCompany: "ಪವಿತ್ರ ಸ್ಥಳಗಳು. ನೆಮ್ಮದಿಯ ಪ್ರಯಾಣ. ದೈವಿಕ ನೆನಪುಗಳು.",
    discoverStory: "ನಮ್ಮ ಬಗ್ಗೆ ತಿಳಿಯಿರಿ",
    exploreWithUs: "ನಮ್ಮ ಯಾತ್ರಾ ಪ್ಯಾಕೇಜ್‌ಗಳನ್ನು ಅನ್ವೇಷಿಸಿ",
    availablePackages: "ನಮ್ಮ ಯಾತ್ರಾ ಪ್ಯಾಕೇಜ್‌ಗಳು",
    packagesDescription: "ಪವಿತ್ರ ದೇವಾಲಯಗಳು ಮತ್ತು ಧಾರ್ಮಿಕ ಸ್ಥಳಗಳಿಗೆ ನಾವು ಆಯೋಜಿಸಿರುವ ಯಾತ್ರಾ ಪ್ಯಾಕೇಜ್‌ಗಳನ್ನು ನೋಡಿ.",
    loadingPackages: "ಯಾತ್ರಾ ಪ್ಯಾಕೇಜ್‌ಗಳನ್ನು ಲೋಡ್ ಮಾಡಲಾಗುತ್ತಿದೆ...",
    tryAgain: "ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ",
    noPackages: "ಪ್ರಸ್ತುತ ಯಾವುದೇ ಯಾತ್ರಾ ಪ್ಯಾಕೇಜ್‌ಗಳು ಲಭ್ಯವಿಲ್ಲ. ದಯವಿಟ್ಟು ನಂತರ ಪರಿಶೀಲಿಸಿ ಅಥವಾ ನಮ್ಮನ್ನು ಸಂಪರ್ಕಿಸಿ.",
    sendEnquiry: "ವಿಚಾರಣೆ ಕಳುಹಿಸಿ",
    packageImageUnavailable: "ಪ್ಯಾಕೇಜ್ ಚಿತ್ರ ಲಭ್ಯವಿಲ್ಲ",
    photo: "ಚಿತ್ರ",
    packagePrice: "ಯಾತ್ರಾ ಪ್ಯಾಕೇಜ್ ಬೆಲೆ",
    viewDetails: "ವಿವರಗಳನ್ನು ನೋಡಿ",
    aboutSGV: "ಶ್ರೀ ಗುರು ವಿಶ್ವನಾಥೇಶ್ವರ ಟ್ರಾವೆಲ್ಸ್ ಬಗ್ಗೆ",
    travelTogether: "ಭಕ್ತಿಯೊಂದಿಗೆ ಪ್ರಯಾಣಿಸಿ.",
    discoverMore: "ದೈವಿಕ ಆಶೀರ್ವಾದದೊಂದಿಗೆ ಮರಳಿ.",
    aboutText: "ಶ್ರೀ ಗುರು ವಿಶ್ವನಾಥೇಶ್ವರ ಟ್ರಾವೆಲ್ಸ್‌ನಲ್ಲಿ ಪ್ರತಿಯೊಂದು ಯಾತ್ರೆಯೂ ಕೇವಲ ಪ್ರಯಾಣವಲ್ಲ ಎಂದು ನಾವು ನಂಬುತ್ತೇವೆ. ಅದು ದೇವರ ಆಶೀರ್ವಾದ ಪಡೆಯಲು, ಮನಸ್ಸಿಗೆ ಶಾಂತಿ ಕಂಡುಕೊಳ್ಳಲು ಮತ್ತು ಕುಟುಂಬದವರೊಂದಿಗೆ ಸುಂದರ ನೆನಪುಗಳನ್ನು ಸೃಷ್ಟಿಸಲು ಒಂದು ಅವಕಾಶ. ಪವಿತ್ರ ದೇವಾಲಯಗಳು ಮತ್ತು ಧಾರ್ಮಿಕ ಸ್ಥಳಗಳಿಗೆ ಆರಾಮದಾಯಕ ಹಾಗೂ ವ್ಯವಸ್ಥಿತ ಯಾತ್ರೆಗಳನ್ನು ಆಯೋಜಿಸುವುದು ನಮ್ಮ ಉದ್ದೇಶ.",
    getInTouch: "ಸಂಪರ್ಕಿಸಿ",
    travelMadeEasier: "ನಿಮ್ಮ ಯಾತ್ರೆ ನಮ್ಮ ಜವಾಬ್ದಾರಿ",
    travelAssistance: "ನಮ್ಮ ಪ್ರಯಾಣ ಸೇವೆಗಳು",
    servicesDescription: "ನಿಮ್ಮ ಪವಿತ್ರ ಯಾತ್ರೆಯನ್ನು ಆರಾಮದಾಯಕವಾಗಿಸಲು ಪ್ರಯಾಣ ಯೋಜನೆ ಮತ್ತು ಸಾರಿಗೆ ವ್ಯವಸ್ಥೆಯಲ್ಲಿ ನಾವು ಸಹಾಯ ಮಾಡುತ್ತೇವೆ.",
    busBooking: "ಬಸ್ ಪ್ರಯಾಣ ಸಹಾಯ",
    busDescription: "ಕುಟುಂಬದವರು ಮತ್ತು ಭಕ್ತರೊಂದಿಗೆ ಒಟ್ಟಿಗೆ ಯಾತ್ರೆ ಮಾಡಿ. ಬಸ್ ಪ್ರಯಾಣದ ವ್ಯವಸ್ಥೆಗಾಗಿ ನಮ್ಮ ತಂಡವನ್ನು ಸಂಪರ್ಕಿಸಿ.",
    trainBooking: "ರೈಲು ಪ್ರಯಾಣ ಸಹಾಯ",
    trainDescription: "ರೈಲಿನಲ್ಲಿ ಪವಿತ್ರ ಯಾತ್ರೆ ಮಾಡಲು ಬಯಸುವಿರಾ? ರೈಲು ಪ್ರಯಾಣದ ವ್ಯವಸ್ಥೆಗಾಗಿ ನಮ್ಮನ್ನು ಸಂಪರ್ಕಿಸಿ.",
    sendAnEnquiry: "ವಿಚಾರಣೆ ಕಳುಹಿಸಿ",
    callNow: "ಈಗ ಕರೆ ಮಾಡಿ",
    transportNote: "ಸಾರಿಗೆ ಸೇವೆಗಳು ವಿಚಾರಣೆ ಮತ್ತು ಲಭ್ಯತೆಯ ಆಧಾರದ ಮೇಲೆ ಇರುತ್ತವೆ. ಇದು ನೇರ ಟಿಕೆಟ್ ಬುಕ್ಕಿಂಗ್ ಸೇವೆಯಲ್ಲ.",
    travelInspiration: "ಪವಿತ್ರ ಸ್ಥಳಗಳು ಮತ್ತು ಸುಂದರ ನೆನಪುಗಳು",
    placesExplore: "ದೈವಿಕ ಸ್ಥಳಗಳ ಸುಂದರ ನೋಟ",
    galleryDescription: "ಪ್ರತಿಯೊಂದು ದೇವಾಲಯಕ್ಕೂ ತನ್ನದೇ ಆದ ಇತಿಹಾಸವಿದೆ. ಪ್ರತಿಯೊಂದು ಪವಿತ್ರ ಸ್ಥಳವೂ ಮನಸ್ಸಿಗೆ ಶಾಂತಿ ನೀಡುತ್ತದೆ.",
    moreImages: "ಇನ್ನಷ್ಟು ಚಿತ್ರಗಳು",
    backToTravel: "SGV ಟ್ರಾವೆಲ್ಸ್‌ಗೆ ಹಿಂತಿರುಗಿ",
    allTravelPhotos: "ಪ್ರಯಾಣದ ನೆನಪುಗಳು",
    galleryLoading: "ಚಿತ್ರಗಳನ್ನು ಲೋಡ್ ಮಾಡಲಾಗುತ್ತಿದೆ...",
    planNextTrip: "ನಿಮ್ಮ ಪವಿತ್ರ ಯಾತ್ರೆಯನ್ನು ಆರಂಭಿಸಿ",
    tellUs: "ನೀವು ಎಲ್ಲಿಗೆ",
    wantToGo: "ಯಾತ್ರೆ ಮಾಡಲು ಬಯಸುತ್ತೀರಿ?",
    bookingDescription: "ಪವಿತ್ರ ದೇವಾಲಯ ಅಥವಾ ಧಾರ್ಮಿಕ ಸ್ಥಳಕ್ಕೆ ಭೇಟಿ ನೀಡಲು ಯೋಜಿಸುತ್ತಿದ್ದೀರಾ? ನಿಮ್ಮ ಪ್ರಯಾಣದ ವಿವರಗಳನ್ನು ಹಂಚಿಕೊಳ್ಳಿ. ನಮ್ಮ ತಂಡವು ಯಾತ್ರೆಯನ್ನು ಯೋಜಿಸಲು ಸಹಾಯ ಮಾಡುತ್ತದೆ.",
    personalAssistance: "ನಮ್ಮ ಪ್ರಯಾಣ ಸಂಘಟಕರಿಂದ ವೈಯಕ್ತಿಕ ಸಹಾಯ",
    sendAnEnquiryTitle: "ನಿಮ್ಮ ಪವಿತ್ರ ಯಾತ್ರೆಯನ್ನು ಯೋಜಿಸಿ",
    shareDetails: "ನಿಮ್ಮ ವಿವರಗಳು ಮತ್ತು ಯಾತ್ರೆಯ ಅಗತ್ಯಗಳನ್ನು ಹಂಚಿಕೊಳ್ಳಿ.",
    yourName: "ನಿಮ್ಮ ಹೆಸರು",
    enterName: "ನಿಮ್ಮ ಹೆಸರನ್ನು ನಮೂದಿಸಿ",
    phoneNumber: "ದೂರವಾಣಿ ಸಂಖ್ಯೆ",
    enterPhone: "ನಿಮ್ಮ ದೂರವಾಣಿ ಸಂಖ್ಯೆಯನ್ನು ನಮೂದಿಸಿ",
    tourService: "ಯಾತ್ರಾ ಪ್ಯಾಕೇಜ್ / ಸೇವೆ",
    selectPackage: "ಯಾತ್ರಾ ಪ್ಯಾಕೇಜ್ ಅಥವಾ ಸೇವೆಯನ್ನು ಆಯ್ಕೆಮಾಡಿ",
    busTrain: "ಬಸ್ / ರೈಲು ಪ್ರಯಾಣ ಸಹಾಯ",
    otherEnquiry: "ಇತರೆ ವಿಚಾರಣೆ",
    travellers: "ಪ್ರಯಾಣಿಕರ ಸಂಖ್ಯೆ",
    message: "ನಿಮ್ಮ ಸಂದೇಶ",
    travelPlans: "ನಿಮ್ಮ ಯಾತ್ರೆಯ ಯೋಜನೆ, ಸ್ಥಳ ಅಥವಾ ಪ್ರಯಾಣದ ದಿನಾಂಕಗಳನ್ನು ತಿಳಿಸಿ...",
    submitting: "ಕಳುಹಿಸಲಾಗುತ್ತಿದೆ...",
    submitEnquiry: "WhatsApp ಮೂಲಕ ವಿಚಾರಣೆ ಕಳುಹಿಸಿ",
    enquirySentTo: "ನಿಮ್ಮ ವಿಚಾರಣೆಯ ವಿವರಗಳೊಂದಿಗೆ WhatsApp ತೆರೆಯುತ್ತದೆ. ಸಂದೇಶವನ್ನು ಪರಿಶೀಲಿಸಿ ಕಳುಹಿಸಿ ಒತ್ತಿರಿ.",
    thankYou: "ಧನ್ಯವಾದಗಳು!",
    enquirySuccess: "ನಿಮ್ಮ ವಿಚಾರಣೆ ಯಶಸ್ವಿಯಾಗಿ ಸಲ್ಲಿಸಲಾಗಿದೆ. ನಮ್ಮ ತಂಡವು ಶೀಘ್ರದಲ್ಲೇ ನಿಮ್ಮ ಯಾತ್ರೆಯ ಬಗ್ಗೆ ಸಂಪರ್ಕಿಸುತ್ತದೆ.",
    submitAnother: "ಮತ್ತೊಂದು ವಿಚಾರಣೆ ಸಲ್ಲಿಸಿ",
    planJourney: "ನಿಮ್ಮ ಪವಿತ್ರ ಯಾತ್ರೆ ನಿಮಗಾಗಿ ಕಾಯುತ್ತಿದೆ",
    contactText: "ನಿಮ್ಮ ಯಾತ್ರೆಯು ಭಕ್ತಿ, ಶಾಂತಿ ಮತ್ತು ದೈವಿಕ ಆಶೀರ್ವಾದಗಳಿಂದ ಕೂಡಿರಲಿ. ನಿಮ್ಮ ಮುಂದಿನ ಯಾತ್ರೆಯನ್ನು ಯೋಜಿಸಲು ನಮ್ಮನ್ನು ಸಂಪರ್ಕಿಸಿ.",
    contactText2: "ನಿಮ್ಮ ಪ್ರಯಾಣದ ವಿವರಗಳನ್ನು ಹಂಚಿಕೊಳ್ಳಿ. ನಮ್ಮ ತಂಡವು ಸಂತೋಷದಿಂದ ಸಹಾಯ ಮಾಡುತ್ತದೆ.",
    exploreExperienceRemember: "ಭಕ್ತಿಯಿಂದ ಪ್ರಯಾಣಿಸಿ. ನಂಬಿಕೆಯಿಂದ ಸಾಗಿರಿ. ಆಶೀರ್ವಾದದೊಂದಿಗೆ ಮರಳಿ.",
    allRights: "ಎಲ್ಲ ಹಕ್ಕುಗಳನ್ನು ಕಾಯ್ದಿರಿಸಲಾಗಿದೆ.",
    contactDates: "ದಿನಾಂಕಗಳಿಗಾಗಿ ಸಂಪರ್ಕಿಸಿ",
    contactPrice: "ಬೆಲೆಗಾಗಿ ಸಂಪರ್ಕಿಸಿ",
    destinationNotSpecified: "ಪ್ರಯಾಣದ ಸ್ಥಳವನ್ನು ನಮೂದಿಸಿಲ್ಲ",
    contactDetails: "ವಿವರಗಳಿಗಾಗಿ ಸಂಪರ್ಕಿಸಿ",
    untitledPackage: "ಹೆಸರಿಲ್ಲದ ಪ್ಯಾಕೇಜ್",
    upcoming: "ಮುಂಬರುವ",
    ongoing: "ನಡೆಯುತ್ತಿದೆ",
    completed: "ಪೂರ್ಣಗೊಂಡಿದೆ",
    nextTripStatus: "ಮುಂದಿನ ಯಾತ್ರೆ",
    selectStatus: "ಯಾತ್ರಾ ಪ್ಯಾಕೇಜ್‌ಗಳನ್ನು ನೋಡಲು ಸ್ಥಿತಿಯನ್ನು ಆಯ್ಕೆಮಾಡಿ",
    backToStatuses: "ಸ್ಥಿತಿಯನ್ನು ಬದಲಾಯಿಸಿ",
    noStatusPackages: "ಈ ವಿಭಾಗದಲ್ಲಿ ಯಾವುದೇ ಪ್ಯಾಕೇಜ್‌ಗಳು ಲಭ್ಯವಿಲ್ಲ.",
    allPackages: "ಎಲ್ಲಾ ಪ್ಯಾಕೇಜ್‌ಗಳು",
    pilgrimage: "ತೀರ್ಥಯಾತ್ರೆ",
    honeymoon: "ಹನಿಮೂನ್",
    family: "ಕುಟುಂಬ",
    friendsGroup: "ಸ್ನೇಹಿತರು ಮತ್ತು ಗುಂಪು",
    domestic: "ದೇಶೀಯ ಪ್ರವಾಸ",
    customized: "ವೈಯಕ್ತಿಕಗೊಳಿಸಿದ",
    packageDetails: "ಯಾತ್ರಾ ಪ್ಯಾಕೇಜ್ ವಿವರಗಳು",
    contactSGV: "ನಮ್ಮ ಪ್ರಯಾಣ ತಂಡವನ್ನು ಸಂಪರ್ಕಿಸಿ",
    packageContact: "ಪ್ಯಾಕೇಜ್ ಸಂಪರ್ಕ ಸಂಖ್ಯೆ",
    call: "ಕರೆ ಮಾಡಿ",
    enquireAboutPackage: "ಈ ಯಾತ್ರೆಯ ಬಗ್ಗೆ ವಿಚಾರಿಸಿ",
    confirmDetails: "ಯಾತ್ರೆಯ ದಿನಾಂಕ, ಲಭ್ಯತೆ ಮತ್ತು ಅಂತಿಮ ಬೆಲೆಯನ್ನು ಖಚಿತಪಡಿಸಲು ನಮ್ಮನ್ನು ಸಂಪರ್ಕಿಸಿ.",
    previousPhoto: "ಹಿಂದಿನ ಚಿತ್ರ",
    nextPhoto: "ಮುಂದಿನ ಚಿತ್ರ",
    close: "ಮುಚ್ಚಿ",
    selectedPackage: "ಆಯ್ಕೆ ಮಾಡಿದ ಪ್ಯಾಕೇಜ್",
    selectedService: "ಆಯ್ಕೆ ಮಾಡಿದ ಸೇವೆ",
    other: "ಇತರೆ ವಿಚಾರಣೆ",
    busTrainService: "ಬಸ್ / ರೈಲು ಪ್ರಯಾಣ ಸಹಾಯ",
    unableLoad: "ಯಾತ್ರಾ ಪ್ಯಾಕೇಜ್‌ಗಳನ್ನು ಲೋಡ್ ಮಾಡಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ.",
    invalidData: "ತಪ್ಪಾದ ಪ್ಯಾಕೇಜ್ ಮಾಹಿತಿ ಬಂದಿದೆ.",
    connectionError: "ಪ್ಯಾಕೇಜ್ ಸರ್ವರ್‌ಗೆ ಸಂಪರ್ಕಿಸಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ.",
    submitError: "ನಿಮ್ಮ ವಿಚಾರಣೆಯನ್ನು ಸಲ್ಲಿಸಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ. ದಯವಿಟ್ಟು ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ.",
    connectionSubmitError: "ನಮ್ಮ ಟ್ರಾವೆಲ್ಸ್‌ಗೆ ಸಂಪರ್ಕಿಸಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ. ನಿಮ್ಮ ಇಂಟರ್ನೆಟ್ ಸಂಪರ್ಕವನ್ನು ಪರಿಶೀಲಿಸಿ.",
    footerTagline: "ಭಕ್ತಿ ಮತ್ತು ನಂಬಿಕೆಯ ಪವಿತ್ರ ಯಾತ್ರೆ",
    footerCountry: "ಶ್ರೀ ಗುರು ವಿಶ್ವನಾಥೇಶ್ವರ ಟ್ರಾವೆಲ್ಸ್ — ಭಾರತ",
    footerBlessing: "ನಿಮ್ಮ ಪ್ರತಿಯೊಂದು ಪ್ರಯಾಣಕ್ಕೂ ದೇವರ ಆಶೀರ್ವಾದ ಇರಲಿ.",
    welcomeSubtitle: "ನಿಮ್ಮ ಪವಿತ್ರ ಯಾತ್ರೆಯ ನಂಬಿಕೆಯ ಸಂಗಾತಿ.",
    devotionalLine: "ದೈವಿಕ ಆಶೀರ್ವಾದದೊಂದಿಗೆ ಪ್ರತಿಯೊಂದು ಸ್ಥಳವೂ ಸುಂದರ ಅನುಭವವಾಗಲಿ.",
    flightBooking: "ವಿಮಾನ ಪ್ರಯಾಣ ಸಹಾಯ",
    flightDescription: "ವಿಮಾನದಲ್ಲಿ ಪ್ರಯಾಣಿಸಲು ಯೋಜಿಸುತ್ತಿದ್ದೀರಾ? ನಿಮ್ಮ ಪ್ರಯಾಣದ ವಿವರಗಳನ್ನು ಹಂಚಿಕೊಳ್ಳಿ. ವಿಮಾನ ಆಯ್ಕೆಗಳು ಮತ್ತು ಬುಕ್ಕಿಂಗ್ ವಿಚಾರಣೆಗಾಗಿ ನಮ್ಮ ತಂಡ ನಿಮ್ಮನ್ನು ಸಂಪರ್ಕಿಸುತ್ತದೆ.",
    flightService: "ವಿಮಾನ ಬುಕ್ಕಿಂಗ್ ಸಹಾಯ",
    fromCity: "ಎಲ್ಲಿಂದ (ನಿರ್ಗಮನ ನಗರ)",
    toCity: "ಎಲ್ಲಿಗೆ (ಗಮ್ಯಸ್ಥಾನ ನಗರ)",
    departureDate: "ನಿರ್ಗಮನ ದಿನಾಂಕ",
    tripType: "ಪ್ರಯಾಣದ ವಿಧ",
    oneWay: "ಒಂದು ಮಾರ್ಗ",
    roundTrip: "ಹೋಗಿ ಬರುವ ಪ್ರಯಾಣ",
    returnDate: "ಹಿಂತಿರುಗುವ ದಿನಾಂಕ",
    travelClass: "ಪ್ರಯಾಣದ ವರ್ಗ",
    economy: "ಎಕಾನಮಿ",
    premiumEconomy: "ಪ್ರೀಮಿಯಂ ಎಕಾನಮಿ",
    business: "ಬಿಸಿನೆಸ್",
    firstClass: "ಫಸ್ಟ್ ಕ್ಲಾಸ್",
    flightDetails: "ನಿಮ್ಮ ವಿಮಾನ ಪ್ರಯಾಣದ ವಿವರಗಳನ್ನು ನಮೂದಿಸಿ.",
    chooseTripType: "ಪ್ರಯಾಣದ ವಿಧವನ್ನು ಆಯ್ಕೆಮಾಡಿ",
  },
  hi: {
    language: "language",
    home: "होम",
    about: "हमारे बारे में",
    packages: "तीर्थ यात्रा पैकेज",
    services: "सेवाएँ",
    gallery: "गैलरी",
    contact: "संपर्क",
    enquireNow: "यात्रा की जानकारी लें",
    brandName: "श्री गुरु विश्वनाथेश्वर ट्रैवल",
    brandShort: "SGV TRAVELS",
    yourJourney: "ॐ आस्था और भक्ति की पवित्र यात्रा ॐ",
    nextTrip: "आपकी पवित्र यात्रा",
    startsHere: "यहाँ से शुरू होती है",
    welcomeText: "ईश्वर के आशीर्वाद से आपकी हर यात्रा शांति, खुशी और सुंदर यादें लेकर आए। विश्वास, आराम और भक्ति के साथ हमारे साथ यात्रा करें।",
    welcomeBlessing: "आपकी यात्रा का हर कदम ईश्वर की कृपा से धन्य हो।",
    exploreJourneys: "पवित्र यात्राएँ देखें",
    exploreExperience: "आस्था · भक्ति · दिव्य अनुभव",
    discoverAdventure: "पवित्र स्थलों की खोज करें",
    findJourney: "हर तीर्थ यात्रा",
    worthTaking: "आस्था से शुरू होती है।",
    heroText: "प्राचीन मंदिरों से लेकर पवित्र तीर्थ स्थलों तक, हम आपके लिए भक्ति, आराम और यादगार अनुभवों से भरी यात्राएँ आयोजित करते हैं।",
    explorePackages: "यात्रा पैकेज देखें",
    findDestination: "आपकी पवित्र यात्रा का अगला पड़ाव",
    exploreWithSGV: "आस्था के साथ यात्रा करें",
    goodCompany: "पवित्र स्थान। शांतिपूर्ण यात्रा। दिव्य यादें।",
    discoverStory: "हमारी कहानी जानें",
    exploreWithUs: "हमारी तीर्थ यात्राएँ देखें",
    availablePackages: "हमारे यात्रा पैकेज",
    packagesDescription: "पवित्र मंदिरों और धार्मिक स्थलों के लिए हमारे द्वारा आयोजित तीर्थ यात्रा पैकेज देखें।",
    loadingPackages: "यात्रा पैकेज लोड हो रहे हैं...",
    tryAgain: "फिर से कोशिश करें",
    noPackages: "फिलहाल कोई यात्रा पैकेज उपलब्ध नहीं है। कृपया बाद में देखें या अपनी तीर्थ यात्रा के लिए हमसे संपर्क करें।",
    sendEnquiry: "पूछताछ भेजें",
    packageImageUnavailable: "पैकेज की तस्वीर उपलब्ध नहीं है",
    photo: "तस्वीर",
    packagePrice: "यात्रा पैकेज की कीमत",
    viewDetails: "विवरण देखें",
    aboutSGV: "श्री गुरु विश्वनाथेश्वर ट्रैवल के बारे में",
    travelTogether: "भक्ति के साथ यात्रा करें।",
    discoverMore: "आशीर्वाद लेकर लौटें।",
    aboutText: "श्री गुरु विश्वनाथेश्वर ट्रैवल में हम मानते हैं कि हर तीर्थ यात्रा केवल एक सफर नहीं है। यह ईश्वर का आशीर्वाद पाने, मन की शांति अनुभव करने और परिवार के साथ सुंदर यादें बनाने का अवसर है। हमारा उद्देश्य श्रद्धालुओं के लिए पवित्र मंदिरों और धार्मिक स्थलों की आरामदायक और सुव्यवस्थित यात्राएँ आयोजित करना है।",
    getInTouch: "संपर्क करें",
    travelMadeEasier: "आपकी यात्रा, हमारी जिम्मेदारी",
    travelAssistance: "हमारी यात्रा सेवाएँ",
    servicesDescription: "हम आपकी तीर्थ यात्रा को आरामदायक और सुविधाजनक बनाने के लिए यात्रा योजना और परिवहन व्यवस्था में सहायता करते हैं।",
    busBooking: "बस यात्रा सहायता",
    busDescription: "परिवार और अन्य श्रद्धालुओं के साथ यात्रा करें। अपनी तीर्थ यात्रा के लिए बस व्यवस्था हेतु हमारी टीम से संपर्क करें।",
    trainBooking: "ट्रेन यात्रा सहायता",
    trainDescription: "क्या आप ट्रेन से तीर्थ यात्रा की योजना बना रहे हैं? रेलवे यात्रा संबंधी सहायता के लिए हमसे संपर्क करें।",
    sendAnEnquiry: "पूछताछ भेजें",
    callNow: "अभी कॉल करें",
    transportNote: "परिवहन सेवाएँ पूछताछ और उपलब्धता के आधार पर हैं। यह लाइव टिकट बुकिंग सेवा नहीं है।",
    travelInspiration: "पवित्र स्थान और सुंदर यादें",
    placesExplore: "दिव्य स्थलों की झलक",
    galleryDescription: "हर मंदिर की अपनी कहानी है। हर पवित्र स्थान मन को शांति देता है और हर तीर्थ यात्रा सुंदर यादें बनाती है।",
    moreImages: "और तस्वीरें देखें",
    backToTravel: "SGV Travels पर वापस जाएँ",
    allTravelPhotos: "यात्रा की यादें",
    galleryLoading: "गैलरी लोड हो रही है...",
    planNextTrip: "अपनी पवित्र यात्रा शुरू करें",
    tellUs: "हमें बताएँ कि आप",
    wantToGo: "कहाँ दर्शन करना चाहते हैं?",
    bookingDescription: "क्या आप किसी पवित्र मंदिर या तीर्थ स्थल की यात्रा की योजना बना रहे हैं? अपनी यात्रा की जानकारी साझा करें। हमारी टीम आपकी यात्रा आयोजित करने में मदद करेगी।",
    personalAssistance: "हमारे यात्रा आयोजकों से व्यक्तिगत सहायता",
    sendAnEnquiryTitle: "अपनी पवित्र यात्रा की योजना बनाएँ",
    shareDetails: "अपनी जानकारी और तीर्थ यात्रा की आवश्यकताएँ साझा करें।",
    yourName: "आपका नाम",
    enterName: "अपना नाम दर्ज करें",
    phoneNumber: "फ़ोन नंबर",
    enterPhone: "अपना फ़ोन नंबर दर्ज करें",
    tourService: "यात्रा पैकेज / सेवा",
    selectPackage: "यात्रा पैकेज या सेवा चुनें",
    busTrain: "बस / ट्रेन सहायता",
    otherEnquiry: "अन्य पूछताछ",
    travellers: "यात्रियों की संख्या",
    message: "आपका संदेश",
    travelPlans: "अपनी तीर्थ यात्रा, गंतव्य या पसंदीदा तारीखों के बारे में बताएँ...",
    submitting: "भेजा जा रहा है...",
    submitEnquiry: "WhatsApp पर पूछताछ भेजें",
    enquirySentTo: "आपकी पूछताछ के विवरण के साथ WhatsApp खुलेगा। संदेश जाँचें और भेजें पर टैप करें।",
    thankYou: "धन्यवाद!",
    enquirySuccess: "आपकी पूछताछ सफलतापूर्वक भेज दी गई है। हमारी टीम जल्द ही आपकी यात्रा के बारे में आपसे संपर्क करेगी।",
    submitAnother: "एक और पूछताछ भेजें",
    planJourney: "आपकी पवित्र यात्रा आपका इंतज़ार कर रही है",
    contactText: "आपकी यात्रा भक्ति, शांति और ईश्वर के आशीर्वाद से भरी हो। अपनी अगली तीर्थ यात्रा की योजना बनाने के लिए हमसे संपर्क करें।",
    contactText2: "अपनी यात्रा की जानकारी साझा करें। हमारी टीम आपकी सहायता करके खुश होगी।",
    exploreExperienceRemember: "आस्था के साथ यात्रा करें। भक्ति के साथ आगे बढ़ें। आशीर्वाद लेकर लौटें।",
    allRights: "सर्वाधिकार सुरक्षित।",
    contactDates: "तारीखों के लिए संपर्क करें",
    contactPrice: "कीमत के लिए संपर्क करें",
    destinationNotSpecified: "गंतव्य की जानकारी उपलब्ध नहीं है",
    contactDetails: "जानकारी के लिए संपर्क करें",
    untitledPackage: "बिना नाम का पैकेज",
    upcoming: "आगामी",
    ongoing: "जारी है",
    completed: "पूरा हुआ",
    nextTripStatus: "अगली यात्रा",
    selectStatus: "यात्रा पैकेज देखने के लिए स्थिति चुनें",
    backToStatuses: "स्थिति बदलें",
    noStatusPackages: "इस श्रेणी में कोई पैकेज नहीं मिला।",
    allPackages: "सभी पैकेज",
    pilgrimage: "तीर्थ यात्रा",
    honeymoon: "हनीमून",
    family: "परिवार",
    friendsGroup: "दोस्त और समूह",
    domestic: "घरेलू यात्रा",
    customized: "कस्टमाइज़्ड",
    packageDetails: "यात्रा पैकेज का विवरण",
    contactSGV: "हमारी यात्रा टीम से संपर्क करें",
    packageContact: "पैकेज संपर्क नंबर",
    call: "कॉल करें",
    enquireAboutPackage: "इस यात्रा के बारे में पूछताछ करें",
    confirmDetails: "यात्रा की तारीख, उपलब्धता और अंतिम कीमत की पुष्टि के लिए हमसे संपर्क करें।",
    previousPhoto: "पिछली तस्वीर",
    nextPhoto: "अगली तस्वीर",
    close: "बंद करें",
    selectedPackage: "चुना गया पैकेज",
    selectedService: "चुनी गई सेवा",
    other: "अन्य पूछताछ",
    busTrainService: "बस / ट्रेन सहायता",
    unableLoad: "यात्रा पैकेज लोड नहीं हो सके।",
    invalidData: "गलत पैकेज जानकारी प्राप्त हुई।",
    connectionError: "पैकेज सर्वर से कनेक्ट नहीं हो सका।",
    submitError: "आपकी पूछताछ भेजी नहीं जा सकी। कृपया फिर से कोशिश करें।",
    connectionSubmitError: "श्री गुरु विश्वनाथेश्वर ट्रैवल से कनेक्ट नहीं हो सका। कृपया अपना इंटरनेट कनेक्शन जाँचें।",
    footerTagline: "आस्था और भक्ति की पवित्र यात्रा",
    footerCountry: "श्री गुरु विश्वनाथेश्वर ट्रैवल — भारत",
    footerBlessing: "आपकी हर यात्रा ईश्वर के आशीर्वाद से धन्य हो।",
    welcomeSubtitle: "आपकी पवित्र यात्रा का विश्वसनीय साथी।",
    devotionalLine: "ईश्वर के आशीर्वाद से हर स्थान एक सुंदर अनुभव बने।",
    flightBooking: "फ़्लाइट बुकिंग सहायता",
    flightDescription: "क्या आप हवाई यात्रा की योजना बना रहे हैं? अपनी यात्रा का विवरण साझा करें। फ़्लाइट विकल्पों और बुकिंग पूछताछ में सहायता के लिए हमारी टीम आपसे संपर्क करेगी।",
    flightService: "फ़्लाइट बुकिंग सहायता",
    fromCity: "कहाँ से (प्रस्थान शहर)",
    toCity: "कहाँ तक (गंतव्य शहर)",
    departureDate: "प्रस्थान की तारीख",
    tripType: "यात्रा का प्रकार",
    oneWay: "एक तरफ़",
    roundTrip: "आना-जाना",
    returnDate: "वापसी की तारीख",
    travelClass: "यात्रा श्रेणी",
    economy: "इकोनॉमी",
    premiumEconomy: "प्रीमियम इकोनॉमी",
    business: "बिज़नेस",
    firstClass: "फर्स्ट क्लास",
    flightDetails: "अपनी फ़्लाइट यात्रा का विवरण दर्ज करें।",
    chooseTripType: "यात्रा का प्रकार चुनें",
  },
};
/* =========================================
   HELPER FUNCTIONS
========================================= */
function formatDate(value, language) {
  if (value === null || value === undefined || String(value).trim() === "") {
    return translations[language].contactDates;
  }
  const input = String(value).trim();
  let date = null;
  // Google Sheets date serial number
  if (/^\d{5}(\.\d+)?$/.test(input)) {
    const serial = Number(input);
    date = new Date(Date.UTC(1899, 11, 30) + serial * 86400000);
  }
  // YYYY-MM-DD or YYYY/MM/DD
  if (!date && /^(\d{4})[-/](\d{1,2})[-/](\d{1,2})$/.test(input)) {
    const [, year, month, day] = input.match(
      /^(\d{4})[-/](\d{1,2})[-/](\d{1,2})$/
    );
    date = new Date(Number(year), Number(month) - 1, Number(day));
  }
  // DD-MM-YYYY, DD/MM/YYYY, DD.MM.YYYY
  if (!date && /^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})$/.test(input)) {
    const [, first, second, year] = input.match(
      /^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})$/
    );
    let day = Number(first);
    let month = Number(second);
    // If the first number is greater than 12, it must be the day.
    // Otherwise, interpret the date as DD/MM/YYYY.
    if (day <= 12 && month > 12) {
      [day, month] = [month, day];
    }
    date = new Date(Number(year), month - 1, day);
  }
  // Other date formats supported by JavaScript
  if (!date) {
    const parsed = new Date(input);
    if (!Number.isNaN(parsed.getTime())) {
      date = parsed;
    }
  }
  if (
    !date ||
    Number.isNaN(date.getTime()) ||
    date.getFullYear() < 1900
  ) {
    return translations[language].contactDates;
  }
  const locale =
    language === "kn" ? "kn-IN" :
    language === "hi" ? "hi-IN" :
    "en-IN";
  return date.toLocaleDateString(locale, {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}
function formatPrice(value, language) {
  if (value === null || value === undefined || value === "") {
    return translations[language].contactPrice;
  }
  const amount = Number(value);
  if (!Number.isFinite(amount)) {
    return String(value);
  }
  const locale =
    language === "kn" ? "kn-IN" :
    language === "hi" ? "hi-IN" :
    "en-IN";
  return `₹${amount.toLocaleString(locale)}`;
}
function normalizePackageCategory(value) {
  const raw = String(value || "")
    .trim()
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[–—-]/g, " ")
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .replace(/\s+/g, " ");

  if (!raw) return "uncategorized";
  if (/pilgrimage|pilgrim|yatra|spiritual|religious|temple/.test(raw)) return "pilgrimage";
  if (/honeymoon|couple/.test(raw)) return "honeymoon";
  if (/family/.test(raw)) return "family";
  if (/friends? and group|friend group|friends group|group tour/.test(raw)) return "friends_group";
  if (/domestic|all india|india tour|within india/.test(raw)) return "domestic";
  if (/custom|personalized|personalised|tailor made/.test(raw)) return "customized";
  return raw.replace(/\s+/g, "_");
}

function normalizePackage(item, language) {
  const rawStatus = String(item.status || "upcoming")
    .trim()
    .toLowerCase()
    .replace(/[\s-]+/g, "_");
  const statusAliases = {
    complete: "completed",
    finished: "completed",
    closed: "completed",
    past: "completed",
    on_going: "ongoing",
    in_progress: "ongoing",
    running: "ongoing",
    nexttrip: "next_trip",
    available: "upcoming",
    active: "upcoming",
    open: "upcoming",
    planned: "upcoming",
  };
  const normalizedStatus = statusAliases[rawStatus] || rawStatus;
  const validStatuses = ["completed", "ongoing", "next_trip", "upcoming"];
  const status = validStatuses.includes(normalizedStatus) ? normalizedStatus : "upcoming";
  const statusLabels = {
    upcoming: translations[language].upcoming,
    ongoing: translations[language].ongoing,
    next_trip: translations[language].nextTripStatus,
    completed: translations[language].completed,
  };
  const mainImage = item.photo_url || item.image || "";
  const packageGallery = Array.isArray(item.gallery)
    ? item.gallery
    : Array.isArray(item.images)
      ? item.images
      : mainImage
        ? [mainImage]
        : [];
  return {
    id: String(item.id),
    name: item.name || translations[language].untitledPackage,
    location:
      item.destination || item.location || translations[language].destinationNotSpecified,
    duration: item.duration || translations[language].contactDetails,
    date: formatDate(item.travel_date || item.date, language),
    price: formatPrice(item.price, language),
    status: statusLabels[status],
    statusKey: status,
    statusClass: status.replaceAll("_", "-"),
    categoryKey: normalizePackageCategory(
      item.package_type || item.package_category || item.category || item.tour_type || item.type
    ),
    image: mainImage,
    gallery: packageGallery,
    description: item.description || translations[language].contactDetails,
    contactNumber: item.contact_number || item.contactNumber || "",
  };
}
/* =========================================
   LANGUAGE SELECT
========================================= */
function LanguageSelect({ language, setLanguage, className = "" }) {
  return (
    <label className={`language-select ${className}`}>
      <span>{translations[language].language}</span>
      <select
        value={language}
        onChange={(e) => setLanguage(e.target.value)}
        aria-label="Select website language"
      >
        <option value="kn">ಕನ್ನಡ</option>
        <option value="en">English</option>
        <option value="hi">हिन्दी</option>
      </select>
    </label>
  );
}
/* =========================================
   HEADER
========================================= */
function Header({ onBooking, language, setLanguage }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const t = translations[language];
  const links = [
    [t.home, "#home"],
    [t.about, "#about"],
    [t.packages, "#packages"],
    [t.services, "#services"],
    [t.gallery, "#gallery"],
    [t.contact, "#contact"],
  ];
  return (
    <header className="navbar">
      <a className="brand" href="#home" aria-label="Sri Guru Vishwanatheshwara Travels - Home">
        <img
          src={logo}
          alt="Sri Guru Vishwanatheshwara Travels"
          className="brand-logo"
          style={{
            width: "clamp(42px, 5vw, 58px)",
            height: "clamp(42px, 5vw, 58px)",
            objectFit: "contain",
            display: "block",
            flexShrink: 0,
          }}
        />
        <span
          className="brand-name"
          style={{
            fontWeight: 800,
            letterSpacing: "0.04em",
            whiteSpace: "nowrap",
          }}
        >
          {t.brandShort}
        </span>
      </a>
      <div className="mobile-nav-actions">
        <LanguageSelect
          language={language}
          setLanguage={setLanguage}
          className="mobile-language-select"
        />
        <button
          type="button"
          className="mobile-menu"
          onClick={() => setMenuOpen((open) => !open)}
          aria-label={menuOpen ? "Close navigation menu" : "Open navigation menu"}
          aria-expanded={menuOpen}
          aria-controls="primary-navigation"
        >
          {menuOpen ? <X size={23} /> : <Menu size={23} />}
        </button>
      </div>
      <nav
        id="primary-navigation"
        className={menuOpen ? "nav-links open" : "nav-links"}
      >
        {links.map(([label, href]) => (
          <a key={href} href={href} onClick={() => setMenuOpen(false)}>
            {label}
          </a>
        ))}
        <LanguageSelect
          language={language}
          setLanguage={setLanguage}
          className="desktop-language-select"
        />
        <button
          type="button"
          className="nav-cta"
          onClick={() => {
            setMenuOpen(false);
            onBooking();
          }}
        >
          {t.enquireNow} <ArrowUpRight size={16} />
        </button>
      </nav>
    </header>
  );
}
/* =========================================
   WELCOME PAGE
========================================= */
function Welcome({ onExplore, language }) {
  const t = translations[language];
  return (
    <section
      className="welcome"
      style={{
        minHeight: "100vh",
        minHeight: "100svh",
        width: "100%",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        position: "relative",
        overflow: "hidden",
        textAlign: "center",
      }}
    >
      <div className="welcome-overlay" />
      <div
        className="welcome-content"
        style={{
          position: "relative",
          zIndex: 2,
          width: "min(90%, 950px)",
          margin: "0 auto",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          textAlign: "center",
        }}
      >
        <img
          src={logo}
          alt="Sri Guru Vishwanatheshwara Travels"
          className="welcome-logo"
          style={{
            display: "block",
            width: "min(78vw, 520px)",
            maxHeight: "58svh",
            height: "auto",
            objectFit: "contain",
            margin: "0 auto 22px",
          }}
        />
        <h1
          className="welcome-company-name"
          style={{
            margin: "0 auto 18px",
            maxWidth: "100%",
            fontSize: "clamp(1.15rem, 3.2vw, 2rem)",
            lineHeight: 1.25,
            fontWeight: 800,
            letterSpacing: "0.035em",
            textAlign: "center",
          }}
        >
          {t.brandName}
        </h1>
        <p className="welcome-devotional-line">
          ದೈವಿಕ ಕ್ಷೇತ್ರಗಳ ಪವಿತ್ರ ಯಾತ್ರೆ — ಭಕ್ತಿಯೊಂದಿಗೆ, ನಂಬಿಕೆಯೊಂದಿಗೆ.
        </p>
        <button
          type="button"
          className="primary-button"
          onClick={onExplore}
          style={{
            marginLeft: "auto",
            marginRight: "auto",
          }}
        >
          {t.exploreJourneys} <ArrowRight size={19} />
        </button>
      </div>
    </section>
  );
}
/* =========================================
   HERO SECTION
========================================= */
function Hero({ language }) {
  const t = translations[language];
  return (
    <section className="hero" id="home">
      <div
        className="hero-image"
        style={{
          backgroundImage: `
            linear-gradient(
              90deg,
              rgba(8, 12, 18, 0.82) 0%,
              rgba(8, 12, 18, 0.52) 48%,
              rgba(8, 12, 18, 0.16) 100%
            ),
            linear-gradient(
              0deg,
              rgba(8, 12, 18, 0.38),
              transparent 55%
            ),
            url("https://commons.wikimedia.org/wiki/Special:FilePath/Kedarnath%20Temple.jpg?width=2400")
          `,
          backgroundSize: "cover",
          backgroundPosition: "center 45%",
          backgroundRepeat: "no-repeat",
        }}
      />
      <div className="hero-content">
        <span className="eyebrow light">{t.discoverAdventure}</span>
        <h1>
          {t.findJourney}
          <br />
          {t.worthTaking}
        </h1>
        <p>{t.heroText}</p>
        <a href="#packages" className="primary-button">
          {t.explorePackages} <ArrowRight size={18} />
        </a>
      </div>
      <div className="hero-caption">{t.findDestination}</div>
    </section>
  );
}
/* =========================================
   SECTION HEADING
========================================= */
function SectionHeading({ eyebrow, title, description }) {
  return (
    <div className="section-heading">
      <span className="eyebrow">{eyebrow}</span>
      <h2>{title}</h2>
      {description && <p>{description}</p>}
    </div>
  );
}
/* =========================================
   PACKAGE CARD
========================================= */
function PackageCard({ tour, onDetails, language }) {
  const t = translations[language];
  return (
    <article className="package-card">
      <div className="package-image">
        {tour.image ? (
          <img src={tour.image} alt={tour.name} loading="lazy" />
        ) : (
          <div className="package-image-fallback">
            <Compass size={35} />
            <span>{t.packageImageUnavailable}</span>
          </div>
        )}
        <span className={`status ${tour.statusClass}`}>
          {tour.status}
        </span>
        {tour.image && (
          <span className="package-photo-count">
            <Images size={14} /> {tour.gallery.length || 1} {t.photo}
          </span>
        )}
      </div>
      <div className="package-content">
        <span className="package-location">
          <MapPin size={14} /> {tour.location}
        </span>
        <h3>{tour.name}</h3>
        <div className="package-meta">
          <span>
            <Clock3 size={15} /> {tour.duration}
          </span>
          <span>
            <CalendarDays size={15} /> {tour.date}
          </span>
        </div>
        <div className="package-bottom">
          <div>
            <small>{t.packagePrice}</small>
            <strong>{tour.price}</strong>
          </div>
          <button
            type="button"
            className="details-button"
            onClick={() => onDetails(tour)}
          >
            {t.viewDetails} <ArrowUpRight size={17} />
          </button>
        </div>
      </div>
    </article>
  );
}
/* =========================================
   PACKAGE DETAILS MODAL
========================================= */
function PackageDetails({ tour, onClose, onBooking, language }) {
  const [activeImage, setActiveImage] = useState(0);
  const t = translations[language];
  useEffect(() => {
    setActiveImage(0);
  }, [tour]);
  if (!tour) return null;
  const images = tour.gallery || [];
  const safePhone = (
    tour.contactNumber || TRAVEL_CONTACT_NUMBER
  ).replace(/[^\d+]/g, "");
  function previousImage() {
    setActiveImage((current) =>
      current === 0 ? images.length - 1 : current - 1
    );
  }
  function nextImage() {
    setActiveImage((current) =>
      current === images.length - 1 ? 0 : current + 1
    );
  }
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="details-modal"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          className="modal-close"
          onClick={onClose}
          aria-label={t.close}
        >
          <X />
        </button>
        <div className="tour-gallery">
          {images.length > 0 ? (
            <img
              className="details-cover"
              src={images[activeImage]}
              alt={`${tour.name} – photo ${activeImage + 1}`}
            />
          ) : (
            <div className="package-image-fallback">
              <Compass size={40} />
              <span>{t.packageImageUnavailable}</span>
            </div>
          )}
          {images.length > 1 && (
            <>
              <button
                type="button"
                className="gallery-arrow gallery-prev"
                onClick={previousImage}
                aria-label={t.previousPhoto}
              >
                <ChevronLeft />
              </button>
              <button
                type="button"
                className="gallery-arrow gallery-next"
                onClick={nextImage}
                aria-label={t.nextPhoto}
              >
                <ChevronRight />
              </button>
              <span className="gallery-counter">
                {activeImage + 1} / {images.length}
              </span>
            </>
          )}
        </div>
        {images.length > 1 && (
          <div className="details-thumbnails">
            {images.map((image, index) => (
              <button
                type="button"
                key={image}
                className={activeImage === index ? "active" : ""}
                onClick={() => setActiveImage(index)}
                aria-label={`${t.photo} ${index + 1}`}
              >
                <img src={image} alt="" />
              </button>
            ))}
          </div>
        )}
        <div className="details-body">
          <span className="eyebrow">{tour.location}</span>
          <h2 className="details-package-title">{tour.name}</h2>
          <p className="details-description">{tour.description}</p>
          <div className="details-facts">
            <span>
              <Clock3 /> {tour.duration}
            </span>
            <span>
              <CalendarDays /> {tour.date}
            </span>
            <span>
              <CheckCircle2 /> {tour.status}
            </span>
          </div>
          <div className="detail-section organizer-section">
            <h3>{t.contactSGV}</h3>
            <div className="organizer-row">
              <div className="organizer-contact-info">
                <strong>{t.packageContact}</strong>
                <p>{tour.contactNumber || TRAVEL_CONTACT_NUMBER}</p>
              </div>
            </div>
          </div>
          <div className="details-price">
            <div className="details-price-info">
              <small>{t.packagePrice}</small>
              <strong>{tour.price}</strong>
            </div>
            <div className="package-action-buttons">
              <a
                className="call-now-button"
                href={`tel:${safePhone}`}
                aria-label={`${t.callNow} ${tour.contactNumber || TRAVEL_CONTACT_NUMBER}`}
              >
                <span className="call-icon-box">
                  <Phone size={19} />
                </span>
                <span>{t.callNow}</span>
              </a>
              <button
                type="button"
                className="primary-button package-enquire-button"
                onClick={() => onBooking(tour)}
              >
                {t.enquireAboutPackage}
                <ArrowRight size={18} />
              </button>
            </div>
          </div>
          <p className="small-note">{t.confirmDetails}</p>
        </div>
      </div>
    </div>
  );
}
/* =========================================
   WHATSAPP BOOKING FORM
========================================= */
function Booking({ selectedTour, tours, language }) {
  const t = translations[language];
  const [form, setForm] = useState({
    name: "",
    phone: "",
    tour: selectedTour || "",
    travellers: "1",
    fromCity: "",
    toCity: "",
    departureDate: "",
    tripType: "one-way",
    returnDate: "",
    travelClass: "economy",
    message: "",
  });
  const [error, setError] = useState("");
  useEffect(() => {
    setForm((previous) => ({
      ...previous,
      tour: selectedTour || "",
    }));
    setError("");
  }, [selectedTour]);
  function updateField(e) {
    setForm((previous) => ({
      ...previous,
      [e.target.name]: e.target.value,
    }));
    setError("");
  }
  function handleSubmit(e) {
    e.preventDefault();
    setError("");
    if (form.tour === "service:flight") {
      if (!form.fromCity.trim() || !form.toCity.trim()) {
        setError("Please enter both departure and destination cities.");
        return;
      }
      if (form.fromCity.trim().toLowerCase() === form.toCity.trim().toLowerCase()) {
        setError("Departure and destination cities must be different.");
        return;
      }
      if (form.tripType === "round-trip" && (!form.returnDate || form.returnDate < form.departureDate)) {
        setError("Please choose a return date on or after the departure date.");
        return;
      }
    }
    const selectedPackage = tours.find(
      (tour) => String(tour.id) === String(form.tour)
    );
    const serviceLabels = {
      "service:bus-train": t.busTrainService,
      "service:flight": t.flightService,
      other: t.other,
    };
    const selectedDescription = selectedPackage
      ? `${t.selectedPackage}: ${selectedPackage.name}`
      : serviceLabels[form.tour]
        ? `${t.selectedService}: ${serviceLabels[form.tour]}`
        : t.destinationNotSpecified;
    const whatsappMessage = [
      `Hello ${COMPANY_NAME}, I would like to make an enquiry.`,
      "",
      `Name: ${form.name.trim()}`,
      `Phone: ${form.phone.trim()}`,
      `Tour / Service: ${selectedDescription}`,
      ...(form.tour === "service:flight" ? [
        `From: ${form.fromCity.trim()}`,
        `To: ${form.toCity.trim()}`,
        `Departure date: ${form.departureDate}`,
        `Trip type: ${form.tripType === "round-trip" ? t.roundTrip : t.oneWay}`,
        ...(form.tripType === "round-trip" && form.returnDate ? [`Return date: ${form.returnDate}`] : []),
        `Travel class: ${form.travelClass}`,
      ] : []),
      `Number of travellers: ${form.travellers}`,
      form.message.trim() ? `Message: ${form.message.trim()}` : "",
    ]
      .filter(Boolean)
      .join("\n");
    const whatsappUrl =
      `https://wa.me/91${TRAVEL_CONTACT_NUMBER}?text=${encodeURIComponent(whatsappMessage)}`;
    window.open(whatsappUrl, "_blank", "noopener,noreferrer");
  }
  return (
    <section className="booking-section" id="booking">
      <div className="booking-info">
        <span className="eyebrow light">{t.planNextTrip}</span>
        <h2>
          {t.tellUs}
          <br />
          {t.wantToGo}
        </h2>
        <p>{t.bookingDescription}</p>
        <div className="booking-promise">
          <ShieldCheck size={23} />
          <span>{t.personalAssistance}</span>
        </div>
      </div>
      <form className="booking-form" onSubmit={handleSubmit}>
        <h3>{t.sendAnEnquiryTitle}</h3>
        <p>{t.shareDetails}</p>
        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}
        <label>
          {t.yourName}
          <input
            name="name"
            value={form.name}
            onChange={updateField}
            placeholder={t.enterName}
            minLength={2}
            maxLength={150}
            required
          />
        </label>
        <label>
          {t.phoneNumber}
          <input
            name="phone"
            type="tel"
            value={form.phone}
            onChange={updateField}
            placeholder={t.enterPhone}
            minLength={7}
            maxLength={20}
            required
          />
        </label>
        <label>
          {t.tourService}
          <select
            name="tour"
            value={form.tour}
            onChange={updateField}
          >
            <option value="">{t.selectPackage}</option>
            {tours.map((tour) => (
              <option key={tour.id} value={String(tour.id)}>
                {tour.name}
              </option>
            ))}
            <option value="service:bus-train">{t.busTrain}</option>
            <option value="service:flight">{t.flightService}</option>
            <option value="other">{t.otherEnquiry}</option>
          </select>
        </label>
        {form.tour === "service:flight" && (
          <>
            <p className="form-note">{t.flightDetails}</p>
            <label>
              {t.fromCity}
              <input
                name="fromCity"
                value={form.fromCity}
                onChange={updateField}
                placeholder="e.g. Bengaluru"
                minLength={2}
                maxLength={100}
                required
              />
            </label>
            <label>
              {t.toCity}
              <input
                name="toCity"
                value={form.toCity}
                onChange={updateField}
                placeholder="e.g. Delhi"
                minLength={2}
                maxLength={100}
                required
              />
            </label>
            <label>
              {t.departureDate}
              <input
                name="departureDate"
                type="date"
                min={new Date().toISOString().split("T")[0]}
                value={form.departureDate}
                onChange={updateField}
                required
              />
            </label>
            <label>
              {t.tripType}
              <select name="tripType" value={form.tripType} onChange={updateField}>
                <option value="one-way">{t.oneWay}</option>
                <option value="round-trip">{t.roundTrip}</option>
              </select>
            </label>
            {form.tripType === "round-trip" && (
              <label>
                {t.returnDate}
                <input
                  name="returnDate"
                  type="date"
                  min={form.departureDate || new Date().toISOString().split("T")[0]}
                  value={form.returnDate}
                  onChange={updateField}
                  required
                />
              </label>
            )}
            <label>
              {t.travelClass}
              <select name="travelClass" value={form.travelClass} onChange={updateField}>
                <option value="economy">{t.economy}</option>
                <option value="premium-economy">{t.premiumEconomy}</option>
                <option value="business">{t.business}</option>
                <option value="first-class">{t.firstClass}</option>
              </select>
            </label>
          </>
        )}
        <label>
          {t.travellers}
          <input
            name="travellers"
            type="number"
            min="1"
            value={form.travellers}
            onChange={updateField}
            required
          />
        </label>
        <label>
          {t.message}
          <textarea
            name="message"
            value={form.message}
            onChange={updateField}
            placeholder={t.travelPlans}
            rows="3"
          />
        </label>
        <button
          className="primary-button submit-button"
          type="submit"
        >
          {t.submitEnquiry}
          <ArrowRight size={18} />
        </button>
        <small className="form-note">{t.enquirySentTo}</small>
      </form>
    </section>
  );
}
/* =========================================
   INSTAGRAM SVG ICON
========================================= */
function InstagramIcon({ size = 20 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect x="3" y="3" width="18" height="18" rx="5" />
      <circle cx="12" cy="12" r="4" />
      <circle cx="17.5" cy="6.5" r="0.5" fill="currentColor" />
    </svg>
  );
}
/* =========================================
   PACKAGE STATUS SELECTOR
========================================= */
function PackageStatusSelector({
  tours,
  selectedStatus,
  onSelect,
  language,
}) {
  const t = translations[language];
  const statusOptions = [
    {
      id: "completed",
      label: t.completed,
      symbol: "✓",
      color: "#64748b",
    },
    {
      id: "ongoing",
      label: t.ongoing,
      symbol: "↗",
      color: "#2563eb",
    },
    {
      id: "next_trip",
      label: t.nextTripStatus,
      symbol: "→",
      color: "#a16207",
    },
    {
      id: "upcoming",
      label: t.upcoming,
      symbol: "◷",
      color: "#15803d",
    },
  ];
  return (
    <div className="status-filter-grid">
      {statusOptions.map((option) => {
        const count = tours.filter(
          (tour) => tour.statusKey === option.id
        ).length;
        const active = selectedStatus === option.id;
        return (
          <button
            key={option.id}
            type="button"
            className={`status-filter-card ${active ? "active" : ""}`}
            onClick={() => onSelect(option.id)}
            aria-pressed={active}
            style={{
              borderColor: active ? option.color : undefined,
              background: active ? `${option.color}12` : undefined,
            }}
          >
            <span
              className="status-filter-icon"
              style={{
                color: option.color,
                background: `${option.color}18`,
              }}
            >
              {option.symbol}
            </span>
            <span className="status-filter-label">
              {option.label}
            </span>
            <span className="status-filter-count">
              {count} {count === 1 ? "Package" : "Packages"}
            </span>
          </button>
        );
      })}
    </div>
  );
}
/* =========================================
   MAIN PUBLIC WEBSITE
========================================= */
function PublicWebsite() {
  const [showWelcome, setShowWelcome] = useState(true);
  const [selectedTour, setSelectedTour] = useState(null);
  const [bookingTour, setBookingTour] = useState("");
  const [selectedGalleryIndex, setSelectedGalleryIndex] = useState(null);
  const [showFullGallery, setShowFullGallery] = useState(false);
  const [galleryPhotos, setGalleryPhotos] = useState([]);
  const [galleryLoading, setGalleryLoading] = useState(true);
  const [touchStartX, setTouchStartX] = useState(null);
  const [selectedPackageStatus, setSelectedPackageStatus] = useState(null);
  const [selectedPackageCategory, setSelectedPackageCategory] = useState("all");
  // Google Sheets package data
  const [tours, setTours] = useState(packages);
  const [packagesLoading, setPackagesLoading] = useState(true);
  const [language, setLanguageState] = useState(() => {
    try {
      const saved = localStorage.getItem("sgv-language");
      return ["kn", "en", "hi"].includes(saved) ? saved : "kn";
    } catch {
      return "kn";
    }
  });
  const t = translations[language];
  const safeTravelPhone = TRAVEL_CONTACT_NUMBER.replace(/[^\d+]/g, "");
  /* =========================================
     LOAD PACKAGES FROM GOOGLE SHEETS
  ========================================= */
  useEffect(() => {
    let active = true;
    async function fetchPackages() {
      try {
        const sheetPackages = await loadPackages();
        if (active) {
          setTours(sheetPackages);
        }
      } catch (error) {
        console.error("Google Sheets loading error:", error);
        if (active) {
          setTours(packages);
        }
      } finally {
        if (active) {
          setPackagesLoading(false);
        }
      }
    }
    fetchPackages();
    return () => {
      active = false;
    };
  }, []);
  // Load the main travel gallery independently from tour-package photos.
  useEffect(() => {
    let active = true;
    async function fetchGallery() {
      try {
        const photos = await loadGalleryPhotos();
        if (active) setGalleryPhotos(photos);
      } catch (error) {
        console.error("Google Sheets gallery loading error:", error);
        if (active) setGalleryPhotos([]);
      } finally {
        if (active) setGalleryLoading(false);
      }
    }
    fetchGallery();
    return () => {
      active = false;
    };
  }, []);
  useEffect(() => {
    if (selectedGalleryIndex === null) return undefined;
    function handleGalleryKeydown(event) {
      if (event.key === "Escape") setSelectedGalleryIndex(null);
      if (event.key === "ArrowLeft") {
        setSelectedGalleryIndex((current) =>
          current === null ? null : (current - 1 + galleryPhotos.length) % galleryPhotos.length
        );
      }
      if (event.key === "ArrowRight") {
        setSelectedGalleryIndex((current) =>
          current === null ? null : (current + 1) % galleryPhotos.length
        );
      }
    }
    window.addEventListener("keydown", handleGalleryKeydown);
    return () => window.removeEventListener("keydown", handleGalleryKeydown);
  }, [selectedGalleryIndex, galleryPhotos.length]);
  function openGalleryPhoto(index) {
    setSelectedGalleryIndex(index);
  }
  function showPreviousGalleryPhoto() {
    setSelectedGalleryIndex((current) =>
      current === null ? null : (current - 1 + galleryPhotos.length) % galleryPhotos.length
    );
  }
  function showNextGalleryPhoto() {
    setSelectedGalleryIndex((current) =>
      current === null ? null : (current + 1) % galleryPhotos.length
    );
  }
  function handleGalleryTouchEnd(event) {
    if (touchStartX === null) return;
    const deltaX = event.changedTouches[0].clientX - touchStartX;
    if (Math.abs(deltaX) > 45) {
      if (deltaX > 0) showPreviousGalleryPhoto();
      else showNextGalleryPhoto();
    }
    setTouchStartX(null);
  }
  function setLanguage(value) {
    if (!["en", "kn", "hi"].includes(value)) return;
    setLanguageState(value);
    try {
      localStorage.setItem("sgv-language", value);
    } catch {
      // Language selection still works if browser storage is unavailable.
    }
  }
  const localizedTours = tours.map((tour) =>
    normalizePackage(tour, language)
  );
  const packageCategories = [
    { id: "all", label: t.allPackages },
    { id: "pilgrimage", label: t.pilgrimage },
    { id: "honeymoon", label: t.honeymoon },
    { id: "family", label: t.family },
    { id: "friends_group", label: t.friendsGroup },
    { id: "domestic", label: t.domestic },
    { id: "customized", label: t.customized },
  ];
  const isStatusCategory =
    selectedPackageCategory === "all" || selectedPackageCategory === "pilgrimage";
  const categoryTours = selectedPackageCategory === "all"
    ? localizedTours
    : localizedTours.filter((tour) => tour.categoryKey === selectedPackageCategory);
  const filteredTours = isStatusCategory
    ? selectedPackageStatus
      ? categoryTours.filter((tour) => tour.statusKey === selectedPackageStatus)
      : []
    : categoryTours;
  const selectedStatusLabel = {
    completed: t.completed,
    ongoing: t.ongoing,
    next_trip: t.nextTripStatus,
    upcoming: t.upcoming,
  };
  function selectPackageCategory(category) {
    setSelectedPackageCategory(category);
    setSelectedPackageStatus(null);
  }
  function openBooking(selection = "") {
    const selectedValue =
      selection && typeof selection === "object"
        ? String(selection.id)
        : selection;
    setBookingTour(selectedValue || "");
    setSelectedTour(null);
    setTimeout(() => {
      document.getElementById("booking")?.scrollIntoView({
        behavior: "smooth",
      });
    }, 100);
  }
  if (showFullGallery) {
    return (
      <div className="full-gallery-page">
        <header className="full-gallery-header">
          <button
            type="button"
            className="gallery-back-button"
            onClick={() => setShowFullGallery(false)}
          >
            <ChevronLeft size={18} />
            {t.backToTravel}
          </button>
          <span className="full-gallery-brand">SGV TRAVELS</span>
        </header>
        <main className="full-gallery-main">
          <div className="full-gallery-heading">
            <span className="eyebrow">{t.travelInspiration}</span>
            <h1>{t.allTravelPhotos}</h1>
            <p>{t.galleryDescription}</p>
          </div>
          {galleryLoading ? (
            <div className="full-gallery-state">{t.galleryLoading}</div>
          ) : galleryPhotos.length ? (
            <div className="gallery-masonry-grid">
              {galleryPhotos.map((photo, index) => (
                <button
                  type="button"
                  className="gallery-masonry-item"
                  key={photo.id || photo.imageUrl}
                  onClick={() => openGalleryPhoto(index)}
                  aria-label={`${t.gallery} ${index + 1}`}
                >
                  <img src={photo.imageUrl} alt={photo.caption || photo.destination || `${t.gallery} ${index + 1}`} loading="lazy" onError={handleGalleryImageError} />
                  {(photo.caption || photo.destination) && (
                    <span className="gallery-masonry-caption">
                      {photo.caption || photo.destination}
                      {photo.caption && photo.destination ? ` · ${photo.destination}` : ""}
                    </span>
                  )}
                </button>
              ))}
            </div>
          ) : (
            <div className="full-gallery-state">No photos have been added yet.</div>
          )}
        </main>
        {selectedGalleryIndex !== null && galleryPhotos[selectedGalleryIndex] && (
          <div
            className="image-lightbox gallery-viewer"
            onClick={() => setSelectedGalleryIndex(null)}
            onTouchStart={(event) => setTouchStartX(event.touches[0].clientX)}
            onTouchEnd={handleGalleryTouchEnd}
          >
            <button
              type="button"
              className="modal-close"
              onClick={() => setSelectedGalleryIndex(null)}
              aria-label={t.close}
            >
              <X />
            </button>
            <button
              type="button"
              className="gallery-arrow gallery-prev"
              onClick={(event) => { event.stopPropagation(); showPreviousGalleryPhoto(); }}
              aria-label={t.previousPhoto}
            >
              <ChevronLeft />
            </button>
            <img
              src={galleryPhotos[selectedGalleryIndex].imageUrl}
              alt={galleryPhotos[selectedGalleryIndex].caption || t.allTravelPhotos}
              onError={handleGalleryImageError}
              onClick={(event) => event.stopPropagation()}
              draggable="false"
            />
            <button
              type="button"
              className="gallery-arrow gallery-next"
              onClick={(event) => { event.stopPropagation(); showNextGalleryPhoto(); }}
              aria-label={t.nextPhoto}
            >
              <ChevronRight />
            </button>
            <div className="gallery-viewer-counter">
              {selectedGalleryIndex + 1} / {galleryPhotos.length}
            </div>
            {(galleryPhotos[selectedGalleryIndex].caption || galleryPhotos[selectedGalleryIndex].destination) && (
              <div className="gallery-viewer-caption">
                {galleryPhotos[selectedGalleryIndex].caption || galleryPhotos[selectedGalleryIndex].destination}
              </div>
            )}
          </div>
        )}
      </div>
    );
  }
  return (
    <>
      {showWelcome ? (
        <Welcome
          onExplore={() => setShowWelcome(false)}
          language={language}
        />
      ) : (
        <>
          <Header
            onBooking={() => openBooking()}
            language={language}
            setLanguage={setLanguage}
          />
          <main>
            <Hero language={language} />
            {/* INTRO STRIP */}
            <section className="intro-strip">
              <span>{t.exploreWithSGV}</span>
              <p>{t.goodCompany}</p>
              <a href="#about">
                {t.discoverStory} <ArrowUpRight size={16} />
              </a>
            </section>
            {/* PACKAGES */}
            <section className="section packages-section" id="packages">
              <SectionHeading
                eyebrow={t.exploreWithUs}
                title={t.availablePackages}
                description={t.packagesDescription}
              />
              {packagesLoading ? (
                <div className="package-state">
                  <p>{t.loadingPackages}</p>
                </div>
              ) : localizedTours.length === 0 ? (
                <div className="package-state">
                  <p>{t.noPackages}</p>
                  <button
                    type="button"
                    className="details-button"
                    onClick={() => openBooking()}
                  >
                    {t.sendEnquiry} <ArrowRight size={16} />
                  </button>
                </div>
              ) : (
                <>
                  <div
                    className="package-category-filters"
                    style={{
                      display: "flex",
                      flexWrap: "wrap",
                      justifyContent: "center",
                      gap: "10px",
                      margin: "0 auto 28px",
                    }}
                  >
                    {packageCategories.map((category) => {
                      const active = selectedPackageCategory === category.id;
                      return (
                        <button
                          key={category.id}
                          type="button"
                          onClick={() => selectPackageCategory(category.id)}
                          aria-pressed={active}
                          style={{
                            border: active ? "1px solid #1b3c53" : "1px solid #d8e0e7",
                            background: active ? "#1b3c53" : "#ffffff",
                            color: active ? "#ffffff" : "#234c6a",
                            borderRadius: "999px",
                            padding: "11px 18px",
                            fontWeight: 650,
                            fontSize: "14px",
                            cursor: "pointer",
                            transition: "all 0.2s ease",
                          }}
                        >
                          {category.label}
                        </button>
                      );
                    })}
                  </div>

                  {isStatusCategory ? (
                    <>
                      <PackageStatusSelector
                        tours={categoryTours}
                        selectedStatus={selectedPackageStatus}
                        onSelect={setSelectedPackageStatus}
                        language={language}
                      />
                      {selectedPackageStatus && (
                        <div className="filtered-packages">
                          <div className="filtered-packages-heading">
                            <div>
                              <span className="eyebrow">
                                {selectedPackageCategory === "pilgrimage" ? t.pilgrimage : t.allPackages}
                              </span>
                              <h3>{selectedStatusLabel[selectedPackageStatus]}</h3>
                            </div>
                            <button
                              type="button"
                              className="details-button"
                              onClick={() => setSelectedPackageStatus(null)}
                            >
                              {t.backToStatuses}
                            </button>
                          </div>
                          {filteredTours.length > 0 ? (
                            <div className="package-grid">
                              {filteredTours.map((tour) => (
                                <PackageCard
                                  key={tour.id}
                                  tour={tour}
                                  language={language}
                                  onDetails={setSelectedTour}
                                />
                              ))}
                            </div>
                          ) : (
                            <div className="package-state">
                              <p>{t.noStatusPackages}</p>
                            </div>
                          )}
                        </div>
                      )}
                      {!selectedPackageStatus && (
                        <p className="status-selection-hint">{t.selectStatus}</p>
                      )}
                    </>
                  ) : (
                    <div className="package-grid">
                      {filteredTours.length > 0 ? (
                        filteredTours.map((tour) => (
                          <PackageCard
                            key={tour.id}
                            tour={tour}
                            language={language}
                            onDetails={setSelectedTour}
                          />
                        ))
                      ) : (
                        <div className="package-state">
                          <p>{t.noStatusPackages}</p>
                        </div>
                      )}
                    </div>
                  )}
                </>
              )}
            </section>
            {/* ABOUT SECTION */}
            <section className="about-section" id="about">
              <div className="about-image">
                <img
                  src="https://upload.wikimedia.org/wikipedia/commons/f/fa/Badrinath_Temple_-_OCT_2014.jpg"
                  alt="Badrinath Temple, Uttarakhand"
                  loading="lazy"
                />
              </div>
              <div className="about-copy">
                <span className="eyebrow">{t.aboutSGV}</span>
                <h2>
                  {t.travelTogether}
                  <br />
                  {t.discoverMore}
                </h2>
                <p>{t.aboutText}</p>
                <a href="#contact" className="text-link">
                  {t.getInTouch} <ArrowRight size={17} />
                </a>
              </div>
            </section>
            {/* SERVICES */}
            <section className="services-section section" id="services">
              <SectionHeading
                eyebrow={t.travelMadeEasier}
                title={t.travelAssistance}
                description={t.servicesDescription}
              />
              <div className="service-grid">
                <article className="service-card">
                  <div className="service-icon">
                    <BusFront size={28} />
                  </div>
                  <h3>{t.busBooking}</h3>
                  <p>{t.busDescription}</p>
                  <div className="service-actions">
                    <a
                      href={`tel:${safeTravelPhone}`}
                      className="service-call-button"
                    >
                      <span className="call-icon-box">
                        <Phone size={19} />
                      </span>
                      <span>{t.callNow}</span>
                    </a>
                    <button
                      type="button"
                      onClick={() => openBooking("service:bus-train")}
                      className="service-enquiry-button"
                    >
                      {t.sendAnEnquiry}
                      <ArrowRight size={17} />
                    </button>
                  </div>
                </article>
                <article className="service-card">
                  <div className="service-icon">
                    <TrainFront size={28} />
                  </div>
                  <h3>{t.trainBooking}</h3>
                  <p>{t.trainDescription}</p>
                  <div className="service-actions">
                    <a
                      href={`tel:${safeTravelPhone}`}
                      className="service-call-button"
                    >
                      <span className="call-icon-box">
                        <Phone size={19} />
                      </span>
                      <span>{t.callNow}</span>
                    </a>
                    <button
                      type="button"
                      onClick={() => openBooking("service:bus-train")}
                      className="service-enquiry-button"
                    >
                      {t.sendAnEnquiry}
                      <ArrowRight size={17} />
                    </button>
                  </div>
                </article>
                <article className="service-card">
                  <div className="service-icon">
                    <Plane size={28} />
                  </div>
                  <h3>{t.flightBooking}</h3>
                  <p>{t.flightDescription}</p>
                  <div className="service-actions">
                    <a
                      href={`tel:${safeTravelPhone}`}
                      className="service-call-button"
                    >
                      <span className="call-icon-box">
                        <Phone size={19} />
                      </span>
                      <span>{t.callNow}</span>
                    </a>
                    <button
                      type="button"
                      onClick={() => openBooking("service:flight")}
                      className="service-enquiry-button"
                    >
                      {t.sendAnEnquiry}
                      <ArrowRight size={17} />
                    </button>
                  </div>
                </article>
              </div>
              <p className="demo-note">{t.transportNote}</p>
            </section>
            {/* GALLERY */}
            <section className="gallery-section section" id="gallery">
              <SectionHeading
                eyebrow={t.travelInspiration}
                title={t.placesExplore}
                description={t.galleryDescription}
              />
              <div className="gallery-grid">
                {galleryPhotos.slice(0, 6).map((photo, index) => (
                  <button
                    type="button"
                    className="gallery-image"
                    key={photo.id || photo.imageUrl}
                    onClick={() => openGalleryPhoto(index)}
                    aria-label={`${t.gallery} ${index + 1}`}
                  >
                    <img
                      src={photo.imageUrl}
                      alt={photo.caption || photo.destination || `${t.placesExplore} ${index + 1}`}
                      loading="lazy"
                      onError={handleGalleryImageError}
                    />
                  </button>
                ))}
              </div>
              <div className="gallery-more-wrap">
                <button
                  type="button"
                  className="gallery-more-button"
                  onClick={() => setShowFullGallery(true)}
                >
                  <Images size={17} />
                  {t.moreImages}
                  <ArrowRight size={17} />
                </button>
              </div>
            </section>
            {/* GOOGLE REVIEWS */}
            <GoogleReviews language={language} />
            {/* BOOKING */}
            <Booking
              selectedTour={bookingTour}
              tours={tours}
              language={language}
            />
            {/* CONTACT */}
            <section className="contact-section section" id="contact">
              <span className="eyebrow">{t.contact}</span>
              <h2>{t.planJourney}</h2>
              <p>{t.contactText}</p>
              <p>{t.contactText2}</p>
              <div className="contact-social-links">
                <a
                  href={`tel:+91${TRAVEL_CONTACT_NUMBER}`}
                  className="contact-social-button call-contact"
                >
                  <Phone size={20} />
                  <span>Call Us</span>
                </a>
                <a
                  href={`https://wa.me/91${TRAVEL_CONTACT_NUMBER.replace(/\D/g, "")}`}
                  className="contact-social-button whatsapp-contact"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <MessageCircle size={20} />
                  <span>WhatsApp</span>
                </a>
                <a
                  href={INSTAGRAM_URL}
                  className="contact-social-button instagram-contact"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <InstagramIcon size={20} />
                  <span>Instagram</span>
                </a>
                <a
                 href="https://www.google.com/maps/place/15%C2%B048'59.7%22N+76%C2%B037'57.8%22E/@15.8165213,76.6327813,446a,77y,325.33h,91.63t/data=!3m7!1e1!3m5!1seTOnRfvsjBx1-56c0wGCuw!2e0!6shttps:%2F%2Fstreetviewpixels-pa.clients6.google.com%2Fv1%2Fthumbnail%3Fcb_client%3Dmaps_sv.tactile%26w%3D900%26h%3D600%26pitch%3D-1.6282474147737815%26panoid%3DeTOnRfvsjBx1-56c0wGCuw%26yaw%3D325.33433990483513!7i13312!8i6656!4m4!3m3!8m2!3d15.816584!4d76.632734?entry=ttu"
                 className="contact-social-button location-contact"
                 target="_blank"
                 rel="noopener noreferrer"
                 >
  <MapPin size={20} />
  <span>Location of Office</span>
</a>
              </div>
            </section>
          </main>
          {/* FOOTER */}
          <footer className="footer">
            <a className="brand footer-brand" href="#home">
              <span className="brand-mark">
                <Compass size={24} />
              </span>
              <span>
                SGV <b>TRAVELS</b>
                <small>{t.footerTagline}</small>
              </span>
            </a>
            <p>{t.exploreExperienceRemember}</p>
            <span className="footer-blessing">{t.footerBlessing}</span>
            <span>
              © {new Date().getFullYear()} {COMPANY_NAME}.
              {` ${t.allRights}`}
            </span>
          </footer>
          {/* PACKAGE DETAILS */}
          <PackageDetails
            tour={selectedTour}
            onClose={() => setSelectedTour(null)}
            onBooking={openBooking}
            language={language}
          />
          {/* GALLERY LIGHTBOX */}
          {selectedGalleryIndex !== null && galleryPhotos[selectedGalleryIndex] && (
            <div
              className="image-lightbox gallery-viewer"
              onClick={() => setSelectedGalleryIndex(null)}
              onTouchStart={(event) => setTouchStartX(event.touches[0].clientX)}
              onTouchEnd={handleGalleryTouchEnd}
            >
              <button
                type="button"
                className="modal-close"
                onClick={() => setSelectedGalleryIndex(null)}
                aria-label={t.close}
              >
                <X />
              </button>
              <button
                type="button"
                className="gallery-arrow gallery-prev"
                onClick={(event) => { event.stopPropagation(); showPreviousGalleryPhoto(); }}
                aria-label={t.previousPhoto}
              >
                <ChevronLeft />
              </button>
              <img
                src={galleryPhotos[selectedGalleryIndex].imageUrl}
                alt={galleryPhotos[selectedGalleryIndex].caption || t.placesExplore}
                onError={handleGalleryImageError}
                onClick={(event) => event.stopPropagation()}
                draggable="false"
              />
              <button
                type="button"
                className="gallery-arrow gallery-next"
                onClick={(event) => { event.stopPropagation(); showNextGalleryPhoto(); }}
                aria-label={t.nextPhoto}
              >
                <ChevronRight />
              </button>
              <div className="gallery-viewer-counter">
                {selectedGalleryIndex + 1} / {galleryPhotos.length}
              </div>
              {(galleryPhotos[selectedGalleryIndex].caption || galleryPhotos[selectedGalleryIndex].destination) && (
                <div className="gallery-viewer-caption">
                  {galleryPhotos[selectedGalleryIndex].caption || galleryPhotos[selectedGalleryIndex].destination}
                </div>
              )}
            </div>
          )}
          {/* FLOATING CALL & WHATSAPP BUTTONS */}
          <div className="floating-contact-buttons">
            <a
              className="call-float"
              href={`tel:+91${TRAVEL_CONTACT_NUMBER.replace(/\D/g, "")}`}
              aria-label="Call SGV Travels"
              title="Call SGV Travels"
            >
              <Phone size={25} strokeWidth={2.3} />
            </a>
            <a
              className="whatsapp-float"
              href={`https://wa.me/91${TRAVEL_CONTACT_NUMBER.replace(/\D/g, "")}`}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Chat with SGV Travels on WhatsApp"
              title="Chat with us on WhatsApp"
            >
              <svg
                viewBox="0 0 32 32"
                role="img"
                aria-hidden="true"
                focusable="false"
              >
                <path
                  d="M16 3.2a12.1 12.1 0 0 0-10.4 18.3L4 28l6.7-1.7A12.1 12.1 0 1 0 16 3.2Z"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinejoin="round"
                />
                <path
                  d="M12.1 10.2c-.3-.7-.7-.7-1-.7h-.8c-.3 0-.7.1-1 .5-.4.4-1.3 1.3-1.3 3.1s1.3 3.6 1.5 3.8c.2.3 2.5 4 6.1 5.4 3 .1 3.6.1 4.2-.1.6-.2 1.9-.8 2.2-1.6.3-.8.3-1.5.2-1.6-.1-.2-.3-.3-.7-.5l-2.2-1.1c-.3-.1-.6-.2-.8.2-.2.3-.9 1.1-1.1 1.3-.2.2-.4.2-.7.1-.3-.2-1.4-.5-2.7-1.7-1-.9-1.7-2-1.9-2.3-.2-.3 0-.5.1-.7l.5-.6c.2-.2.2-.4.3-.6.1-.2 0-.4 0-.6l-1-2.4Z"
                  fill="currentColor"
                />
              </svg>
            </a>
          </div>
        </>
      )}
    </>
  );
}

/* =========================================
   GOOGLE REVIEWS
========================================= */
function GoogleReviews({ language = "kn" }) {
  const reviewText = {
    kn: {
      eyebrow: "ಗ್ರಾಹಕರ ಅನುಭವಗಳು",
      title: "ನಮ್ಮ ಪ್ರಯಾಣಿಕರು ಏನು ಹೇಳುತ್ತಾರೆ",
      description: "ನಿಮ್ಮ ಅಭಿಪ್ರಾಯ ನಮಗೆ ಬಹಳ ಮುಖ್ಯ. ನಮ್ಮ Google Business Profile ನಲ್ಲಿರುವ ನೈಜ ಗ್ರಾಹಕರ ಅನುಭವಗಳು ಮತ್ತು ವಿಮರ್ಶೆಗಳನ್ನು ನೋಡಿ.",
      fallbackTitle: "ನಮ್ಮ ಗ್ರಾಹಕರ ವಿಮರ್ಶೆಗಳನ್ನು ಓದಿ",
      fallbackDescription: "SGV TRAVELS ಜೊತೆಗಿನ ಪ್ರಯಾಣದ ಅನುಭವಗಳ ಕುರಿತು ಗ್ರಾಹಕರ ರೇಟಿಂಗ್ ಮತ್ತು ಅಭಿಪ್ರಾಯಗಳನ್ನು ನೋಡಲು ನಮ್ಮ Google Business Profile ಗೆ ಭೇಟಿ ನೀಡಿ.",
      button: "Google ವಿಮರ್ಶೆಗಳನ್ನು ನೋಡಿ",
    },
    en: {
      eyebrow: "CUSTOMER EXPERIENCES",
      title: "What Our Travellers Say",
      description: "Your feedback means a lot to us. Read genuine customer experiences and reviews on our Google Business Profile.",
      fallbackTitle: "Read our customer reviews",
      fallbackDescription: "Visit our Google Business Profile to see customer ratings and feedback about their travel experiences with SGV TRAVELS.",
      button: "View Google Reviews",
    },
    hi: {
      eyebrow: "ग्राहकों के अनुभव",
      title: "हमारे यात्री क्या कहते हैं",
      description: "आपकी प्रतिक्रिया हमारे लिए बहुत मायने रखती है। हमारी Google Business Profile पर ग्राहकों के वास्तविक अनुभव और समीक्षाएँ पढ़ें।",
      fallbackTitle: "हमारे ग्राहकों की समीक्षाएँ पढ़ें",
      fallbackDescription: "SGV TRAVELS के साथ यात्रा के अनुभवों पर ग्राहकों की रेटिंग और प्रतिक्रिया देखने के लिए हमारी Google Business Profile पर जाएँ।",
      button: "Google समीक्षाएँ देखें",
    },
  }[language] || {
    eyebrow: "ಗ್ರಾಹಕರ ಅನುಭವಗಳು",
    title: "ನಮ್ಮ ಪ್ರಯಾಣಿಕರು ಏನು ಹೇಳುತ್ತಾರೆ",
    description: "ನಿಮ್ಮ ಅಭಿಪ್ರಾಯ ನಮಗೆ ಬಹಳ ಮುಖ್ಯ. ನಮ್ಮ Google Business Profile ನಲ್ಲಿರುವ ನೈಜ ಗ್ರಾಹಕರ ಅನುಭವಗಳು ಮತ್ತು ವಿಮರ್ಶೆಗಳನ್ನು ನೋಡಿ.",
    fallbackTitle: "ನಮ್ಮ ಗ್ರಾಹಕರ ವಿಮರ್ಶೆಗಳನ್ನು ಓದಿ",
    fallbackDescription: "SGV TRAVELS ಜೊತೆಗಿನ ಪ್ರಯಾಣದ ಅನುಭವಗಳ ಕುರಿತು ಗ್ರಾಹಕರ ರೇಟಿಂಗ್ ಮತ್ತು ಅಭಿಪ್ರಾಯಗಳನ್ನು ನೋಡಲು ನಮ್ಮ Google Business Profile ಗೆ ಭೇಟಿ ನೀಡಿ.",
    button: "Google ವಿಮರ್ಶೆಗಳನ್ನು ನೋಡಿ",
  };

  const hasWidget =
    ELFSIGHT_REVIEWS_WIDGET_ID &&
    ELFSIGHT_REVIEWS_WIDGET_ID !== "PASTE_YOUR_ELFSIGHT_WIDGET_ID_HERE";

  useEffect(() => {
    if (!hasWidget) return;

    const scriptId = "elfsight-platform-script";
    if (document.getElementById(scriptId)) return;

    const script = document.createElement("script");
    script.id = scriptId;
    script.src = "https://static.elfsight.com/platform/platform.js";
    script.async = true;
    document.body.appendChild(script);
  }, [hasWidget]);

  return (
    <section
      className="section"
      id="reviews"
      style={{
        padding: "clamp(56px, 7vw, 88px) 5%",
        background: "#f7f9fb",
      }}
    >
      <div
        style={{
          width: "min(100%, 1180px)",
          margin: "0 auto",
          textAlign: "center",
        }}
      >
        <span className="eyebrow">{reviewText.eyebrow}</span>
        <h2
          style={{
            color: "#1b3c53",
            fontSize: "clamp(1.8rem, 4vw, 2.7rem)",
            margin: "10px 0 12px",
          }}
        >
          {reviewText.title}
        </h2>
        <p
          style={{
            maxWidth: "680px",
            margin: "0 auto 30px",
            color: "#64748b",
            lineHeight: 1.7,
          }}
        >
          {reviewText.description}
        </p>

        {hasWidget ? (
          <div
            className={`elfsight-app-${ELFSIGHT_REVIEWS_WIDGET_ID}`}
            data-elfsight-app-lazy
          />
        ) : (
          <div
            style={{
              maxWidth: "760px",
              margin: "0 auto",
              padding: "30px 24px",
              background: "#ffffff",
              border: "1px solid #e3e9ef",
              borderRadius: "16px",
              boxShadow: "0 8px 28px rgba(27, 60, 83, 0.06)",
            }}
          >
            <div
              aria-label="Google"
              style={{
                fontSize: "30px",
                fontWeight: 750,
                letterSpacing: "-1px",
                color: "#4285F4",
                marginBottom: "8px",
              }}
            >
              Google
            </div>
            <h3 style={{ color: "#1b3c53", margin: "0 0 8px" }}>
              {reviewText.fallbackTitle}
            </h3>
            <p style={{ color: "#64748b", lineHeight: 1.65, margin: "0 0 20px" }}>
              {reviewText.fallbackDescription}
            </p>
            <a
              href={GOOGLE_BUSINESS_PROFILE_URL}
              target="_blank"
              rel="noopener noreferrer"
              style={{
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                gap: "9px",
                padding: "12px 20px",
                borderRadius: "8px",
                background: "#1b3c53",
                color: "#ffffff",
                textDecoration: "none",
                fontWeight: 650,
              }}
            >
              {reviewText.button} <ArrowUpRight size={17} />
            </a>
          </div>
        )}
      </div>
    </section>
  );
}

/* =========================================
   APPLICATION ENTRY
========================================= */
export default function App() {
  return <PublicWebsite />;
}