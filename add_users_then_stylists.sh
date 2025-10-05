#!/bin/bash

DIRECTUS_URL="https://strandly.onrender.com"
DIRECTUS_TOKEN="BKfnY4Yl-kk6WED553IiGCH6rmwT6EA_"

users=(
  '{
    "first_name": "Amina",
    "last_name": "Jones",
    "email": "amina.jones@example.com",
    "password": "password123"
  }'
  '{
    "first_name": "Fatou",
    "last_name": "Diop",
    "email": "fatou.diop@example.com",
    "password": "password123"
  }'
  '{
    "first_name": "Chiamaka",
    "last_name": "Okoro",
    "email": "chiamaka.okoro@example.com",
    "password": "password123"
  }'
)

declare -a user_ids

for user in "${users[@]}"; do
  response=$(curl -s -X POST "$DIRECTUS_URL/users" \
    -H "Authorization: Bearer $DIRECTUS_TOKEN" \
    -H "Content-Type: application/json" \
    -d "$user")
  user_id=$(echo "$response" | grep -o '"id":"[^"']*' | grep -o '[^"']*')
  user_ids+=("$user_id")
  echo "Created user with ID: $user_id"
done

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
    "profile": "${user_ids[0]}"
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
    "profile": "${user_ids[1]}"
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
    "profile": "${user_ids[2]}"
  }'
)

i=0
for stylist in "${stylists[@]}"; do
  stylist_payload=$(eval echo "$stylist")
  curl -X POST "$DIRECTUS_URL/items/stylists" \
    -H "Authorization: Bearer $DIRECTUS_TOKEN" \
    -H "Content-Type: application/json" \
    -d "$stylist_payload"
  i=$((i+1))
done
