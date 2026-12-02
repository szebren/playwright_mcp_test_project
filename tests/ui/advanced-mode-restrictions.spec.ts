// spec: specs/ui/advanced-mode-restrictions.md
// seed: tests/seed.spec.ts

import { test, expect } from '../../fixtures';
import type { HomePage, PizzaResult } from '../../pages/HomePage';
import type { RecommendationSection } from '../../pages/RecommendationSection';

/** The server is random, so each constraint is checked over several recommendations. */
const RUNS = 10;
/** One olive oil, one tomato and one mozzarella are always added to the toppings. */
const BASE_INGREDIENTS = 3;

/**
 * Requests a pizza and waits until the UI shows that exact response, so the
 * assertions that follow never read the previous recommendation.
 */
async function requestAndWaitForUi(
  homePage: HomePage,
  recommendation: RecommendationSection,
): Promise<PizzaResult> {
  const result = await homePage.requestPizza();
  expect(result.status).toBe(200);
  await expect(recommendation.name).toHaveText(`Name: ${result.body!.pizza.name}`);
  return result;
}

test.describe('Guest requests a pizza with Advanced mode restrictions', () => {
  test.beforeEach(async ({ homePage }) => {
    await homePage.goto();
    await expect(homePage.heading).toBeVisible();
  });

  test('Advanced mode controls', async ({ homePage, advancedOptions }) => {
    // AC1: No restriction controls before Advanced is enabled.
    await expect(advancedOptions.numberInputs).toHaveCount(0);
    await expect(advancedOptions.excludedTools).toHaveCount(0);
    await expect(advancedOptions.vegetarian).toHaveCount(0);
    await expect(advancedOptions.customName).toHaveCount(0);

    await homePage.toggleAdvanced();

    // AC2: Three number inputs with defaults 1000, 2, 5 (in this order).
    await expect(advancedOptions.numberInputs).toHaveCount(3);
    await expect(advancedOptions.maxCalories).toHaveValue('1000');
    await expect(advancedOptions.minToppings).toHaveValue('2');
    await expect(advancedOptions.maxToppings).toHaveValue('5');

    // AC3: Tools Knife / Pizza cutter / Scissors, none selected; vegetarian off; name empty.
    await expect(advancedOptions.toolOptions).toHaveText(['Knife', 'Pizza cutter', 'Scissors']);
    await expect(advancedOptions.excludedTools).toHaveValues([]);
    await expect(advancedOptions.vegetarian).not.toBeChecked();
    await expect(advancedOptions.customName).toHaveValue('');
  });

  test('Max calories per slice', async ({ homePage, advancedOptions, recommendation }) => {
    await homePage.toggleAdvanced();
    // 600, not 500: the server exceeds 500 in ~2.5 % of responses (spec Observations, D16).
    await advancedOptions.setMaxCalories(600);

    for (let i = 0; i < RUNS; i++) {
      const { requestBody } = await requestAndWaitForUi(homePage, recommendation);
      // AC4: The request carries maxCaloriesPerSlice: 600.
      expect(requestBody.maxCaloriesPerSlice).toBe(600);
      // AC5: Calories per slice <= 600.
      expect(await recommendation.caloriesPerSlice()).toBeLessThanOrEqual(600);
    }
  });

  test('Must be vegetarian', async ({ homePage, advancedOptions, recommendation }) => {
    await homePage.toggleAdvanced();
    await advancedOptions.setVegetarian(true);

    for (let i = 0; i < RUNS; i++) {
      const { requestBody, body } = await requestAndWaitForUi(homePage, recommendation);
      // AC6: The request carries mustBeVegetarian: true.
      expect(requestBody.mustBeVegetarian).toBe(true);
      // AC7: Response is vegetarian and so is every ingredient (not visible in the UI).
      expect(body!.vegetarian).toBe(true);
      expect(body!.pizza.ingredients.length).toBeGreaterThan(0);
      for (const ingredient of body!.pizza.ingredients) {
        expect(ingredient.vegetarian).toBe(true);
      }
    }
  });

  test('Excluded tools', async ({ homePage, advancedOptions, recommendation }) => {
    await homePage.toggleAdvanced();

    await advancedOptions.excludeTools(['Knife']);
    for (let i = 0; i < RUNS; i++) {
      const { requestBody } = await requestAndWaitForUi(homePage, recommendation);
      // AC8: The request carries excludedTools ["Knife"] and Knife is never used.
      expect(requestBody.excludedTools).toEqual(['Knife']);
      await expect(recommendation.tool).not.toHaveText('Tool: Knife');
    }

    await advancedOptions.excludeTools(['Knife', 'Pizza cutter']);
    for (let i = 0; i < RUNS; i++) {
      await requestAndWaitForUi(homePage, recommendation);
      // AC9: Only Scissors remains.
      await expect(recommendation.tool).toHaveText('Tool: Scissors');
    }

    await advancedOptions.excludeTools(['Knife', 'Pizza cutter', 'Scissors']);
    const allExcluded = await homePage.requestPizza();
    // AC10: Excluding every tool shows the error and no recommendation.
    expect(allExcluded.status).toBe(500);
    await expect(homePage.recommendationError).toBeVisible();
    await expect(recommendation.heading).toHaveCount(0);
  });

  test('Number of toppings', async ({ homePage, advancedOptions, recommendation }) => {
    await homePage.toggleAdvanced();

    // Lower bound: at least one topping. The server does not guarantee the minimum
    // (known issue, see the spec's Observations), so only the maximum is strict.
    const cases = [
      { min: 3, max: 3 }, // AC12
      { min: 2, max: 3 }, // AC13
    ];
    for (const { min, max } of cases) {
      await advancedOptions.setToppings(min, max);
      for (let i = 0; i < RUNS; i++) {
        const { requestBody } = await requestAndWaitForUi(homePage, recommendation);
        // AC11: The request carries the entered topping limits.
        expect(requestBody.minNumberOfToppings).toBe(min);
        expect(requestBody.maxNumberOfToppings).toBe(max);

        // AC12 / AC13: At most `max` toppings and at least one topping (+3 base items).
        const count = await recommendation.ingredients.count();
        expect(count).toBeLessThanOrEqual(BASE_INGREDIENTS + max);
        expect(count).toBeGreaterThanOrEqual(BASE_INGREDIENTS + 1);
      }
    }
  });

  test('Edge values', async ({ homePage, advancedOptions, recommendation }) => {
    await homePage.toggleAdvanced();

    await advancedOptions.setToppings(5, 2);
    await requestAndWaitForUi(homePage, recommendation);
    // AC14: Min > Max is not validated; HTTP 200 and a recommendation is shown.
    await expect(recommendation.heading).toBeVisible();
    await expect(homePage.recommendationError).toHaveCount(0);

    await advancedOptions.setToppings(2, 5);
    await advancedOptions.setMaxCalories(300);
    await requestAndWaitForUi(homePage, recommendation);
    // AC15: An unsatisfiable calorie limit still shows a recommendation (calories not asserted).
    await expect(recommendation.heading).toBeVisible();
    await expect(homePage.recommendationError).toHaveCount(0);

    await homePage.toggleAdvanced();
    // AC16: Turning Advanced off hides the controls and the recommendation.
    await expect(advancedOptions.numberInputs).toHaveCount(0);
    await expect(advancedOptions.excludedTools).toHaveCount(0);
    await expect(advancedOptions.vegetarian).toHaveCount(0);
    await expect(recommendation.heading).toHaveCount(0);
  });
});
