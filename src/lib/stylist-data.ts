
import { PwaStylist } from './directus';

export const newStylists: Partial<PwaStylist>[] = [
  {
    "ratings": 4.8,
    "bio": "A passionate hairstylist with over 10 years of experience in Afro hair care. I specialize in natural hair, braids, and extensions.",
    "cover_image": "/assets/stylist-1.jpg",
    "is_featured": true,
    "location_city": "London",
    "location_country": "UK",
    "social_instagram": "@strandly.stylist1",
    "availability": {
      "monday": {"start": "08:00", "end": "17:00"},
      "tuesday": {"start": "08:00", "end": "17:00"},
      "wednesday": {"start": "08:00", "end": "17:00"},
      "thursday": {"start": "08:00", "end": "17:00"},
      "friday": {"start": "08:00", "end": "17:00"},
      "saturday": {"start": "10:00", "end": "16:00"},
      "sunday": "closed"
    },
    "skills": [1, 2, 3, 4, 5],
    "profile": {
      "avatar": "/assets/avatar-1.jpg"
    }
  },
  {
    "ratings": 4.9,
    "bio": "Creative and dedicated stylist with a flair for color and cuts. I love helping my clients express themselves through their hair.",
    "cover_image": "/assets/stylist-2.jpg",
    "is_featured": true,
    "location_city": "Paris",
    "location_country": "France",
    "social_instagram": "@strandly.stylist2",
    "availability": {
      "monday": {"start": "08:00", "end": "17:00"},
      "tuesday": {"start": "08:00", "end": "17:00"},
      "wednesday": {"start": "08:00", "end": "17:00"},
      "thursday": {"start": "08:00", "end": "17:00"},
      "friday": {"start": "08:00", "end": "17:00"},
      "saturday": {"start": "10:00", "end": "16:00"},
      "sunday": "closed"
    },
    "skills": [6, 7, 8, 9],
    "profile": {
      "avatar": "/assets/avatar-2.jpg"
    }
  },
  {
    "ratings": 4.7,
    "bio": "Your go-to expert for locs, twists, and all things natural hair. I believe in healthy hair from the inside out.",
    "cover_image": "/assets/stylist-3.jpg",
    "is_featured": false,
    "location_city": "Berlin",
    "location_country": "Germany",
    "social_instagram": "@strandly.stylist3",
    "availability": {
      "monday": {"start": "11:00", "end": "19:00"},
      "tuesday": {"start": "11:00", "end": "19:00"},
      "wednesday": "closed",
      "thursday": {"start": "11:00", "end": "19:00"},
      "friday": {"start": "11:00", "end": "19:00"},
      "saturday": {"start": "10:00", "end": "17:00"},
      "sunday": "closed"
    },
    "skills": [10, 11, 12],
    "profile": {
      "avatar": "/assets/avatar-3.jpg"
    }
  }
];
