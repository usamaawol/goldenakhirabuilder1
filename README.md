# Golden Akhira Builder

<p align="center">
  <strong>Build Your Akhirah, One Good Habit at a Time.</strong>
  <br />
  A faith-focused progressive web application for building consistent Islamic habits through Quran reading, daily Azkar, personal goals, and community encouragement.
</p>

<p align="center">
  <a href="https://github.com/usamaawol/goldenakhirabuilder1">Repository</a>
  · React
  · TypeScript
  · Firebase
  · Progressive Web App
</p>

---

## Overview

**Golden Akhira Builder** is a web application designed to help Muslims develop consistency in everyday acts of worship. The product interface is branded as **Ramadan Faith** and brings several faith-oriented tools into one mobile-friendly experience.

Users can read the Quran, set reading targets, keep track of daily Azkar, build activity streaks, earn Spiritual Achievement Score (SAS) points, and engage with a community.

The goal is to make personal progress easier to follow and encourage consistency without losing sight of the purpose behind these habits.

## Product at a Glance

| Area | What it offers |
| --- | --- |
| Quran Reader | Browse the Quran by page, Surah, or Juz, with a 604-page reading experience |
| Quran Challenges | Set daily, weekly, and monthly reading goals and record progress |
| Azkar | Follow morning, evening, sleep, and after-Salah remembrance routines |
| Progress & Rewards | Track streaks and SAS points earned through supported activities |
| Leaderboard | View community rankings based on accumulated points |
| Community | Share posts and interact through comments |
| Profile | Manage profile details, language preferences, and referral sharing |
| Installable Experience | Install the app on supported devices and use its PWA capabilities |

## Key Features

### Quran Reader

- Read through a 604-page Madinah Mushaf-style experience.
- Browse content by page, Surah, or Juz.
- Navigate between pages and search the available Surah list.
- Load Quran text from the application's local public data file.

### Quran Challenges

Create reading goals that match your routine:

- Daily, weekly, and monthly goal periods.
- Targets measured in pages, Surahs, or Juz.
- Progress tracking and goal completion feedback.
- SAS rewards when supported goals are completed.

### Daily Azkar

Build a consistent remembrance routine with dedicated categories:

- Morning Azkar
- Evening Azkar
- Sleep Azkar
- After-Salah supplications

The experience includes Arabic remembrance text, progress counters, completion tracking, and SAS rewards for supported activities.

### Streaks and Spiritual Achievement Score

The application uses progress indicators to encourage consistency:

- Daily activity streaks.
- Accumulated SAS points.
- Rewards for completing supported Quran and Azkar activities.
- Progress summaries in the user's profile and home dashboard.

SAS is an application engagement metric. It is intended to represent recorded activity within the app, not a measurement of a person's faith or spiritual worth.

### Community and Leaderboard

- Browse community posts.
- Publish text posts.
- Comment on posts.
- Edit or delete supported content.
- View leaderboard rankings.

Some community and ranking experiences depend on Firebase data being available and correctly configured.

### Account and Profile

- Sign in with Google through Firebase Authentication.
- Create and maintain a user profile in Cloud Firestore.
- Update the displayed profile name.
- View progress information and referral details.
- Sign out of the application.

### Language and Notifications

- English and Arabic interface translations.
- Browser notification permission support.
- Daily reminder scheduling for morning, evening, and sleep Azkar.
- Language selection from the profile experience.

### Progressive Web App

The project includes a web app manifest and service worker.

- Installable app experience on supported browsers.
- Static asset caching for selected application resources.
- Cached Quran text and application shell resources.
- Runtime caching for supported network requests.

Offline behavior depends on which resources have already been cached and should not be treated as a guarantee that every feature works without an internet connection.

## Technology Stack

| Technology | Purpose |
| --- | --- |
| React 18 | Component-based user interface |
| TypeScript | Type-safe application development |
| Vite 5 | Development server and production build tooling |
| Tailwind CSS | Utility-first styling |
| shadcn/ui and Radix UI | Accessible interface primitives |
| Framer Motion | Interface animations and transitions |
| React Router | Client-side navigation |
| TanStack Query | Server-state and asynchronous data utilities |
| Firebase Authentication | Google sign-in and user authentication |
| Cloud Firestore | User profiles, goals, activity, and application data |
| Lucide React | Interface icons |
| Recharts | Data visualization components |
| Vitest | Test runner |
| ESLint | Code quality and linting |

## Application Architecture

The application is a client-rendered React single-page application.

```text
Browser
  |
  v
React + TypeScript + Vite
  |
  +-- React Router
  |     +-- Home
  |     +-- Quran Reader
  |     +-- Quran Challenges
  |     +-- Azkar
  |     +-- Leaderboard
  |     +-- Community
  |     +-- Profile
  |
  +-- Context Providers
  |     +-- Authentication
  |     +-- Language
  |
  +-- Firebase
  |     +-- Firebase Authentication
  |     +-- Cloud Firestore
  |
  +-- PWA
        +-- Web App Manifest
        +-- Service Worker
        +-- Cached Static Resources
```

### Data and authentication

Firebase Authentication handles Google sign-in. Cloud Firestore stores user profile information and application data used by features such as goals, progress, community activity, and rankings.

The Quran reader obtains its Quran text from `public/quran-text.json`, while page organization is supported by local Mushaf data utilities.

The project does not require a separate custom Node.js/Express backend for the current client architecture.

## Application Routes

| Route | Page | Access |
| --- | --- | --- |
| `/` | Home dashboard | Public |
| `/quran` | Quran reader | Authentication required |
| `/quran-challenge` | Quran reading goals | Authentication required |
| `/azkar` | Azkar routines | Authentication required |
| `/leaderboard` | Community leaderboard | Authentication required |
| `/community` | Community posts and comments | Authentication required |
| `/profile` | User profile and sign-in | Public entry; account features require sign-in |

Routes are defined in `src/App.tsx`. Pages are lazy-loaded to reduce the initial JavaScript loading cost.

## Getting Started

### Prerequisites

Install the following tools before running the project:

- [Node.js](https://nodejs.org/) — use a current LTS release.
- npm — included with Node.js.
- Git.

Check your installed versions:

```bash
node --version
npm --version
git --version
```

### 1. Clone the repository

```bash
git clone https://github.com/usamaawol/goldenakhirabuilder1.git
cd goldenakhirabuilder1
```

### 2. Install dependencies

```bash
npm install
```

### 3. Configure Firebase

The application currently initializes Firebase in:

```text
src/lib/firebase.ts
```

The Firebase web configuration is currently defined in that file. To run your own instance:

1. Create a project in the [Firebase Console](https://console.firebase.google.com/).
2. Register a Web App in your Firebase project.
3. Enable Google as a sign-in provider in Firebase Authentication.
4. Create a Cloud Firestore database.
5. Configure Firestore Security Rules for the application's data model.
6. Replace the existing web app configuration in `src/lib/firebase.ts` with your own project's configuration.

**Security note:** Firebase web configuration values, including the web API key, are identifiers used by the client application; they are not a substitute for database security. Protect user data with correctly designed Firestore Security Rules, validate permissions on the server side where applicable, and consider enabling Firebase App Check. Never commit service-account private keys or other server-side secrets.

### 4. Start the development server

```bash
npm run dev
```

Vite will print the local development URL in your terminal. Open that URL in your browser.

## Available Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start the local Vite development server |
| `npm run build` | Generate the production build |
| `npm run build:dev` | Generate a development-mode build |
| `npm run preview` | Preview the production build locally |
| `npm run lint` | Run ESLint |
| `npm test` | Run the Vitest test suite |
| `npm run test:watch` | Run tests in watch mode |

## Project Structure

The following is a high-level view of the main application directories:

```text
goldenakhirabuilder1/
├── public/
│   ├── quran-text.json
│   ├── manifest.json
│   ├── sw.js
│   └── icons and static assets
├── src/
│   ├── components/
│   │   └── reusable UI and application components
│   ├── contexts/
│   │   ├── AuthContext.tsx
│   │   └── LanguageContext.tsx
│   ├── lib/
│   │   ├── firebase.ts
│   │   ├── Quran and Mushaf data utilities
│   │   ├── goal and activity services
│   │   └── notification services
│   ├── pages/
│   │   ├── Index.tsx
│   │   ├── QuranReaderPage.tsx
│   │   ├── QuranChallengePage.tsx
│   │   ├── AzkarPage.tsx
│   │   ├── LeaderboardPage.tsx
│   │   ├── CommunityPage.tsx
│   │   └── ProfilePage.tsx
│   ├── App.tsx
│   ├── main.tsx
│   └── index.css
├── index.html
├── package.json
├── tailwind.config.ts
├── tsconfig.json
└── vite.config.ts
```

*This is a simplified overview; additional components, services, configuration files, and UI primitives are present in the repository.*

## Deployment

Golden Akhira Builder can be deployed as a static frontend using a hosting provider that supports Vite applications, such as [Vercel](https://vercel.com/) or [Netlify](https://www.netlify.com/).

Typical deployment settings:

| Setting | Value |
| --- | --- |
| Install command | `npm install` |
| Build command | `npm run build` |
| Output directory | `dist` |

For client-side routing, configure the hosting provider to serve `index.html` as the fallback for application routes. Also make sure the production domain is authorized in Firebase Authentication and that Firestore Security Rules are deployed.

## Development Notes

- The interface is designed around a mobile-first layout.
- Page components are loaded lazily through React Router.
- Authentication and language state are provided through React Context.
- Quran text is served as a local static asset.
- Firestore persistence is enabled where the browser supports it.
- Notification reminders require browser permission and an active application context; they are not a replacement for a server-managed push notification system.

## Current Scope and Considerations

This README describes the implementation visible in the repository. A few important considerations for contributors and deployers:

- Prayer-time information is presented in the home experience; verify its data source and location handling before relying on it for a production deployment.
- PWA caching improves repeat visits, but complete offline support is not guaranteed for Firebase-backed features.
- Referral, leaderboard, community, and reward behavior depends on the corresponding Firebase data and security configuration.
- Client-side role checks or hidden UI controls must never be treated as authorization. Enforce administrative permissions in Firestore Security Rules or trusted server-side code.
- Review the accuracy, sourcing, and completeness of Quran and Azkar content before publishing changes to religious text.

## Contributing

Contributions that improve usability, accessibility, performance, reliability, and content quality are welcome.

1. Fork the repository.
2. Create a focused feature branch.
3. Make your changes and run the relevant checks.
4. Test the affected experience in the browser.
5. Open a pull request with a clear explanation and screenshots when the UI changes.

Please avoid committing credentials, private keys, user data, or local environment files.

## Roadmap Ideas

Potential areas for future improvement include:

- More robust offline-first reading and progress synchronization.
- Location-aware prayer times with a clearly documented calculation method.
- More flexible notification and reminder preferences.
- Expanded language support.
- Improved accessibility and automated test coverage.
- Stronger server-enforced validation for points, referrals, and administrative actions.
- More detailed personal progress insights.

## License

No explicit open-source license is currently documented in this repository. Unless a license is added, the project should be treated as having all rights reserved by its owner.

## Author

**Usama Awol**

- GitHub: [@usamaawol](https://github.com/usamaawol)
- LinkedIn: [Usama Awol](https://www.linkedin.com/in/usama-awol/)

---

<p align="center">
  Made with purpose — one consistent good deed at a time.
</p>
