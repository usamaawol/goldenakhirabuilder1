import * as admin from "firebase-admin";
import * as logger from "firebase-functions/logger";
import { onRequest } from "firebase-functions/v2/https";
import {
  getAllowedCorsOrigins,
  handleDeleteUserAccountRequest,
  type FirestoreLike,
} from "./accountDeletion";

if (!admin.apps.length) {
  admin.initializeApp();
}

export const deleteUserAccount = onRequest(
  { cors: getAllowedCorsOrigins() },
  async (req, res) => {
    await handleDeleteUserAccountRequest(req, res, {
      auth: admin.auth(),
      db: admin.firestore() as unknown as FirestoreLike,
      logError: (msg, meta) => logger.error(msg, meta),
    });
  },
);
