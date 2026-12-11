/**
 * Verified official destinations, extracted from https://www.interactup.in/app.js
 * and https://www.interactup.in/immersion.html on 7 Dec 2026. Do not add URLs
 * here that were not found on an official InteractUp page.
 */
export const OFFICIAL = {
  site: "https://www.interactup.in/",
  immersionPage: "https://www.interactup.in/immersion.html",
  whatsappCommunity: "https://chat.whatsapp.com/HrgxdxPQEn9DAlp4PFH6d0",
  speakingChallengeCommunity: "https://chat.whatsapp.com/DP8whg5bU2RAB50nalQCEU?mode=ac_t",
  whatsappContact: "https://wa.me/918383848516",
  whatsappNumberDisplay: "+91 83838 48516",
  whatsappNumber: "918383848516",
  connectCircleForm: "https://forms.gle/EJ5njy2RpcLyCZdo7",
  fluencyForm: "https://forms.gle/SZy3e6jAoV2F4b1NA",
  linkedinBranding: "https://lnkd.in/dD9iUi76",
  mindNutrientsForm: "https://forms.gle/HPDf9FKAobU9k91t7",
  pitchDeckForm: "https://forms.gle/HYiU5XBBmQqhFTzx6",
  theatreForm: "https://forms.gle/PW6s6u4vn4RMKpxs8",
  professionalsMbaForm: "https://forms.gle/VrsZXdP883nYTSEh6",
  professionalsNonMbaForm: "https://forms.gle/LbWEk6DzjZNLBHP2A",
  startupGroupWhatsapp:
    "https://wa.me/918383848516?text=Hi!%20I'm%20interested%20in%20joining%20the%20InteractUp%20Start-Up%20Group.",
  galleryBase: "https://www.interactup.in/assets/gallery/",
  logo: "https://www.interactup.in/assets/images/logo.png",
} as const;

/** Builds a pre-filled WhatsApp message to the official InteractUp number. */
export function whatsappWithText(text: string) {
  return `https://wa.me/${OFFICIAL.whatsappNumber}?text=${encodeURIComponent(text)}`;
}
