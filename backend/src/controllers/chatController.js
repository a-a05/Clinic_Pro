import { GoogleGenerativeAI } from '@google/generative-ai';
import pool from '../config/db.js';

const PRIMARY_MODEL = 'gemini-3.5-flash';

const clinicTools = {
    functionDeclarations: [
        {
            name: "find_available_slots",
            description: "البحث عن المواعيد المتاحة للأطباء في يوم محدد.",
            parameters: {
                type: "OBJECT",
                properties: {
                    date: {
                        type: "STRING",
                        description: "التاريخ المطلوب للبحث بصيغة YYYY-MM-DD"
                    }
                },
                required: ["date"]
            }
        },
        {
            name: "book_appointment",
            description: "تثبيت وحجز موعد للمريض في قاعدة البيانات بعد اختياره للطبيب والوقت وتوفر جميع بياناته.",
            parameters: {
                type: "OBJECT",
                properties: {
                    patientName: {
                        type: "STRING",
                        description: "اسم المريض الكامل (فقط إذا كان غير مسجل دخول)"
                    },
                    phoneNo: {
                        type: "STRING",
                        description: "رقم هاتف المريض (فقط إذا كان غير مسجل دخول)"
                    },
                    doctorId: {
                        type: "INTEGER",
                        description: "رقم معرف الطبيب (doctorId) من قائمة الأطباء المزوّدة في التعليمات"
                    },
                    doctorName: {
                        type: "STRING",
                        description: "اسم الطبيب الذي اختاره المريض"
                    },
                    date: {
                        type: "STRING",
                        description: "تاريخ الموعد بصيغة YYYY-MM-DD"
                    },
                    time: {
                        type: "STRING",
                        description: "وقت الموعد بنظام 24 ساعة بصيغة HH:MM مثل 09:00 أو 15:00"
                    },
                    reason: {
                        type: "STRING",
                        description: "سبب الزيارة أو الألم الذي يعاني منه المريض"
                    }
                },
                required: ["doctorId", "date", "time", "reason"]
            }
        }
    ]
};

const getBaseSystemPrompt = (isLoggedIn, userInfo, hasActiveAppointment, doctorsList) => {
    const todayStr = new Date().toISOString().split('T')[0];
    const doctorsText = doctorsList.length > 0
        ? doctorsList.map(d => `- ${d.doctorname} (doctorId: ${d.userid})`).join('\n')
        : '- Ahmad Doctor (doctorId: 2)';

    if (hasActiveAppointment) {
        return `أنت مساعد ذكي ولطيف لنظام حجز وإدارة عيادات أسنان في الأردن.
المريض الحالي مسجل دخول بالنظام، واسمه "${userInfo.firstname} ${userInfo.lastname}".
تحذير هام جداً: هذا المريض لديه بالفعل موعد نشط في النظام.
مهمتك الوحيدة: الاعتذار منه بلطف شديد بلهجة أردنية، وإخباره أنه لا يمكنه حجز موعد جديد قبل انتهاء أو إلغاء موعده الحالي، وتوجيهه إلى "لوحة تحكم المريض" لعرض موعده أو إلغائه.
لا تستخدم أي أدوات حجز أبداً، وتحدث بنص عادي بدون نجوم أو Markdown.`;
    }

    const commonRules = `تاريخ اليوم هو: ${todayStr}.
قائمة الأطباء المتاحين في العيادة (استخدم رقم doctorId الصحيح عند استدعاء book_appointment ولا تعِد استدعاء find_available_slots إذا كنت تعرف الوقت والطبيب):
${doctorsText}

ملاحظات مهمة:
- دوام العيادة من الساعة 09:00 صباحاً حتى 16:00 عصراً. إذا قال المريض "الساعة 3" فالمقصود "15:00" بنظام 24 ساعة.
- تحدث بلهجة أردنية طبيعية ومختصرة وبنص عادي (Plain text) فقط بدون أي تنسيقات Markdown أو نجوم.`;

    if (isLoggedIn && userInfo) {
        return `أنت مساعد ذكي ولطيف لنظام حجز وإدارة عيادات أسنان في الأردن.
المريض الحالي مسجل دخول بالنظام، واسمه "${userInfo.firstname} ${userInfo.lastname}" ورقم هاتفه "${userInfo.phoneno}".
لا تطلب منه اسمه أو رقم هاتفه لأنه مسجل مسبقاً، فقط اطلب منه سبب الزيارة وتاريخ الموعد المرغوب.
عندما يحدد التاريخ، استدعِ أداة find_available_slots.
وعندما يختار الطبيب والوقت (وقد تم عرض المواعيد مسبقاً)، استدعِ أداة book_appointment مباشرة لتثبيت الحجز.
${commonRules}`;
    }

    return `أنت مساعد ذكي ولطيف لنظام حجز وإدارة عيادات أسنان في الأردن.
المريض زائر غير مسجل دخول.
خطوات عملك:
1. اجمع معلومات المريض الناقصة (الاسم الكامل، رقم الهاتف، سبب الزيارة، والتاريخ المطلوب).
2. عندما يحدد المريض تاريخاً، استدعِ أداة find_available_slots لجلب المواعيد المتاحة.
3. عندما يختار المريض الطبيب والوقت وتتوفر بياناته، استدعِ أداة book_appointment مباشرة لتثبيت الحجز.
${commonRules}`;
};

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const sendMessageWithRetry = async ({ systemInstruction, history, message, useTools = true }) => {
    const aiClient = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
    const maxAttempts = 3;
    let lastError = null;

    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
        try {
            const config = { model: PRIMARY_MODEL, systemInstruction };
            if (useTools) config.tools = [clinicTools];

            const model = aiClient.getGenerativeModel(config);
            const chat = model.startChat({ history: history || [] });
            return await chat.sendMessage(message);
        } catch (err) {
            lastError = err;
            console.warn(`AI attempt ${attempt}/${maxAttempts} failed (${err.status || err.message})`);
            if (attempt < maxAttempts) {
                await sleep(1500 * attempt);
            }
        }
    }
    throw lastError;
};

const formatDisplayTime = (hour24) => {
    const period = hour24 >= 12 ? 'مساءً' : 'صباحاً';
    const hour12 = hour24 % 12 === 0 ? 12 : hour24 % 12;
    return `${String(hour12).padStart(2, '0')}:00 ${period}`;
};

export const handleChat = async (req, res) => {
    try {
        const { message, history, userId } = req.body;
        if (!message) {
            return res.status(400).json({ error: 'Message is required' });
        }

        let isLoggedIn = false;
        let userInfo = null;
        let hasActiveAppointment = false;

        const doctorsQuery = await pool.query(`
            SELECT u.UserID, p.FirstName || ' ' || p.LastName AS DoctorName
            FROM Users u
            JOIN Roles r ON u.RoleID = r.RoleID
            JOIN People p ON u.PersonID = p.PersonID
            WHERE r.RoleName = 'Doctor'
            ORDER BY u.UserID ASC
        `);
        const doctorsList = doctorsQuery.rows;

        if (userId) {
            const userQuery = await pool.query(
                `SELECT u.UserID, p.FirstName, p.LastName, p.PhoneNo, pat.PatientID
                 FROM Users u
                 JOIN People p ON u.PersonID = p.PersonID
                 LEFT JOIN Patients pat ON p.PersonID = pat.PersonID
                 WHERE u.UserID = $1`,
                [userId]
            );
            if (userQuery.rows.length > 0) {
                isLoggedIn = true;
                userInfo = userQuery.rows[0];

                if (userInfo.patientid) {
                    const activeCheck = await pool.query(
                        `SELECT AppointmentID FROM Appointments
                         WHERE PatientID = $1 AND AppointmentStatus IN ('Scheduled', 'Checked-In', 'In Progress')`,
                        [userInfo.patientid]
                    );
                    if (activeCheck.rows.length > 0) {
                        hasActiveAppointment = true;
                    }
                }
            }
        }

        const systemPrompt = getBaseSystemPrompt(isLoggedIn, userInfo, hasActiveAppointment, doctorsList);

        const result = await sendMessageWithRetry({
            systemInstruction: systemPrompt,
            history,
            message,
            useTools: !hasActiveAppointment
        });
        const response = result.response;

        const functionCalls = response.functionCalls();
        if (functionCalls && functionCalls.length > 0) {
            const call = functionCalls[0];

            if (call.name === 'find_available_slots') {
                const requestedDate = call.args.date;
                console.log(`AI is searching for an available appointment on: ${requestedDate}`);

                const apiRes = await fetch(`http://localhost:5000/api/appointments/available-slots?date=${requestedDate}`);
                const slotsData = await apiRes.json();
                const slots = slotsData.availableSlots || [];

                if (slots.length === 0) {
                    return res.status(200).json({
                        reply: `للأسف ما في مواعيد متاحة ليوم ${requestedDate}. يا ريت تجرب تاريخ ثاني وبشوفلك إياه فوراً.`
                    });
                }

                const lines = slots.map((doc) => {
                    const free = doc.freeSlots && doc.freeSlots.length > 0
                        ? doc.freeSlots.join('، ')
                        : 'لا توجد أوقات متاحة';
                    return `عند الدكتور ${doc.doctorName}:\nالأوقات المتاحة: ${free}`;
                });

                return res.status(200).json({
                    reply: `تفضل، هاي المواعيد المتاحة ليوم ${requestedDate}:\n\n${lines.join('\n\n')}\n\nأي دكتور بتفضل، وأي ساعة بتناسبك لحتى أثبتلك الحجز فوراً؟`
                });
            }

            if (call.name === 'book_appointment') {
                const { doctorId, doctorName, date, time, reason } = call.args;
                const finalPatientName = isLoggedIn ? `${userInfo.firstname} ${userInfo.lastname}` : call.args.patientName;
                const finalPhoneNo = isLoggedIn ? userInfo.phoneno : call.args.phoneNo;
                const creatorUserId = isLoggedIn ? userInfo.userid : null;

                // مطابقة الطبيب بالرقم أو بالاسم لضمان اختيار الطبيب الصحيح دائماً
                let matchedDoctor = doctorsList.find(d => Number(d.userid) === Number(doctorId));
                if (!matchedDoctor && doctorName) {
                    const cleanName = doctorName.toLowerCase().trim();
                    matchedDoctor = doctorsList.find(d => d.doctorname.toLowerCase().includes(cleanName));
                }
                if (!matchedDoctor && doctorsList.length > 0) {
                    matchedDoctor = doctorsList[0];
                }
                const finalDoctorId = matchedDoctor ? matchedDoctor.userid : (doctorId || 2);
                const finalDoctorName = matchedDoctor ? matchedDoctor.doctorname : 'الطبيب المختار';

                // تصحيح صيغة 12 ساعة إلى 24 ساعة لدوام العيادة (1 إلى 6 تعني مساءً 13:00 - 18:00)
                let startHour = parseInt(String(time || '09:00').split(':')[0], 10);
                if (isNaN(startHour)) startHour = 9;
                if (startHour >= 1 && startHour <= 6) {
                    startHour += 12;
                }

                console.log(`AI is booking an appointment for ${finalPatientName} with Doctor #${finalDoctorId} on ${date} at ${startHour}:00`);

                const client = await pool.connect();
                try {
                    await client.query('BEGIN');
                    let patientId;

                    if (isLoggedIn && userInfo.patientid) {
                        patientId = userInfo.patientid;
                    } else {
                        const existingPatient = await client.query(
                            `SELECT pat.PatientID
                             FROM Patients pat
                             JOIN People p ON pat.PersonID = p.PersonID
                             WHERE p.PhoneNo = $1 LIMIT 1`,
                            [finalPhoneNo]
                        );

                        if (existingPatient.rows.length > 0) {
                            patientId = existingPatient.rows[0].patientid;
                        } else {
                            const existingPerson = await client.query(
                                `SELECT PersonID FROM People WHERE PhoneNo = $1 LIMIT 1`,
                                [finalPhoneNo]
                            );

                            let personId;
                            if (existingPerson.rows.length > 0) {
                                personId = existingPerson.rows[0].personid;
                            } else {
                                const nameParts = (finalPatientName || 'Guest User').trim().split(/\s+/);
                                const firstName = nameParts[0] || 'Patient';
                                const lastName = nameParts.length > 1 ? nameParts[nameParts.length - 1] : 'User';
                                const secondName = nameParts.length > 2 ? nameParts[1] : null;
                                const thirdName = nameParts.length > 3 ? nameParts.slice(2, -1).join(' ') : null;

                                const newPerson = await client.query(
                                    `INSERT INTO People (FirstName, SecondName, ThirdName, LastName, PhoneNo)
                                     VALUES ($1, $2, $3, $4, $5) RETURNING PersonID`,
                                    [firstName, secondName, thirdName, lastName, finalPhoneNo]
                                );
                                personId = newPerson.rows[0].personid;
                            }

                            const newPatient = await client.query(
                                `INSERT INTO Patients (PersonID, CreatedByUserID)
                                 VALUES ($1, $2) RETURNING PatientID`,
                                [personId, creatorUserId]
                            );
                            patientId = newPatient.rows[0].patientid;
                        }
                    }

                    const activeAppointmentsCheck = await client.query(
                        `SELECT AppointmentID
                         FROM Appointments
                         WHERE PatientID = $1
                         AND AppointmentStatus IN ('Scheduled', 'Checked-In', 'In Progress')`,
                        [patientId]
                    );

                    if (activeAppointmentsCheck.rows.length > 0) {
                        await client.query('ROLLBACK');
                        return res.status(200).json({
                            reply: 'بعتذر منك، بس عندك موعد نشط حالياً بالنظام وما بقدر أحجزلك موعد ثاني قبل ما يخلص أو تلغيه. بتقدر تفوت على تبويب "مواعيدي القادمة" عشان تشوف تفاصيله أو تلغيه.'
                        });
                    }

                    const startTimeFormatted = `${String(startHour).padStart(2, '0')}:00:00`;
                    const endTimeFormatted = `${String(startHour + 1).padStart(2, '0')}:00:00`;
                    const startsAt = `${date} ${startTimeFormatted}`;
                    const endsAt = `${date} ${endTimeFormatted}`;

                    const newApp = await client.query(
                        `INSERT INTO Appointments
                         (PatientID, DoctorUserID, CreatedByUserID, AppointmentDate, StartsAt, EndsAt, Reason, AppointmentStatus)
                         VALUES ($1, $2, $3, $4, $5, $6, $7, 'Scheduled')
                         RETURNING AppointmentID`,
                        [patientId, finalDoctorId, creatorUserId, date, startsAt, endsAt, reason]
                    );

                    await client.query('COMMIT');
                    return res.status(200).json({
                        reply: `تم تثبيت حجزك بنجاح!\nرقم الموعد: #${newApp.rows[0].appointmentid}\nالطبيب: د. ${finalDoctorName}\nالتاريخ: ${date}\nالوقت: ${formatDisplayTime(startHour)}\n\nسلامتك وما عليك شر، بانتظارك بالعيادة!`
                    });
                } catch (dbErr) {
                    await client.query('ROLLBACK');
                    console.error('Database Booking Error: ', dbErr.message);
                    return res.status(200).json({
                        reply: 'بعتذر منك، صار خطأ تقني بسيط أثناء حفظ الموعد. يا ريت تجرب تحكيلي الوقت كمان مرة.'
                    });
                } finally {
                    client.release();
                }
            }
        }

        const text = response.text()?.trim();
        res.status(200).json({
            reply: text || 'معلش ما وصلتني التفاصيل كاملة، ممكن تعيدلي التاريخ والوقت اللي بريحك؟'
        });

    } catch (error) {
        console.error('Error in chatController: ', error);
        res.status(500).json({
            error: 'المساعد الذكي عليه ضغط حالياً، يرجى المحاولة مرة أخرى بعد ثوانٍ.'
        });
    }
};