import { prisma } from '../lib/prisma';

export interface CalculationResult {
  ingredientsCost: number;
  laborCost: number;
  extraCosts: number;
  totalCost: number;
  unitCost: number;
  suggestedPrice: number;
}

export const calculateRecipeCost = async (recipeId: string): Promise<CalculationResult> => {
  const recipe = await prisma.recipe.findUnique({
    where: { id: recipeId },
    include: {
      ingredients: {
        include: {
          ingredient: true,
          subproduct: true,
        }
      }
    }
  });

  if (!recipe) {
    throw new Error('Receita não encontrada');
  }

  let totalIngredientsCost = 0;

  for (const item of recipe.ingredients) {
    if (item.ingredientId && item.ingredient) {
      // 1. Custo Real do Ingrediente (com Fator de Perda)
      // Custo = Quantidade Usada * (Custo de Compra / (Quantidade de Compra * (1 - Fator de Perda)))
      // No schema: costPerUnit representa (Custo de Compra / Quantidade de Compra)
      const quantityUsed = item.quantity;
      const costPerUnit = item.ingredient.costPerUnit;
      const lossFactor = item.ingredient.lossFactor; // valor decimal (ex: 0.1 para 10%)
      
      const realCost = quantityUsed * (costPerUnit / (1 - lossFactor));
      totalIngredientsCost += realCost;
    } else if (item.subproductId && item.subproduct) {
      // Subprodutos aninhados: chamada recursiva
      const subCost = await calculateRecipeCost(item.subproductId);
      
      // Multiplica a quantidade utilizada na receita pai pelo Custo Unitário do subproduto
      totalIngredientsCost += item.quantity * subCost.unitCost;
    }
  }

  // 2. Custo de Mão de Obra
  // Custo = (Valor da Hora / 60) * Tempo em Minutos
  let laborCost = 0;
  if (recipe.laborType === "HORA" && recipe.laborValue && recipe.laborTime) {
    laborCost = (recipe.laborValue / 60) * recipe.laborTime;
  }

  // 3. Custo Unitário
  // Custo = (Soma dos Ingredientes + Mão de Obra + Custos Extras) / Rendimento
  const extraCosts = recipe.extraCosts || 0;
  const yieldAmount = recipe.yield || 1; // Previne divisão por zero se o rendimento for 0 ou nulo

  const totalCost = totalIngredientsCost + laborCost + extraCosts;
  const unitCost = totalCost / yieldAmount;

  // 4. Preço de Venda Sugerido (Markup sobre Custo Unitário)
  // Preço = Custo Unitário / (1 - ((Margem Desejada % + Taxa de Venda %) / 100))
  const marginPercent = recipe.markupPercent || 0;
  const salesTaxPercent = recipe.salesTaxPercent || 0;
  let suggestedPrice = 0;

  const denominator = 1 - ((marginPercent + salesTaxPercent) / 100);
  if (denominator > 0) {
    suggestedPrice = unitCost / denominator;
  }

  return {
    ingredientsCost: totalIngredientsCost,
    laborCost,
    extraCosts,
    totalCost,
    unitCost,
    suggestedPrice
  };
};
