import {
  boolean,
  index,
  integer,
  jsonb,
  pgTable,
  primaryKey,
  text,
  timestamp,
} from "drizzle-orm/pg-core";

export const messagesTable = pgTable(
  "messages",
  {
    id: text("id").primaryKey(),
    name: text("name").notNull(),
    contact: text("contact").notNull(),
    topic: text("topic").notNull().default("General"),
    message: text("message").notNull(),
    status: text("status").notNull().default("unread"),
    starred: boolean("starred").notNull().default(false),
    note: text("note"),
    deliveredToWebhook: boolean("delivered_to_webhook").notNull().default(false),
    deletedAt: timestamp("deleted_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index("messages_created_at_idx").on(table.createdAt),
    index("messages_status_idx").on(table.status),
    index("messages_deleted_at_idx").on(table.deletedAt),
  ]
);

export const chatLogsTable = pgTable(
  "chat_logs",
  {
    id: text("id").primaryKey(),
    question: text("question").notNull(),
    reply: text("reply").notNull(),
    engine: text("engine").notNull(),
    model: text("model").notNull(),
    locale: text("locale").notNull().default("zh"),
    latencyMs: integer("latency_ms").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("chat_logs_created_at_idx").on(table.createdAt)]
);

export const kbEntriesTable = pgTable(
  "kb_entries",
  {
    id: text("id").primaryKey(),
    category: text("category").notNull().default("综合"),
    title: text("title").notNull(),
    questions: jsonb("questions").$type<string[]>().notNull().default([]),
    keywords: jsonb("keywords").$type<string[]>().notNull().default([]),
    answerZh: text("answer_zh").notNull().default(""),
    answerEn: text("answer_en").notNull().default(""),
    variantsZh: jsonb("variants_zh").$type<string[]>(),
    variantsEn: jsonb("variants_en").$type<string[]>(),
    repeatReplyZh: text("repeat_reply_zh"),
    repeatReplyEn: text("repeat_reply_en"),
    enabled: boolean("enabled").notNull().default(true),
    sortOrder: integer("sort_order").notNull().default(0),
    deletedAt: timestamp("deleted_at", { withTimezone: true }),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("kb_entries_deleted_at_idx").on(table.deletedAt)]
);

export const qaCacheTable = pgTable(
  "qa_cache",
  {
    id: text("id").primaryKey(),
    question: text("question").notNull(),
    normalizedQuestion: text("normalized_question").notNull(),
    altQuestions: jsonb("alt_questions").$type<string[]>(),
    answer: text("answer").notNull(),
    locale: text("locale").notNull().default("zh"),
    model: text("model").notNull(),
    hits: integer("hits").notNull().default(1),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    lastHitAt: timestamp("last_hit_at", { withTimezone: true }).notNull().defaultNow(),
    expandedAt: timestamp("expanded_at", { withTimezone: true }),
    auditedAt: timestamp("audited_at", { withTimezone: true }),
    deletedAt: timestamp("deleted_at", { withTimezone: true }),
  },
  (table) => [
    index("qa_cache_norm_locale_idx").on(table.normalizedQuestion, table.locale),
    index("qa_cache_deleted_at_idx").on(table.deletedAt),
  ]
);

export const auditLogsTable = pgTable(
  "audit_logs",
  {
    id: text("id").primaryKey(),
    actorRole: text("actor_role").notNull(),
    action: text("action").notNull(),
    target: text("target").notNull(),
    clientIp: text("client_ip").notNull(),
    summary: text("summary").notNull(),
    beforeJson: jsonb("before_json"),
    afterJson: jsonb("after_json"),
    success: boolean("success").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index("audit_logs_created_at_idx").on(table.createdAt),
    index("audit_logs_action_idx").on(table.action),
  ]
);

export const kvConfigsTable = pgTable("kv_configs", {
  key: text("key").primaryKey(),
  value: jsonb("value").notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const contentVersionsTable = pgTable(
  "content_versions",
  {
    id: text("id").primaryKey(),
    version: integer("version").notNull(),
    summary: text("summary").notNull().default(""),
    payload: jsonb("payload").$type<Record<string, unknown>>().notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index("content_versions_version_idx").on(table.version),
    index("content_versions_created_at_idx").on(table.createdAt),
  ]
);

export const messageRepliesTable = pgTable(
  "message_replies",
  {
    id: text("id").primaryKey(),
    messageId: text("message_id").notNull(),
    toEmail: text("to_email").notNull(),
    subject: text("subject").notNull(),
    body: text("body").notNull(),
    sentByRole: text("sent_by_role").notNull().default("owner"),
    providerId: text("provider_id"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index("message_replies_message_id_idx").on(table.messageId),
    index("message_replies_created_at_idx").on(table.createdAt),
  ]
);

export const siteAnalyticsDailyTable = pgTable(
  "site_analytics_daily",
  {
    dateKey: text("date_key").notNull(),
    metric: text("metric").notNull(),
    dimension: text("dimension").notNull().default(""),
    count: integer("count").notNull().default(0),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    primaryKey({
      name: "site_analytics_daily_pkey",
      columns: [table.dateKey, table.metric, table.dimension],
    }),
    index("site_analytics_daily_date_idx").on(table.dateKey),
  ]
);
