# Golden Ahkira — Vercel Account Deletion Setup (Firebase Spark Compatible)

This guide explains how to configure the `/api/delete-account` Vercel Serverless Function so Golden Ahkira can perform full, authenticated account deletion on the **free Firebase Spark plan** without upgrading to Firebase Blaze.

---

## 1. Create a Firebase Service Account Credential

1. Open the **Firebase Console** and select the production project **`faithapp-e701c`**.
2. Go to **Project Settings** (gear icon) -> **Service accounts**.
3. Click **Generate new private key** and confirm.
4. Store the downloaded JSON file securely on your local machine **outside** the repository.
   - **NEVER** commit this file to Git.
   - **NEVER** place it under `src/`, `public/`, or any `VITE_*` variable.

---

## 2. Configure Vercel Environment Variables

In your **Vercel Dashboard** -> Project **Golden Ahkira** -> **Settings** -> **Environment Variables**:

### Server-side only (NEVER prefix with `VITE_`)
1. **`FIREBASE_SERVICE_ACCOUNT_JSON`**
   - **Value:** Paste the minified JSON contents of the Firebase service account file directly into Vercel's secret environment variable input.
   - **Environments:** **Production** (and **Preview** only if you intentionally test against a staging/dev Firebase project; otherwise leave Preview unset or use a separate test project credential).
   - **Sensitive:** Mark as **Sensitive** in Vercel so its value is hidden from logs and UI readback.

### Client-side endpoint configuration (optional; already defaults to `/api/delete-account`)
2. **`VITE_ACCOUNT_DELETION_URL`**
   - **Value:** `/api/delete-account`
   - **Environments:** Production, Preview, Development.

### Local/Preview CORS (optional, non-production only)
3. **`DEV_CORS_ORIGIN`** *(only if testing locally against a different origin)*
   - **Value:** e.g. `http://localhost:5173`
   - **Environments:** Development / Preview only (ignored in `VERCEL_ENV === "production"`).

---

## 3. Deploy Firestore Indexes & Redeploy Vercel

1. **Deploy Firestore collection-group indexes** (supported on Spark):
   ```bash
   firebase deploy --only firestore:indexes --project faithapp-e701c
   ```
   This deploys the `COLLECTION_GROUP` overrides for `comments.authorId` and `likes.userId` in `firestore.indexes.json`.
2. **Redeploy Vercel** after adding `FIREBASE_SERVICE_ACCOUNT_JSON` so the serverless runtime picks up the environment variable.

---

## 4. Verify Without Exposing Credentials

1. **Verify SPA & API routing:**
   - `GET https://goldenakhirabuilder1.vercel.app/privacy` -> `HTTP 200` (`text/html`)
   - `GET https://goldenakhirabuilder1.vercel.app/delete-account` -> `HTTP 200` (`text/html`)
   - `GET https://goldenakhirabuilder1.vercel.app/api/delete-account` -> `HTTP 405` (`Method not allowed`, confirming the serverless function is active and not rewritten to `index.html`)
2. **Verify auth enforcement:**
   - `POST https://goldenakhirabuilder1.vercel.app/api/delete-account` without an `Authorization: Bearer <token>` header -> `HTTP 401` (`{"ok":false,"error":"Unauthorized"}`).
3. **Verify end-to-end deletion:**
   - Sign in with a dedicated **test account**, create a sample bookmark/note/comment, open `/delete-account`, complete re-authentication + `DELETE` confirmation, and verify HTTP `200` and removal in Firebase Auth + Firestore Console.
