import { PwaStylist } from "./directus";

// Fallback data for when the API is unavailable
export const fallbackStylists: PwaStylist[] = [
  {
    id: 1,
    ratings: 4.9,
    bio: "Professional Afro hair stylist with over 8 years of experience specializing in natural hair care, braiding, and protective styles.",
    badges: ["Natural Hair Expert", "Braiding Specialist", "Protective Styles"],
    cover_image: "/assets/hero-image.png",
    location_address: "123 Hair Street",
    location_city: "London",
    location_country: "United Kingdom",
    location_latitude: "51.5074",
    location_longitude: "-0.1278",
    social_instagram: "hairbyamara",
    social_facebook: "amarahair",
    social_website: "https://amarahair.com",
    booking_url: "https://calendly.com/amarahair",
    is_featured: true,
    availability: {
      monday: { start: "09:00", end: "18:00" },
      tuesday: { start: "09:00", end: "18:00" },
      wednesday: { start: "09:00", end: "18:00" },
      thursday: { start: "09:00", end: "18:00" },
      friday: { start: "09:00", end: "18:00" },
      saturday: { start: "10:00", end: "16:00" },
      sunday: "closed"
    },
    service_group_order: ["Hair Treatments", "Natural Hair Styling", "Braiding"],
    skills: [1, 2, 3],
    portfolio: [
      "/assets/braiding-service.jpg",
      "/assets/hair-dyeing.jpg", 
      "/assets/wig-installation.jpg",
      "/assets/hero-image.png"
    ],
    profile: {
      first_name: "Amara",
      last_name: "Johnson",
      avatar: "/assets/hero-image.png"
    }
  },
  {
    id: 2,
    ratings: 4.8,
    bio: "Expert in loc maintenance, twists, and natural hair treatments. Passionate about healthy hair care and styling.",
    badges: ["Loc Specialist", "Natural Hair Care", "Hair Treatments"],
    cover_image: "/assets/braiding-service.jpg",
    location_address: "456 Style Avenue",
    location_city: "Manchester",
    location_country: "United Kingdom",
    location_latitude: "53.4808",
    location_longitude: "-2.2426",
    social_instagram: "naturallocks",
    social_whatsapp: "+44123456789",
    booking_url: "https://wa.me/44123456789",
    is_featured: true,
    availability: {
      monday: { start: "10:00", end: "19:00" },
      tuesday: { start: "10:00", end: "19:00" },
      wednesday: "closed",
      thursday: { start: "10:00", end: "19:00" },
      friday: { start: "10:00", end: "19:00" },
      saturday: { start: "09:00", end: "17:00" },
      sunday: "closed"
    },
    service_group_order: ["Locs & Dreadlocks", "Protective Styles", "Hair Treatments"],
    skills: [4, 5, 6],
    portfolio: [
      "/assets/braiding-service.jpg",
      "/assets/hair-dyeing.jpg",
      "/assets/wig-installation.jpg"
    ],
    profile: {
      first_name: "Zara",
      last_name: "Williams",
      avatar: "/assets/braiding-service.jpg"
    }
  },
  {
    id: 3,
    ratings: 4.7,
    bio: "Specialist in braiding, weaving, and protective styles. Creating beautiful, long-lasting styles for all hair types.",
    badges: ["Braiding Expert", "Weaving Specialist", "Protective Styles"],
    cover_image: "/assets/wig-installation.jpg",
    location_address: "789 Beauty Lane",
    location_city: "Birmingham",
    location_country: "United Kingdom",
    location_latitude: "52.4862",
    location_longitude: "-1.8904",
    social_instagram: "braidsbykemi",
    social_tiktok: "kembraids",
    social_website: "https://kembraids.com",
    booking_url: "https://kembraids.com/book",
    is_featured: true,
    availability: {
      monday: "closed",
      tuesday: { start: "11:00", end: "20:00" },
      wednesday: { start: "11:00", end: "20:00" },
      thursday: { start: "11:00", end: "20:00" },
      friday: { start: "11:00", end: "20:00" },
      saturday: { start: "10:00", end: "18:00" },
      sunday: { start: "12:00", end: "16:00" }
    },
    service_group_order: ["Braiding", "Hair Extensions", "Protective Styles"],
    skills: [7, 8, 9],
    portfolio: ["braid1.jpg", "braid2.jpg", "weave1.jpg"],
    profile: {
      first_name: "Kemi",
      last_name: "Adebayo",
      avatar: "/assets/wig-installation.jpg"
    }
  }
];

export const fallbackServices = [
  {
    id: 1,
    name: "Hair Styling",
    description: "Professional hair styling for all occasions",
    price: 45,
    duration: "2 hours",
    service_category: "Styling",
    tags: ["Professional", "Occasion"],
    is_popular: true,
    display_order: 1,
    stylist_id: 1,
    cover_image: null
  },
  {
    id: 2,
    name: "Braiding",
    description: "Beautiful braiding styles including box braids, cornrows, and more",
    price: 80,
    duration: "4 hours",
    service_category: "Braiding",
    tags: ["Box Braids", "Cornrows", "Protective"],
    is_popular: true,
    display_order: 2,
    stylist_id: 1,
    cover_image: null
  },
  {
    id: 3,
    name: "Natural Hair Care",
    description: "Specialized care for natural hair including treatments and maintenance",
    price: 60,
    duration: "3 hours",
    service_category: "Treatment",
    tags: ["Natural", "Treatment", "Maintenance"],
    is_popular: true,
    display_order: 3,
    stylist_id: 1,
    cover_image: null
  }
];

export const fallbackReviews = [
  {
    id: 1,
    rating: 5,
    comment: "Amara is absolutely amazing! She transformed my natural hair and I couldn't be happier with the results.",
    customer_name: "Sarah M.",
    service_name: "Natural Hair Care",
    is_featured: true,
    created_at: "2024-01-15T10:30:00Z"
  },
  {
    id: 2,
    rating: 5,
    comment: "Best braiding experience I've ever had. The style lasted for weeks and looked perfect throughout.",
    customer_name: "Jessica L.",
    service_name: "Braiding",
    is_featured: false,
    created_at: "2024-01-10T14:20:00Z"
  },
  {
    id: 3,
    rating: 4,
    comment: "Professional service and great attention to detail. Highly recommend!",
    customer_name: "Maria K.",
    service_name: "Hair Styling",
    is_featured: false,
    created_at: "2024-01-08T16:45:00Z"
  }
];

export const fallbackSkills = [
  { id: 1, name: "Natural Hair Care", slug: "natural-hair-care", icon: "leaf" },
  { id: 2, name: "Braiding", slug: "braiding", icon: "scissors" },
  { id: 3, name: "Protective Styles", slug: "protective-styles", icon: "shield" },
  { id: 4, name: "Loc Maintenance", slug: "loc-maintenance", icon: "lock" },
  { id: 5, name: "Twists", slug: "twists", icon: "rotate-3d" },
  { id: 6, name: "Hair Treatments", slug: "hair-treatments", icon: "droplets" },
  { id: 7, name: "Box Braids", slug: "box-braids", icon: "grid-3x3" },
  { id: 8, name: "Weaving", slug: "weaving", icon: "layers" },
  { id: 9, name: "Cornrows", slug: "cornrows", icon: "zap" }
];








