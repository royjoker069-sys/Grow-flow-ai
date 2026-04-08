import { pgTable, text, timestamp, boolean, jsonb, integer } from "drizzle-orm/pg-core";

export const usersTable = pgTable("users", {
  id: text("id").primaryKey(),
  email: text("email"),
  razorpayCustomerId: text("razorpay_customer_id"),
  razorpaySubscriptionId: text("razorpay_subscription_id"),
  subscriptionStatus: text("subscription_status").notNull().default("free"),
  planType: text("plan_type").notNull().default("free"),
  trialStartDate: timestamp("trial_start_date", { withTimezone: true }),
  trialEndsAt: timestamp("trial_ends_at", { withTimezone: true }),
  toolTrials: jsonb("tool_trials").$type<Record<string, number>>().default({}),
  deviceId: text("device_id"),
  lastLoginAt: timestamp("last_login_at", { withTimezone: true }),
  emailNotifications: boolean("email_notifications").notNull().default(true),
  productUpdates: boolean("product_updates").notNull().default(true),
  weeklyDigest: boolean("weekly_digest").notNull().default(true),
  marketingEmails: boolean("marketing_emails").notNull().default(false),
  referralCode: text("referral_code").unique(),
  referralUsedCode: text("referral_used_code"),
  hasSeenReferralPopup: boolean("has_seen_referral_popup").notNull().default(false),
  currentStreak: integer("current_streak").notNull().default(0),
  lastStreakDate: text("last_streak_date"),
  niche: text("niche"),
  tonePreference: text("tone_preference"),
  platformPreference: text("platform_preference"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export type User = typeof usersTable.$inferSelect;
export type InsertUser = typeof usersTable.$inferInsert;
