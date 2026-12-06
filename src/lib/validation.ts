import { z } from "zod";

export const propertySchema = z.object({ name: z.string().trim().min(2).max(160), address: z.string().trim().min(3).max(300), property_type: z.string().trim().max(80).default("Commercial") });
export const contractorSchema = z.object({ name: z.string().trim().min(2).max(160), email: z.string().email().optional().or(z.literal("")), service_categories: z.array(z.string().max(80)).max(20).default([]) });
export const assetSchema = z.object({ property_id: z.string().uuid(), name: z.string().trim().min(2).max(160), category: z.string().trim().min(2).max(80), asset_identifier: z.string().trim().max(100).optional() });
export const obligationSchema = z.object({ property_id: z.string().uuid(), asset_id: z.string().uuid().optional().or(z.literal("")), title: z.string().trim().min(3).max(200), due_date: z.string().date(), contractor_id: z.string().uuid().optional().or(z.literal("")), interval_label: z.string().trim().max(100).optional() });
export const actionSchema = z.object({ property_id: z.string().uuid(), title: z.string().trim().min(3).max(240), description: z.string().trim().max(4000).optional(), priority: z.enum(["low", "medium", "high", "urgent"]), due_date: z.string().date().optional() });
