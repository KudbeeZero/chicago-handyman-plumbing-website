import { BUSINESS_ADDRESS, BUSINESS_NAME, PHONE_HREF } from "./routes";
import { LOGO_PATH, SITE_NAME, SITE_URL, absoluteUrl } from "./seo";

const BUSINESS_ID = `${SITE_URL}/#business`;
const TELEPHONE = PHONE_HREF.replace("tel:", "");

const AREAS_SERVED = [
  "Dunning",
  "Portage Park",
  "Irving Park",
  "Jefferson Park",
  "Norwood Park",
  "Norridge",
  "Belmont Cragin",
  "Elmwood Park",
  "Harwood Heights",
  "Schiller Park",
  "Chicago",
];

const OPENING_HOURS = [
  {
    "@type": "OpeningHoursSpecification",
    dayOfWeek: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"],
    opens: "07:00",
    closes: "19:00",
  },
  {
    "@type": "OpeningHoursSpecification",
    dayOfWeek: "Saturday",
    opens: "08:00",
    closes: "17:00",
  },
];

export function getAggregateRatingSchema() {
  return {
    "@type": "AggregateRating",
    ratingValue: "5.0",
    bestRating: "5",
    reviewCount: "3",
  };
}

export function getLocalBusinessSchema() {
  return {
    "@context": "https://schema.org",
    "@type": "HomeAndConstructionBusiness",
    "@id": BUSINESS_ID,
    name: SITE_NAME,
    alternateName: BUSINESS_NAME,
    url: SITE_URL,
    telephone: `+1${TELEPHONE}`,
    image: absoluteUrl(LOGO_PATH),
    logo: absoluteUrl(LOGO_PATH),
    address: {
      "@type": "PostalAddress",
      addressLocality: "Chicago",
      addressRegion: "IL",
      addressCountry: "US",
      streetAddress: BUSINESS_ADDRESS,
    },
    geo: {
      "@type": "GeoCoordinates",
      latitude: 41.9484,
      longitude: -87.8089,
    },
    areaServed: AREAS_SERVED.map((name) => ({ "@type": "Place", name })),
    openingHoursSpecification: OPENING_HOURS,
    aggregateRating: getAggregateRatingSchema(),
    description:
      "24/7 emergency plumbing and handyman services in Chicago. Based in Dunning with 15+ years of hands-on experience. Transparent pricing, fast response.",
    priceRange: "$$",
  };
}

export function getWebSiteSchema() {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "@id": `${SITE_URL}/#website`,
    url: SITE_URL,
    name: SITE_NAME,
    publisher: { "@id": BUSINESS_ID },
  };
}

export function getServiceSchema(
  serviceName: string,
  description: string,
  path: string,
  areaServed = "Chicago, IL",
) {
  return {
    "@context": "https://schema.org",
    "@type": "Service",
    name: serviceName,
    description,
    serviceType: serviceName,
    provider: {
      "@type": "HomeAndConstructionBusiness",
      "@id": BUSINESS_ID,
      name: SITE_NAME,
      telephone: `+1${TELEPHONE}`,
    },
    areaServed,
    url: absoluteUrl(path),
  };
}

export function getFAQSchema(faqs: { question: string; answer: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((faq) => ({
      "@type": "Question",
      name: faq.question,
      acceptedAnswer: {
        "@type": "Answer",
        text: faq.answer,
      },
    })),
  };
}

export function getBreadcrumbSchema(items: { name: string; path: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: item.name,
      item: absoluteUrl(item.path),
    })),
  };
}

export function getArticleSchema(opts: {
  headline: string;
  description: string;
  path: string;
  image?: string;
  datePublished?: string;
}) {
  return {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: opts.headline,
    description: opts.description,
    image: absoluteUrl(opts.image ?? LOGO_PATH),
    author: { "@type": "Organization", name: SITE_NAME },
    publisher: {
      "@type": "Organization",
      name: SITE_NAME,
      logo: { "@type": "ImageObject", url: absoluteUrl(LOGO_PATH) },
    },
    ...(opts.datePublished
      ? { datePublished: opts.datePublished, dateModified: opts.datePublished }
      : {}),
    mainEntityOfPage: { "@type": "WebPage", "@id": absoluteUrl(opts.path) },
  };
}

export function getReviewSchema() {
  return {
    "@context": "https://schema.org",
    "@type": "Review",
    itemReviewed: {
      "@type": "HomeAndConstructionBusiness",
      "@id": BUSINESS_ID,
    },
    reviewRating: {
      "@type": "Rating",
      ratingValue: "5",
      bestRating: "5",
    },
    author: {
      "@type": "Person",
      name: "Chicago Homeowner",
    },
    reviewBody:
      "Fast response, honest pricing, and quality work. Highly recommend for any plumbing or handyman needs in Chicago.",
  };
}
