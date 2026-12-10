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
    backgroundImageUrl?: string;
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
    backgroundImageUrl?: string;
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
    sundayTime: "3:00 PM",
    midweekLabel: "",
    midweekTime: "",
    locationCaption: "HALL 3, NOVARE CENTRAL, WUSE ZONE 5, ABUJA · WEST AFRICA TIME",
    slideIntervalMs: 6000,
    slides: [
      {
        id: "slide-1",
        type: "image",
        url: "/images/abuja-hero-1.webp",
        caption: "Worship & Praise at The Publishers House Abuja",
      },
      {
        id: "slide-2",
        type: "image",
        url: "/images/abuja-hero-2.webp",
        caption: "The Assembly Gathered in Abuja",
      },
      {
        id: "slide-3",
        type: "image",
        url: "/images/abuja-hero-3.webp",
        caption: "Receiving the Undiluted Word of God",
      },
      {
        id: "slide-4",
        type: "image",
        url: "/images/abuja-hero-4.webp",
        caption: "Fervent Prayer & Spiritual Alignment",
      },
      {
        id: "slide-5",
        type: "image",
        url: "/images/abuja-hero-5.webp",
        caption: "Rev. Joshua Agunbiade Ministering in Abuja",
      },
    ],
  },
  gatheringsSection: {
    eyebrow: "NEXT GATHERING",
    title: "THIS WEEK IN ABUJA",
    items: [
      {
        id: "g-sunday",
        dayBadge: "SUN",
        dateBadge: "3PM",
        title: "SUNDAY WORSHIP CELEBRATION",
        description:
          "Intense worship, sound apostolic teaching of the Word, and vibrant fellowship in the Spirit with Pastor Boniface Onah.",
        dayLabel: "EVERY SUNDAY",
        time: "3:00 PM WAT",
        venue: "HALL 3, NOVARE CENTRAL, WUSE ZONE 5",
        published: true,
      },
    ],
  },
  aboutSection: {
    eyebrow: "ONE HOUSE",
    title: "ONE HOUSE, MANY CITIES",
    body: "The Publishers House Abuja is an expression of The Publishers House, Jos, led locally by Pastor Boniface Onah under the apostolic covering of Rev. Joshua Agunbiade. We hold the same conviction: every believer is commissioned to become a living publication of God's message in every sphere of society.",
    imageUrl: "/images/abuja-hero-3.webp",
    ctaLabel: "READ WHAT WE BELIEVE",
    ctaHref: "/about",
  },
  connectSection: {
    eyebrow: "WATCH, LISTEN & FOLLOW",
    title: "STAY CONNECTED WITH TPH ABUJA",
    subtitle:
      "Stream our services on YouTube, download every audio message on Telegram, and connect with the TPH Abuja family on Instagram.",
    youtubeUrl: "https://youtube.com/@thepublishershouseabuja",
    youtubeHandle: "@thepublishershouseabuja",
    youtubeLiveNote: "Stream Sunday celebrations, teachings, and special Abuja gatherings live on YouTube.",
    telegramUrl: "https://t.me/tphabujatelegram",
    telegramHandle: "t.me/tphabujatelegram",
    telegramNote: "Access our complete Abuja audio sermon archive, study notes, and instant service updates on Telegram.",
    instagramUrl: "https://instagram.com/thepublishershouseabuja",
    facebookUrl: "",
    twitterUrl: "",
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
    backgroundImageUrl: "/images/abuja-hero-1.webp",
    accounts: [
      {
        id: "acc-ngn",
        label: "TPH Abuja Official Account (NGN)",
        bankName: "Moniepoint MFB",
        accountName: "The Publishers House Ministry",
        accountNumber: "3010146507",
        currency: "NGN",
      },
    ],
  },
  contactSection: {
    eyebrow: "VISIT & CONTACT",
    title: "WORSHIP WITH US IN ABUJA",
    subtitle:
      "Join Pastor Boniface Onah and the TPH Abuja family every Sunday at 3:00 PM. Reach out if you are planning your first visit or need directions.",
    venueName: "Hall 3, Novare Central, Wuse Zone 5, Abuja",
    address: "Hall 3, Novare Central, Wuse Zone 5, Abuja, Federal Capital Territory, Nigeria",
    serviceTimesSummary: "Sundays · 3:00 PM WAT",
    phone: "08102185718",
    whatsappNumber: "2348102185718",
    email: "tphabuja@gmail.com",
    mapEmbedUrl:
      "https://www.google.com/maps?q=Novare+Central,+Wuse+Zone+5,+Abuja,+Nigeria&output=embed",
    directionsUrl:
      "https://www.google.com/maps/search/?api=1&query=Novare+Central,+Wuse+Zone+5,+Abuja,+Nigeria",
  },
  footer: {
    scripture: "The Lord gave the word: great was the company of those that published it.",
    scriptureRef: "PSALM 68:11 (KJV)",
    backgroundImageUrl: "/images/abuja-hero-2.webp",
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
