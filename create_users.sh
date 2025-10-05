#!/bin/bash

DIRECTUS_URL="https://strandly.onrender.com"
DIRECTUS_TOKEN="BKfnY4Yl-kk6WED553IiGCH6rmwT6EA_"

users=(
  '{ "first_name": "Amina", "last_name": "Jones", "email": "amina.jones@example.com", "password": "password123" }'
  '{ "first_name": "Fatou", "last_name": "Diop", "email": "fatou.diop@example.com", "password": "password123" }'
  '{ "first_name": "Chiamaka", "last_name": "Okoro", "email": "chiamaka.okoro@example.com", "password": "password123" }'
)

for user in "${users[@]}"; do
  curl -X POST "$DIRECTUS_URL/users" \
    -H "Authorization: Bearer $DIRECTUS_TOKEN" \
    -H "Content-Type: application/json" \
    -d "$user"
done
