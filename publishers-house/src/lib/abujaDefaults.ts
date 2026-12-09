export interface AbujaHeroSlide {
  id: string;
  type: "image" | "video";
  url: string;
  caption?: string;
}

export interface AbujaGathering {
  id: string;
  dayBadge: string; // e.g. "SUN" or "THU"
  dateBadge: string; // e.g. "29" or "WEEKLY"
  title: string;
  description: string;
  dayLabel: string; // e.g. "SUNDAYS"
  time: string; // e.g. "9:00 AM"
  venue: string; // e.g. "ABUJA"
  published: boolean;
}

export interface AbujaBankAccount {
  id: string;
  label: string; // e.g. "Tithes, Offerings & Partnership (NGN)"
  bankName: string;
  accountName: string;
  accountNumber: string;
  currency?: string;
}

export interface AbujaSiteConfig {
  hero: {
    eyebrow: string;
    headline: string;
    italicSubhead: string;
    description: string;
    primaryCtaLabel: string;
    secondaryCtaLabel: string;
    sundayLabel: string;
    sundayTime: string;
    midweekLabel: string;
    midweekTime: string;
    locationCaption: string;
    slideIntervalMs: number;
    slides: AbujaHeroSlide[];
  };
  gatheringsSection: {
    eyebrow: string;
    title: string;
    items: AbujaGathering[];
  };
  aboutSection: {
    eyebrow: string;
    title: string;
    body: string;
    imageUrl: string;
    ctaLabel: string;
    ctaHref: string;
  };
  connectSection: {
    eyebrow: string;
    title: string;
    subtitle: string;
    youtubeUrl: string;
    youtubeHandle: string;
    youtubeLiveNote: string;
    telegramUrl: string;
    telegramHandle: string;
    telegramNote: string;
    instagramUrl: string;
    facebookUrl: string;
    twitterUrl: string;
    tiktokUrl: string;
    whatsappCommunityUrl: string;
  };
  givingSection: {
    eyebrow: string;
    title: string;
    description: string;
    categories: string[];
    note: string;
    accounts: AbujaBankAccount[];
  };
  contactSection: {
    eyebrow: string;
    title: string;
    subtitle: string;
    venueName: string;
    address: string;
    serviceTimesSummary: string;
    phone: string;
    whatsappNumber: string;
    email: string;
    mapEmbedUrl: string;
    directionsUrl: string;
  };
  footer: {
    scripture: string;
    scriptureRef: string;
  };
  updatedAt?: string;
}

export const DEFAULT_ABUJA_SITE: AbujaSiteConfig = {
  hero: {
    eyebrow: "PSALM 68:11",
    headline: "THE COMPANY OF THE GREAT",
    italicSubhead: "in Abuja",
    description:
      "An apostolic and scriptural church in Abuja, raising believers whose lives become living publications of Christ.",
    primaryCtaLabel: "PLAN YOUR VISIT",
    secondaryCtaLabel: "WATCH LIVESTREAM",
    sundayLabel: "SUNDAY WORSHIP",
    sundayTime: "9:00 AM",
    midweekLabel: "MIDWEEK SERVICE",
    midweekTime: "5:00 PM",
    locationCaption: "TPH ABUJA · WEST AFRICA TIME",
    slideIntervalMs: 6000,
    slides: [
      {
        id: "slide-1",
        type: "image",
        url: "/images/hero-v2-opt.jpg",
        caption: "Worship & Word at The Publishers House Abuja",
      },
      {
        id: "slide-2",
        type: "image",
        url: "/images/about-hero.webp",
        caption: "Raising Believers Whose Lives Publish Christ",
      },
      {
        id: "slide-3",
        type: "image",
        url: "/images/event-1.webp",
        caption: "Fellowship & Apostolic Equipping in Abuja",
      },
    ],
  },
  gatheringsSection: {
    eyebrow: "NEXT GATHERINGS",
    title: "THIS WEEK IN ABUJA",
    items: [
      {
        id: "g-sunday",
        dayBadge: "SUN",
        dateBadge: "9AM",
        title: "SUNDAY WORSHIP CELEBRATION",
        description:
          "Intense worship, sound apostolic teaching of the Word, and vibrant fellowship in the Spirit.",
        dayLabel: "EVERY SUNDAY",
        time: "9:00 AM WAT",
        venue: "ABUJA",
        published: true,
      },
      {
        id: "g-midweek",
        dayBadge: "THU",
        dateBadge: "5PM",
        title: "MIDWEEK DOCTRINE & PRAYER",
        description:
          "Deep scriptural exposition, spiritual alignment, and fervent corporate intercession.",
        dayLabel: "EVERY THURSDAY",
        time: "5:00 PM WAT",
        venue: "ABUJA",
        published: true,
      },
      {
        id: "g-forge",
        dayBadge: "FRI",
        dateBadge: "8PM",
        title: "THE FORGE",
        description:
          "Monthly night of prophetic prayer, worship, and spiritual fire in the presence of God.",
        dayLabel: "MONTHLY",
        time: "8:00 PM WAT",
        venue: "ABUJA",
        published: true,
      },
      {
        id: "g-outreach",
        dayBadge: "SAT",
        dateBadge: "10AM",
        title: "BELIEVERS' EQUIPPING",
        description:
          "Foundational discipleship, evangelism training, and family fellowship across Abuja.",
        dayLabel: "SATURDAYS",
        time: "10:00 AM WAT",
        venue: "ABUJA",
        published: true,
      },
    ],
  },
  aboutSection: {
    eyebrow: "ONE HOUSE",
    title: "ONE HOUSE, MANY CITIES",
    body: "The Publishers House Abuja is an expression of The Publishers House, Jos, established under the apostolic leadership of Rev. Joshua Agunbiade. We hold the same conviction: every believer is commissioned to become a living publication of God's message in every sphere of society.",
    imageUrl: "/images/about-hero.webp",
    ctaLabel: "READ WHAT WE BELIEVE",
    ctaHref: "/about",
  },
  connectSection: {
    eyebrow: "WATCH, LISTEN & FOLLOW",
    title: "STAY CONNECTED WITH TPH ABUJA",
    subtitle:
      "Join our live services on YouTube, download every audio teaching on Telegram, and connect with the family across social media.",
    youtubeUrl: "https://www.youtube.com/@ThePublishersHouse",
    youtubeHandle: "@ThePublishersHouse",
    youtubeLiveNote: "Stream Sunday celebrations, midweek teachings, and special Abuja conferences live in HD.",
    telegramUrl: "https://t.me/thepublishershouse",
    telegramHandle: "t.me/thepublishershouse",
    telegramNote: "Access our complete audio sermon archive, study notes, and instant service updates on Telegram.",
    instagramUrl: "https://instagram.com/thepublishershouse",
    facebookUrl: "https://facebook.com/thepublishershouse",
    twitterUrl: "https://x.com/publishershouse",
    tiktokUrl: "",
    whatsappCommunityUrl: "",
  },
  givingSection: {
    eyebrow: "GIVING",
    title: "YOUR GIVING PUBLISHES THE WORD",
    description:
      "Gifts to this house support our weekly gatherings in Abuja, the recording and distribution of every teaching, pastoral care, and kingdom outreach across the Federal Capital Territory.",
    categories: ["TITHE", "OFFERING", "SPECIAL PROJECTS", "THANKSGIVING"],
    note: "Direct bank transfer — please include your giving category (e.g. Tithe, Offering, Partnership) in your transfer narration.",
    accounts: [
      {
        id: "acc-ngn",
        label: "TPH Abuja Official Account (NGN)",
        bankName: "Bank Name (Update in CMS)",
        accountName: "The Publishers House Abuja",
        accountNumber: "0000000000",
        currency: "NGN",
      },
    ],
  },
  contactSection: {
    eyebrow: "VISIT & CONTACT",
    title: "WORSHIP WITH US IN ABUJA",
    subtitle:
      "Planning your first visit or need directions to our Abuja sanctuary? Reach out to our hospitality team — we would love to welcome you.",
    venueName: "The Publishers House, Abuja",
    address: "Abuja, Federal Capital Territory, Nigeria (Update exact venue address in CMS)",
    serviceTimesSummary: "Sundays 9:00 AM WAT · Midweek 5:00 PM WAT",
    phone: "+234 813 906 3144",
    whatsappNumber: "2348139063144",
    email: "abuja@thepublishershouse.org",
    mapEmbedUrl:
      "https://www.google.com/maps?q=Abuja,Nigeria&output=embed",
    directionsUrl: "https://www.google.com/maps/search/?api=1&query=Abuja,Nigeria",
  },
  footer: {
    scripture: "The Lord gave the word: great was the company of those that published it.",
    scriptureRef: "PSALM 68:11 (KJV)",
  },
};

export function mergeAbujaConfig(raw: Partial<AbujaSiteConfig> | null | undefined): AbujaSiteConfig {
  if (!raw || typeof raw !== "object") return DEFAULT_ABUJA_SITE;
  return {
    hero: {
      ...DEFAULT_ABUJA_SITE.hero,
      ...(raw.hero || {}),
      slides:
        Array.isArray(raw.hero?.slides) && raw.hero.slides.length > 0
          ? raw.hero.slides
          : DEFAULT_ABUJA_SITE.hero.slides,
    },
    gatheringsSection: {
      ...DEFAULT_ABUJA_SITE.gatheringsSection,
      ...(raw.gatheringsSection || {}),
      items:
        Array.isArray(raw.gatheringsSection?.items)
          ? raw.gatheringsSection.items
          : DEFAULT_ABUJA_SITE.gatheringsSection.items,
    },
    aboutSection: {
      ...DEFAULT_ABUJA_SITE.aboutSection,
      ...(raw.aboutSection || {}),
    },
    connectSection: {
      ...DEFAULT_ABUJA_SITE.connectSection,
      ...(raw.connectSection || {}),
    },
    givingSection: {
      ...DEFAULT_ABUJA_SITE.givingSection,
      ...(raw.givingSection || {}),
      categories:
        Array.isArray(raw.givingSection?.categories) && raw.givingSection.categories.length > 0
          ? raw.givingSection.categories
          : DEFAULT_ABUJA_SITE.givingSection.categories,
      accounts:
        Array.isArray(raw.givingSection?.accounts) && raw.givingSection.accounts.length > 0
          ? raw.givingSection.accounts
          : DEFAULT_ABUJA_SITE.givingSection.accounts,
    },
    contactSection: {
      ...DEFAULT_ABUJA_SITE.contactSection,
      ...(raw.contactSection || {}),
    },
    footer: {
      ...DEFAULT_ABUJA_SITE.footer,
      ...(raw.footer || {}),
    },
    updatedAt: raw.updatedAt,
  };
}
