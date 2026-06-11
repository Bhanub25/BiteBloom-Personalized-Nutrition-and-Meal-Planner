// ============================================================
// BITE-BLOOM ADMIN-DIETICIAN SERVICE — MONGODB SCHEMA
// Run: mongosh < mongodb-schema.js
// Database: dietdb
// ============================================================

use dietdb;

// ---------- admins ----------
db.createCollection("admins");
db.admins.createIndex({ email: 1 }, { unique: true });

// ---------- dieticians ----------
db.createCollection("dieticians");
db.dieticians.createIndex({ email: 1 }, { unique: true });

// ---------- dietPlans ----------
db.createCollection("dietPlans");
db.dietPlans.createIndex({ dieticianId: 1 });
db.dietPlans.createIndex({ assignedUserIds: 1 });

// ---------- nutritionRecommendations ----------
db.createCollection("nutritionRecommendations");
db.nutritionRecommendations.createIndex({ userId: 1 });
db.nutritionRecommendations.createIndex({ dieticianId: 1 });

// ---------- reports ----------
db.createCollection("reports");
db.reports.createIndex({ category: 1 });

// ---------- analytics ----------
db.createCollection("analytics");
db.analytics.createIndex({ dieticianId: 1, recordDate: 1 });
db.analytics.createIndex({ userId: 1 });

print("MongoDB schema indexes created for dietdb");
