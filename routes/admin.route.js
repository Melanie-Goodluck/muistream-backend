import express from 'express';
import { protectRoute } from '../middleware/protectRoute.js';
import { 
    isAdmin, 
    isVip, 
    addMovie, 
    getCustomMovies, 
    deleteMovie, 
    addTvShow, 
    getCustomTvShows, 
    deleteTvShow, 
    getMovieById, 
    getTvShowById,
    getUserDiscountStatus,
    updateMovie,
    updateTvShow
} from '../controllers/admin.controller.js';

const router = express.Router();

// Movie routes
// Allow both VIP and Admin users to add and update movies
router.post('/movies', protectRoute, isVip, addMovie);
router.get('/movies', protectRoute, getCustomMovies);
router.get('/movies/:id', protectRoute, getMovieById);
router.put('/movies/:id', protectRoute, isVip, updateMovie); // New route for updating movies
// Only Admin can delete movies
router.delete('/movies/:id', protectRoute, isAdmin, deleteMovie);

router.get('/user-discount-status/:userId', protectRoute, isAdmin, getUserDiscountStatus);

// TV Show routes
// Allow both VIP and Admin users to add and update TV shows
router.post('/tvshows', protectRoute, isVip, addTvShow);
router.get('/tvshows', protectRoute, getCustomTvShows);
router.get('/tvshows/:id', protectRoute, getTvShowById);
router.put('/tvshows/:id', protectRoute, isVip, updateTvShow); // New route for updating TV shows
// Only Admin can delete TV shows
router.delete('/tvshows/:id', protectRoute, isAdmin, deleteTvShow);

export default router;