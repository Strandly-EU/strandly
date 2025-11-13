# ===== Stage 1: Build =====
# Use a Node.js version that matches your development environment
FROM node:20-alpine AS builder

# Set the working directory
WORKDIR /app

# Copy package.json and package-lock.json
COPY package.json package-lock.json* ./

# Install dependencies
RUN npm install

# Copy the rest of the application source code
COPY . .

# Build the TypeScript code
RUN npm run build

# ===== Stage 2: Production =====
# Use a smaller, more secure base image
FROM node:20-alpine

# Set the working directory
WORKDIR /app

# Set the environment to production
ENV NODE_ENV=production

# Copy package.json and package-lock.json
COPY package.json package-lock.json* ./

# Install ONLY production dependencies
RUN npm install --omit=dev

# Copy the built application from the builder stage
COPY --from=builder /app/dist ./dist

# Expose the port the app runs on
# The actual port is set by the PORT environment variable, but this is good practice.
EXPOSE 3001

# The command to run the application
# This will start the Express server.
CMD ["node", "dist/express-webhook-server.js"]
