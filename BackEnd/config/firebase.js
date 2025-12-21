const admin = require('firebase-admin');
const path = require('path');
require('dotenv').config();

// Use the JSON file directly
const serviceAccount = require('../cognitivespace000-firebase-adminsdk-fbsvc-a839a3001a.json');

// Initialize Firebase Admin
if (!admin.apps.length) {
  admin.initializeApp({
    credential: admin.credential.cert(serviceAccount),
    databaseURL: `https://${serviceAccount.project_id}.firebaseio.com`
  });
}

// Get Firestore instance
const db = admin.firestore();

// Get Auth instance
const auth = admin.auth();

module.exports = { admin, db, auth };