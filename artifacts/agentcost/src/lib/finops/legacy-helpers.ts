import { tokenCost } from './decimal';
import { ModelPricingEntry, findModel } from './pricing';

export { findModel };

export function tokenCostFromModel(
  monthlyInputTokens: number,
  monthlyOutputTokens: number,
  model: ModelPricingEntry
) {
  return {
    inputCost: tokenCost(monthlyInputTokens, model.inputPrice),
    outputCost: tokenCost(monthlyOutputTokens, model.outputPrice),
  };
}
