import express from 'express';
import { protectRoute } from '../middleware/protectRoute.js';
import { 
  addRating, 
  getUserRating, 
  getMediaRatings, 
  deleteRating,
  addComment,
  getMediaComments,
  updateComment,
  deleteComment,
  getMultipleUserRatings
} from '../controllers/reviews.controller.js';

const router = express.Router();

// Rating routes
router.post('/ratings', protectRoute, addRating);
router.get('/ratings/:mediaType/:mediaId', getMediaRatings);
router.get('/ratings/user/:mediaType/:mediaId', protectRoute, getUserRating);
router.get('/ratings/users/:mediaType/:mediaId', getMultipleUserRatings);
router.delete('/ratings/:mediaType/:mediaId', protectRoute, deleteRating);

// Comment routes
router.post('/comments', protectRoute, addComment);
router.get('/comments/:mediaType/:mediaId', getMediaComments);
router.patch('/comments/:id', protectRoute, updateComment);
router.delete('/comments/:id', protectRoute, deleteComment);

export default router;