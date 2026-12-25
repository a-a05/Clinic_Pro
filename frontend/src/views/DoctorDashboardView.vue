<template>
  <div class="portal-layout" dir="rtl">
    <!-- إضاءة خلفية هادئة -->
    <div class="ambient-glow glow-1"></div>
    <div class="ambient-glow glow-2"></div>

    <!-- القائمة الجانبية -->
    <aside class="glass-sidebar">
      <div class="brand-header">
        <div class="logo-circle">
          <img src="https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcRtlEBfEMaX68SskK1DA440ThoZ86Tqd3OcDyMHm-yEuw&s=10" alt="clinic logo" class="clinic-logo" />
        </div>
        <div class="brand-text">
          <h2>Smart Dental</h2>
          <span>العيادة السريرية</span>
        </div>
      </div>

      <nav class="nav-menu">
        <button class="nav-item" :class="{ active: activeTab === 'appointments' }" @click="activeTab = 'appointments'">
          <span class="nav-icon">📅</span>
          <span>مواعيد اليوم</span>
        </button>
        <button class="nav-item" :class="{ active: activeTab === 'active-session' }" @click="activeTab = 'active-session'" :disabled="!activeSession">
          <span class="nav-icon">🩺</span>
          <span>الجلسة الحالية</span>
        </button>
        <button class="nav-item" :class="{ active: activeTab === 'treatment-plans' }" @click="openTreatmentPlansTab">
          <span class="nav-icon">📋</span>
          <span>الخطط العلاجية</span>
        </button>
      </nav>

      <div class="sidebar-footer">
        <div class="user-greeting">
          <div class="avatar-badge">👨‍⚕️</div>
          <div class="user-info">
            <span class="welcome-label">{{ getGreeting }}،</span>
            <strong class="username-text">د. {{ displayUsername }}</strong>
          </div>
        </div>
        <button class="logout-btn" @click="handleLogout">تسجيل خروج</button>
      </div>
    </aside>

    <!-- المحتوى الرئيسي -->
    <main class="main-workspace">
      
      <!-- التبويب الأول: مواعيد اليوم -->
      <!-- التبويب الأول: مواعيد اليوم والفلترة -->
      <section v-if="activeTab === 'appointments'" class="glass-panel scrollable-panel">
        <header class="panel-header">
          <div>
            <h1>إدارة مواعيدي</h1>
            <p class="header-subtitle">متابعة مواعيد اليوم النشطة، المواعيد القادمة، والسجل السابق</p>
          </div>
        </header>

        <!-- تبويبات الفلترة الفرعية -->
        <div class="sub-tabs">
          <button
            class="sub-tab-btn"
            :class="{ active: appointmentSubTab === 'today' }"
            @click="appointmentSubTab = 'today'"
          >
            مواعيد اليوم
            <span class="tab-count">{{ todaysAppointments.length }}</span>
          </button>

          <button
            class="sub-tab-btn"
            :class="{ active: appointmentSubTab === 'upcoming' }"
            @click="appointmentSubTab = 'upcoming'"
          >
            المواعيد القادمة
            <span class="tab-count">{{ upcomingAppointments.length }}</span>
          </button>

          <button
            class="sub-tab-btn"
            :class="{ active: appointmentSubTab === 'history' }"
            @click="appointmentSubTab = 'history'"
          >
            المكتملة والملغية
            <span class="tab-count">{{ historyAppointments.length }}</span>
          </button>
        </div>

        <div v-if="isLoading" class="empty-state">جاري تحميل المواعيد...</div>
        <div v-else-if="displayedAppointments.length === 0" class="empty-state">
          <span v-if="appointmentSubTab === 'today'">لا توجد مواعيد نشطة لك اليوم، استرح! ☕</span>
          <span v-else-if="appointmentSubTab === 'upcoming'">لا توجد مواعيد قادمة مجدولة حالياً.</span>
          <span v-else>لا توجد مواعيد مكتملة أو ملغية في السجل بعد.</span>
        </div>

        <div v-else class="table-wrapper">
          <table class="glass-table">
            <thead>
              <tr>
                <th v-if="appointmentSubTab !== 'today'">التاريخ</th>
                <th>الوقت</th>
                <th>المريض</th>
                <th>سبب الزيارة</th>
                <th>الحالة</th>
                <th>إجراءات</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="app in displayedAppointments" :key="app.appointmentid">
                <td v-if="appointmentSubTab !== 'today'">{{ formatDate(app.appointmentdate || app.startsat) }}</td>
                <td>{{ formatTime(app.startsat) }}</td>
                <td>{{ app.patientname }}</td>
                <td class="reason-cell" :title="app.reason">{{ app.reason }}</td>
                <td>
                  <span class="status-pill" :class="app.appointmentstatus?.toLowerCase().replace(' ', '-')">
                    {{ app.appointmentstatus }}
                  </span>
                </td>
                <td>
                  <button
                    v-if="app.appointmentstatus === 'Checked-In'"
                    class="action-btn-sm"
                    @click="startSession(app)"
                  >
                    بدء الجلسة
                  </button>
                  <button
                    v-else-if="app.appointmentstatus === 'In Progress'"
                    class="action-btn-sm warning-btn"
                    @click="resumeSession(app)"
                  >
                    متابعة الجلسة
                  </button>
                  <span v-else-if="app.appointmentstatus === 'Scheduled'" class="waiting-text">
                    بانتظار الاستقبال ⏳
                  </span>
                  <span v-else-if="app.appointmentstatus === 'Completed'" class="done-text">
                    مكتمل ✓
                  </span>
                  <span v-else-if="app.appointmentstatus === 'Cancelled'" class="cancelled-text">
                    ملغي ✕
                  </span>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <!-- التبويب الثاني: الجلسة السريرية النشطة -->
      <section v-else-if="activeTab === 'active-session' && activeSession" class="glass-panel scrollable-panel">
        <header class="panel-header session-header">
          <div>
            <h1>الجلسة الحالية: {{ activeSession.patientname }}</h1>
            <p class="header-subtitle">موعد الساعة {{ formatTime(activeSession.startsat) }} - الشكوى: {{ activeSession.reason }}</p>
          </div>
          <button class="action-btn danger-btn" @click="endSession">إنهاء الجلسة</button>
        </header>

        <div class="session-grid">
          <!-- كتابة الملاحظات السريرية -->
          <div class="clinical-notes-card">
            <h3>الملاحظات السريرية (Visit Notes)</h3>
            <textarea 
              v-model="visitNoteText" 
              placeholder="اكتب التشخيص والملاحظات الطبية هنا..." 
              rows="6"
            ></textarea>
            <div class="align-left mt-2">
              <button class="action-btn-sm" @click="saveVisitNote">حفظ الملاحظات</button>
            </div>
          </div>

          <!-- الخطط العلاجية المختصرة -->
          <div class="treatment-mini-card">
            <h3>الخطة العلاجية المرتبطة</h3>
            <p class="text-hint">يمكنك إضافة إجراءات علاجية لهذا المريض لتوثيق الجلسة.</p>
            <button class="action-btn-sm secondary-action" @click="openTreatmentModal">
              + إضافة خطة / إجراء جديد
            </button>
          </div>
        </div>
      </section>

      <!-- التبويب الثالث: الخطط العلاجية -->
      <!-- التبويب الثالث: الخطط العلاجية -->
      <section v-else-if="activeTab === 'treatment-plans'" class="glass-panel scrollable-panel">
        <header class="panel-header">
          <div>
            <h1>إدارة الخطط العلاجية</h1>
            <p class="header-subtitle">الخطط العلاجية التي قمت بإنشائها لمرضاك</p>
          </div>
          <button class="action-btn" @click="fetchDoctorPlans">تحديث القائمة</button>
        </header>

        <div v-if="isLoadingPlans" class="empty-state">جاري تحميل الخطط العلاجية...</div>
        <div v-else-if="doctorPlans.length === 0" class="empty-state">
          <p>لم تقم بإنشاء أي خطط علاجية بعد. ابدأ جلسة مع مريض لإضافة خطة.</p>
          <button class="action-btn mt-3" @click="activeTab = 'appointments'">العودة للمواعيد</button>
        </div>

        <div v-else class="plans-grid">
          <div v-for="plan in doctorPlans" :key="plan.treatmentplanid" class="plan-card">
            <div class="plan-card-header">
              <div>
                <h3>{{ plan.planname }}</h3>
                <span class="plan-meta">
                  المريض: {{ getPatientName(plan.patientid) }} • {{ formatDate(plan.createddate) }}
                </span>
              </div>
              <span class="status-pill" :class="plan.planstatus?.toLowerCase()">
                {{ plan.planstatus }}
              </span>
            </div>

            <div v-if="!plan.items || plan.items.length === 0" class="no-items-text">
              لا توجد إجراءات مضافة لهذه الخطة بعد.
            </div>
            <ul v-else class="plan-items-list">
              <li v-for="item in plan.items" :key="item.planItemId">
                <span>{{ item.procedureName }} (السن: {{ item.toothNumber || '-' }})</span>
                <strong>${{ item.estimatedCost }}</strong>
              </li>
            </ul>
          </div>
        </div>
      </section>
    </main>

    <!-- مودال إنشاء خطة وإضافة إجراءات -->
    <div v-if="showTreatmentModal" class="modal-overlay">
      <div class="glass-modal">
        <h2>الخطة العلاجية: {{ activeSession?.patientname }}</h2>
        
        <div v-if="!currentTreatmentPlanId" class="modal-form">
          <div class="form-group">
            <label>اسم الخطة (مثال: علاج عصب السن 14):</label>
            <input type="text" v-model="newPlanForm.planName" placeholder="أدخل اسم الخطة..." required />
          </div>
          <div class="align-left mt-2">
            <button class="action-btn" @click="createNewPlan">إنشاء الخطة</button>
          </div>
        </div>

        <div v-else class="modal-form">
          <div class="success-alert">تم تحديد الخطة بنجاح. أضف الإجراءات الآن:</div>
          <div class="form-row">
            <div class="form-group">
              <label>اسم الإجراء *:</label>
              <input type="text" v-model="newProcedureForm.procedureName" placeholder="مثال: حشوة تجميلية" required />
            </div>
            <div class="form-group">
              <label>رقم السن:</label>
              <input type="text" v-model="newProcedureForm.toothNumber" placeholder="#14" />
            </div>
          </div>
          <div class="form-group">
            <label>التكلفة التقديرية (USD) *:</label>
            <input type="number" v-model="newProcedureForm.estimatedCost" placeholder="100.00" required />
          </div>
          <div class="align-left mt-2">
            <button class="action-btn" @click="addProcedureToPlan">+ إضافة الإجراء</button>
          </div>
        </div>

        <div class="modal-actions">
          <button class="cancel-btn" @click="closeTreatmentModal">إغلاق</button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue';
import axios from 'axios';
import { useRouter } from 'vue-router';
const router = useRouter();
const activeTab = ref('appointments');
const isLoading = ref(false);
const currentUser = ref(null);
const token = ref('');
const appointments = ref([]);
const doctorPlans = ref([]);
const isLoadingPlans = ref(false);
const activeSession = ref(null);
const visitNoteText = ref('');
const showTreatmentModal = ref(false);
const currentTreatmentPlanId = ref(null);
const newPlanForm = ref({ planName: '' });
const newProcedureForm = ref({ procedureName: '', toothNumber: '', estimatedCost: '' });
const displayUsername = computed(() => currentUser.value?.username || 'طبيب');

const getGreeting = computed(() => {
  const hour = new Date().getHours();
  return (hour >= 4 && hour < 12) ? 'صباح الخير' : 'مساء الخير';
});

const appointmentSubTab = ref('today');
const getLocalDateKey = (dateStr) => {
  if (!dateStr) {
    return '';
  }
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) {
    return '';
  }
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const activeStatuses = ['Scheduled', 'Checked-In', 'In Progress'];
const historyStatuses = ['Completed', 'Cancelled'];

const todaysAppointments = computed(() => {
  const today = getLocalDateKey(new Date());
  return appointments.value.filter(app => {
    const appDay = getLocalDateKey(app.appointmentdate || app.startsat);
    return appDay === today && activeStatuses.includes(app.appointmentstatus);
  });
});

const upcomingAppointments = computed(() => {
  const today = getLocalDateKey(new Date());
  return appointments.value.filter(app => {
    const appDay = getLocalDateKey(app.appointmentdate || app.startsat);
    return appDay > today && activeStatuses.includes(app.appointmentstatus);
  });
});

const historyAppointments = computed(() => {
  const today = getLocalDateKey(new Date());
  return appointments.value.filter(app => {
    const appDay = getLocalDateKey(app.appointmentdate || app.startsat);
    return (
      historyStatuses.includes(app.appointmentstatus) ||
      (appDay < today && activeStatuses.includes(app.appointmentstatus))
    );
  });
});

const displayedAppointments = computed(() => {
  if (appointmentSubTab.value === 'today') {
    return todaysAppointments.value; 
  }
  if (appointmentSubTab.value === 'upcoming') {
    return upcomingAppointments.value;
  }
  return historyAppointments.value;
});

onMounted(async () => {
  const savedUser = sessionStorage.getItem('user');
  const savedToken = sessionStorage.getItem('token');
  if (savedUser) currentUser.value = JSON.parse(savedUser);
  if (savedToken) token.value = savedToken;
  
  await fetchAppointments();
});

const getAuthHeaders = () => ({ headers: { Authorization: `Bearer ${token.value}` } });

const fetchAppointments = async () => {
  if (!token.value) return;
  isLoading.value = true;
  try {
    const res = await axios.get('https://clinic-pro-r0a7.onrender.com/api/appointments', getAuthHeaders());
    console.log("🔥 البيانات اللي رجعت للدكتور من الباك إند:", res.data);
    appointments.value = res.data || [];
  } catch (err) {
    console.error('Error fetching appointments:', err);
  } finally {
    isLoading.value = false;
  }
};

const fetchDoctorPlans = async () => {
  if (!token.value) {
    return;
  }
  isLoadingPlans.value = true;
  try {
    const res = await axios.get('https://clinic-pro-r0a7.onrender.com/api/treatments/doctor', getAuthHeaders());
    doctorPlans.value = res.data?.plans || [];
  }catch(err) {
    console.error('Error fetching doctor plans: ', err);
  }finally{
    isLoadingPlans.value = false;
  }
};

const openTreatmentPlansTab = async () => {
  activeTab.value = 'treatment-plans';
  await fetchDoctorPlans();
};

const getPatientName = (patientId) => {
  const match = appointments.value.find(app => String(app.patientid) === String(patientId));
  return match?.patientname || `مريض #${patientId}`;
}

const startSession = async (app) => {
  if (!app.visitid) {
    alert("هذا المريض لم يسجل وصوله في الاستقبال بعد (Missing Visit ID).");
    return;
  }
  try {
    await axios.put(`https://clinic-pro-r0a7.onrender.com/api/visits/${app.visitid}/status`, { status: 'Started' }, getAuthHeaders());
    activeSession.value = app;
    visitNoteText.value = '';
    currentTreatmentPlanId.value = null;
    activeTab.value = 'active-session';
    await fetchAppointments();
  } catch (err) {
    console.error('Error starting session: ', err.response?.data || err);
    const serverMsg = err.response?.data?.error || err.response?.data?.message || err.message;
    alert(`حدث خطأ أثناء بدء الجلسة: ${serverMsg}`);
  }
};

const resumeSession = (app) => {
  activeSession.value = app;
  activeTab.value = 'active-session';
};

const endSession = async () => {
  if (!confirm('هل أنت متأكد من إنهاء الجلسة الطبية؟')) return;
  try {
    await axios.put(`https://clinic-pro-r0a7.onrender.com/api/visits/${activeSession.value.visitid}/status`, { status: 'Ended' }, getAuthHeaders());
    alert('تم إنهاء الجلسة بنجاح.');
    activeSession.value = null;
    visitNoteText.value = '';
    activeTab.value = 'appointments';
    await fetchAppointments();
  } catch (err) {
    console.error('Error ending session:', err);
    alert('حدث خطأ أثناء إنهاء الجلسة.');
  }
};

const saveVisitNote = async () => {
  if (!visitNoteText.value.trim()) {
    alert('الرجاء كتابة الملاحظات قبل الحفظ.');
    return;
  }
  try {
    await axios.post('https://clinic-pro-r0a7.onrender.com/api/visits/note', {
      visitId: activeSession.value.visitid,
      noteText: visitNoteText.value
    }, getAuthHeaders());
    alert('تم حفظ الملاحظات السريرية بنجاح!');
  } catch (err) {
    console.error('Error saving note:', err);
    alert('حدث خطأ أثناء حفظ الملاحظات.');
  }
};

const openTreatmentModal = () => { showTreatmentModal.value = true; };
const closeTreatmentModal = () => { showTreatmentModal.value = false; };

const createNewPlan = async () => {
  if (!newPlanForm.value.planName) {
    alert('الرجاء إدخال اسم الخطة.'); return;
  }
  try {
    const res = await axios.post('https://clinic-pro-r0a7.onrender.com/api/treatments/plan', {
      patientId: activeSession.value.patientid,
      planName: newPlanForm.value.planName,
      planStatus: 'Active'
    }, getAuthHeaders());
    currentTreatmentPlanId.value = res.data.plan.treatmentplanid;
    alert('تم إنشاء الخطة بنجاح. أضف الإجراءات الآن.');
  } catch (err) {
    console.error('Error creating plan:', err);
    alert('حدث خطأ أثناء إنشاء الخطة.');
  }
};

const addProcedureToPlan = async () => {
  if (!newProcedureForm.value.procedureName || !newProcedureForm.value.estimatedCost) {
    alert('الرجاء تعبئة اسم الإجراء والتكلفة.'); return;
  }
  try {
    await axios.post('https://clinic-pro-r0a7.onrender.com/api/treatments/item', {
      planId: currentTreatmentPlanId.value,
      procedureName: newProcedureForm.value.procedureName,
      toothNumber: newProcedureForm.value.toothNumber,
      estimatedCost: newProcedureForm.value.estimatedCost,
      itemStatus: 'Pending'
    }, getAuthHeaders());
    alert('تم إضافة الإجراء للخطة بنجاح!');
    newProcedureForm.value = { procedureName: '', toothNumber: '', estimatedCost: '' };
  } catch (err) {
    console.error('Error adding item:', err);
    alert('حدث خطأ أثناء إضافة الإجراء.');
  }
};

const formatDate = (dateStr) => {
  if (!dateStr) {
    return '-';
  }
  return new Date(dateStr).toLocaleDateString('ar-JO');
}

const formatTime = (timeStr) => {
  if (!timeStr) return '-';
  return new Date(timeStr).toLocaleTimeString('ar-JO', { hour: '2-digit', minute: '2-digit' });
};

const handleLogout = () => {
  sessionStorage.removeItem('token');
  sessionStorage.removeItem('user');
  router.push('/staff-login');
};
</script>

<style scoped>
@import url('https://fonts.googleapis.com/css2?family=Cairo:wght@400;500;600;700&family=Poppins:wght@300;400;500;600;700&display=swap');

.portal-layout {
  display: flex;
  min-height: 100vh;
  font-family: 'Cairo', 'Poppins', sans-serif;
  background: linear-gradient(135deg, #0a1128 0%, #162a50 50%, #050d1a 100%);
  color: #ffffff;
  position: relative;
  overflow: hidden;
  padding: 24px;
  gap: 24px;
  box-sizing: border-box;
}

.ambient-glow {
  position: absolute;
  border-radius: 50%;
  filter: blur(110px);
  z-index: 0;
  pointer-events: none;
}

.glow-1 {
  width: 420px;
  height: 420px;
  background: rgba(0, 242, 254, 0.12);
  top: -80px;
  right: -80px;
}

.glow-2 {
  width: 380px;
  height: 380px;
  background: rgba(79, 172, 254, 0.1);
  bottom: -60px;
  left: -60px;
}

.glass-sidebar {
  width: 280px;
  background: rgba(255, 255, 255, 0.08);
  backdrop-filter: blur(20px);
  border: 1px solid rgba(255, 255, 255, 0.18);
  border-radius: 20px;
  padding: 28px 20px;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.3);
  z-index: 2;
  flex-shrink: 0;
}

.brand-header {
  display: flex;
  align-items: center;
  gap: 14px;
  padding-bottom: 24px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.12);
}

.logo-circle {
  width: 54px;
  height: 54px;
  background-color: rgba(255, 255, 255, 0.95);
  border-radius: 50%;
  display: flex;
  justify-content: center;
  align-items: center;
}

.clinic-logo {
  width: 34px;
  height: 34px;
  object-fit: contain;
}

.brand-text h2 {
  margin: 0;
  font-size: 20px;
  font-weight: 700;
  color: #00f2fe;
}

.brand-text span {
  font-size: 12px;
  color: rgba(255, 255, 255, 0.7);
}

.nav-menu {
  display: flex;
  flex-direction: column;
  gap: 12px;
  margin-top: 28px;
  flex: 1;
}

.nav-item {
  width: 100%;
  padding: 14px 16px;
  background: rgba(255, 255, 255, 0.05);
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 12px;
  color: rgba(255, 255, 255, 0.85);
  font-family: inherit;
  font-size: 15px;
  font-weight: 600;
  display: flex;
  align-items: center;
  gap: 12px;
  cursor: pointer;
  transition: all 0.3s;
  text-align: right;
}

.nav-item:hover:not(:disabled) {
  background: rgba(255, 255, 255, 0.12);
  border-color: rgba(0, 242, 254, 0.4);
  transform: translateX(-3px);
}

.nav-item.active {
  background: linear-gradient(135deg, #00f2fe 0%, #4facfe 100%);
  color: #ffffff;
  border-color: transparent;
}

.nav-item:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.sidebar-footer {
  padding-top: 20px;
  border-top: 1px solid rgba(255, 255, 255, 0.12);
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.user-greeting {
  display: flex;
  align-items: center;
  gap: 12px;
  background: rgba(255, 255, 255, 0.06);
  padding: 12px;
  border-radius: 12px;
}

.avatar-badge {
  width: 38px;
  height: 38px;
  border-radius: 50%;
  background: rgba(0, 242, 254, 0.2);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 18px;
}

.user-info {
  display: flex;
  flex-direction: column;
}

.welcome-label {
  font-size: 12px;
  color: rgba(255, 255, 255, 0.7);
}

.username-text {
  font-size: 14px;
  color: #00f2fe;
}

.logout-btn {
  width: 100%;
  padding: 12px;
  background: rgba(255, 107, 107, 0.15);
  color: #ff6b6b;
  border: 1px solid rgba(255, 107, 107, 0.35);
  border-radius: 10px;
  font-family: inherit;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.3s;
}

.logout-btn:hover {
  background: rgba(255, 107, 107, 0.28);
  color: #ffffff;
}

.main-workspace {
  flex: 1;
  z-index: 2;
  display: flex;
  flex-direction: column;
  height: calc(100vh - 48px);
}

.glass-panel {
  flex: 1;
  background: rgba(255, 255, 255, 0.08);
  backdrop-filter: blur(20px);
  border: 1px solid rgba(255, 255, 255, 0.18);
  border-radius: 20px;
  padding: 28px;
  display: flex;
  flex-direction: column;
}

.scrollable-panel {
  overflow-y: auto;
}

.panel-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding-bottom: 20px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.12);
  margin-bottom: 24px;
}

.panel-header h1 {
  margin: 0 0 4px 0;
  font-size: 24px;
  font-weight: 700;
}

.header-subtitle {
  margin: 0;
  font-size: 13px;
  color: rgba(255, 255, 255, 0.75);
}

.table-wrapper {
  overflow-x: auto;
}

.glass-table {
  width: 100%;
  border-collapse: collapse;
  text-align: right;
}

.glass-table th,
.glass-table td {
  padding: 14px 16px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.1);
}

.glass-table th {
  color: #00f2fe;
  font-weight: 600;
  font-size: 14px;
  background: rgba(255, 255, 255, 0.04);
}

.reason-cell {
  max-width: 200px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.status-pill {
  padding: 5px 12px;
  border-radius: 16px;
  font-size: 12px;
  font-weight: 600;
  background: rgba(255, 255, 255, 0.1);
  color: #fff;
  border: 1px solid rgba(255, 255, 255, 0.2);
}

.status-pill.scheduled {
  background: rgba(0, 242, 254, 0.15);
  color: #00f2fe;
}

.status-pill.checked-in {
  background: rgba(255, 152, 0, 0.15);
  color: #ff9800;
  border-color: rgba(255, 152, 0, 0.3);
}

.status-pill.in-progress {
  background: rgba(105, 240, 174, 0.15);
  color: #69f0ae;
}

.status-pill.completed {
  background: rgba(255, 255, 255, 0.1);
  color: rgba(255, 255, 255, 0.5);
}

.action-btn {
  padding: 10px 18px;
  background: linear-gradient(135deg, #00f2fe 0%, #4facfe 100%);
  color: #ffffff;
  border: none;
  border-radius: 10px;
  font-family: inherit;
  font-weight: 600;
  cursor: pointer;
}

.action-btn-sm {
  padding: 6px 14px;
  background: linear-gradient(135deg, #00f2fe 0%, #4facfe 100%);
  color: #ffffff;
  border: none;
  border-radius: 8px;
  font-family: inherit;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
}

.warning-btn {
  background: linear-gradient(135deg, #ff9800 0%, #ff5722 100%);
}

.danger-btn {
  background: rgba(255, 107, 107, 0.2);
  color: #ff6b6b;
  border: 1px solid #ff6b6b;
}

.secondary-action {
  background: rgba(255, 255, 255, 0.1);
  color: #00f2fe;
  border: 1px solid rgba(0, 242, 254, 0.4);
}

.done-text {
  font-size: 12px;
  color: rgba(255, 255, 255, 0.4);
}

.empty-state {
  text-align: center;
  color: rgba(255, 255, 255, 0.65);
  font-size: 16px;
  padding: 40px 0;
}

/* قسم الجلسة السريرية */
.session-grid {
  display: grid;
  grid-template-columns: 2fr 1fr;
  gap: 20px;
}

.clinical-notes-card,
.treatment-mini-card {
  background: rgba(255, 255, 255, 0.04);
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 16px;
  padding: 20px;
}

.clinical-notes-card h3,
.treatment-mini-card h3 {
  margin-top: 0;
  color: #00f2fe;
  font-size: 16px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.1);
  padding-bottom: 10px;
}

.clinical-notes-card textarea {
  width: 100%;
  background: rgba(0, 0, 0, 0.2);
  border: 1px solid rgba(255, 255, 255, 0.15);
  border-radius: 10px;
  padding: 15px;
  color: #fff;
  font-family: inherit;
  resize: vertical;
  box-sizing: border-box;
  margin-top: 10px;
}

.clinical-notes-card textarea:focus {
  outline: none;
  border-color: #00f2fe;
}

.text-hint {
  font-size: 13px;
  color: rgba(255, 255, 255, 0.6);
  line-height: 1.6;
  margin-bottom: 20px;
}

.mt-2 {
  margin-top: 12px;
}

.mt-3 {
  margin-top: 20px;
}

.align-left {
  text-align: left;
}

/* المودال */
.modal-overlay {
  position: fixed;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background: rgba(0, 0, 0, 0.75);
  backdrop-filter: blur(8px);
  display: flex;
  justify-content: center;
  align-items: center;
  z-index: 100;
  padding: 20px;
  box-sizing: border-box;
}

.glass-modal {
  background: #0d2240;
  border: 1px solid rgba(255, 255, 255, 0.2);
  border-radius: 20px;
  padding: 30px;
  width: 500px;
  max-width: 100%;
  box-shadow: 0 10px 40px rgba(0, 0, 0, 0.5);
  color: #fff;
}

.glass-modal h2 {
  margin-top: 0;
  margin-bottom: 20px;
  color: #00f2fe;
  font-size: 20px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.1);
  padding-bottom: 12px;
}

.modal-form {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.form-row {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 16px;
}

.form-group {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.form-group label {
  font-size: 13px;
  color: rgba(255, 255, 255, 0.85);
}

.form-group input {
  width: 100%;
  padding: 10px 14px;
  background: rgba(255, 255, 255, 0.08);
  border: 1px solid rgba(255, 255, 255, 0.2);
  border-radius: 8px;
  color: #fff;
  font-family: inherit;
  font-size: 14px;
  box-sizing: border-box;
}

.form-group input:focus {
  outline: none;
  border-color: #00f2fe;
}

.success-alert {
  background: rgba(105, 240, 174, 0.1);
  color: #69f0ae;
  border: 1px solid rgba(105, 240, 174, 0.3);
  padding: 10px;
  border-radius: 8px;
  font-size: 13px;
}

.modal-actions {
  display: flex;
  justify-content: flex-end;
  margin-top: 20px;
  border-top: 1px solid rgba(255, 255, 255, 0.1);
  padding-top: 15px;
}

.cancel-btn {
  padding: 8px 16px;
  background: rgba(255, 255, 255, 0.08);
  color: #fff;
  border: 1px solid rgba(255, 255, 255, 0.2);
  border-radius: 8px;
  cursor: pointer;
  transition: all 0.3s;
}

.cancel-btn:hover {
  background: rgba(255, 255, 255, 0.15);
}

.sub-tabs {
  display: flex;
  gap: 12px;
  margin-bottom: 20px;
  flex-wrap: wrap;
}

.sub-tab-btn {
  padding: 10px 18px;
  background: rgba(255, 255, 255, 0.05);
  border: 1px solid rgba(255, 255, 255, 0.14);
  border-radius: 12px;
  color: rgba(255, 255, 255, 0.8);
  font-family: inherit;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
  display: flex;
  align-items: center;
  gap: 8px;
  transition: all 0.25s ease;
}

.sub-tab-btn:hover {
  background: rgba(255, 255, 255, 0.12);
  border-color: rgba(0, 242, 254, 0.4);
}

.sub-tab-btn.active {
  background: linear-gradient(135deg, #00f2fe 0%, #4facfe 100%);
  color: #ffffff;
  border-color: transparent;
}

.tab-count {
  background: rgba(0, 0, 0, 0.25);
  padding: 2px 8px;
  border-radius: 10px;
  font-size: 12px;
}

.status-pill.cancelled {
  background: rgba(255, 107, 107, 0.15);
  color: #ff6b6b;
  border-color: rgba(255, 107, 107, 0.35);
}

.waiting-text {
  font-size: 12px;
  color: #ffd54f;
  font-weight: 600;
}

.cancelled-text {
  font-size: 12px;
  color: #ff6b6b;
  font-weight: 600;
}

.plans-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(320px, 1fr));
  gap: 20px;
}

.plan-card {
  background: rgba(255, 255, 255, 0.05);
  border: 1px solid rgba(255, 255, 255, 0.15);
  border-radius: 16px;
  padding: 20px;
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.plan-card-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 10px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.1);
  padding-bottom: 12px;
}

.plan-card-header h3 {
  margin: 0 0 4px 0;
  font-size: 17px;
  color: #00f2fe;
}

.plan-meta {
  font-size: 12px;
  color: rgba(255, 255, 255, 0.65);
}

.status-pill.active {
  background: rgba(0, 242, 254, 0.15);
  color: #00f2fe;
  border-color: rgba(0, 242, 254, 0.35);
}

.plan-items-list {
  list-style: none;
  padding: 0;
  margin: 0;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.plan-items-list li {
  display: flex;
  justify-content: space-between;
  align-items: center;
  background: rgba(0, 0, 0, 0.22);
  padding: 10px 14px;
  border-radius: 10px;
  font-size: 14px;
}

.plan-items-list li strong {
  color: #69f0ae;
}

.no-items-text {
  font-size: 13px;
  color: rgba(255, 255, 255, 0.5);
  text-align: center;
  padding: 10px 0;
}
</style>