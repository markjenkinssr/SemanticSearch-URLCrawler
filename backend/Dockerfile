FROM node:20-alpine

WORKDIR /app

# Copy package files
COPY package*.json ./

# Install dependencies
RUN npm install

# Copy source code
COPY . .

# Expose port
EXPOSE 3000

# For development, use tsx watch
# For production, uncomment the build step and use npm start
CMD ["npm", "run", "dev"]

