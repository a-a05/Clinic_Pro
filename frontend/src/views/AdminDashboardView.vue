<template>
  <div class="portal-layout" dir="rtl">
    <div class="ambient-glow glow-1"></div>
    <div class="ambient-glow glow-2"></div>

    <!-- القائمة الجانبية -->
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
          <span>لوحة الإدارة العليا</span>
        </div>
      </div>

      <nav class="nav-menu">
        <button class="nav-item" :class="{ active: activeTab === 'overview' }" @click="activeTab = 'overview'">
          <span class="nav-icon">📊</span>
          <span>نظرة عامة</span>
        </button>

        <button class="nav-item" :class="{ active: activeTab === 'staff' }" @click="activeTab = 'staff'">
          <span class="nav-icon">👨‍⚕️</span>
          <span>إدارة الكادر</span>
        </button>

        <button class="nav-item" :class="{ active: activeTab === 'appointments' }" @click="activeTab = 'appointments'">
          <span class="nav-icon">📅</span>
          <span>جميع المواعيد</span>
        </button>

        <button class="nav-item" :class="{ active: activeTab === 'financials' }" @click="activeTab = 'financials'">
          <span class="nav-icon">💰</span>
          <span>التقارير المالية</span>
        </button>
      </nav>

      <div class="sidebar-footer">
        <div class="user-greeting">
          <div class="avatar-badge">🛡️</div>
          <div class="user-info">
            <span class="welcome-label">{{ getGreeting }}،</span>
            <strong class="username-text">{{ displayUsername }}</strong>
          </div>
        </div>
        <button class="logout-btn" @click="handleLogout">تسجيل خروج</button>
      </div>
    </aside>

    <!-- مساحة العمل الرئيسية -->
    <main class="main-workspace">
      <!-- 1. نظرة عامة -->
      <section v-if="activeTab === 'overview'" class="glass-panel scrollable-panel">
        <header class="panel-header">
          <div>
            <h1>لوحة تحكم المدير</h1>
            <p class="header-subtitle">ملخص الأداء التشغيلي والمالي للعيادة</p>
          </div>
          <div class="header-actions">
            <button class="action-btn" @click="showStaffModal = true">+ إضافة موظف / طبيب</button>
            <button class="action-btn secondary-action" @click="fetchDashboardData">تحديث البيانات</button>
          </div>
        </header>

        <div v-if="isLoading" class="empty-state">جاري تحميل بيانات العيادة...</div>
        <template v-else>
          <div class="stats-grid">
            <div class="stat-card">
              <h3>الإيرادات المحصّلة</h3>
              <div class="stat-value success-val">${{ stats.totalCollected.toFixed(2) }}</div>
            </div>
            <div class="stat-card">
              <h3>ذمم غير محصّلة</h3>
              <div class="stat-value warning-val">${{ stats.totalOutstanding.toFixed(2) }}</div>
            </div>
            <div class="stat-card">
              <h3>فواتير معلّقة</h3>
              <div class="stat-value danger-val">{{ stats.unpaidInvoices }}</div>
            </div>
            <div class="stat-card">
              <h3>إجمالي المرضى</h3>
              <div class="stat-value">{{ stats.totalPatients }}</div>
            </div>
            <div class="stat-card">
              <h3>الكادر الوظيفي</h3>
              <div class="stat-value">{{ stats.totalStaff }}</div>
            </div>
            <div class="stat-card">
              <h3>مواعيد اليوم / الكل</h3>
              <div class="stat-value">{{ stats.todaysAppointments }} <span class="stat-sub">/ {{ stats.totalAppointments }}</span></div>
            </div>
          </div>

          <h3 class="section-title">أحدث الفواتير الصادرة</h3>
          <div v-if="invoices.length === 0" class="empty-state">لا توجد فواتير بعد.</div>
          <div v-else class="table-wrapper">
            <table class="glass-table">
              <thead>
                <tr>
                  <th>رقم الفاتورة</th>
                  <th>المريض</th>
                  <th>تاريخ الإصدار</th>
                  <th>الإجمالي</th>
                  <th>المدفوع</th>
                  <th>الحالة</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="inv in invoices.slice(0, 5)" :key="inv.invoiceid">
                  <td>{{ inv.invoicenumber }}</td>
                  <td>{{ inv.patientname }}</td>
                  <td>{{ formatDate(inv.issuedat) }}</td>
                  <td>${{ inv.totalamount }}</td>
                  <td>${{ inv.amountpaid }}</td>
                  <td>
                    <span class="status-pill" :class="inv.invoicestatus?.toLowerCase().replace(' ', '-')">
                      {{ inv.invoicestatus }}
                    </span>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </template>
      </section>

      <!-- 2. إدارة الكادر -->
      <section v-else-if="activeTab === 'staff'" class="glass-panel scrollable-panel">
        <header class="panel-header">
          <div>
            <h1>إدارة الكادر الوظيفي</h1>
            <p class="header-subtitle">عرض وإضافة الأطباء وموظفي الاستقبال والمدراء</p>
          </div>
          <div class="header-actions">
            <input
              type="text"
              v-model="staffSearch"
              placeholder="ابحث بالاسم أو اسم المستخدم أو الدور..."
              class="smart-search-input"
            />
            <button class="action-btn" @click="showStaffModal = true">+ إضافة موظف</button>
          </div>
        </header>

        <div v-if="filteredStaff.length === 0" class="empty-state">لا يوجد موظفون مطابقون للبحث.</div>
        <div v-else class="table-wrapper">
          <table class="glass-table">
            <thead>
              <tr>
                <th>#</th>
                <th>الاسم الكامل</th>
                <th>اسم المستخدم</th>
                <th>الدور الوظيفي</th>
                <th>رقم الهاتف</th>
                <th>البريد الإلكتروني</th>
                <th>إجراءات</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="member in filteredStaff" :key="member.userid">
                <td>#{{ member.userid }}</td>
                <td>{{ member.firstname }} {{ member.lastname }}</td>
                <td>{{ member.username }}</td>
                <td>
                  <span class="status-pill" :class="member.rolename?.toLowerCase()">
                    {{ member.rolename }}
                  </span>
                </td>
                <td dir="ltr" style="text-align: right;">{{ member.phoneno || '-' }}</td>
                <td>{{ member.email || '-' }}</td>
                <td>
                  <button
                    v-if="Number(member.userid) !== Number(currentUser?.userId)"
                    class="delete-btn"
                    @click="handleDeleteStaff(member)"
                  >
                    حذف
                  </button>
                  <span v-else class="done-text">الحساب الحالي</span>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <!-- 3. جميع المواعيد -->
      <section v-else-if="activeTab === 'appointments'" class="glass-panel scrollable-panel">
        <header class="panel-header">
          <div>
            <h1>سجل جميع المواعيد</h1>
            <p class="header-subtitle">متابعة كاملة لمواعيد جميع الأطباء والمرضى</p>
          </div>
          <div class="header-actions">
            <select v-model="appointmentStatusFilter" class="filter-select">
              <option value="ALL">جميع الحالات</option>
              <option value="Scheduled">Scheduled</option>
              <option value="Checked-In">Checked-In</option>
              <option value="In Progress">In Progress</option>
              <option value="Completed">Completed</option>
              <option value="Cancelled">Cancelled</option>
            </select>
            <input
              type="text"
              v-model="appointmentSearch"
              placeholder="ابحث بالمريض أو الطبيب أو رقم الموعد..."
              class="smart-search-input"
            />
          </div>
        </header>

        <div v-if="filteredAppointments.length === 0" class="empty-state">لا توجد مواعيد مطابقة.</div>
        <div v-else class="table-wrapper">
          <table class="glass-table">
            <thead>
              <tr>
                <th>رقم الموعد</th>
                <th>التاريخ</th>
                <th>الوقت</th>
                <th>المريض</th>
                <th>الطبيب</th>
                <th>السبب</th>
                <th>الحالة</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="app in filteredAppointments" :key="app.appointmentid">
                <td>#{{ app.appointmentid }}</td>
                <td>{{ formatDate(app.appointmentdate) }}</td>
                <td>{{ formatTime(app.startsat) }}</td>
                <td>{{ app.patientname }}</td>
                <td>{{ app.doctorname || '-' }}</td>
                <td class="reason-cell">{{ app.reason || '-' }}</td>
                <td>
                  <span class="status-pill" :class="app.appointmentstatus?.toLowerCase().replace(' ', '-')">
                    {{ app.appointmentstatus }}
                  </span>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <!-- 4. التقارير المالية -->
      <section v-else-if="activeTab === 'financials'" class="glass-panel scrollable-panel">
        <header class="panel-header">
          <div>
            <h1>التقارير المالية والفواتير</h1>
            <p class="header-subtitle">متابعة الإيرادات والذمم المالية لجميع المرضى</p>
          </div>
          <div class="header-actions">
            <select v-model="invoiceStatusFilter" class="filter-select">
              <option value="ALL">جميع الحالات</option>
              <option value="Paid">Paid</option>
              <option value="Partially Paid">Partially Paid</option>
              <option value="Unpaid">Unpaid</option>
            </select>
            <input
              type="text"
              v-model="invoiceSearch"
              placeholder="ابحث برقم الفاتورة أو اسم المريض..."
              class="smart-search-input"
            />
          </div>
        </header>

        <div class="mini-finance-bar">
          <div>إجمالي الفوترة: <strong>${{ stats.totalBilled.toFixed(2) }}</strong></div>
          <div>المحصّل: <strong class="success-val">${{ stats.totalCollected.toFixed(2) }}</strong></div>
          <div>المتبقي: <strong class="warning-val">${{ stats.totalOutstanding.toFixed(2) }}</strong></div>
        </div>

        <div v-if="filteredInvoices.length === 0" class="empty-state">لا توجد فواتير مطابقة.</div>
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
              </tr>
            </tbody>
          </table>
        </div>
      </section>
    </main>

    <!-- مودال إضافة موظف / طبيب جديد -->
    <div v-if="showStaffModal" class="modal-overlay">
      <div class="glass-modal">
        <h2>إضافة موظف أو طبيب جديد</h2>
        <form @submit.prevent="submitNewStaff" class="modal-form">
          <div class="form-row">
            <div class="form-group">
              <label>الاسم الأول *</label>
              <input type="text" v-model="staffForm.firstName" required />
            </div>
            <div class="form-group">
              <label>اسم العائلة *</label>
              <input type="text" v-model="staffForm.lastName" required />
            </div>
          </div>

          <div class="form-row">
            <div class="form-group">
              <label>رقم الهاتف *</label>
              <input type="text" v-model="staffForm.phoneNo" placeholder="079xxxxxxxx" required />
            </div>
            <div class="form-group">
              <label>البريد الإلكتروني *</label>
              <input type="email" v-model="staffForm.email" placeholder="staff@clinic.com" required />
            </div>
          </div>

          <div class="form-row">
            <div class="form-group">
              <label>اسم المستخدم *</label>
              <input type="text" v-model="staffForm.username" placeholder="dr_sami" required />
            </div>
            <div class="form-group">
              <label>كلمة المرور *</label>
              <input type="password" v-model="staffForm.password" required />
            </div>
          </div>

          <div class="form-group">
            <label>الدور الوظيفي (الصلاحية) *</label>
            <select v-model="staffForm.roleId" required>
              <option value="" disabled>اختر الدور الوظيفي</option>
              <option v-for="role in roles" :key="role.roleid" :value="role.roleid">
                {{ role.rolename }}
              </option>
            </select>
          </div>

          <div class="modal-actions">
            <button type="button" class="cancel-btn" @click="showStaffModal = false">إلغاء</button>
            <button type="submit" class="action-btn" :disabled="isSubmittingStaff">
              {{ isSubmittingStaff ? 'جاري الحفظ...' : 'إنشاء الحساب' }}
            </button>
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
const isSubmittingStaff = ref(false);
const currentUser = ref(null);
const token = ref('');

const stats = ref({
  totalPatients: 0,
  totalStaff: 0,
  totalAppointments: 0,
  todaysAppointments: 0,
  totalBilled: 0,
  totalCollected: 0,
  totalOutstanding: 0,
  unpaidInvoices: 0
});

const staff = ref([]);
const roles = ref([]);
const appointments = ref([]);
const invoices = ref([]);

const staffSearch = ref('');
const appointmentSearch = ref('');
const appointmentStatusFilter = ref('ALL');
const invoiceSearch = ref('');
const invoiceStatusFilter = ref('ALL');

const showStaffModal = ref(false);
const staffForm = ref({
  firstName: '',
  lastName: '',
  phoneNo: '',
  email: '',
  username: '',
  password: '',
  roleId: ''
});

const displayUsername = computed(() => currentUser.value?.username || 'المدير');

const getGreeting = computed(() => {
  const hour = new Date().getHours();
  return hour >= 4 && hour < 12 ? 'صباح الخير' : 'مساء الخير';
});

const filteredStaff = computed(() => {
  if (!staffSearch.value) return staff.value;
  const q = staffSearch.value.toLowerCase().trim();
  return staff.value.filter(s =>
    `${s.firstname} ${s.lastname}`.toLowerCase().includes(q) ||
    s.username?.toLowerCase().includes(q) ||
    s.rolename?.toLowerCase().includes(q)
  );
});

const filteredAppointments = computed(() => {
  return appointments.value.filter(app => {
    const statusOk = appointmentStatusFilter.value === 'ALL' || app.appointmentstatus === appointmentStatusFilter.value;
    if (!statusOk) return false;
    if (!appointmentSearch.value) return true;
    const q = appointmentSearch.value.toLowerCase().trim();
    return (
      String(app.appointmentid).includes(q) ||
      app.patientname?.toLowerCase().includes(q) ||
      app.doctorname?.toLowerCase().includes(q)
    );
  });
});

const filteredInvoices = computed(() => {
  return invoices.value.filter(inv => {
    const statusOk = invoiceStatusFilter.value === 'ALL' || inv.invoicestatus === invoiceStatusFilter.value;
    if (!statusOk) return false;
    if (!invoiceSearch.value) return true;
    const q = invoiceSearch.value.toLowerCase().trim();
    return (
      inv.invoicenumber?.toLowerCase().includes(q) ||
      inv.patientname?.toLowerCase().includes(q)
    );
  });
});

const getAuthHeaders = () => ({
  headers: { Authorization: `Bearer ${token.value}` }
});

const fetchDashboardData = async () => {
  if (!token.value) return;
  isLoading.value = true;
  try {
    const res = await axios.get('https://clinic-pro-r0a7.onrender.com/api/admin/dashboard', getAuthHeaders());
    stats.value = res.data.stats || stats.value;
    staff.value = res.data.staff || [];
    roles.value = res.data.roles || [];
    appointments.value = res.data.appointments || [];
    invoices.value = res.data.invoices || [];
  } catch (err) {
    console.error('Error loading admin dashboard:', err);
    alert(err.response?.data?.error || 'حدث خطأ أثناء تحميل بيانات لوحة الإدارة.');
  } finally {
    isLoading.value = false;
  }
};

const submitNewStaff = async () => {
  isSubmittingStaff.value = true;
  try {
    await axios.post('https://clinic-pro-r0a7.onrender.com/api/admin/staff', staffForm.value, getAuthHeaders());
    alert('تم إنشاء حساب الموظف بنجاح!');
    showStaffModal.value = false;
    staffForm.value = { firstName: '', lastName: '', phoneNo: '', email: '', username: '', password: '', roleId: '' };
    await fetchDashboardData();
  } catch (err) {
    console.error('Error creating staff:', err);
    alert(err.response?.data?.error || 'حدث خطأ أثناء إنشاء الحساب.');
  } finally {
    isSubmittingStaff.value = false;
  }
};

const handleDeleteStaff = async (member) => {
  if (!confirm(`هل أنت متأكد من حذف حساب "${member.firstname} ${member.lastname}" (${member.username})؟`)) return;
  try {
    await axios.delete(`https://clinic-pro-r0a7.onrender.com/api/admin/staff/${member.userid}`, getAuthHeaders());
    alert('تم حذف الموظف بنجاح.');
    await fetchDashboardData();
  } catch (err) {
    console.error('Error deleting staff:', err);
    alert(err.response?.data?.error || 'لا يمكن حذف هذا الموظف.');
  }
};

const getRemainingAmount = (inv) => {
  const total = parseFloat(inv.totalamount) || 0;
  const paid = parseFloat(inv.amountpaid) || 0;
  return Math.max(0, total - paid).toFixed(2);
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
  router.push('/staff-login');
};

onMounted(async () => {
  const savedUser = sessionStorage.getItem('user');
  const savedToken = sessionStorage.getItem('token');
  if (savedUser) {
    try { currentUser.value = JSON.parse(savedUser); } catch { currentUser.value = null; }
  }
  if (savedToken) token.value = savedToken;
  await fetchDashboardData();
});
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

.glow-1 { width: 420px; height: 420px; background: rgba(0, 242, 254, 0.12); top: -80px; right: -80px; }
.glow-2 { width: 380px; height: 380px; background: rgba(79, 172, 254, 0.1); bottom: -60px; left: -60px; }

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
  background: rgba(255, 255, 255, 0.95);
  border-radius: 50%;
  display: flex;
  justify-content: center;
  align-items: center;
  flex-shrink: 0;
}

.clinic-logo { width: 34px; height: 34px; object-fit: contain; }
.brand-text h2 { margin: 0; font-size: 20px; font-weight: 700; }
.brand-text span { font-size: 12px; color: rgba(255, 255, 255, 0.7); }

.nav-menu { display: flex; flex-direction: column; gap: 12px; margin-top: 28px; flex: 1; }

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

.nav-item:hover { background: rgba(255, 255, 255, 0.12); border-color: rgba(0, 242, 254, 0.4); transform: translateX(-3px); }
.nav-item.active {
  background: linear-gradient(135deg, #00f2fe 0%, #4facfe 100%);
  color: #fff;
  border-color: transparent;
  box-shadow: 0 4px 15px rgba(79, 172, 254, 0.35);
}

.sidebar-footer { padding-top: 20px; border-top: 1px solid rgba(255, 255, 255, 0.12); display: flex; flex-direction: column; gap: 14px; }
.user-greeting { display: flex; align-items: center; gap: 12px; background: rgba(255, 255, 255, 0.06); padding: 12px; border-radius: 12px; }
.avatar-badge { width: 38px; height: 38px; border-radius: 50%; background: rgba(0, 242, 254, 0.2); border: 1px solid rgba(0, 242, 254, 0.4); display: flex; align-items: center; justify-content: center; font-size: 18px; }
.user-info { display: flex; flex-direction: column; }
.welcome-label { font-size: 12px; color: rgba(255, 255, 255, 0.7); }
.username-text { font-size: 14px; color: #00f2fe; }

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
}
.logout-btn:hover { background: rgba(255, 107, 107, 0.28); color: #fff; }

.main-workspace { flex: 1; z-index: 2; display: flex; flex-direction: column; height: calc(100vh - 48px); min-width: 0; }

.glass-panel {
  flex: 1;
  background: rgba(255, 255, 255, 0.08);
  backdrop-filter: blur(20px);
  border: 1px solid rgba(255, 255, 255, 0.18);
  border-radius: 20px;
  padding: 28px;
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.3);
  display: flex;
  flex-direction: column;
}
.scrollable-panel { overflow-y: auto; }

.panel-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 14px;
  padding-bottom: 20px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.12);
  margin-bottom: 24px;
}
.panel-header h1 { margin: 0 0 4px 0; font-size: 24px; font-weight: 700; }
.header-subtitle { margin: 0; font-size: 13px; color: rgba(255, 255, 255, 0.75); }
.header-actions { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }

.action-btn {
  padding: 10px 18px;
  background: linear-gradient(135deg, #00f2fe 0%, #4facfe 100%);
  color: #fff;
  border: none;
  border-radius: 10px;
  font-family: inherit;
  font-weight: 600;
  cursor: pointer;
  white-space: nowrap;
}
.secondary-action { background: rgba(255, 255, 255, 0.12); border: 1px solid rgba(255, 255, 255, 0.2); }

.stats-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 18px;
  margin-bottom: 28px;
}
.stat-card {
  background: rgba(255, 255, 255, 0.04);
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 16px;
  padding: 20px;
  text-align: center;
}
.stat-card h3 { margin: 0 0 10px 0; font-size: 14px; color: rgba(255, 255, 255, 0.8); font-weight: 500; }
.stat-value { font-size: 28px; font-weight: 700; color: #00f2fe; }
.stat-sub { font-size: 16px; color: rgba(255, 255, 255, 0.55); }
.success-val { color: #69f0ae; }
.warning-val { color: #ffd54f; }
.danger-val { color: #ff6b6b; }

.section-title { font-size: 18px; margin: 0 0 14px 0; color: rgba(255, 255, 255, 0.9); }

.mini-finance-bar {
  display: flex;
  gap: 28px;
  flex-wrap: wrap;
  background: rgba(255, 255, 255, 0.05);
  border: 1px solid rgba(255, 255, 255, 0.12);
  border-radius: 12px;
  padding: 14px 20px;
  margin-bottom: 20px;
  font-size: 15px;
}

.smart-search-input, .filter-select {
  padding: 10px 14px;
  background: rgba(255, 255, 255, 0.08);
  border: 1px solid rgba(255, 255, 255, 0.2);
  border-radius: 10px;
  color: #fff;
  font-family: inherit;
  font-size: 13px;
}
.smart-search-input { width: 260px; }
.filter-select option { background: #0d2240; color: #fff; }

.table-wrapper { overflow-x: auto; }
.glass-table { width: 100%; border-collapse: collapse; text-align: right; }
.glass-table th, .glass-table td {
  padding: 12px 10px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.1);
  white-space: nowrap;
}
.glass-table th { color: #00f2fe; font-weight: 600; font-size: 14px; background: rgba(255, 255, 255, 0.04); }
.reason-cell { max-width: 220px; overflow: hidden; text-overflow: ellipsis; }

.status-pill {
  display: inline-block;
  white-space: nowrap;
  padding: 5px 12px;
  border-radius: 16px;
  font-size: 12px;
  font-weight: 600;
  background: rgba(255, 255, 255, 0.1);
  color: #fff;
  border: 1px solid rgba(255, 255, 255, 0.2);
}
.status-pill.scheduled, .status-pill.doctor { background: rgba(0, 242, 254, 0.15); color: #00f2fe; border-color: rgba(0, 242, 254, 0.35); }
.status-pill.completed, .status-pill.paid, .status-pill.receptionist { background: rgba(105, 240, 174, 0.15); color: #69f0ae; border-color: rgba(105, 240, 174, 0.35); }
.status-pill.in-progress, .status-pill.partially-paid, .status-pill.checked-in, .status-pill.administrator { background: rgba(255, 213, 79, 0.15); color: #ffd54f; border-color: rgba(255, 213, 79, 0.35); }
.status-pill.cancelled, .status-pill.unpaid { background: rgba(255, 107, 107, 0.15); color: #ff6b6b; border-color: rgba(255, 107, 107, 0.35); }

.delete-btn {
  padding: 6px 12px;
  background: rgba(255, 107, 107, 0.15);
  color: #ff6b6b;
  border: 1px solid rgba(255, 107, 107, 0.4);
  border-radius: 8px;
  font-family: inherit;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
}
.delete-btn:hover { background: #ff6b6b; color: #000; }
.done-text { font-size: 12px; color: rgba(255, 255, 255, 0.5); }
.empty-state { text-align: center; color: rgba(255, 255, 255, 0.65); font-size: 16px; padding: 40px 0; }

.modal-overlay {
  position: fixed; inset: 0;
  background: rgba(0, 0, 0, 0.75);
  backdrop-filter: blur(8px);
  display: flex; justify-content: center; align-items: center;
  z-index: 100; padding: 20px;
}
.glass-modal {
  background: #0d2240;
  border: 1px solid rgba(255, 255, 255, 0.2);
  border-radius: 20px;
  padding: 28px;
  width: 560px;
  max-width: 100%;
  color: #fff;
}
.glass-modal h2 { margin: 0 0 18px 0; color: #00f2fe; font-size: 20px; border-bottom: 1px solid rgba(255, 255, 255, 0.1); padding-bottom: 12px; }
.modal-form { display: flex; flex-direction: column; gap: 14px; }
.form-row { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; }
.form-group { display: flex; flex-direction: column; gap: 6px; }
.form-group label { font-size: 13px; color: rgba(255, 255, 255, 0.85); }
.form-group input, .form-group select {
  width: 100%; padding: 11px 14px;
  background: rgba(255, 255, 255, 0.08);
  border: 1px solid rgba(255, 255, 255, 0.2);
  border-radius: 10px; color: #fff; font-family: inherit; box-sizing: border-box;
}
.form-group select option { background: #0d2240; color: #fff; }
.modal-actions { display: flex; justify-content: flex-end; gap: 10px; margin-top: 10px; padding-top: 16px; border-top: 1px solid rgba(255, 255, 255, 0.1); }
.cancel-btn { padding: 10px 18px; background: rgba(255, 255, 255, 0.08); color: #fff; border: 1px solid rgba(255, 255, 255, 0.2); border-radius: 10px; font-family: inherit; cursor: pointer; }
</style>