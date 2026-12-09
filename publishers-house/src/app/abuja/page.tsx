import type { Metadata } from "next";
import { getAdminDb } from "@/lib/firebaseAdmin";
import { mergeAbujaConfig, type AbujaSiteConfig } from "@/lib/abujaDefaults";
import AbujaOnePagerClient from "./AbujaOnePagerClient";

export const revalidate = 60;

export const metadata: Metadata = {
  title: "The Publishers House, Abuja | The Company of the Great",
  description:
    "The Publishers House Abuja — an apostolic and scriptural church in Abuja raising believers whose lives become living publications of Christ. Join us Sundays at 9:00 AM.",
  openGraph: {
    siteName: "The Publishers House, Abuja",
    title: "The Publishers House, Abuja",
    description:
      "An apostolic and scriptural church in Abuja. Weekly gatherings, livestream, Telegram sermons, giving, and venue directions.",
    url: "https://www.thepublishershouse.org/abuja",
    images: [{ url: "/og-image.jpg", width: 1200, height: 630, alt: "The Publishers House Abuja" }],
  },
};

export default async function AbujaPage() {
  let rawConfig: Partial<AbujaSiteConfig> | null = null;
  try {
    const doc = await getAdminDb().collection("abujaSite").doc("main").get();
    if (doc.exists) {
      rawConfig = doc.data() as Partial<AbujaSiteConfig>;
    }
  } catch (err) {
    console.warn("Could not load abujaSite/main from Firestore, using defaults:", err);
  }

  const config = mergeAbujaConfig(rawConfig);
  return <AbujaOnePagerClient config={config} />;
}
