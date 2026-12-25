import express from 'express';
import { createTreatmentPlan, addTreatmentItem, getPatientTreatmentPlans, getDoctorTreatmentPlans } from '../controllers/treatmentController.js';
import { verifyToken, authorizeRoles } from '../middleware/authMiddleware.js';

const router = express.Router();

router.post('/plan', verifyToken, authorizeRoles('Doctor'),createTreatmentPlan);
router.post('/item', verifyToken, authorizeRoles('Doctor'),addTreatmentItem);
router.get('/patient/:patientId', verifyToken, authorizeRoles('Doctor', 'Patient'), getPatientTreatmentPlans);
router.get('/doctor', verifyToken, authorizeRoles('Doctor'), getDoctorTreatmentPlans);

export default router;