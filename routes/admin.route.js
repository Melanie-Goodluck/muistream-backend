import express from 'express';
import { protectRoute } from '../middleware/protectRoute.js';
import { 
    isAdmin, 
    isVip, 
    addMovie, 
    getCustomMovies, 
    deleteMovie, 
    updateMovie,
    addTvShow, 
    getCustomTvShows, 
    deleteTvShow, 
    updateTvShow,
    getMovieById, 
    getTvShowById,
    getUserDiscountStatus
} from '../controllers/admin.controller.js';

const router = express.Router();

// Movie routes
// Allow both VIP and Admin users to add and update movies
router.post('/movies', protectRoute, isVip, addMovie);
router.put('/movies/:id', protectRoute, isVip, updateMovie);
router.get('/movies', protectRoute, getCustomMovies);
router.get('/movies/:id', protectRoute, getMovieById);
// Only Admin can delete movies
router.delete('/movies/:id', protectRoute, isAdmin, deleteMovie);

router.get('/user-discount-status/:userId', protectRoute, isAdmin, getUserDiscountStatus);

// TV Show routes
// Allow both VIP and Admin users to add and update TV shows
router.post('/tvshows', protectRoute, isVip, addTvShow);
router.put('/tvshows/:id', protectRoute, isVip, updateTvShow);
router.get('/tvshows', protectRoute, getCustomTvShows);
router.get('/tvshows/:id', protectRoute, getTvShowById);
// Only Admin can delete TV shows
router.delete('/tvshows/:id', protectRoute, isAdmin, deleteTvShow);

export default router;