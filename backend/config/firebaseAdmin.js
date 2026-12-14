const { initializeApp, cert, getApps } = require("firebase-admin/app");
const { getAuth } = require("firebase-admin/auth");
const serviceAccount = require("./serviceAccountKey.json");

if (!getApps().length) {
  initializeApp({ credential: cert(serviceAccount) });
}

// controller me admin.auth() hi chalta rahe, isliye ye shape rakha hai
module.exports = {
  auth: () => getAuth(),
};
