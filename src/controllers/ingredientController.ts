import { Request, Response } from 'express';
import { prisma } from '../lib/prisma';

export const createIngredient = async (req: Request, res: Response) => {
  try {
    const data = req.body;
    const ingredient = await prisma.ingredient.create({ data });
    res.status(201).json(ingredient);
  } catch (error) {
    res.status(500).json({ message: 'Erro ao criar ingrediente', error });
  }
};

export const getIngredients = async (req: Request, res: Response) => {
  try {
    const ingredients = await prisma.ingredient.findMany();
    res.json(ingredients);
  } catch (error) {
    res.status(500).json({ message: 'Erro ao buscar ingredientes' });
  }
};

export const getIngredientById = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const ingredient = await prisma.ingredient.findUnique({ where: { id } });
    if (!ingredient) return res.status(404).json({ message: 'Ingrediente não encontrado' });
    res.json(ingredient);
  } catch (error) {
    res.status(500).json({ message: 'Erro ao buscar ingrediente' });
  }
};

export const updateIngredient = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const data = req.body;

    const oldIngredient = await prisma.ingredient.findUnique({ where: { id } });
    if (!oldIngredient) return res.status(404).json({ message: 'Ingrediente não encontrado' });

    const newIngredient = await prisma.ingredient.update({
      where: { id },
      data,
    });

    // Registra histórico de custo quando houver variação no costPerUnit
    if (data.costPerUnit !== undefined && data.costPerUnit !== oldIngredient.costPerUnit) {
      await prisma.costHistory.create({
        data: {
          ingredientId: id,
          oldCost: oldIngredient.costPerUnit,
          newCost: data.costPerUnit,
        }
      });
    }

    res.json(newIngredient);
  } catch (error) {
    res.status(500).json({ message: 'Erro ao atualizar ingrediente', error });
  }
};

export const deleteIngredient = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    await prisma.ingredient.delete({ where: { id } });
    res.json({ message: 'Ingrediente deletado com sucesso' });
  } catch (error) {
    res.status(500).json({ message: 'Erro ao deletar ingrediente' });
  }
};
