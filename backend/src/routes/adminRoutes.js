import express from "express";
import { verifyToken, authorizeRoles } from "../middleware/authMiddleware.js";
import { getAdminDashboardData, createStaffMember, deleteStaffMember } from "../controllers/adminController.js";

const router = express.Router();
router.get('/dashboard', verifyToken, authorizeRoles('Administrator'), getAdminDashboardData);
router.post('/staff', verifyToken, authorizeRoles('Administrator'), createStaffMember);
router.delete('/staff/:userId', verifyToken, authorizeRoles('Administrator'), deleteStaffMember);

export default router;