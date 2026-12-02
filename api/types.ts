/*
 * Request types from the OpenAPI contract, plus the response types inferred
 * from the runtime schemas in ./schemas.ts.
 */

/** Contract `Restrictions` (body of `POST /api/pizza`); all fields optional. */
export interface Restrictions {
  maxCaloriesPerSlice?: number;
  mustBeVegetarian?: boolean;
  excludedIngredients?: string[];
  excludedTools?: string[];
  maxNumberOfToppings?: number;
  minNumberOfToppings?: number;
  customName?: string;
}

/** Body of `POST /api/users` and `POST /api/users/token/login`. */
export interface Credentials {
  username: string;
  password: string;
}

/** Body of `POST/PUT /api/ratings[/{id}]` (contract `Rating` without the read-only id). */
export interface RatingInput {
  stars: number;
  pizza_id: number;
}

/** Path parameter of `GET /api/ingredients/{type}` (contract enum). */
export type IngredientType = 'olive_oil' | 'tomato' | 'mozzarella' | 'topping';

export type {
  ApiError,
  Config,
  Dough,
  DoughList,
  Ingredient,
  IngredientList,
  LoginToken,
  Pizza,
  PizzaRecommendation,
  Rating,
  RatingList,
  ToolList,
  User,
} from './schemas';
