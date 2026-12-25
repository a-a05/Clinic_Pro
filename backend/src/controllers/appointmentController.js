import pool from '../config/db.js';

export const addAppointment = async (req, res) => {
    try {
        let {patientId, doctorUserId, appointmentDate, startsAt, endsAt, reason, appointmentStatus } = req.body;

        const createdByUserId = req.user.userId;

        const patientCheck = await pool.query(
            'SELECT PatientID FROM Patients WHERE PersonID = (SELECT PersonID FROM Users WHERE UserID = $1)',
            [createdByUserId]
        );

        if (patientCheck.rows.length > 0) {
            patientId = patientCheck.rows[0].patientid;

        }else if (!patientId) {
            return res.status(400).json({
                error: 'Patient ID is required for receptionists!'
            });
        }

        const activeAppointmentsCheck = await pool.query(
            `SELECT AppointmentID
             FROM Appointments
             WHERE PatientID = $1 
             AND AppointmentStatus IN ('Scheduled', 'Checked-In', 'In Progress')`,
             [patientId]
        );

        if (activeAppointmentsCheck.rows.length > 0) {
            return res.status(400).json({
                error: 'نعتذر، لديك موعد نشط حالياً. لا يمكنك حجز موعد جديد حتى انتهاء أو إلغاء موعدك الحالي.'
            });
        }

        const newAppointment = await pool.query(
            `INSERT INTO Appointments 
            (PatientID, DoctorUserID, CreatedByUserID, AppointmentDate, StartsAt, EndsAt, Reason, AppointmentStatus)
            VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING *`,
            [patientId, doctorUserId, createdByUserId, appointmentDate, startsAt, endsAt, reason, appointmentStatus]
        );

        res.status(201).json({
            message: 'Appointment created successfully!',
            appointment: newAppointment.rows[0]
        });

    } catch (err) {
        console.error('Error in addAppointment: ', err.message);
        res.status(500).json({
            error: 'An error occured while creating the appointment!'
        });
    }
};

export const getAllAppointments = async (req, res) => {
    try {
        const userId = req.user.userId;

        const roleQuery = await pool.query(
            `SELECT r.RoleName FROM Users u 
             JOIN Roles r ON u.RoleID = r.RoleID 
             WHERE u.UserID = $1`,
             [userId]
        );

        if (roleQuery.rows.length === 0) {
            return res.status(403).json({
                error: 'User not found!'
            });
        }

        const userRole = roleQuery.rows[0].rolename;

        let query = `
            SELECT 
                app.AppointmentID,
                app.DoctorUserID,
                app.AppointmentDate,
                app.StartsAt,
                app.EndsAt,
                app.Reason,
                app.AppointmentStatus,
                pat.PatientID,
                pat_peo.FirstName || ' ' || pat_peo.LastName AS PatientName,
                doc_peo.FirstName || ' ' || doc_peo.LastName AS DoctorName,
                v.VisitID,
                v.VisitStatus
            FROM Appointments app
            LEFT JOIN Visits v ON app.AppointmentID = v.AppointmentID
            JOIN Patients pat ON app.PatientID = pat.PatientID 
            JOIN People pat_peo ON pat.PersonID = pat_peo.PersonID
            JOIN Users doc ON app.DoctorUserID = doc.UserID 
            JOIN People doc_peo ON doc.PersonID = doc_peo.PersonID 
        `;

        const queryParams = [];

        if (userRole === 'Doctor') {
            query += `WHERE app.DoctorUserID = $1
                      ORDER BY app.AppointmentDate DESC,
                      app.StartsAt ASC`;
            queryParams.push(userId);
        }else if (userRole === 'Patient') {
            query += `WHERE pat.PersonID = (SELECT PersonID FROM Users WHERE UserID = $1)
                      OR app.CreatedByUserID = $1
                      ORDER BY app.AppointmentDate DESC,
                      app.StartsAt ASC`;
            queryParams.push(userId);
        }else {
            query += `ORDER BY app.AppointmentDate DESC,
                      app.StartsAt ASC`;
        }

        const appointments = await pool.query(query, queryParams);
        res.status(200).json(appointments.rows)

    }catch(err){
        console.error('Error in getAllAppointments: ', err.message);
        res.status(500).json({
            error: 'An error occured while fetching the appointments!'
        });
    }
};

export const getAvailableSolts = async (req, res) => {
    try{
        const { date } = req.query;
        if(!date){
            return res.status(400).json({
                error: 'Date parameter is required'
            });
        }
        const doctorQuery = `
            SELECT u.UserID as doctor_id, p.FirstName || ' ' || p.LastName as doctor_name
            FROM Users u
            JOIN People p ON u.PersonID = p.PersonID
            JOIN Roles r ON u.RoleID = r.RoleID
            WHERE r.RoleName = 'Doctor' AND IsActive = TRUE
        `;
        const doctorResult = await pool.query(doctorQuery);
        const doctors = doctorResult.rows;

        const appointmentsQuery = `
            SELECT DoctorUserID, TO_CHAR(StartsAt, 'HH24:MI') as start_time
            FROM Appointments
            WHERE AppointmentDate = $1
            AND AppointmentStatus NOT IN ('Cancelled', 'No Show')
        `;
        const appointmentsResult = await pool.query(appointmentsQuery, [date]);
        const bookedAppointments = appointmentsResult.rows;

        const workingHours = ['09:00', '10:00', '11:00', '12:00', '13:00', '14:00', '15:00', '16:00'];

        const availableSlots = doctors.map(doc => {
            const doctorBookings = bookedAppointments.filter(app => app.doctoruserid === doc.doctor_id);
            const bookedTimes = doctorBookings.map(app => app.start_time);
            const freeSlots = workingHours.filter(slot => !bookedTimes.includes(slot));

            return {
                doctorId: doc.doctor_id,
                doctorName: doc.doctor_name,
                freeSlots: freeSlots
            };
        });

        res.status(200).json({
            date,
            availableSlots
        });
    }catch(err){
        console.error('Error in getAvailableSlots: ', err.message);
        res.status(500).json({
            error: 'An error occured while fetching the available slots!'
        });
    }
};

export const cancelAppointment = async (req, res) => {
    try{
        const { id } = req.params;
        const appointmentCheck = await pool.query(
            `SELECT AppointmentStatus 
             FROM Appointments
             WHERE AppointmentID = $1`,
             [id]
        );
        if (appointmentCheck.rows.length === 0) {
            return res.status(404).json({
                error: 'Appointment not found!'
            });
        }
        const currentStatus = appointmentCheck.rows[0].appointmentstatus;
        if (currentStatus === 'Completed' || currentStatus === 'Cancelled' || currentStatus === 'Checked-In' || currentStatus === 'In Progress') {
            return res.status(400).json({
                error: `This appointment is ${currentStatus}, cannot cancel it!`
            });
        }
        
        await pool.query(`
            UPDATE Appointments
            SET AppointmentStatus = 'Cancelled'
            WHERE AppointmentID = $1`,
            [id]
        );

        res.status(200).json({
            message: 'Appointment cancelled successfully!'
        });
    }catch(err){
        console.error('Error in cancelAppointment: ', err.message);
        res.status(500).json({
            error: 'An error occurred while cancelling the appointment!'
        });
    }
};

export const rescehduleappointment = async (req, res) => {
    try{
        const { id } = req.params;
        const { newDate, newTime } = req.body;
        const startsAtDateTime = `${newDate}T${newTime}:00Z`;
        const [hours, minutes] = newTime.split(':');
        const endHour = String(parseInt(hours) + 1).padStart(2, '0');
        const endsAtDateTime = `${newDate}T${endHour}:${minutes}:00Z`
        const appointmentCheck = await pool.query (
            `SELECT AppointmentStatus
             FROM Appointments 
             WHERE AppointmentID = $1`,
             [id]
        )
        if(appointmentCheck.rows.length === 0) {
            return res.status(404).json({
                error: 'Appointment not found!'
            });
        }
        const currentStatus = appointmentCheck.rows[0].appointmentstatus;
        if(currentStatus === 'Completed' || currentStatus === 'Cancelled' || currentStatus === 'Checked-In' || currentStatus === 'In Progress') {
            return res.status(400).json({
                error: `This appointment is ${currentStatus}, cannot reschedule it!` 
            });
        }
        const updateApp = await pool.query(
            `UPDATE Appointments
             SET AppointmentDate = $1, StartsAt = $2, EndsAt = $3, AppointmentStatus = 'Scheduled'
             WHERE AppointmentID = $4 RETURNING *`,
             [newDate, startsAtDateTime, endsAtDateTime, id]
        );
        if(updateApp.rows.length === 0) {
            return res.status(404).json({
                error: 'Appointment not found!'
            });
        }
        res.status(200).json({
            message: 'Appointment rescheduled successfully!',
            appointment: updateApp.rows[0]
        });
    }catch(err) {
        console.error('Error in rescheduleAppointment: ', err.message);
        res.status(500).json({
            error: 'An error occurred while rescheduling the appointment'
        });
    }
};

export const guestLookupAppointment = async (req, res) => {
    try {
        const { appointmentId, phoneNo } = req.body;

        if (!appointmentId || !phoneNo) {
            return res.status(400).json({
                error: 'يرجى إدخال رقم الموعد ورقم الهاتف معاً.'
            });
        }

        const cleanId = parseInt(String(appointmentId).replace('#', '').trim(), 10);
        const cleanPhone = String(phoneNo).trim();

        if (isNaN(cleanId)) {
            return res.status(400).json({
                error: 'رقم الموعد غير صالح، يرجى إدخال الرقم بشكل صحيح (مثال: 17).'
            });
        }

        const result = await pool.query(
            `SELECT
                a.AppointmentID,
                a.AppointmentDate,
                a.StartsAt,
                a.Reason,
                a.AppointmentStatus,
                peo_pat.FirstName || ' ' || peo_pat.LastName AS PatientName,
                peo_doc.FirstName || ' ' || peo_doc.LastName AS DoctorName
             FROM Appointments a
             JOIN Patients pat ON a.PatientID = pat.PatientID
             JOIN People peo_pat ON pat.PersonID = peo_pat.PersonID
             LEFT JOIN Users doc_u ON a.DoctorUserID = doc_u.UserID
             LEFT JOIN People peo_doc ON doc_u.PersonID = peo_doc.PersonID
             WHERE a.AppointmentID = $1
               AND TRIM(peo_pat.PhoneNo) = $2
             LIMIT 1`,
            [cleanId, cleanPhone]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                error: 'لم يتم العثور على موعد مطابق. تأكد من رقم الموعد ورقم الهاتف.'
            });
        }

        res.status(200).json({
            appointment: result.rows[0]
        });
    } catch (err) {
        console.error('Error in guestLookupAppointment:', err.message);
        res.status(500).json({
            error: 'An error occurred while looking up the appointment!'
        });
    }
};