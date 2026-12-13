import { getCategoryImage } from "./categoryImages";

const EVENT_IMAGES = {
  "MUM-NH7-26": "/images/events/nh7-weekender.jpg",
  "BLR-SYMP-26": "/images/events/systems-cloud-summit.jpg",
  "CHE-ISL-26": "/images/events/chennaiyin-bengaluru.jpg",
  "DEL-PRIT-26": "/images/events/dastangoi-stage.jpg",
  "PUN-INDIE-26": "/images/events/acoustic-night.jpg",
  "HYD-DESIGN-26": "/images/events/deccan-design-conf.jpg",
  "KOL-STAGE-26": "/images/events/rabindra-sadan-stage.jpg",
  "GOA-KABADDI-26": "/images/events/pro-kabaddi.jpg",
};

export function getEventImage(event) {
  const eventCode = String(event?.event_code || "").trim().toUpperCase();
  return EVENT_IMAGES[eventCode] || getCategoryImage(event?.category);
}
