import express from 'express';
import { protectRoute } from '../middleware/protectRoute.js';
import { 
  addFavorite, 
  removeFavorite, 
  checkFavorite, 
  getUserFavorites 
} from '../controllers/favourite.controller.js';

const router = express.Router();

// Add to favorites
router.post('/', protectRoute, addFavorite);

// Remove from favorites
router.delete('/:mediaType/:mediaId', protectRoute, removeFavorite);

// Check if media is in favorites
router.get('/check/:mediaType/:mediaId', protectRoute, checkFavorite);

// Get user's favorites
router.get('/user', protectRoute, getUserFavorites);

// Get specific user's favorites (for profiles)
router.get('/user/:userId', getUserFavorites);

export default router;