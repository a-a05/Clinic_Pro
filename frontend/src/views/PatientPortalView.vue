<template>
  <div class="portal-layout" dir="rtl">
    <div class="ambient-glow glow-1"></div>
    <div class="ambient-glow glow-2"></div>

    <aside class="glass-sidebar">
      <div class="brand-header">
        <div class="logo-circle">
          <img
            src="https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcRtlEBfEMaX68SskK1DA440ThoZ86Tqd3OcDyMHm-yEuw&s=10"
            alt="clinic logo"
            class="clinic-logo"
          />
        </div>
        <div class="brand-text">
          <h2>Smart Dental</h2>
          <span>بوابة المريض الذكية</span>
        </div>
      </div>

      <nav class="nav-menu">
        <button
          class="nav-item"
          :class="{ active: activeTab === 'chat' }"
          @click="activeTab = 'chat'"
        >
          <span class="nav-icon">🤖</span>
          <span>الحجز الذكي (AI)</span>
        </button>

        <button
          class="nav-item"
          :class="{ active: activeTab === 'appointments' }"
          @click="switchTab('appointments')"
        >
          <span class="nav-icon">📅</span>
          <span>مواعيدي القادمة</span>
        </button>

        <button
          class="nav-item"
          :class="{ active: activeTab === 'records' }"
          @click="switchTab('records')"
        >
          <span class="nav-icon">🦷</span>
          <span>سجلاتي الطبية</span>
        </button>

        <button
          class="nav-item"
          :class="{ active: activeTab === 'invoices' }"
          @click="switchTab('invoices')"
        >
          <span class="nav-icon">💳</span>
          <span>الفواتير</span>
        </button>
      </nav>

      <div class="sidebar-footer">
        <div class="user-greeting">
          <div class="avatar-badge">{{ isLoggedIn ? '👤' : '👋' }}</div>
          <div class="user-info">
            <span class="welcome-label">{{ isLoggedIn ? 'أهلاً بك،' : 'وضع التصفح،' }}</span>
            <strong class="username-text">{{ displayUsername }}</strong>
          </div>
        </div>

        <button v-if="isLoggedIn" class="logout-btn" @click="handleLogout">
          تسجيل خروج
        </button>
        <div v-else class="guest-sidebar-actions">
          <button class="sidebar-login-btn" @click="router.push('/login')">
            تسجيل الدخول
          </button>
          <button class="sidebar-register-btn" @click="router.push('/register')">
            إنشاء حساب
          </button>
        </div>
      </div>
    </aside>

    <main class="main-workspace">
      <!-- الشريط العلوي للضيف -->
      <div v-if="!isLoggedIn && !guestBannerDismissed" class="guest-banner">
        <div class="guest-banner-info">
          <span class="guest-banner-icon">👋</span>
          <div>
            <strong>أهلاً بك كضيف في عيادة Smart Dental!</strong>
            <p>يمكنك الحجز مباشرة كضيف عبر المساعد الذكي، أو تسجيل الدخول لمتابعة مواعيدك وسجلاتك وفواتيرك.</p>
          </div>
        </div>
        <div class="guest-banner-actions">
          <button class="banner-btn primary" @click="router.push('/login')">تسجيل الدخول</button>
          <button class="banner-btn outline" @click="router.push('/register')">إنشاء حساب جديد</button>
          <button class="banner-btn ghost" @click="guestBannerDismissed = true">المتابعة كضيف</button>
        </div>
      </div>

      <!-- التبويب الأول: الحجز الذكي -->
      <section v-if="activeTab === 'chat'" class="glass-panel chat-container">
        <header class="panel-header">
          <div>
            <h1>المساعد الذكي لعيادة الأسنان</h1>
            <p class="header-subtitle">
              احجز موعدك مباشرة بالمحادثة الطبيعية بدون تعبئة نماذج تقليدية
            </p>
          </div>
          <span class="status-badge">متصل الآن</span>
        </header>

        <div class="messages-area" ref="messagesContainer">
          <div class="message-wrapper bot-wrapper">
            <div class="bot-avatar">🤖</div>
            <div class="message-bubble bot-bubble">
              مرحباً بك في عيادة Smart Dental. أنا المساعد الذكي، لست بحاجة لتعبئة أي نماذج، فقط أخبرني بما تشعر وكيف يمكنني مساعدتك اليوم؟
            </div>
          </div>

          <div
            v-for="(msg, index) in chatMessages"
            :key="index"
            class="message-wrapper"
            :class="msg.sender === 'user' ? 'user-wrapper' : 'bot-wrapper'"
          >
            <div v-if="msg.sender === 'bot'" class="bot-avatar">🤖</div>
            <div
              class="message-bubble"
              :class="msg.sender === 'user' ? 'user-bubble' : 'bot-bubble'"
            >
              <p class="msg-text">{{ msg.text }}</p>
              <div v-if="msg.isConfirmed" class="booking-confirmed-badge">
                ✅ تم تأكيد حجزك بنجاح!
              </div>
            </div>
          </div>

          <div v-if="isSending" class="message-wrapper bot-wrapper">
            <div class="bot-avatar">🤖</div>
            <div class="message-bubble bot-bubble typing-indicator">
              <span></span><span></span><span></span>
            </div>
          </div>
        </div>

        <p v-if="chatError" class="error-msg">{{ chatError }}</p>

        <form class="chat-input-bar" @submit.prevent="sendMessage">
          <input
            type="text"
            v-model="userInput"
            placeholder="اكتب رسالتك هنا ....."
            :disabled="isSending"
          />
          <button type="submit" class="send-btn" :disabled="isSending || !userInput.trim()">
            {{ isSending ? 'جاري الإرسال...' : 'إرسال +' }}
          </button>
        </form>
      </section>

      <!-- التبويب الثاني: مواعيدي القادمة -->
      <section v-else-if="activeTab === 'appointments'" class="glass-panel data-panel scrollable-panel">
        <header class="panel-header">
          <div>
            <h1>مواعيدي القادمة</h1>
            <p class="header-subtitle">إدارة جدول مواعيدك النشطة</p>
          </div>
          <button class="action-btn" @click="activeTab = 'chat'">+ حجز موعد جديد</button>
        </header>

        <div v-if="!isLoggedIn" class="guest-lookup-container">
          <div class="guest-lookup-card">
            <div class="lock-icon">🔍</div>
            <h2>استعلام سريع عن موعدك (للضيوف)</h2>
            <p>أدخل رقم الموعد ورقم الهاتف المستخدم أثناء الحجز لعرض تفاصيل موعدك فوراً.</p>

            <form @submit.prevent="lookupGuestAppointment" class="guest-lookup-form">
              <div class="lookup-inputs">
                <input
                  type="text"
                  v-model="guestLookupForm.appointmentId"
                  placeholder="رقم الموعد (مثال: 17)"
                  required
                  :disabled="isLookingUpGuest"
                />
                <input
                  type="tel"
                  v-model="guestLookupForm.phoneNo"
                  placeholder="رقم الهاتف (مثال: 079xxxxxxx)"
                  required
                  :disabled="isLookingUpGuest"
                />
              </div>
              <button type="submit" class="action-btn lookup-submit-btn" :disabled="isLookingUpGuest">
                {{ isLookingUpGuest ? 'جاري البحث...' : 'عرض تفاصيل الموعد' }}
              </button>
            </form>

            <p v-if="guestLookupError" class="lookup-error">{{ guestLookupError }}</p>

            <div v-if="guestAppointment" class="guest-result-card">
              <div class="guest-result-header">
                <h3>تفاصيل الموعد #{{ guestAppointment.appointmentid }}</h3>
                <span class="status-pill active-pill">{{ guestAppointment.appointmentstatus }}</span>
              </div>
              <div class="guest-result-grid">
                <div><span>اسم المريض:</span> <strong>{{ guestAppointment.patientname }}</strong></div>
                <div><span>الطبيب المعالج:</span> <strong>{{ guestAppointment.doctorname || '-' }}</strong></div>
                <div><span>التاريخ:</span> <strong>{{ formatDate(guestAppointment.appointmentdate) }}</strong></div>
                <div><span>الوقت:</span> <strong>{{ formatTime(guestAppointment.startsat) }}</strong></div>
                <div class="full-span"><span>سبب الزيارة:</span> <strong>{{ guestAppointment.reason || '-' }}</strong></div>
              </div>
              <p class="guest-result-note">
                لتعديل الموعد أو إلغائه أو متابعة فواتيرك وسجلاتك، يرجى التواصل مع الاستقبال أو تسجيل الدخول.
              </p>
            </div>

            <div class="lookup-divider">أو لإدارة مواعيدك وتعديلها وإلغائها بنفسك</div>

            <div class="guest-lock-actions">
              <button class="banner-btn primary" @click="router.push('/login')">تسجيل الدخول</button>
              <button class="banner-btn outline" @click="router.push('/register')">إنشاء حساب جديد</button>
              <button class="banner-btn ghost" @click="activeTab = 'chat'">العودة للحجز كضيف</button>
            </div>
          </div>
        </div>

        <div v-else-if="isLoadingData" class="empty-state">جاري التحميل...</div>

        <div v-else>
          <div v-if="upcomingAppointments.length === 0" class="empty-state">
            لا توجد مواعيد قادمة مسجلة حالياً.
          </div>
          <div v-else class="table-wrapper">
            <table class="glass-table">
              <thead>
                <tr>
                  <th>رقم الموعد</th>
                  <th>التاريخ</th>
                  <th>الوقت</th>
                  <th>الطبيب</th>
                  <th>الحالة</th>
                  <th>الإجراءات</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="app in upcomingAppointments" :key="app.appointmentid">
                  <td>#{{ app.appointmentid }}</td>
                  <td>{{ formatDate(app.appointmentdate) }}</td>
                  <td>{{ formatTime(app.startsat) }}</td>
                  <td>{{ app.doctorname }}</td>
                  <td>
                    <span class="status-pill active-pill">
                      {{ app.appointmentstatus }}
                    </span>
                  </td>
                  <td>
                    <div class="action-buttons-wrapper" v-if="app.appointmentstatus === 'Scheduled'">
                      <button class="reschedule-btn" @click="openRescheduleModal(app)">إعادة جدولة</button>
                      <button class="cancel-app-btn" @click="cancelAppointment(app.appointmentid)">إلغاء</button>
                    </div>
                    <div v-else style="font-size: 12px; color: #ff9800; text-align: center;">
                      غير متاح!
                    </div>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          <div v-if="pastAppointments.length > 0" class="mt-5">
            <h3 class="section-title">السجل التاريخي للمواعيد</h3>
            <div class="table-wrapper">
              <table class="glass-table warning-table">
                <thead>
                  <tr>
                    <th>التاريخ</th>
                    <th>الوقت</th>
                    <th>الطبيب</th>
                    <th>السبب</th>
                    <th>الحالة النهائية</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-for="app in pastAppointments" :key="app.appointmentid">
                    <td>{{ formatDate(app.appointmentdate) }}</td>
                    <td>{{ formatTime(app.startsat) }}</td>
                    <td>{{ app.doctorname }}</td>
                    <td>{{ app.reason }}</td>
                    <td>
                      <span class="status-pill" :class="app.appointmentstatus.toLowerCase()">
                        {{ app.appointmentstatus }}
                      </span>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </section>

      <!-- التبويب الثالث: سجلاتي الطبية -->
      <section v-else-if="activeTab === 'records'" class="glass-panel data-panel scrollable-panel">
        <header class="panel-header">
          <div>
            <h1>سجلاتي الطبية</h1>
            <p class="header-subtitle">الخطط العلاجية المعتمدة لجلساتك القائمة والنشطة</p>
          </div>
        </header>

        <div v-if="!isLoggedIn" class="guest-lock-state">
          <div class="lock-icon">🦷</div>
          <h2>سجلاتك الطبية محمية بحسابك الشخصي</h2>
          <p>سجّل دخولك للاطلاع على خططك العلاجية وتفاصيل الجلسات الطبية السابقة.</p>
          <div class="guest-lock-actions">
            <button class="banner-btn primary" @click="router.push('/login')">تسجيل الدخول</button>
            <button class="banner-btn outline" @click="router.push('/register')">إنشاء حساب جديد</button>
            <button class="banner-btn ghost" @click="activeTab = 'chat'">العودة للحجز كضيف</button>
          </div>
        </div>

        <div v-else-if="isLoadingData" class="empty-state">جاري التحميل...</div>
        <div v-else-if="validTreatmentPlans.length === 0" class="empty-state">
          لا توجد خطط علاجية لمواعيدك حتى الان.
        </div>
        <div v-else class="plans-grid">
          <div v-for="plan in validTreatmentPlans" :key="plan.treatmentplanid" class="plan-card">
            <div class="plan-card-header">
              <h3>{{ plan.planname }}</h3>
              <span class="status-pill active-pill">{{ plan.planstatus }}</span>
            </div>
            <ul class="plan-items-list">
              <li v-for="item in plan.items" :key="item.planItemId">
                <span>{{ item.procedureName }} (السن: {{ item.toothNumber || '-' }})</span>
                <strong>${{ item.estimatedCost }}</strong>
              </li>
            </ul>
          </div>
        </div>
      </section>

      <!-- التبويب الرابع: الفواتير -->
      <section v-else-if="activeTab === 'invoices'" class="glass-panel data-panel scrollable-panel">
        <header class="panel-header">
          <div>
            <h1>الفواتير والمبالغ المستحقة</h1>
            <p class="header-subtitle">متابعة الفواتير الشخصية والدفعات المسجلة</p>
          </div>
        </header>

        <div v-if="!isLoggedIn" class="guest-lock-state">
          <div class="lock-icon">💳</div>
          <h2>الفواتير والدفعات متاحة للأعضاء فقط</h2>
          <p>سجّل دخولك لعرض فواتيرك الصادرة وحالة الدفعات المالية الخاصة بك.</p>
          <div class="guest-lock-actions">
            <button class="banner-btn primary" @click="router.push('/login')">تسجيل الدخول</button>
            <button class="banner-btn outline" @click="router.push('/register')">إنشاء حساب جديد</button>
            <button class="banner-btn ghost" @click="activeTab = 'chat'">العودة للحجز كضيف</button>
          </div>
        </div>

        <div v-else-if="isLoadingData" class="empty-state">جاري تحميل الفواتير...</div>
        <div v-else-if="invoices.length === 0" class="empty-state">
          لا توجد فواتير مصدرة لحسابك حالياً.
        </div>
        <div v-else class="table-wrapper">
          <table class="glass-table">
            <thead>
              <tr>
                <th>رقم الفاتورة</th>
                <th>تاريخ الإصدار</th>
                <th>المبلغ الكلي</th>
                <th>المدفوع</th>
                <th>الحالة</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="inv in invoices" :key="inv.invoiceid">
                <td>{{ inv.invoicenumber }}</td>
                <td>{{ formatDate(inv.issuedat) }}</td>
                <td>${{ inv.totalamount }}</td>
                <td>${{ inv.amountpaid }}</td>
                <td>
                  <span class="status-pill" :class="inv.invoicestatus?.toLowerCase()">
                    {{ inv.invoicestatus }}
                  </span>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>
    </main>

    <!-- مودال إعادة جدولة الموعد -->
    <div v-if="showRescheduleModal" class="modal-overlay">
      <div class="glass-modal">
        <h2>إعادة جدولة الموعد</h2>
        <form @submit.prevent="submitReschedule" class="modal-form">
          <div class="form-group">
            <label>التاريخ الجديد:</label>
            <input type="date" v-model="rescheduleForm.newDate" @change="fetchRescheduleSlots" required />
          </div>

          <div class="form-group" v-if="rescheduleForm.newDate">
            <label>الوقت المتاح:</label>
            <select v-model="rescheduleForm.newTime" required :disabled="isFetchingRescheduleSlots">
              <option value="" disabled selected>
                {{ isFetchingRescheduleSlots ? 'جاري البحث...' : 'اختر الوقت' }}
              </option>
              <option v-for="time in availableRescheduleSlots" :key="time" :value="time">
                {{ time }}
              </option>
            </select>
            <small v-if="availableRescheduleSlots.length === 0 && !isFetchingRescheduleSlots" class="error-msg">
              لا توجد أوقات متاحة في هذا اليوم لِطبيبك المعالج.
            </small>
          </div>

          <div class="modal-actions">
            <button type="button" class="cancel-modal-btn" @click="showRescheduleModal = false">تراجع</button>
            <button type="submit" class="action-btn" :disabled="!rescheduleForm.newTime">تأكيد الموعد</button>
          </div>
        </form>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, nextTick } from 'vue';
import axios from 'axios';
import { useRouter } from 'vue-router';

const router = useRouter();
const activeTab = ref('chat');
const currentUser = ref(null);
const token = ref('');
const guestBannerDismissed = ref(false);
const userInput = ref('');
const isSending = ref(false);
const chatError = ref('');
const chatMessages = ref([]);
const geminiHistory = ref([]);
const messagesContainer = ref(null);
const isLoadingData = ref(false);
const appointments = ref([]);
const treatmentPlans = ref([]);
const invoices = ref([]);
const showRescheduleModal = ref(false);
const appointmentToReschedule = ref(null);
const rescheduleForm = ref({ newDate: '', newTime: '' });
const isFetchingRescheduleSlots = ref(false);
const availableRescheduleSlots = ref([]);
const guestLookupForm = ref({ appointmentId: '', phoneNo: '' });
const isLookingUpGuest = ref(false);
const guestLookupError = ref('');
const guestAppointment = ref(null);

const lookupGuestAppointment = async () => {
  guestLookupError.value = '';
  guestAppointment.value = null;
  isLookingUpGuest.value = true;
  try {
    const res = await axios.post('https://clinic-pro-r0a7.onrender.com/api/appointments/guest-lookup', {
      appointmentId: guestLookupForm.value.appointmentId,
      phoneNo: guestLookupForm.value.phoneNo
    });
    guestAppointment.value = res.data.appointment;
  } catch (err) {
    guestLookupError.value = err.response?.data?.error || 'تعذر العثور على الموعد، يرجى التأكد من البيانات.';
  } finally {
    isLookingUpGuest.value = false;
  }
};

const isLoggedIn = computed(() => {
  return Boolean(token.value && currentUser.value && currentUser.value.role?.toLowerCase() === 'patient');
});

const displayUsername = computed(() => (isLoggedIn.value ? currentUser.value.username : 'ضيف (Guest)'));

const upcomingAppointments = computed(() => {
  return appointments.value.filter(app => ['Scheduled', 'Checked-In', 'In Progress'].includes(app.appointmentstatus));
});

const pastAppointments = computed(() => {
  return appointments.value.filter(app => ['Completed', 'Cancelled'].includes(app.appointmentstatus));
});

const validTreatmentPlans = computed(() => treatmentPlans.value);

onMounted(() => {
  const savedUser = sessionStorage.getItem('user');
  const savedToken = sessionStorage.getItem('token');
  if (savedUser && savedToken) {
    try {
      const parsed = JSON.parse(savedUser);
      if (parsed?.role?.toLowerCase() === 'patient') {
        currentUser.value = parsed;
        token.value = savedToken;
      }
    } catch {
      currentUser.value = null;
      token.value = '';
    }
  }
});

const scrollToBottom = async () => {
  await nextTick();
  if (messagesContainer.value) messagesContainer.value.scrollTop = messagesContainer.value.scrollHeight;
};

const sendMessage = async () => {
  const text = userInput.value.trim();
  if (!text || isSending.value) return;

  chatError.value = '';
  chatMessages.value.push({ sender: 'user', text });
  userInput.value = '';
  isSending.value = true;
  await scrollToBottom();

  try {
    const response = await axios.post('https://clinic-pro-r0a7.onrender.com/api/chat', {
      userId: isLoggedIn.value ? currentUser.value.userId : null,
      history: geminiHistory.value,
      message: text
    });

    const replyText = response.data.reply;
    const isBooked = replyText.includes('تم تثبيت') || replyText.includes('بنجاح');

    chatMessages.value.push({ sender: 'bot', text: replyText, isConfirmed: isBooked });
    geminiHistory.value.push(
      { role: 'user', parts: [{ text }] },
      { role: 'model', parts: [{ text: replyText }] }
    );
  } catch (error) {
    chatError.value = error.response?.data?.error || 'حدث خطأ، يرجى المحاولة مرة أخرى.';
  } finally {
    isSending.value = false;
    await scrollToBottom();
  }
};

const getAuthHeaders = () => ({ headers: { Authorization: `Bearer ${token.value}` } });

const switchTab = async (tabName) => {
  activeTab.value = tabName;
  if (!isLoggedIn.value) return;

  isLoadingData.value = true;
  try {
    if (tabName === 'appointments') {
      const res = await axios.get('https://clinic-pro-r0a7.onrender.com/api/appointments', getAuthHeaders());
      appointments.value = res.data || [];
    } else if (tabName === 'records' && currentUser.value?.userId) {
      const res = await axios.get(`https://clinic-pro-r0a7.onrender.com/api/treatments/patient/${currentUser.value.userId}`, getAuthHeaders());
      treatmentPlans.value = res.data?.plans || [];
    } else if (tabName === 'invoices') {
      const res = await axios.get('https://clinic-pro-r0a7.onrender.com/api/invoices', getAuthHeaders());
      invoices.value = res.data?.invoices || [];
    }
  } catch (err) {
    console.error('Error fetching data:', err);
  } finally {
    isLoadingData.value = false;
  }
};

const cancelAppointment = async (id) => {
  if (!confirm('هل أنت متأكد من رغبتك في إلغاء الموعد؟')) return;
  try {
    await axios.put(`https://clinic-pro-r0a7.onrender.com/api/appointments/${id}/cancel`, {}, getAuthHeaders());
    alert('تم إلغاء الموعد بنجاح.');
    await switchTab('appointments');
  } catch (err) {
    alert(err.response?.data?.error || 'حدث خطأ أثناء الإلغاء.');
  }
};

const openRescheduleModal = (app) => {
  appointmentToReschedule.value = app;
  rescheduleForm.value = { newDate: '', newTime: '' };
  availableRescheduleSlots.value = [];
  showRescheduleModal.value = true;
};

const fetchRescheduleSlots = async () => {
  if (!rescheduleForm.value.newDate) return;
  isFetchingRescheduleSlots.value = true;
  rescheduleForm.value.newTime = '';
  try {
    const res = await axios.get(`https://clinic-pro-r0a7.onrender.com/api/appointments/available-slots?date=${rescheduleForm.value.newDate}`, getAuthHeaders());
    const docId = appointmentToReschedule.value.doctoruserid;
    const docData = res.data.availableSlots.find(d => d.doctorId === docId);
    availableRescheduleSlots.value = docData ? docData.freeSlots : [];
  } catch (err) {
    console.error('Error fetching slots:', err);
  } finally {
    isFetchingRescheduleSlots.value = false;
  }
};

const submitReschedule = async () => {
  try {
    await axios.put(`https://clinic-pro-r0a7.onrender.com/api/appointments/${appointmentToReschedule.value.appointmentid}/reschedule`, {
      newDate: rescheduleForm.value.newDate,
      newTime: rescheduleForm.value.newTime
    }, getAuthHeaders());

    alert('تمت إعادة الجدولة بنجاح.');
    showRescheduleModal.value = false;
    await switchTab('appointments');
  } catch (err) {
    alert(err.response?.data?.error || 'حدث خطأ أثناء الجدولة.');
  }
};

const formatDate = (dateStr) => {
  if (!dateStr) return '-';
  return new Date(dateStr).toLocaleDateString('ar-JO');
};

const formatTime = (timeStr) => {
  if (!timeStr) return '-';
  return new Date(timeStr).toLocaleTimeString('ar-JO', { hour: '2-digit', minute: '2-digit' });
};

const handleLogout = () => {
  sessionStorage.removeItem('token');
  sessionStorage.removeItem('user');
  currentUser.value = null;
  token.value = '';
  appointments.value = [];
  treatmentPlans.value = [];
  invoices.value = [];
  chatMessages.value = [];
  geminiHistory.value = [];
  guestBannerDismissed.value = false;
  activeTab.value = 'chat';
};
</script>

<style scoped>
@import url('https://fonts.googleapis.com/css2?family=Cairo:wght@400;500;600;700&family=Poppins:wght@300;400;500;600;700&display=swap');

.portal-layout {
  display: flex;
  min-height: 100vh;
  font-family: 'Cairo', 'Poppins', sans-serif;
  background: linear-gradient(135deg, #081428 0%, #0d2240 50%, #050d1a 100%);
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

.nav-item:hover {
  background: rgba(255, 255, 255, 0.12);
  border-color: rgba(0, 242, 254, 0.4);
  transform: translateX(-3px);
}

.nav-item.active {
  background: linear-gradient(135deg, #00f2fe 0%, #4facfe 100%);
  color: #ffffff;
  border-color: transparent;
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
  border: 1px solid rgba(0, 242, 254, 0.4);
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

.guest-sidebar-actions {
  display: flex;
  gap: 8px;
}

.sidebar-login-btn {
  flex: 1;
  padding: 10px 8px;
  background: linear-gradient(135deg, #00f2fe 0%, #4facfe 100%);
  color: #ffffff;
  border: none;
  border-radius: 10px;
  font-family: inherit;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
}

.sidebar-register-btn {
  flex: 1;
  padding: 10px 8px;
  background: rgba(255, 255, 255, 0.08);
  color: #ffffff;
  border: 1px solid rgba(255, 255, 255, 0.25);
  border-radius: 10px;
  font-family: inherit;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
}

.sidebar-register-btn:hover {
  background: rgba(255, 255, 255, 0.16);
}

.main-workspace {
  flex: 1;
  z-index: 2;
  display: flex;
  flex-direction: column;
  gap: 16px;
  height: calc(100vh - 48px);
  min-width: 0;
}

/* الشريط العلوي للضيف */
.guest-banner {
  background: linear-gradient(135deg, rgba(0, 242, 254, 0.14) 0%, rgba(79, 172, 254, 0.12) 100%);
  backdrop-filter: blur(18px);
  border: 1px solid rgba(0, 242, 254, 0.35);
  border-radius: 16px;
  padding: 14px 20px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 16px;
  flex-wrap: wrap;
  flex-shrink: 0;
  box-shadow: 0 6px 24px rgba(0, 0, 0, 0.22);
}

.guest-banner-info {
  display: flex;
  align-items: center;
  gap: 12px;
}

.guest-banner-icon {
  font-size: 24px;
}

.guest-banner-info strong {
  display: block;
  font-size: 15px;
  color: #ffffff;
}

.guest-banner-info p {
  margin: 2px 0 0 0;
  font-size: 13px;
  color: rgba(255, 255, 255, 0.8);
}

.guest-banner-actions {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
}

.banner-btn {
  padding: 9px 16px;
  border-radius: 10px;
  font-family: inherit;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.25s ease;
  white-space: nowrap;
}

.banner-btn.primary {
  background: linear-gradient(135deg, #00f2fe 0%, #4facfe 100%);
  color: #ffffff;
  border: none;
}

.banner-btn.primary:hover {
  transform: translateY(-1px);
  box-shadow: 0 4px 14px rgba(0, 242, 254, 0.35);
}

.banner-btn.outline {
  background: rgba(255, 255, 255, 0.1);
  color: #ffffff;
  border: 1px solid rgba(255, 255, 255, 0.3);
}

.banner-btn.outline:hover {
  background: rgba(255, 255, 255, 0.18);
}

.banner-btn.ghost {
  background: transparent;
  color: rgba(255, 255, 255, 0.75);
  border: 1px solid rgba(255, 255, 255, 0.18);
}

.banner-btn.ghost:hover {
  color: #ffffff;
  border-color: rgba(255, 255, 255, 0.4);
}

/* شاشة القفل للتبويبات المحمية في وضع الضيف */
.guest-lock-state {
  margin: auto;
  text-align: center;
  max-width: 480px;
  padding: 36px 24px;
  background: rgba(255, 255, 255, 0.04);
  border: 1px solid rgba(255, 255, 255, 0.12);
  border-radius: 18px;
}

.lock-icon {
  font-size: 42px;
  margin-bottom: 12px;
}

.guest-lock-state h2 {
  margin: 0 0 10px 0;
  font-size: 20px;
  color: #00f2fe;
}

.guest-lock-state p {
  margin: 0 0 22px 0;
  font-size: 14px;
  color: rgba(255, 255, 255, 0.8);
  line-height: 1.6;
}

.guest-lock-actions {
  display: flex;
  justify-content: center;
  gap: 10px;
  flex-wrap: wrap;
}

.glass-panel {
  flex: 1;
  min-height: 0;
  background: rgba(255, 255, 255, 0.08);
  backdrop-filter: blur(20px);
  border: 1px solid rgba(255, 255, 255, 0.18);
  border-radius: 20px;
  padding: 28px;
  display: flex;
  flex-direction: column;
  overflow: hidden;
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

.status-badge {
  background: rgba(105, 240, 174, 0.15);
  color: #69f0ae;
  border: 1px solid rgba(105, 240, 174, 0.35);
  padding: 6px 14px;
  border-radius: 20px;
  font-size: 13px;
  font-weight: 600;
}

.messages-area {
  flex: 1;
  overflow-y: auto;
  padding: 24px 8px;
  display: flex;
  flex-direction: column;
  gap: 18px;
}

.message-wrapper {
  display: flex;
  align-items: flex-end;
  gap: 12px;
  max-width: 78%;
}

.bot-wrapper {
  align-self: flex-start;
}

.user-wrapper {
  align-self: flex-end;
  flex-direction: row-reverse;
}

.bot-avatar {
  width: 38px;
  height: 38px;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.12);
  border: 1px solid rgba(255, 255, 255, 0.25);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 18px;
  flex-shrink: 0;
}

.message-bubble {
  padding: 16px 20px;
  border-radius: 18px;
  line-height: 1.65;
  font-size: 15px;
}

.bot-bubble {
  background: rgba(255, 255, 255, 0.1);
  border: 1px solid rgba(255, 255, 255, 0.18);
  color: #ffffff;
  border-bottom-right-radius: 4px;
}

.user-bubble {
  background: linear-gradient(135deg, #00f2fe 0%, #4facfe 100%);
  color: #ffffff;
  box-shadow: 0 4px 15px rgba(79, 172, 254, 0.3);
  border-bottom-left-radius: 4px;
}

.msg-text {
  margin: 0;
  white-space: pre-wrap;
}

.booking-confirmed-badge {
  margin-top: 10px;
  padding: 6px 12px;
  background: rgba(105, 240, 174, 0.15);
  border: 1px solid rgba(105, 240, 174, 0.35);
  border-radius: 10px;
  color: #69f0ae;
  font-size: 13px;
  font-weight: 600;
}

.typing-indicator {
  display: flex;
  gap: 6px;
  align-items: center;
}

.typing-indicator span {
  width: 8px;
  height: 8px;
  background: #00f2fe;
  border-radius: 50%;
  animation: bounce 1.2s infinite ease-in-out;
}

.typing-indicator span:nth-child(2) { animation-delay: 0.2s; }
.typing-indicator span:nth-child(3) { animation-delay: 0.4s; }

@keyframes bounce {
  0%, 80%, 100% { transform: scale(0.6); opacity: 0.4; }
  40% { transform: scale(1); opacity: 1; }
}

.chat-input-bar {
  display: flex;
  gap: 12px;
  padding-top: 18px;
  border-top: 1px solid rgba(255, 255, 255, 0.12);
}

.chat-input-bar input {
  flex: 1;
  padding: 15px 18px;
  background: rgba(255, 255, 255, 0.08);
  border: 1px solid rgba(255, 255, 255, 0.2);
  border-radius: 12px;
  color: #ffffff;
  font-family: inherit;
  font-size: 15px;
}

.chat-input-bar input:focus {
  outline: none;
  border-color: #00f2fe;
}

.send-btn {
  padding: 0 28px;
  background: linear-gradient(135deg, #00f2fe 0%, #4facfe 100%);
  color: #ffffff;
  border: none;
  border-radius: 12px;
  font-family: inherit;
  font-weight: 700;
  cursor: pointer;
}

.table-wrapper {
  margin-top: 20px;
  overflow-x: auto;
}

.glass-table {
  width: 100%;
  border-collapse: collapse;
  text-align: right;
}

.glass-table th, .glass-table td {
  padding: 14px 16px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.1);
}

.glass-table th {
  color: #00f2fe;
  background: rgba(255, 255, 255, 0.04);
}

.status-pill {
  display: inline-block;
  white-space: nowrap;
  padding: 5px 12px;
  border-radius: 16px;
  font-size: 12px;
  font-weight: 600;
  background: rgba(255, 255, 255, 0.1);
  color: #ccc;
  border: 1px solid rgba(255, 255, 255, 0.2);
}

.active-pill {
  background: rgba(0, 242, 254, 0.15);
  color: #00f2fe;
  border-color: rgba(0, 242, 254, 0.3);
}

.action-buttons-wrapper {
  display: flex;
  gap: 8px;
}

.reschedule-btn {
  padding: 6px 14px;
  background: rgba(255, 213, 79, 0.15);
  color: #ffd54f;
  border: 1px solid rgba(255, 213, 79, 0.4);
  border-radius: 8px;
  font-family: inherit;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
}

.reschedule-btn:hover {
  background: #ffd54f;
  color: #000;
}

.cancel-app-btn {
  padding: 6px 14px;
  background: rgba(255, 107, 107, 0.15);
  color: #ff6b6b;
  border: 1px solid rgba(255, 107, 107, 0.4);
  border-radius: 8px;
  font-family: inherit;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
}

.cancel-app-btn:hover {
  background: #ff6b6b;
  color: #000;
}

.mt-5 {
  margin-top: 40px;
}

.section-title {
  font-size: 18px;
  margin-bottom: 15px;
  color: rgba(255, 255, 255, 0.9);
}

.warning-table th {
  color: #aaa;
}

.empty-state {
  margin: auto;
  text-align: center;
  color: rgba(255, 255, 255, 0.65);
  padding: 40px;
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

.modal-overlay {
  position: fixed;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background: rgba(0, 0, 0, 0.7);
  display: flex;
  justify-content: center;
  align-items: center;
  z-index: 100;
}

.glass-modal {
  background: #0d2240;
  border: 1px solid rgba(255, 255, 255, 0.2);
  border-radius: 20px;
  padding: 30px;
  width: 400px;
}

.glass-modal h2 {
  margin-top: 0;
  color: #00f2fe;
  font-size: 20px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.1);
  padding-bottom: 10px;
}

.modal-form {
  display: flex;
  flex-direction: column;
  gap: 15px;
}

.form-group label {
  font-size: 13px;
  margin-bottom: 5px;
  display: block;
}

.form-group input, .form-group select {
  width: 100%;
  padding: 10px;
  background: rgba(255, 255, 255, 0.1);
  border: 1px solid rgba(255, 255, 255, 0.2);
  border-radius: 8px;
  color: #fff;
  font-family: inherit;
}

.form-group select option {
  background: #0d2240;
}

.modal-actions {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
  margin-top: 10px;
}

.cancel-modal-btn {
  padding: 8px 16px;
  background: transparent;
  color: #fff;
  border: 1px solid rgba(255, 255, 255, 0.3);
  border-radius: 8px;
  cursor: pointer;
}

.error-msg {
  color: #ff6b6b;
  font-size: 12px;
  margin-top: 5px;
}

.plans-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(320px, 1fr));
  gap: 20px;
  margin-top: 20px;
}

.plan-card {
  background: rgba(255, 255, 255, 0.05);
  border: 1px solid rgba(255, 255, 255, 0.15);
  border-radius: 16px;
  padding: 20px;
  display: flex;
  flex-direction: column;
  gap: 15px;
  transition: transform 0.3s ease, background 0.3s ease;
}

.plan-card:hover {
  transform: translateY(-5px);
  background: rgba(255, 255, 255, 0.08);
  border-color: rgba(0, 242, 254, 0.3);
}

.plan-card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  border-bottom: 1px solid rgba(255, 255, 255, 0.1);
  padding-bottom: 12px;
}

.plan-card-header h3 {
  margin: 0;
  font-size: 18px;
  color: #00f2fe;
}

.plan-items-list {
  list-style: none;
  padding: 0;
  margin: 0;
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.plan-items-list li {
  display: flex;
  justify-content: space-between;
  align-items: center;
  background: rgba(0, 0, 0, 0.2);
  padding: 10px 14px;
  border-radius: 10px;
  font-size: 14px;
  color: #e0e0e0;
}

.plan-items-list li strong {
  color: #69f0ae;
  font-weight: 700;
}

.guest-lookup-container {
  margin: auto;
  width: 100%;
  max-width: 620px;
  padding: 16px 0;
}

.guest-lookup-card {
  text-align: center;
  padding: 30px 26px;
  background: rgba(255, 255, 255, 0.04);
  border: 1px solid rgba(255, 255, 255, 0.14);
  border-radius: 18px;
}

.guest-lookup-card h2 {
  margin: 0 0 8px 0;
  font-size: 20px;
  color: #00f2fe;
}

.guest-lookup-card > p {
  margin: 0 0 20px 0;
  font-size: 14px;
  color: rgba(255, 255, 255, 0.8);
}

.guest-lookup-form {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.lookup-inputs {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
}

.lookup-inputs input {
  width: 100%;
  padding: 12px 14px;
  background: rgba(255, 255, 255, 0.08);
  border: 1px solid rgba(255, 255, 255, 0.2);
  border-radius: 10px;
  color: #ffffff;
  font-family: inherit;
  font-size: 14px;
  box-sizing: border-box;
}

.lookup-inputs input:focus {
  outline: none;
  border-color: #00f2fe;
}

.lookup-submit-btn {
  width: 100%;
  padding: 12px;
}

.lookup-error {
  margin: 14px 0 0 0;
  padding: 10px 12px;
  background: rgba(255, 107, 107, 0.15);
  border: 1px solid rgba(255, 107, 107, 0.35);
  border-radius: 10px;
  color: #ff6b6b;
  font-size: 13px;
}

.guest-result-card {
  margin-top: 20px;
  padding: 18px;
  background: rgba(0, 242, 254, 0.07);
  border: 1px solid rgba(0, 242, 254, 0.3);
  border-radius: 14px;
  text-align: right;
}

.guest-result-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding-bottom: 12px;
  margin-bottom: 14px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.12);
}

.guest-result-header h3 {
  margin: 0;
  font-size: 16px;
  color: #00f2fe;
}

.guest-result-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 10px 16px;
  font-size: 14px;
}

.guest-result-grid span {
  color: rgba(255, 255, 255, 0.7);
  margin-left: 6px;
}

.guest-result-grid .full-span {
  grid-column: 1 / -1;
}

.guest-result-note {
  margin: 14px 0 0 0;
  padding-top: 10px;
  border-top: 1px solid rgba(255, 255, 255, 0.1);
  font-size: 12px;
  color: rgba(255, 255, 255, 0.7);
}

.lookup-divider {
  margin: 22px 0 14px 0;
  font-size: 13px;
  color: rgba(255, 255, 255, 0.6);
}
</style>