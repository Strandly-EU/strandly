#!/bin/bash

DIRECTUS_URL="https://strandly.onrender.com"
DIRECTUS_TOKEN="hUbP4FDxmKGefw8cp_chFsu_nhBgFKwN"

stylists=(
  '{
    "ratings": 4.8,
    "bio": "A passionate hairstylist with over 10 years of experience in Afro hair care. I specialize in natural hair, braids, and extensions.",
    "cover_image": "/assets/stylist-1.jpg",
    "is_featured": true,
    "location_city": "London",
    "location_country": "UK",
    "social_instagram": "@strandly.stylist1",
    "availability": {
      "monday": {"start": "09:00", "end": "18:00"},
      "tuesday": {"start": "09:00", "end": "18:00"},
      "wednesday": {"start": "09:00", "end": "18:00"},
      "thursday": "closed",
      "friday": {"start": "09:00", "end": "20:00"},
      "saturday": {"start": "10:00", "end": "16:00"},
      "sunday": "closed"
    },
    "skills": [1, 2, 3, 4, 5],
    "profile": "18a235f1-b2bb-4a94-8f0b-7bfa304ab98c"
  }'
  '{
    "ratings": 4.9,
    "bio": "Creative and dedicated stylist with a flair for color and cuts. I love helping my clients express themselves through their hair.",
    "cover_image": "/assets/stylist-2.jpg",
    "is_featured": true,
    "location_city": "Paris",
    "location_country": "France",
    "social_instagram": "@strandly.stylist2",
    "availability": {
      "monday": "closed",
      "tuesday": {"start": "10:00", "end": "19:00"},
      "wednesday": {"start": "10:00", "end": "19:00"},
      "thursday": {"start": "10:00", "end": "19:00"},
      "friday": {"start": "10:00", "end": "21:00"},
      "saturday": {"start": "10:00", "end": "18:00"},
      "sunday": "closed"
    },
    "skills": [6, 7, 8, 9],
    "profile": "baa8cd6d-ed21-4061-b90c-90f18af8496e"
  }'
  '{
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
    "profile": "4ddc6245-a129-433e-8f5d-059ebdb4e0d3"
  }'
)

for stylist in "${stylists[@]}"; do
  curl -X POST "$DIRECTUS_URL/items/stylists" \
    -H "Authorization: Bearer $DIRECTUS_TOKEN" \
    -H "Content-Type: application/json" \
    -d "$stylist"
done