import { z } from 'zod';

/*
 * Runtime schemas for every response body the API tests assert on.
 * Derived from the upstream OpenAPI contract (quickpizza-openapi.yaml), adjusted
 * where the running server disagrees (see "Discrepancies" in specs/api/*.md).
 * Response types are inferred from these schemas so types and validation can't drift.
 */

const positiveInt = z.number().int().positive();

/** Contract `Ingredient`. The server returns `ID`, not the documented `id` (D2). */
export const IngredientSchema = z.object({
  ID: positiveInt,
  name: z.string().min(1),
  caloriesPerSlice: z.number().int().nonnegative(),
  vegetarian: z.boolean(),
});

/** Contract `Dough`. The server returns `ID`, not the documented `id` (D2). */
export const DoughSchema = z.object({
  ID: positiveInt,
  name: z.string().min(1),
  caloriesPerSlice: z.number().int().positive(),
});

/** Contract `Pizza`. */
export const PizzaSchema = z.object({
  id: positiveInt,
  name: z.string().min(1).max(64),
  dough: DoughSchema,
  ingredients: z.array(IngredientSchema).min(1),
  tool: z.string().min(1),
});

/** Contract `PizzaRecommendation` (`POST /api/pizza` 200). */
export const PizzaRecommendationSchema = z.object({
  pizza: PizzaSchema,
  calories: z.number().int().positive(),
  vegetarian: z.boolean(),
});

/** `GET /api/ingredients/{type}` 200. */
export const IngredientListSchema = z.object({ ingredients: z.array(IngredientSchema).min(1) });

/** `GET /api/doughs` 200. */
export const DoughListSchema = z.object({ doughs: z.array(DoughSchema).min(1) });

/** `GET /api/tools` 200. */
export const ToolListSchema = z.object({ tools: z.array(z.string().min(1)).min(1) });

/** `POST /api/users` 201. */
export const UserSchema = z.object({ id: positiveInt, username: z.string().min(1).max(32) });

/** `POST /api/users/token/login` 200 (contract: token header format is "Token {16 chars}"). */
export const LoginTokenSchema = z.object({ token: z.string().length(16) });

/** Contract `Rating`. */
export const RatingSchema = z.object({
  id: positiveInt,
  stars: z.number().int().min(1).max(5),
  pizza_id: positiveInt,
});

/** `GET /api/ratings` 200. */
export const RatingListSchema = z.object({ ratings: z.array(RatingSchema) });

/** JSON error body used by 400/401/403/404 responses (not described in the contract). */
export const ErrorSchema = z.object({ error: z.string().min(1) });

/** `GET /api/config` 200: an object with string values. */
export const ConfigSchema = z.record(z.string(), z.string());

export type Ingredient = z.infer<typeof IngredientSchema>;
export type Dough = z.infer<typeof DoughSchema>;
export type Pizza = z.infer<typeof PizzaSchema>;
export type PizzaRecommendation = z.infer<typeof PizzaRecommendationSchema>;
export type IngredientList = z.infer<typeof IngredientListSchema>;
export type DoughList = z.infer<typeof DoughListSchema>;
export type ToolList = z.infer<typeof ToolListSchema>;
export type User = z.infer<typeof UserSchema>;
export type LoginToken = z.infer<typeof LoginTokenSchema>;
export type Rating = z.infer<typeof RatingSchema>;
export type RatingList = z.infer<typeof RatingListSchema>;
export type ApiError = z.infer<typeof ErrorSchema>;
export type Config = z.infer<typeof ConfigSchema>;
