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