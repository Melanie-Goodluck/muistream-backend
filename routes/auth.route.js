import express from "express";
import {
  authCheck,
  login,
  logout,
  signup,
  getAllUsers,
  deleteUser,
  updateUserProfile,
  updateUserPassword,
  getUserRentals,
  updateVipStatus,
  refreshUserSession,
  getAllUsersRentalStatus,
  deleteUserRental,
  verifyEmail,                   // Add this line
  resendVerificationEmail        // Add this line
} from "../controllers/auth.controller.js";
import { protectRoute } from "../middleware/protectRoute.js";
import { isAdmin, isVip } from "../controllers/admin.controller.js";

const router = express.Router();

router.post("/signup", signup);
router.post("/login", login);
router.post("/logout", logout);

// Email verification routes
router.get("/verify-email/:token", verifyEmail);
router.post("/resend-verification", resendVerificationEmail);

router.get("/authCheck", protectRoute, authCheck);
router.get("/refresh-session", protectRoute, refreshUserSession);
router.put("/update-profile", protectRoute, updateUserProfile);
router.put("/update-password", protectRoute, updateUserPassword);
router.get("/rentals", protectRoute, getUserRentals);
router.delete("/rentals/:rentalId", protectRoute, deleteUserRental);

// Admin routes
router.get("/users", protectRoute, isAdmin, getAllUsers);
router.delete("/users/:id", protectRoute, isAdmin, deleteUser);
router.get('/rental-status', protectRoute, isVip, getAllUsersRentalStatus);
router.patch("/users/:userId/vip", protectRoute, isAdmin, updateVipStatus);

export default router;