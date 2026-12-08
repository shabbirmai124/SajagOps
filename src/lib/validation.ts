import { z } from "zod";

export const uuidSchema = z.string().uuid();

export const propertySchema = z.object({
  name: z.string().trim().min(2).max(160),
  address: z.string().trim().min(3).max(300),
  property_type: z.string().trim().max(80).default("Commercial"),
  jurisdiction: z.string().trim().min(2).max(80).default("Bangladesh"),
});

export const contractorSchema = z.object({
  name: z.string().trim().min(2).max(160),
  email: z.string().trim().email().max(254).optional().or(z.literal("")),
  phone: z.string().trim().max(40).optional().or(z.literal("")),
  service_categories: z.array(z.string().trim().max(80)).max(20).default([]),
});

export const assetSchema = z.object({
  property_id: z.string().uuid(),
  name: z.string().trim().min(2).max(160),
  category: z.string().trim().min(2).max(80),
  asset_identifier: z.string().trim().max(100).optional(),
  manufacturer: z.string().trim().max(120).optional(),
  model: z.string().trim().max(120).optional(),
});

export const obligationSchema = z.object({
  property_id: z.string().uuid(),
  asset_id: z.string().uuid().optional().or(z.literal("")),
  title: z.string().trim().min(3).max(200),
  due_date: z.string().date(),
  contractor_id: z.string().uuid().optional().or(z.literal("")),
  interval_label: z.string().trim().max(100).optional(),
});

export const obligationUpdateSchema = z.object({
  id: z.string().uuid(),
  status: z.enum(["expected", "received", "processing", "needs_review", "accepted", "cancelled"]),
});

export const evidenceReviewSchema = z.object({
  status: z.enum(["accepted", "rejected"]),
});

export const actionSchema = z.object({
  property_id: z.string().uuid(),
  evidence_id: z.string().uuid().optional().or(z.literal("")),
  title: z.string().trim().min(3).max(240),
  description: z.string().trim().max(4000).optional(),
  priority: z.enum(["low", "medium", "high", "urgent"]),
  due_date: z.string().date().optional(),
});

export const actionUpdateSchema = z.object({
  id: z.string().uuid(),
  status: z.enum(["open", "assigned", "work_scheduled", "awaiting_verification", "closed"]),
  description: z.string().trim().max(4000).optional(),
});

