import { Router } from 'express';
import { protect } from '../middlewares/authMiddleware';
import {
  createIngredient,
  getIngredients,
  getIngredientById,
  updateIngredient,
  deleteIngredient
} from '../controllers/ingredientController';

const router = Router();

// Middleware protege todas as rotas a seguir
router.use(protect);

router.post('/', createIngredient);
router.get('/', getIngredients);
router.get('/:id', getIngredientById);
router.put('/:id', updateIngredient);
router.delete('/:id', deleteIngredient);

export default router;
