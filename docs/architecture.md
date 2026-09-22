# Headless WordPress React Portal

## Architecture

WordPress acts as the CMS/backend.

Next.js + React + TypeScript acts as the frontend.

Communication happens through the WordPress REST API.

```text
WordPress
   ↓
REST API
   ↓
JSON
   ↓
Next.js / React
   ↓
Website
Main Responsibilities
WordPress
Manage articles
Manage topics
Manage authors
Manage featured images
Provide REST API data
Next.js
Render the website
Fetch WordPress data
Handle routing
Display articles and topics
Provide responsive UI