import { Request, Response } from 'express';
import { prisma } from '../lib/prisma';
import { calculateRecipeCost } from '../utils/costCalculator';
import PDFDocument from 'pdfkit';

export const updateRecipe = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { items, ...recipeData } = req.body;

    // Deleta todos os itens antigos e recria (estratégia simples e confiável)
    await prisma.recipeItem.deleteMany({ where: { recipeId: id } });

    const recipe = await prisma.recipe.update({
      where: { id },
      data: {
        ...recipeData,
        ingredients: items && items.length > 0 ? {
          create: items.map((item: any) => ({
            quantity: item.quantity,
            ingredientId: item.ingredientId || null,
            subproductId: item.subproductId || null,
          }))
        } : undefined
      },
      include: { ingredients: true }
    });
    res.json(recipe);
  } catch (error) {
    res.status(500).json({ message: 'Erro ao atualizar receita', error });
  }
};

export const deleteRecipe = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    // Deleta itens primeiro para evitar violação de FK
    await prisma.recipeItem.deleteMany({ where: { recipeId: id } });
    await prisma.recipe.delete({ where: { id } });
    res.json({ message: 'Receita excluída com sucesso' });
  } catch (error) {
    res.status(500).json({ message: 'Erro ao excluir receita', error });
  }
};

export const createRecipe = async (req: Request, res: Response) => {
  try {
    const { items, ...recipeData } = req.body;
    
    const recipe = await prisma.recipe.create({
      data: {
        ...recipeData,
        ingredients: items && items.length > 0 ? {
          create: items.map((item: any) => ({
            quantity: item.quantity,
            ingredientId: item.ingredientId,
            subproductId: item.subproductId,
          }))
        } : undefined
      },
      include: {
        ingredients: true
      }
    });

    res.status(201).json(recipe);
  } catch (error) {
    res.status(500).json({ message: 'Erro ao criar receita', error });
  }
};

export const getRecipes = async (req: Request, res: Response) => {
  try {
    const recipes = await prisma.recipe.findMany({
      include: { ingredients: true }
    });
    res.json(recipes);
  } catch (error) {
    res.status(500).json({ message: 'Erro ao buscar receitas' });
  }
};

export const getRecipeById = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const recipe = await prisma.recipe.findUnique({
      where: { id },
      include: {
        ingredients: {
          include: {
            ingredient: true,
            subproduct: true
          }
        }
      }
    });

    if (!recipe) return res.status(404).json({ message: 'Receita não encontrada' });

    const costs = await calculateRecipeCost(id);

    res.json({
      ...recipe,
      costs
    });
  } catch (error) {
    res.status(500).json({ message: 'Erro ao buscar receita e calcular custos', error });
  }
};

// Rota de exportação de PDF da Ficha Técnica
export const exportRecipePdf = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const recipe = await prisma.recipe.findUnique({
      where: { id },
      include: {
        ingredients: {
          include: {
            ingredient: true,
            subproduct: true
          }
        }
      }
    });

    if (!recipe) return res.status(404).json({ message: 'Receita não encontrada' });

    const costs = await calculateRecipeCost(id);

    const doc = new PDFDocument({ margin: 50 });
    const filename = `Ficha_Tecnica_${recipe.name.replace(/\s+/g, '_')}.pdf`;
    
    // Configura os headers para forçar o download como stream
    res.setHeader('Content-disposition', `attachment; filename="${filename}"`);
    res.setHeader('Content-type', 'application/pdf');
    
    doc.pipe(res);

    // Header do PDF
    doc.fontSize(20).font('Helvetica-Bold').text('FICHA TÉCNICA PROFISSIONAL', { align: 'center' });
    doc.moveDown(1);
    
    doc.fontSize(16).fillColor('#e91e63').text(recipe.name, { align: 'center' });
    doc.fillColor('#000000');
    doc.moveDown(0.5);
    
    doc.fontSize(12).font('Helvetica').text(`Rendimento: ${recipe.yield} ${recipe.yieldUnit}`);
    doc.text(`Data de Geração: ${new Date().toLocaleDateString('pt-BR')}`);
    doc.moveDown(2);

    // Tabela Limpa
    doc.font('Helvetica-Bold').fontSize(10);
    const tableTop = doc.y;
    doc.text('Qtd', 50, tableTop);
    doc.text('Unidade', 100, tableTop);
    doc.text('Ingrediente/Subproduto', 180, tableTop);
    doc.text('Custo Estimado (R$)', 430, tableTop);
    
    doc.moveTo(50, tableTop + 15).lineTo(550, tableTop + 15).stroke();
    
    let y = tableTop + 25;
    doc.font('Helvetica');
    
    for (const item of recipe.ingredients) {
      const name = item.ingredient ? item.ingredient.name : (item.subproduct ? item.subproduct.name : 'Desconhecido');
      const unit = item.ingredient ? item.ingredient.unit : (item.subproduct ? item.subproduct.yieldUnit : '');
      
      let itemCost = 0;
      if (item.ingredient) {
        const lossFactor = item.ingredient.lossFactor || 0;
        itemCost = item.quantity * (item.ingredient.costPerUnit / (1 - lossFactor));
      }

      doc.text(item.quantity.toString(), 50, y);
      doc.text(unit, 100, y);
      doc.text(name, 180, y);
      doc.text(itemCost > 0 ? itemCost.toFixed(2) : '---', 430, y);
      
      y += 20;
    }

    doc.moveDown(2);
    
    // Rodapé de Resumo Financeiro
    doc.y = y + 20;
    doc.moveTo(50, doc.y).lineTo(550, doc.y).stroke();
    doc.moveDown(1);
    
    doc.font('Helvetica-Bold').fontSize(14).fillColor('#333333').text('Resumo Financeiro');
    doc.font('Helvetica').fontSize(12);
    doc.moveDown(0.5);
    
    doc.text(`Custo Ingredientes: R$ ${costs.ingredientsCost.toFixed(2)}`);
    doc.text(`Custo Mão de Obra: R$ ${costs.laborCost.toFixed(2)}`);
    doc.text(`Custos Extras: R$ ${costs.extraCosts.toFixed(2)}`);
    
    doc.moveDown(0.5);
    doc.font('Helvetica-Bold').fillColor('#d32f2f').text(`Custo Unitário Final: R$ ${costs.unitCost.toFixed(2)}`);
    doc.fillColor('#2e7d32').text(`Preço Sugerido (Venda): R$ ${costs.suggestedPrice.toFixed(2)}`);
    
    doc.end();
  } catch (error) {
    console.error(error);
    if (!res.headersSent) {
      res.status(500).json({ message: 'Erro ao gerar PDF', error });
    }
  }
};
