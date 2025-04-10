import express from 'express';
import { protectRoute } from '../middleware/protectRoute.js';
import { initiateFlutterwavePayment, verifyFlutterwavePayment, getUserRentals, getAllUsersRentals, getUserDiscountStatus } from '../controllers/payment.controller.js';
import { isAdmin, isVip } from '../controllers/admin.controller.js';




const router = express.Router();

router.get('/rentals',protectRoute, getUserRentals)
router.get('/discount-status', protectRoute, getUserDiscountStatus);

router.post('/flw',protectRoute, initiateFlutterwavePayment)
router.get('/verifyFlw', verifyFlutterwavePayment)

router.get('/all-rentals', protectRoute, isVip, getAllUsersRentals);


export default router;