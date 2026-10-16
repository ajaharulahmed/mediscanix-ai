# MediScanix Ai - Medicine Analyser.

MediSearch: Ultimate Professional Web-App Specification Prompt

Project Identity:

 * Website Name: MediSearch

 * URL Structure: https://www.google.com/search?q=medisearch.com (based on name)

 * Concept: High-end AI Medical Scanner and Health Assistant.

1. Core UI/UX Framework (The Visuals):

 * Design Philosophy: Modern 3D Neumorphic design.

 * Button Styling: All buttons must be Capsule-shaped (resembling medicinal tablets). Every button must have a 3D-press animation and hover-glow effect.

 * Color Palette: Professional Medical White, Cyan Blue, and soft Gray.

 * Theme Support: Toggle between Dark Mode and Light Mode within the settings.

2. Triple-Input Search Engine:

 * Module A (Live Camera): Real-time camera access to scan medicine packaging or strips.

 * Module B (Gallery Upload): Ability to upload images from the local device storage.

 * Module C (Text Search): A manual search bar for typing medicine names with auto-suggestions.

 * OCR Integration: Implement an AI Prescription Reader capable of deciphering handwritten doctor notes and extracting medicine names accurately.

3. AI-Generated Summary Table & Voice Engine:

 * Table Data: For every identified medicine, generate a table with 5 columns:

   * Dosage (मात्रा): Precise amount to take.

   * Timing (समय): Specific time of day.

   * Method (तरीका): Intake with warm water, cold water, or milk.

   * Meal Relation: Before food or after food.

   * Recovery Tips: Quick advice for faster healing.

 * Text-to-Speech (TTS): A 3D Speaker Icon placed at the top-right of the table. Upon clicking, the AI must read the table content aloud in the user’s selected language.

4. Three-Line (Hamburger) Menu Architecture:

 * View Profile: A dedicated 3D card showing: User’s Full Name, Email Address, Profile Picture, and Current Country/Location.

 * Search History: A chronological (Date-wise) timeline. Each record must display the medicine name, search date, and a "Re-generate Table" button.

 * Saved/Favorites: A folder to store frequently used medicines for offline-style quick access.

 * Language Settings: Support for English, Hindi, Bengali, and other regional languages.

 * Social Sharing: A "Share Website" button with a referral link.

 * Reviews & Feedback: A star-rating and comment system for user experience.

5. AI Chatbot & Localization:

 * Interaction: A floating AI Chatbot icon. On activation, it must trigger a Language Selection Pop-up.

 * Monetization: Reserved dynamic slots for International, National, and Local advertisements (compatible with Google AdSense) to be placed in the header, sidebar, and between content sections.

 * Country Detection: Use IP-based location tracking to show relevant local medicine brands and local ads.

6. Legal Footer:

 * Copyright: "All Rights Reserved - MediSearch"

 * Quick Links: Privacy Policy, Terms of Service, and Contact Us.

This project was built with [Lovable](https://lovable.dev).

**Live app**: https://mediscanix-ai.lovable.app

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/07f4e8be-4a6b-4255-918e-3ca044b12ff7).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
