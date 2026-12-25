<template>
  <div class="portal-layout" dir="rtl">
    <!-- إضاءة خلفية هادئة -->
    <div class="ambient-glow glow-1"></div>
    <div class="ambient-glow glow-2"></div>

    <!-- القائمة الجانبية (Sidebar) -->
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
          <span>لوحة الاستقبال</span>
        </div>
      </div>

      <nav class="nav-menu">
        <button class="nav-item" :class="{ active: activeTab === 'overview' }" @click="activeTab = 'overview'">
          <span class="nav-icon">📊</span>
          <span>نظرة عامة</span>
        </button>

        <button class="nav-item" :class="{ active: activeTab === 'patients' }" @click="switchTab('patients')">
          <span class="nav-icon">👥</span>
          <span>سجل المرضى</span>
        </button>

        <button class="nav-item" :class="{ active: activeTab === 'appointments' }" @click="switchTab('appointments')">
          <span class="nav-icon">📅</span>
          <span>إدارة المواعيد</span>
        </button>

        <button class="nav-item" :class="{ active: activeTab === 'invoices' }" @click="switchTab('invoices')">
          <span class="nav-icon">💳</span>
          <span>الفواتير والدفعات</span>
        </button>
      </nav>

      <div class="sidebar-footer">
        <div class="user-greeting">
          <div class="avatar-badge">👩‍💻</div>
          <div class="user-info">
            <span class="welcome-label">{{ getGreeting }}،</span>
            <strong class="username-text">{{ displayUsername }}</strong>
          </div>
        </div>
        <button class="logout-btn" @click="handleLogout">
          تسجيل خروج
        </button>
      </div>
    </aside>

    <!-- المحتوى الرئيسي -->
    <main class="main-workspace">
      <!-- التبويب الأول: نظرة عامة (Overview) -->
      <section v-if="activeTab === 'overview'" class="glass-panel data-panel scrollable-panel">
        <header class="panel-header">
          <div>
            <h1>نظرة عامة - الاستقبال</h1>
            <p class="header-subtitle">ملخص مواعيد اليوم والمهام السريعة</p>
          </div>
          <div class="header-actions">
            <button class="action-btn" @click="showAppointmentModal = true">+ حجز موعد يدوي</button>
            <button class="action-btn secondary-action" @click="showPatientModal = true">+ مريض جديد</button>
          </div>
        </header>

        <!-- بطاقات الإحصائيات -->
        <div class="stats-grid">
          <div class="stat-card">
            <h3>مواعيد اليوم</h3>
            <div class="stat-value">{{ todaysAppointments.length }}</div>
          </div>
          <div class="stat-card">
            <h3>إجمالي المرضى</h3>
            <div class="stat-value">{{ patients.length }}</div>
          </div>
          <div class="stat-card">
            <h3>حجوزات (AI) جديدة</h3>
            <div class="stat-value" style="color: #69f0ae;">نشط</div>
          </div>
        </div>

        <!-- جدول مواعيد اليوم مع شريط البحث الخاص به -->
        <div class="pending-header-wrapper" style="margin-top: 20px;">
          <h3 class="section-title" style="margin-bottom: 0;">جدول مواعيد اليوم</h3>
          
          <div class="search-container">
            <input 
              type="text" 
              v-model="todaySearchQuery" 
              placeholder="ابحث برقم الموعد، المريض، أو الطبيب..." 
              class="smart-search-input"
              style="width: 280px; padding: 10px 14px;"
            />
          </div>
        </div>

        <div v-if="isLoading" class="empty-state">جاري التحميل...</div>
        <div v-else-if="todaysAppointments.length === 0" class="empty-state">
          لا توجد مواعيد مجدولة لهذا اليوم.
        </div>
        <div v-else-if="filteredTodaysAppointments.length === 0 && todaySearchQuery" class="empty-state">
          لا توجد مواعيد اليوم تطابق بحثك: "{{ todaySearchQuery }}"
        </div>
        <div v-else class="table-wrapper">
          <table class="glass-table">
            <thead>
              <tr>
                <th>رقم الموعد</th>
                <th>الوقت</th>
                <th>المريض</th>
                <th>الطبيب</th>
                <th>الحالة</th>
                <th>إجراءات سريعة</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="app in filteredTodaysAppointments" :key="app.appointmentid">
                <td>#{{ app.appointmentid }}</td>
                <td>{{ formatTime(app.startsat) }}</td>
                <td>{{ app.patientname }}</td>
                <td>{{ app.doctorname }}</td>
                <td>
                  <span class="status-pill" :class="app.appointmentstatus?.toLowerCase().replace(' ', '-')">
                    {{ app.appointmentstatus }}
                  </span>
                </td>
                <td>
                  <div v-if="app.appointmentstatus === 'Scheduled'" class="action-buttons-wrapper">
                    <button
                      class="checkin-btn"
                      @click="handleCheckIn(app.appointmentid)"
                    >
                      تسجيل وصول
                    </button>
                    <button
                      class="reschedule-btn"
                      @click="openRescheduleModal(app)"
                    >
                      إعادة جدولة
                    </button>
                    <button
                      class="cancel-app-btn"
                      @click="cancelAppointment(app.appointmentid)"
                    >
                      إلغاء
                    </button>
                  </div>
                  <span v-else class="done-text">تم الإجراء</span>
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <!-- قسم المواعيد السابقة المعلقة -->
        <div v-if="pastPendingAppointments.length > 0" class="pending-section mt-5">
          <div class="pending-header-wrapper">
            <div>
              <h3 class="section-title warning-title">⚠️ مواعيد سابقة معلقة (تحتاج إجراء)</h3>
              <p class="subtitle">هذه المواعيد فات تاريخها ولم يتم تسجيل دخولها أو إلغاؤها.</p>
            </div>
            
            <div class="search-container">
              <input 
                type="text" 
                v-model="pendingSearchQuery" 
                placeholder="ابحث برقم الموعد أو المريض..." 
                class="smart-search-input warning-search"
              />
            </div>
          </div>
          
          <div v-if="filteredPendingAppointments.length === 0" class="empty-state" style="padding: 20px 0;">
            لا يوجد موعد معلق يطابق بحثك: "{{ pendingSearchQuery }}"
          </div>

          <div v-else class="table-wrapper">
            <table class="glass-table warning-table">
              <thead>
                <tr>
                  <th>التاريخ والوقت الأصلي</th>
                  <th>رقم الموعد</th>
                  <th>المريض</th>
                  <th>الطبيب</th>
                  <th>إجراءات</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="app in filteredPendingAppointments" :key="app.appointmentid">
                  <td>{{ formatDate(app.appointmentdate) }} - {{ formatTime(app.startsat) }}</td>
                  <td>#{{ app.appointmentid }}</td>
                  <td>{{ app.patientname }}</td>
                  <td>{{ app.doctorname }}</td>
                  <td class="action-buttons-cell">
                    <button class="checkin-btn" @click="handleCheckIn(app.appointmentid)">تسجيل (متأخر)</button>
                    <button class="reschedule-btn" @click="openRescheduleModal(app)">جدولة</button>
                    <button class="cancel-app-btn" @click="cancelAppointment(app.appointmentid)">إلغاء</button>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </section>

      <!-- التبويب الثاني: سجل المرضى (Patients) -->
      <section v-else-if="activeTab === 'patients'" class="glass-panel data-panel scrollable-panel">
        <header class="panel-header">
          <div>
            <h1>سجل المرضى</h1>
            <p class="header-subtitle">إدارة بيانات المرضى المسجلين في العيادة</p>
          </div>
        </header>

        <div v-if="isLoading" class="empty-state">جاري تحميل السجلات...</div>
        <div v-else class="table-wrapper">
          <table class="glass-table">
            <thead>
              <tr>
                <th>رقم الملف</th>
                <th>الاسم الكامل</th>
                <th>رقم الهاتف</th>
                <th>تاريخ الإضافة</th>
                <th>الحالة</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="pat in patients" :key="pat.patientid">
                <td>PT-00{{ pat.patientid }}</td>
                <td>{{ pat.firstname }} {{ pat.secondname || '' }} {{ pat.lastname }}</td>
                <td dir="ltr" style="text-align: right;">{{ pat.phoneno }}</td>
                <td>{{ formatDate(pat.createddate) }}</td>
                <td>
                  <span class="status-pill active">Active</span>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <!-- التبويب الثالث: إدارة المواعيد (Appointments) -->
      <section v-else-if="activeTab === 'appointments'" class="glass-panel data-panel scrollable-panel">
        <header class="panel-header">
          <div>
            <h1>إدارة المواعيد</h1>
            <p class="header-subtitle">سجل جميع المواعيد في العيادة</p>
          </div>
          
          <div class="search-container">
            <input 
              type="text" 
              v-model="searchQuery" 
              placeholder="ابحث باسم المريض، الطبيب، أو رقم الموعد..." 
              class="smart-search-input"
            />
          </div>
        </header>

        <div v-if="isLoading" class="empty-state">جاري تحميل المواعيد...</div>
        <div v-else-if="filteredAppointments.length === 0 && searchQuery" class="empty-state">
          لا توجد مواعيد مطابقة لبحثك: "{{ searchQuery }}"
        </div>
        <div v-else class="table-wrapper">
          <table class="glass-table">
            <thead>
              <tr>
                <th>رقم الموعد</th>
                <th>التاريخ</th>
                <th>الوقت</th>
                <th>المريض</th>
                <th>الطبيب</th>
                <th>الحالة</th>
                <th>إجراءات</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="app in filteredAppointments" :key="app.appointmentid">
                <td>#{{ app.appointmentid }}</td>
                <td>{{ formatDate(app.appointmentdate) }}</td>
                <td>{{ formatTime(app.startsat) }}</td>
                <td>{{ app.patientname }}</td>
                <td>{{ app.doctorname }}</td>
                <td>
                  <span class="status-pill" :class="app.appointmentstatus?.toLowerCase().replace(' ', '-')">
                    {{ app.appointmentstatus }}
                  </span>
                </td>
                <td>
                  <div v-if="app.appointmentstatus === 'Scheduled'" class="action-buttons-wrapper">
                    <button class="reschedule-btn" @click="openRescheduleModal(app)">إعادة جدولة</button>
                    <button class="cancel-app-btn" @click="cancelAppointment(app.appointmentid)">إلغاء</button>
                  </div>
                  <span v-else class="done-text">-</span>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <!-- التبويب الرابع: الفواتير والدفعات -->
      <section v-else-if="activeTab === 'invoices'" class="glass-panel data-panel scrollable-panel">
        <header class="panel-header">
          <div>
            <h1>الفواتير والدفعات</h1>
            <p class="header-subtitle">متابعة حسابات المرضى وتحصيل الدفعات المالية</p>
          </div>
          <div class="search-container">
            <input
              type="text"
              v-model="invoiceSearchQuery"
              placeholder="ابحث برقم الفاتورة أو اسم المريض..."
              class="smart-search-input"
            />
          </div>
        </header>

        <div v-if="isLoading" class="empty-state">جاري تحميل الفواتير...</div>
        <div v-else-if="filteredInvoices.length === 0" class="empty-state">
          لا توجد فواتير مسجلة حالياً.
        </div>
        <div v-else class="table-wrapper">
          <table class="glass-table">
            <thead>
              <tr>
                <th>رقم الفاتورة</th>
                <th>المريض</th>
                <th>تاريخ الإصدار</th>
                <th>المبلغ الكلي</th>
                <th>المدفوع</th>
                <th>المتبقي</th>
                <th>الحالة</th>
                <th>إجراءات</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="inv in filteredInvoices" :key="inv.invoiceid">
                <td>{{ inv.invoicenumber }}</td>
                <td>{{ inv.patientname }}</td>
                <td>{{ formatDate(inv.issuedat) }}</td>
                <td>${{ inv.totalamount }}</td>
                <td>${{ inv.amountpaid }}</td>
                <td><strong>${{ getRemainingAmount(inv) }}</strong></td>
                <td>
                  <span class="status-pill" :class="inv.invoicestatus?.toLowerCase().replace(' ', '-')">
                    {{ inv.invoicestatus }}
                  </span>
                </td>
                <td>
                  <button
                    v-if="inv.invoicestatus !== 'Paid'"
                    class="pay-btn"
                    @click="openPaymentModal(inv)"
                  >
                    تسجيل دفعة
                  </button>
                  <span v-else class="done-text">مدفوعة ✓</span>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>
    </main>

    <!-- مودال إضافة مريض جديد -->
    <div v-if="showPatientModal" class="modal-overlay">
      <div class="glass-modal">
        <h2>إضافة مريض جديد</h2>
        <form @submit.prevent="submitNewPatient" class="modal-form">
          <div class="form-row">
            <div class="form-group">
              <label>الاسم الأول *</label>
              <input type="text" v-model="patientForm.firstName" placeholder="أدخل الاسم الأول" required />
            </div>
            <div class="form-group">
              <label>اسم الأب</label>
              <input type="text" v-model="patientForm.secondName" placeholder="أدخل اسم الأب" />
            </div>
          </div>
          <div class="form-row">
            <div class="form-group">
              <label>اسم الجد</label>
              <input type="text" v-model="patientForm.thirdName" placeholder="أدخل اسم الجد" />
            </div>
            <div class="form-group">
              <label>اسم العائلة *</label>
              <input type="text" v-model="patientForm.lastName" placeholder="أدخل اسم العائلة" required />
            </div>
          </div>
          <div class="form-row">
            <div class="form-group">
              <label>الرقم الوطني</label>
              <input type="text" v-model="patientForm.nationalId" placeholder="الرقم الوطني" />
            </div>
            <div class="form-group">
              <label>رقم الهاتف *</label>
              <input type="text" v-model="patientForm.phoneNo" placeholder="079xxxxxxxx" required />
            </div>
          </div>
          <div class="form-row">
            <div class="form-group">
              <label>تاريخ ميلاد المريض *</label>
              <input type="date" v-model="patientForm.dateOfBirth" required />
            </div>
            <div class="form-group">
              <label>البريد الإلكتروني</label>
              <input type="email" v-model="patientForm.email" placeholder="example@domain.com" />
            </div>
          </div>
          <div class="form-row">
            <div class="form-group">
              <label>الجنس *</label>
              <select v-model="patientForm.gender" required>
                <option value="" disabled selected>اختر الجنس</option>
                <option value="Male">ذكر</option>
                <option value="Female">أنثى</option>
              </select>
            </div>
            <div class="form-group">
              <label>العنوان</label>
              <input type="text" v-model="patientForm.address" placeholder="المدينة، الشارع..." />
            </div>
          </div>
          <div class="modal-actions">
            <button type="button" class="cancel-btn" @click="showPatientModal = false">إلغاء</button>
            <button type="submit" class="action-btn">حفظ المريض</button>
          </div>
        </form>
      </div>
    </div>

    <!-- مودال حجز موعد يدوي الذكي -->
    <div v-if="showAppointmentModal" class="modal-overlay">
      <div class="glass-modal">
        <h2>حجز موعد يدوي جديد</h2>
        <form @submit.prevent="submitNewAppointment" class="modal-form">
          
          <div class="form-group">
            <label>رقم هاتف المريض (للبحث والربط) *:</label>
            <div class="search-box-inline">
              <input 
                type="text" 
                v-model="searchPhone" 
                placeholder="أدخل رقم الهاتف للبحث (مثال: 0785340671)" 
                @input="findPatientByPhone"
                required 
              />
            </div>
            <small v-if="selectedPatientName" class="success-match">✓ تم العثور على المريض: <strong>{{ selectedPatientName }}</strong></small>
            <small v-if="searchPhone && !selectedPatientName" class="error-match">⚠️ لم يتم العثور على مريض بهذا الرقم، تأكد من إضافته أولاً.</small>
          </div>

          <div class="form-group">
            <label>تاريخ الموعد *:</label>
            <input type="date" v-model="appointmentForm.appointmentDate" @change="fetchAvailableSlots" required />
          </div>

          <div class="form-group" v-if="appointmentForm.appointmentDate">
            <label>الطبيب المعالج *:</label>
            <select v-model="appointmentForm.doctorUserId" required :disabled="isFetchingSlots">
              <option value="" disabled selected>
                {{ isFetchingSlots ? 'جاري التحقق من جدول الأطباء...' : 'اختر الطبيب المعالج' }}
              </option>
              <option v-for="doc in availableSlotsData" :key="doc.doctorId" :value="doc.doctorId">
                د. {{ doc.doctorName }}
              </option>
            </select>
          </div>

          <div class="form-row" v-if="appointmentForm.doctorUserId">
            <div class="form-group">
              <label>وقت البداية المتاح *:</label>
              <select v-model="appointmentForm.startTime" required>
                <option value="" disabled selected>اختر الوقت المناسب</option>
                <option v-for="time in availableTimesForDoctor" :key="time" :value="time">
                  {{ time }}
                </option>
              </select>
              <small v-if="availableTimesForDoctor.length === 0" class="error-match">
                لا توجد مواعيد متاحة لهذا الطبيب في هذا اليوم.
              </small>
            </div>
          </div>

          <div class="form-group">
            <label>سبب الزيارة *:</label>
            <textarea v-model="appointmentForm.reason" placeholder="أدخل سبب الزيارة أو الشكوى..." rows="3" required></textarea>
          </div>

          <div class="modal-actions">
            <button type="button" class="cancel-btn" @click="showAppointmentModal = false">إلغاء</button>
            <button type="submit" class="action-btn" :disabled="!appointmentForm.patientId || !appointmentForm.startTime">تثبيت الحجز</button>
          </div>
        </form>
      </div>
    </div>

    <!-- مودال إعادة جدولة الموعد -->
    <div v-if="showRescheduleModal" class="modal-overlay">
      <div class="glass-modal">
        <h2>إعادة جدولة الموعد</h2>
        <p v-if="appointmentToReschedule" class="header-subtitle">
            إعادة جدولة موعد المريض: <strong>{{ appointmentToReschedule.patientname }}</strong> 
            (د. {{ appointmentToReschedule.doctorname }})
        </p>

        <form @submit.prevent="submitReschedule" class="modal-form">
          <div class="form-group">
            <label>تاريخ الموعد الجديد *:</label>
            <input type="date" v-model="rescheduleForm.newDate" @change="fetchRescheduleSlots" required />
          </div>

          <div class="form-row" v-if="rescheduleForm.newDate">
            <div class="form-group">
              <label>وقت البداية المتاح *:</label>
              <select v-model="rescheduleForm.newTime" required :disabled="isFetchingRescheduleSlots">
                <option value="" disabled selected>
                  {{ isFetchingRescheduleSlots ? 'جاري التحقق من جدول الطبيب...' : 'اختر الوقت المناسب' }}
                </option>
                <option v-for="time in availableRescheduleSlots" :key="time" :value="time">
                  {{ time }}
                </option>
              </select>
              <small v-if="availableRescheduleSlots.length === 0 && !isFetchingRescheduleSlots" class="error-match">
                لا توجد مواعيد متاحة لهذا الطبيب في هذا اليوم.
              </small>
            </div>
          </div>

          <div class="modal-actions">
            <button type="button" class="cancel-btn" @click="showRescheduleModal = false">إلغاء</button>
            <button type="submit" class="action-btn" :disabled="!rescheduleForm.newTime">تأكيد الجدول الجديد</button>
          </div>
        </form>
      </div>
    </div>
    <!-- مودال تسجيل دفعة مالية -->
    <div v-if="showPaymentModal && selectedInvoice" class="modal-overlay">
      <div class="glass-modal">
        <h2>تسجيل دفعة مالية</h2>
        <p class="header-subtitle" style="margin-bottom: 16px;">
          الفاتورة: <strong>{{ selectedInvoice.invoicenumber }}</strong> —
          المريض: <strong>{{ selectedInvoice.patientname }}</strong><br />
          المبلغ المتبقي: <strong style="color: #69f0ae;">${{ getRemainingAmount(selectedInvoice) }}</strong>
        </p>

        <form @submit.prevent="submitPayment" class="modal-form">
          <div class="form-group">
            <label>المبلغ المدفوع (USD) *:</label>
            <input
              type="number"
              step="0.01"
              min="0.01"
              :max="getRemainingAmount(selectedInvoice)"
              v-model="paymentForm.amount"
              required
            />
          </div>

          <div class="form-group">
            <label>طريقة الدفع *:</label>
            <select v-model="paymentForm.method" required>
              <option value="Cash">نقداً (Cash)</option>
              <option value="Card">بطاقة بنكية (Card)</option>
            </select>
          </div>

          <div class="modal-actions">
            <button type="button" class="cancel-btn" @click="showPaymentModal = false">إلغاء</button>
            <button type="submit" class="action-btn">تأكيد الدفع</button>
          </div>
        </form>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue';
import axios from 'axios';
import { useRouter } from 'vue-router';

const router = useRouter();
const activeTab = ref('overview');
const isLoading = ref(false);
const currentUser = ref(null);
const token = ref('');
const appointments = ref([]);
const patients = ref([]);
const invoices = ref([]);
const invoiceSearchQuery = ref('');
const showPaymentModal = ref(false);
const selectedInvoice = ref(null);
const paymentForm = ref({ amount: '', method: 'Cash' });
const showPatientModal = ref(false);
const showAppointmentModal = ref(false);
const searchPhone = ref('');
const selectedPatientName = ref('');
const availableSlotsData = ref([]);
const isFetchingSlots = ref(false);
const showRescheduleModal = ref(false);
const appointmentToReschedule = ref(null);
const rescheduleForm = ref({ newDate: '', newTime: '' });
const isFetchingRescheduleSlots = ref(false);
const availableRescheduleSlots = ref([]);

// متغيرات البحث المستقلة
const searchQuery = ref('');
const pendingSearchQuery = ref('');
const todaySearchQuery = ref('');

const patientForm = ref({
  firstName: '',
  secondName: '',
  thirdName: '',
  lastName: '',
  nationalId: '',
  phoneNo: '',
  email: '',
  dateOfBirth: '',
  gender: '',
  address: ''
});

const appointmentForm = ref({
  patientId: '',
  doctorUserId: '',
  appointmentDate: '',
  startTime: '',
  reason: ''
});

const displayUsername = computed(() => {
  return currentUser.value?.username || 'موظف الاستقبال';
});

const getGreeting = computed(() => {
  const hour = new Date().getHours();
  if (hour >= 4 && hour < 12) {
    return 'صباح الخير';
  } else {
    return 'مساء الخير';
  }
});

const todaysAppointments = computed(() => {
    const todayDate = new Date();
    return appointments.value.filter(app => {
        if (!app.appointmentdate) {
            return false;
        }
        const appDate = new Date(app.appointmentdate);
        const isToday = appDate.getDate() === todayDate.getDate() &&
               appDate.getMonth() === todayDate.getMonth() &&
               appDate.getFullYear() === todayDate.getFullYear();
        
        return isToday && app.appointmentstatus !== 'Cancelled';
    });
});

const pastPendingAppointments = computed(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    return appointments.value.filter(app => {
        if (!app.appointmentdate) return false;
        const appDate = new Date(app.appointmentdate);
        appDate.setHours(0, 0, 0, 0);
        
        return appDate < today && app.appointmentstatus === 'Scheduled';
    });
});

const filteredPendingAppointments = computed(() => {
  if (!pendingSearchQuery.value) return pastPendingAppointments.value;
  const query = pendingSearchQuery.value.toLowerCase().trim(); 
  return pastPendingAppointments.value.filter(app => {
    const matchId = app.appointmentid.toString().includes(query);
    const matchPatient = app.patientname?.toLowerCase().includes(query);
    return matchId || matchPatient;
  });
});

const filteredAppointments = computed(() => {
  if (!searchQuery.value){
    return appointments.value;
  }
  const query = searchQuery.value.toLowerCase().trim();
  return appointments.value.filter(app => {
    const matchId = app.appointmentid.toString().includes(query);
    const matchPatient = app.patientname?.toLowerCase().includes(query);
    const matchDoctor = app.doctorname?.toLowerCase().includes(query);
    return matchId || matchPatient || matchDoctor;
  });
});

// الدالة الصحيحة المربوطة بالـ HTML
const filteredTodaysAppointments = computed(() => {
  if (!todaySearchQuery.value) {
    return todaysAppointments.value;
  }
  const query = todaySearchQuery.value.toLowerCase().trim();
  return todaysAppointments.value.filter(app => {
    const matchId = app.appointmentid.toString().includes(query);
    const matchPatient = app.patientname?.toLowerCase().includes(query);
    const matchDoctor = app.doctorname?.toLowerCase().includes(query);
    return matchId || matchPatient || matchDoctor;
  });
});

const filteredInvoices = computed(() => {
  if (!invoiceSearchQuery.value) {
    return invoices.value;
  }
  const query = invoiceSearchQuery.value.toLowerCase().trim();
  return invoices.value.filter(inv => 
    inv.invoicenumber?.toLowerCase().includes(query) ||
    inv.patientname?.toLowerCase().includes(query)
  );
});

const availableTimesForDoctor = computed(() => {
  if (!appointmentForm.value.doctorUserId) return [];
  const doc = availableSlotsData.value.find(d => d.doctorId === appointmentForm.value.doctorUserId);
  return doc ? doc.freeSlots : [];
});

onMounted(async () => {
  const savedUser = sessionStorage.getItem('user');
  const savedToken = sessionStorage.getItem('token');

  if (savedUser) {
    try {
      currentUser.value = JSON.parse(savedUser);
    } catch (e) {
      currentUser.value = null;
    }
  }
  if (savedToken) {
    token.value = savedToken;
  }
  
  await fetchAppointments();
  await fetchPatients();
});

const getAuthHeaders = () => {
  return { headers: { Authorization: `Bearer ${token.value}` } };
};

const switchTab = async (tabName) => {
  activeTab.value = tabName;
  if (tabName === 'appointments' || tabName === 'overview') {
    await fetchAppointments();
  } else if (tabName === 'patients') {
    await fetchPatients();
  } else if (tabName === 'invoices') {
    await fetchInvoices();
  }
};

const fetchAppointments = async () => {
  if (!token.value) return;
  isLoading.value = true;
  try {
    const res = await axios.get('https://clinic-pro-r0a7.onrender.com/api/appointments', getAuthHeaders());
    appointments.value = res.data || [];
  } catch (err) {
    console.error('Error fetching appointments:', err);
  } finally {
    isLoading.value = false;
  }
};

const fetchPatients = async () => {
  if (!token.value) return;
  isLoading.value = true;
  try {
    const res = await axios.get('https://clinic-pro-r0a7.onrender.com/api/patients', getAuthHeaders());
    patients.value = res.data || [];
  } catch (err) {
    console.error('Error fetching patients:', err);
  } finally {
    isLoading.value = false;
  }
};

const fetchInvoices = async () => {
  if (!token.value) return;
  isLoading.value = true;
  try {
    const res = await axios.get('https://clinic-pro-r0a7.onrender.com/api/invoices', getAuthHeaders());
    invoices.value = res.data?.invoices || [];
  } catch (err) {
    console.error('Error fetching invoices:', err);
  } finally {
    isLoading.value = false;
  }
};

const getRemainingAmount = (inv) => {
  const total = parseFloat(inv.totalamount) || 0;
  const paid = parseFloat(inv.amountpaid) || 0;
  return Math.max(0, total - paid).toFixed(2);
};

const openPaymentModal = (inv) => {
  selectedInvoice.value = inv;
  paymentForm.value = {
    amount: getRemainingAmount(inv),
    method: 'Cash'
  };
  showPaymentModal.value = true;
};

const submitPayment = async () => {
  try {
    await axios.post('https://clinic-pro-r0a7.onrender.com/api/invoices/payment', {
      invoiceId: selectedInvoice.value.invoiceid,
      amount: parseFloat(paymentForm.value.amount),
      method: paymentForm.value.method
    }, getAuthHeaders());

    alert('تم تسجيل الدفعة بنجاح!');
    showPaymentModal.value = false;
    await fetchInvoices();
  } catch (err) {
    console.error('Error recording payment:', err);
    alert(err.response?.data?.error || 'حدث خطأ أثناء تسجيل الدفعة.');
  }
};

const fetchAvailableSlots = async () => {
  if (!appointmentForm.value.appointmentDate) return;
  isFetchingSlots.value = true;
  
  appointmentForm.value.doctorUserId = '';
  appointmentForm.value.startTime = '';
  availableSlotsData.value = [];

  try {
    const res = await axios.get(`https://clinic-pro-r0a7.onrender.com/api/appointments/available-slots?date=${appointmentForm.value.appointmentDate}`, getAuthHeaders());
    availableSlotsData.value = res.data.availableSlots || [];
  } catch (err) {
    console.error('Error fetching available slots:', err);
  } finally {
    isFetchingSlots.value = false;
  }
};

const findPatientByPhone = () => {
  const phoneTrimmed = searchPhone.value.trim();
  if (!phoneTrimmed) {
    appointmentForm.value.patientId = '';
    selectedPatientName.value = '';
    return;
  }

  const found = patients.value.find(p => p.phoneno === phoneTrimmed);
  if (found) {
    appointmentForm.value.patientId = found.patientid;
    selectedPatientName.value = `${found.firstname} ${found.lastname}`;
  } else {
    appointmentForm.value.patientId = '';
    selectedPatientName.value = '';
  }
};

const submitNewPatient = async () => {
  try {
    const res = await axios.post('https://clinic-pro-r0a7.onrender.com/api/patients/add', patientForm.value, getAuthHeaders());
    if (res.data.autoAccount) {
        alert(`تم إضافة المريض بنجاح!\n\nتم إنشاء حساب تلقائي للمريض:\nاسم المستخدم: ${res.data.autoAccount.username}\nكلمة المرور: ${res.data.autoAccount.password}\n\nالرجاء تزويد المريض بهذه البيانات.`);
    } else {
        alert('تم إضافة المريض بنجاح!');
    }
    showPatientModal.value = false;
    patientForm.value = { firstName: '', secondName: '', thirdName: '', lastName: '', nationalId: '', phoneNo: '', email: '', dateOfBirth: '', gender: '', address: '' };
    await fetchPatients();
  } catch (err) {
    console.error('Error adding patient:', err);
    alert(err.response?.data?.message || 'حدث خطأ أثناء إضافة المريض');
  }
};

const submitNewAppointment = async () => {
  try {
    const startsAtDateTime = `${appointmentForm.value.appointmentDate}T${appointmentForm.value.startTime}:00Z`;
    const [hours, minutes] = appointmentForm.value.startTime.split(':');
    const endHour = String(parseInt(hours) + 1).padStart(2, '0');
    const endsAtDateTime = `${appointmentForm.value.appointmentDate}T${endHour}:${minutes}:00Z`;

    const payload = {
      patientId: appointmentForm.value.patientId,
      doctorUserId: appointmentForm.value.doctorUserId,
      appointmentDate: appointmentForm.value.appointmentDate,
      startsAt: startsAtDateTime,
      endsAt: endsAtDateTime,
      reason: appointmentForm.value.reason,
      appointmentStatus: 'Scheduled'
    };

    await axios.post('https://clinic-pro-r0a7.onrender.com/api/appointments/add', payload, getAuthHeaders());
    alert('تم حجز الموعد بنجاح!');
    showAppointmentModal.value = false;
    appointmentForm.value = { patientId: '', doctorUserId: '', appointmentDate: '', startTime: '', reason: '' };
    searchPhone.value = '';
    selectedPatientName.value = '';
    availableSlotsData.value = [];
    await fetchAppointments();
  } catch (err) {
    console.error('Error adding appointment:', err);
    alert(err.response?.data?.error || 'حدث خطأ أثناء حجز الموعد');
  }
};

const handleCheckIn = async (appointmentId) => {
  if (!confirm('هل أنت متأكد من تسجيل وصول هذا المريض؟')) return;
  
  try {
    await axios.post(
      'https://clinic-pro-r0a7.onrender.com/api/visits/check-in', 
      { appointmentId }, 
      getAuthHeaders()
    );
    alert('تم تسجيل وصول المريض بنجاح!');
    await fetchAppointments();
  } catch (err) {
    console.error('Check-in Error:', err);
    alert(err.response?.data?.message || 'حدث خطأ أثناء تسجيل الوصول');
  }
};

const cancelAppointment = async (appointmentId) => {
    if (!confirm('هل أنت متأكد من إلغاء هذا الموعد نهائياً؟')) return;
    try {
        await axios.put(`https://clinic-pro-r0a7.onrender.com/api/appointments/${appointmentId}/cancel`, {}, getAuthHeaders());
        alert('تم إلغاء الموعد بنجاح.');
        await fetchAppointments();
    } catch (err) {
        console.error('Error cancelling appointment:', err);
        alert(err.response?.data?.error || 'حدث خطأ أثناء إلغاء الموعد.');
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
        
        const doctorSlots = res.data.availableSlots.find(d => d.doctorId === appointmentToReschedule.value.doctoruserid);
        availableRescheduleSlots.value = doctorSlots ? doctorSlots.freeSlots : [];
        
    } catch (err) {
        console.error('Error fetching reschedule slots:', err);
        alert('حدث خطأ أثناء جلب الأوقات المتاحة.');
    } finally {
        isFetchingRescheduleSlots.value = false;
    }
};

const submitReschedule = async () => {
    if (!rescheduleForm.value.newDate || !rescheduleForm.value.newTime) {
        alert('الرجاء اختيار تاريخ ووقت جديدين.');
        return;
    }
    try {
        await axios.put(`https://clinic-pro-r0a7.onrender.com/api/appointments/${appointmentToReschedule.value.appointmentid}/reschedule`, {
            newDate: rescheduleForm.value.newDate,
            newTime: rescheduleForm.value.newTime
        }, getAuthHeaders());
        
        alert('تمت إعادة جدولة الموعد بنجاح.');
        showRescheduleModal.value = false;
        await fetchAppointments();
    } catch (err) {
        console.error('Error rescheduling appointment:', err);
        alert(err.response?.data?.error || 'حدث خطأ أثناء إعادة جدولة الموعد.');
    }
};

const formatDate = (dateStr) => {
  if (!dateStr) return '-';
  return new Date(dateStr).toLocaleDateString('ar-JO');
};

const formatTime = (timeStr) => {
  if (!timeStr) return '-';
  return new Date(timeStr).toLocaleTimeString('ar-JO', {
    hour: '2-digit',
    minute: '2-digit'
  });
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
  -webkit-backdrop-filter: blur(20px);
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
  box-shadow: 0 4px 15px rgba(0, 0, 0, 0.2);
  flex-shrink: 0;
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
  transition: all 0.3s ease;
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
  box-shadow: 0 4px 15px rgba(79, 172, 254, 0.35);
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
  transition: all 0.3s ease;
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
  -webkit-backdrop-filter: blur(20px);
  border: 1px solid rgba(255, 255, 255, 0.18);
  border-radius: 20px;
  padding: 28px;
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.3);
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

.header-actions {
  display: flex;
  gap: 10px;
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

.secondary-action {
  background: rgba(255, 255, 255, 0.12);
  border: 1px solid rgba(255, 255, 255, 0.2);
}

.stats-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 20px;
  margin-bottom: 30px;
}

.stat-card {
  background: rgba(255, 255, 255, 0.04);
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 16px;
  padding: 20px;
  text-align: center;
  transition: transform 0.3s ease;
}

.stat-card:hover {
  transform: translateY(-5px);
  background: rgba(255, 255, 255, 0.08);
}

.stat-card h3 {
  margin: 0 0 10px 0;
  font-size: 15px;
  color: rgba(255, 255, 255, 0.8);
  font-weight: 500;
}

.stat-value {
  font-size: 32px;
  font-weight: 700;
  color: #00f2fe;
}

.section-title {
  font-size: 18px;
  margin-bottom: 15px;
  color: rgba(255, 255, 255, 0.9);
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
  white-space: nowrap;
  border-bottom: 1px solid rgba(255, 255, 255, 0.1);
}

.glass-table th {
  color: #00f2fe;
  font-weight: 600;
  font-size: 14px;
  background: rgba(255, 255, 255, 0.04);
}

.status-pill {
  display: inline-block;
  white-space: nowrap;
  padding: 5px 12px;
  border-radius: 12px;
  font-size: 12px;
  font-weight: 600;
  background: rgba/(255, 255, 255, 0.1);
  color: #fff;
  border: 1px solid rgba(255, 255, 255, 0.2);
}

.status-pill.scheduled {
  background: rgba(0, 242, 254, 0.15);
  color: #00f2fe;
  border-color: rgba(0, 242, 254, 0.3);
}

.status-pill.completed {
  background: rgba(105, 240, 174, 0.15);
  color: #69f0ae;
  border-color: rgba(105, 240, 174, 0.3);
}

.status-pill.in-progress {
  background: rgba(255, 213, 79, 0.15);
  color: #ffd54f;
  border-color: rgba(255, 213, 79, 0.3);
}

.status-pill.active {
  background: rgba(105, 240, 174, 0.15);
  color: #69f0ae;
  border-color: rgba(105, 240, 174, 0.3);
}

.checkin-btn {
  padding: 6px 14px;
  background: rgba(0, 242, 254, 0.15);
  color: #00f2fe;
  border: 1px solid rgba(0, 242, 254, 0.4);
  border-radius: 8px;
  font-family: inherit;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.3s;
}

.checkin-btn:hover {
  background: #00f2fe;
  color: #000;
}

.done-text {
  font-size: 12px;
  color: rgba(255, 255, 255, 0.5);
}

.empty-state {
  text-align: center;
  color: rgba(255, 255, 255, 0.65);
  font-size: 16px;
  padding: 40px 0;
}

/* تنسيق المودالات */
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
  width: 600px;
  max-width: 100%;
  max-height: 90vh;
  overflow-y: auto;
  box-shadow: 0 10px 40px rgba(0, 0, 0, 0.5);
  color: #fff;
}

.glass-modal h2 {
  margin-top: 0;
  margin-bottom: 20px;
  color: #00f2fe;
  font-size: 22px;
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
  font-weight: 500;
}

.form-group input,
.form-group select,
.form-group textarea {
  width: 100%;
  padding: 12px 16px;
  background: rgba(255, 255, 255, 0.08);
  border: 1px solid rgba(255, 255, 255, 0.2);
  border-radius: 10px;
  color: #fff;
  font-family: inherit;
  font-size: 14px;
  box-sizing: border-box;
}

.form-group input:focus,
.form-group select:focus,
.form-group textarea:focus {
  outline: none;
  border-color: #00f2fe;
  box-shadow: 0 0 10px rgba(0, 242, 254, 0.2);
}

.form-group select option {
  background: #0d2240;
  color: #fff;
}

.success-match {
  color: #69f0ae;
  font-size: 12px;
  margin-top: 4px;
  display: block;
}

.error-match {
  color: #ff6b6b;
  font-size: 12px;
  margin-top: 4px;
  display: block;
}

.modal-actions {
  display: flex;
  justify-content: flex-end;
  gap: 12px;
  margin-top: 15px;
  border-top: 1px solid rgba(255, 255, 255, 0.1);
  padding-top: 20px;
}

.cancel-btn {
  padding: 10px 20px;
  background: rgba(255, 255, 255, 0.08);
  color: #fff;
  border: 1px solid rgba(255, 255, 255, 0.2);
  border-radius: 10px;
  font-family: inherit;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.3s;
}

.cancel-btn:hover {
  background: rgba(255, 255, 255, 0.15);
}

.mt-5 {
  margin-top: 40px;
}

.warning-title {
  color: #ff9800;
  margin-bottom: 5px;
}

.subtitle {
  font-size: 13px;
  color: rgba(255, 255, 255, 0.6);
  margin-bottom: 20px;
}

.warning-table th {
    background: rgba(255, 152, 0, 0.1);
    color: #ffb74d;
}

.action-buttons-cell {
    display: flex;
    gap: 8px;
    justify-content: flex-end;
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
  transition: all 0.3s;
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
  transition: all 0.3s;
}

.cancel-app-btn:hover {
    background: #ff6b6b;
    color: #000;
}

.search-container {
  display: flex;
  justify-content: flex-end;
}

.smart-search-input {
  width: 350px;
  padding: 12px 18px;
  background: rgba(255, 255, 255, 0.08);
  border: 1px solid rgba(255, 255, 255, 0.2);
  border-radius: 12px;
  color: #fff;
  font-family: inherit;
  font-size: 14px;
  transition: all 0.3s ease;
}

.smart-search-input::placeholder {
  color: rgba(255, 255, 255, 0.5);
}

.smart-search-input:focus {
  outline: none;
  background: rgba(255, 255, 255, 0.15);
  border-color: #00f2fe;
  box-shadow: 0 0 12px rgba(0, 242, 254, 0.2);
}

.pending-header-wrapper {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  margin-bottom: 15px;
}

.warning-search {
  width: 250px;
  border-color: rgba(255, 152, 0, 0.4);
  padding: 10px 14px;
  background: rgba(255, 255, 255, 0.05);
  border-radius: 8px;
  color: #fff;
  font-family: inherit;
  font-size: 13px;
  transition: all 0.3s ease;
}

.warning-search:focus {
  outline: none;
  background: rgba(255, 255, 255, 0.1);
  border-color: #ff9800;
  box-shadow: 0 0 10px rgba(255, 152, 0, 0.2);
}

.warning-search::placeholder {
  color: rgba(255, 255, 255, 0.4);
}

.action-buttons-wrapper {
  display: flex;
  gap: 8px;
  justify-content: flex-start;
  flex-wrap: wrap;
}

.status-pill.checked-in {
  background: rgba(255, 152, 0, 0.15);
  color: #ff9800;
  border-color: rgba(255, 152, 0, 0.3);
}

.status-pill.cancelled {
  background: rgba(255, 107, 107, 0.15);
  color: #ff6b6b;
  border-color: rgba(255, 107, 107, 0.35);
}

.pay-btn {
  padding: 6px 14px;
  background: rgba(105, 240, 174, 0.15);
  white-space: nowrap;
  color: #69f0ae;
  border: 1px solid rgba(105, 240, 174, 0.4);
  border-radius: 8px;
  font-family: inherit;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.3s;
}

.pay-btn:hover {
  background: #69f0ae;
  color: #000;
}

.status-pill.paid {
  background: rgba(105, 240, 174, 0.15);
  color: #69f0ae;
  border-color: rgba(105, 240, 174, 0.35);
}

.status-pill.unpaid {
  background: rgba(255, 107, 107, 0.15);
  color: #ff6b6b;
  border-color: rgba(255, 107, 107, 0.35);
}

.status-pill.partially-paid {
  background: rgba(255, 213, 79, 0.15);
  color: #ffd54f;
  border-color: rgba(255, 213, 79, 0.35);
}
</style>