import express from 'express';
import { protectRoute } from '../middleware/protectRoute.js';
import { 
  searchMedia,
  getSearchHistory,
  saveSearchHistory,
  removeSearchHistoryItem,
  clearSearchHistory
} from '../controllers/search.controller.js';

const router = express.Router();

// Media search endpoint (available to all users)
router.get('/media/search', searchMedia);

// Search history endpoints (authenticated users only)
router.get('/user/search-history', protectRoute, getSearchHistory);
router.post('/user/search-history', protectRoute, saveSearchHistory);
router.delete('/user/search-history/:id', protectRoute, removeSearchHistoryItem);
router.delete('/user/search-history', protectRoute, clearSearchHistory);

export default router;