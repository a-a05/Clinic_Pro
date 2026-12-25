import express from 'express';
import { addAppointment, getAllAppointments, getAvailableSolts, cancelAppointment, rescehduleappointment, guestLookupAppointment } from '../controllers/appointmentController.js';
import { verifyToken, authorizeRoles } from '../middleware/authMiddleware.js';

const router = express.Router();

router.post('/add', verifyToken, addAppointment);
router.get('/', verifyToken, authorizeRoles('Receptionist', 'Administrator', 'Doctor', 'Patient'), getAllAppointments);
router.get('/available-slots', getAvailableSolts);
router.put('/:id/cancel', verifyToken, authorizeRoles('Receptionist', 'Administrator', 'Patient'), cancelAppointment);
router.put('/:id/reschedule', verifyToken, authorizeRoles('Receptionist', 'Administrator', 'Patient'), rescehduleappointment);
router.post('/guest-lookup', guestLookupAppointment);

export default router;

