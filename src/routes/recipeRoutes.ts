import { Router } from 'express';
import { protect } from '../middlewares/authMiddleware';
import {
  createRecipe,
  getRecipes,
  getRecipeById,
  updateRecipe,
  deleteRecipe,
  exportRecipePdf
} from '../controllers/recipeController';

const router = Router();

router.use(protect);

router.post('/', createRecipe);
router.get('/', getRecipes);
router.get('/:id', getRecipeById);
router.put('/:id', updateRecipe);
router.delete('/:id', deleteRecipe);
router.get('/:id/export', exportRecipePdf);

export default router;
