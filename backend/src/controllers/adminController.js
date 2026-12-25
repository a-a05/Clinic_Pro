import bcrypt from "bcryptjs";
import pool from "../config/db.js";

export const getAdminDashboardData = async (req, res) => {
    try {
        const [statsRes, staffRes, rolesRes, appointmentsRes, invoicesRes] = await Promise.all([
            pool.query(`
                SELECT
                    (SELECT COUNT(*) FROM Patients) AS total_patients,
                    (SELECT COUNT(*) FROM Users u JOIN Roles r ON u.RoleID = r.RoleID WHERE r.RoleName != 'Patient') AS total_staff,
                    (SELECT COUNT(*) FROM Appointments) AS total_appointments,
                    (SELECT COUNT(*) FROM Appointments WHERE AppointmentDate = CURRENT_DATE AND AppointmentStatus != 'Cancelled') AS todays_appointments,
                    (SELECT COALESCE(SUM(TotalAmount), 0) FROM Invoices) AS total_billed,
                    (SELECT COALESCE(SUM(Amount), 0) FROM Payments) AS total_collected,
                    (SELECT COUNT(*) FROM Invoices WHERE InvoiceStatus != 'Paid') AS unpaid_invoices 
            `),
            pool.query(`
                SELECT
                    u.UserID,
                    u.UserName,
                    r.RoleID,
                    r.RoleName,
                    p.FirstName,
                    p.LastName,
                    p.PhoneNo,
                    p.Email
                FROM Users u 
                JOIN Roles r ON u.RoleID = r.RoleID
                JOIN People p ON u.PersonID = p.PersonID
                WHERE r.RoleName != 'Patient'
                ORDER BY u.UserID DESC
            `),
            pool.query(`
                SELECT RoleID, RoleName
                FROM Roles
                WHERE RoleName != 'Patient'
                ORDER BY RoleID ASC
            `),
            pool.query(`
                SELECT
                    a.AppointmentID,
                    a.AppointmentDate,
                    a.StartsAt,
                    a.EndsAt,
                    a.Reason,
                    a.AppointmentStatus,
                    peo_pat.FirstName || ' ' || peo_pat.LastName AS PatientName,
                    peo_doc.FirstName || ' ' || peo_doc.LastName AS DoctorName
                FROM Appointments a
                JOIN Patients pat ON a.PatientID = pat.PatientID
                JOIN People peo_pat ON pat.PersonID = peo_pat.PersonID
                LEFT JOIN Users doc_u ON a.DoctorUserID = doc_u.UserID
                LEFT JOIN People peo_doc ON doc_u.PersonID = peo_doc.PersonID
                ORDER BY a.AppointmentID DESC, a.StartsAt DESC
            `),
            pool.query(`
                SELECT
                    i.InvoiceID,
                    i.InvoiceNumber,
                    i.TotalAmount,
                    i.InvoiceStatus,
                    i.IssuedAt,
                    peo.FirstName || ' ' || peo.LastName AS PatientName,
                    COALESCE(SUM(pay.Amount), 0) AS AmountPaid
                FROM Invoices i
                JOIN Patients p ON i.PatientID = p.PatientID
                JOIN People peo ON p.PersonID = peo.PersonID
                LEFT JOIN Payments pay ON i.InvoiceID = pay.InvoiceID
                GROUP BY i.InvoiceID, peo.FirstName, peo.LastName
                ORDER BY i.IssuedAt DESC
            `)
        ]);
        const rawStats = statsRes.rows[0];
        const totalBilled = parseFloat(rawStats.total_billed) || 0;
        const totalCollected = parseFloat(rawStats.total_collected) || 0;
        res.status(200).json({
            stats: {
                totalPatients: parseInt(rawStats.total_patients, 10) || 0,
                totalStaff: parseInt(rawStats.total_staff, 10) || 0,
                totalAppointments: parseInt(rawStats.total_appointments, 10) || 0,
                todaysAppointments: parseInt(rawStats.todays_appointments, 10) || 0,
                totalBilled,
                totalCollected,
                totalOutstanding: Math.max(0, totalBilled - totalCollected),
                unpaidInvoices: parseInt(rawStats.unpaid_invoices, 10) || 0
            },
            staff: staffRes.rows,
            roles: rolesRes.rows,
            appointments: appointmentsRes.rows,
            invoices: invoicesRes.rows
        });
    }catch (err) {
        console.error('Error in getAdminDashboardData: ', err.message);
        res.status(500).json({
            error: 'An error occurred while loading admin dashboard data.'
        });
    }
};

export const createStaffMember = async (req, res) => {
    const client = await pool.connect();
    try {
        const {firstName, lastName, phoneNo, email, username, password, roleId} = req.body;
        if (!firstName || !lastName || !phoneNo || !email || !username || !password ||!roleId) {
            client.release();
             return res.status(400).json({
                error: 'Kindly fill in all the required fieldes'
             });
        }

        const emailCheck = await client.query(`
            SELECT PersonID 
            FROM People 
            WHERE Email = $1`,
            [email]
        );
        if(emailCheck.rows.length > 0) {
            client.release();
            return res.status(400).json({
                error: 'This email is already regiestered'
            });
        }
        const userCheck = await client.query(`
            SELECT UserID
            FROM Users 
            WHERE UserName = $1`,
            [username]
        );
        if (userCheck.rows.length > 0) {
            client.release();
            return res.status(400).json({
                error: 'This username is taken, try another one'
            });
        }

        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(password, salt);
        await client.query('BEGIN')

        const newPerson = await client.query(`
            INSERT INTO People (FirstName, LastName, PhoneNo, Email)
            VALUES ($1, $2, $3, $4) RETURNING PersonID`,
            [firstName, lastName, phoneNo, email]
        );

        const personId = newPerson.rows[0].personid;
        const newUser = await client.query(`
            INSERT INTO Users (PersonID, UserName, Password, RoleID)
            VALUES ($1, $2, $3, $4) RETURNING UserID, UserName, RoleID`,
            [personId, username, hashedPassword, roleId]
        );

        await client.query('COMMIT');
        res.status(201).json({
            message: 'Staff member created successfully',
            staff: newUser.rows[0]
        });
    }catch (err) {
        await client.query('ROLLBACK');
        console.error('Error in createStaffMember: ', err.message);
        if (err.code === '23505') {
            return res.status(400).json({
                error: 'This email or username is already registered'
            });
        }
        res.status(500).json({
            error: 'An error occurred while creating the staff member account.'
        });
    }finally { 
        client.release();
    }
};

export const deleteStaffMember = async (req, res) => {
    try{
        const { userId } = req.params;
        if (Number(userId) === Number(req.user.userId)) {
            return res.status(400).json({

                error: 'You cannot delete your own account while logged in!'
            });
        }

        const deleted = await pool.query(`
            DELETE FROM Users 
            WHERE UserID = $1 
            RETURNING UserID`,
            [userId]
        );

        if (deleted.rows.length === 0) {
            return res.status(404).json({
                error: 'Staff member not found!'
            });
        }

        res.status(200).json({
            message: 'Staff member account was deleted successfully'
        });
    }catch (err) {
        console.error('Error in deleteStaffMember: ', err.message);
        if (err.code === '23503') {
            return res.status(400).json({
                error: 'This staff member has existing appointments and cannot be deleted!'
            });
        }
        res.status(500).json({
            error: 'An error occurred while deleting the staff member account.'
        });
    }
}