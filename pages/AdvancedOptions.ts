import type { Locator, Page } from '@playwright/test';

/** Restriction controls shown on the home page when "Advanced" is enabled. */
export class AdvancedOptions {
  readonly maxCalories: Locator;
  readonly minToppings: Locator;
  readonly maxToppings: Locator;
  readonly numberInputs: Locator;
  readonly excludedTools: Locator;
  readonly toolOptions: Locator;
  readonly vegetarian: Locator;
  readonly customName: Locator;

  constructor(readonly page: Page) {
    // The three number inputs share one duplicated id, so only the first gets an
    // accessible name (all three labels concatenated). There is no accessible way
    // to tell them apart, so they are located by role + position, in visual order.
    this.numberInputs = page.getByRole('spinbutton');
    this.maxCalories = this.numberInputs.nth(0);
    this.minToppings = this.numberInputs.nth(1);
    this.maxToppings = this.numberInputs.nth(2);
    // The multi-select has no accessible name; it is the only listbox on the page.
    this.excludedTools = page.getByRole('listbox');
    this.toolOptions = this.excludedTools.getByRole('option');
    this.vegetarian = page.getByRole('checkbox', { name: 'Must be vegetarian' });
    this.customName = page.getByRole('textbox', { name: 'Custom Pizza Name:' });
  }

  async setMaxCalories(value: number): Promise<void> {
    await this.maxCalories.fill(String(value));
  }

  async setToppings(min: number, max: number): Promise<void> {
    await this.minToppings.fill(String(min));
    await this.maxToppings.fill(String(max));
  }

  /** Selects exactly the given tools (an empty list clears the selection). */
  async excludeTools(tools: string[]): Promise<void> {
    await this.excludedTools.selectOption(tools);
  }

  async setVegetarian(on: boolean): Promise<void> {
    await this.vegetarian.setChecked(on);
  }
}
