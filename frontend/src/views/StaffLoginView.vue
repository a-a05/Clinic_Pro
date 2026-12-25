<template>
    <div class="login-layout">
        <div class="ambient-glow glow-1"></div>
        <div class="ambient-glow glow-2"></div>

        <div class="content-wrapper" dir="ltr">
            <div class="text-section">
                <h1>Smart Dental<br>Clinic</h1>
                <p>
                    Providing the best dental care with modern technology. <br>
                    Log in to access your clinic dashboard and manage operations.
                </p>
            </div>

            <div class="form-section">
                <div class="glass-card">
                    <div class="logo-circle">
                        <img src="https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcRtlEBfEMaX68SskK1DA440ThoZ86Tqd3OcDyMHm-yEuw&s=10" alt="clinic logo" class="clinic-logo">
                    </div>
                    <h2>Staff Portal</h2>
                    <p class="subtitle">Please enter your details to log in</p>

                    <form @submit.prevent="handleLogin" class="login-form">
                        <div class="form-group">
                            <label>Username</label>
                            <input type="text" v-model="loginForm.username" placeholder="Enter your username" required>
                        </div>

                        <div class="form-group">
                            <label>Password</label>
                            <input type="password" v-model="loginForm.password" placeholder="Enter your password" required>
                        </div>

                        <p v-if="errorMessage" class="error-msg">{{ errorMessage }}</p>
                        
                        <div class="auth-links">
                            <router-link to="/forgot-credentials">Forgot Username or Password?</router-link>
                        </div>

                        <button type="submit" class="submit-btn" :disabled="isLoading">
                            {{ isLoading? 'Signing in...' : 'Sign In' }}
                        </button>
                    </form>
                </div>
            </div>
        </div>
    </div>
</template>

<script setup>
    import { ref } from 'vue';
    import axios from 'axios';
    import { useRouter } from 'vue-router';

    const router = useRouter();
    const isLoading = ref(false);
    const errorMessage = ref('');
    const loginForm = ref({
        username: '',
        password: ''
    });

    const handleLogin = async () => {
        if(!loginForm.value.username || !loginForm.value.password) {
            errorMessage.value = 'Please fill in all fields!';
            return;
        }

        isLoading.value = true;
        errorMessage.value = '';

        try{
            const res = await axios.post('https://clinic-pro-r0a7.onrender.com/api/auth/login', loginForm.value);
            const userRole = res.data.user.role;
            if(userRole === 'Patient') {
                errorMessage.value = 'Access Denied. This portal is for the  clinic staff only.';
                isLoading.value = false;
                return;
            }

            sessionStorage.setItem('token', res.data.token);
            sessionStorage.setItem('user', JSON.stringify(res.data.user));

            if(userRole === 'Receptionist') {
                router.push('/receptionist-dashboard');
            }else if(userRole === 'Doctor') {
                router.push('/doctor-dashboard');
            }else if(userRole === 'Administrator') {
                router.push('/admin-dashboard');
            }else{
                errorMessage.value = 'This role is not recognized in the system.';
            }

        }catch(err) {
            console.error('Login error: ', err)
            if(err.response && err.response.data){
                errorMessage.value = err.response.data.error || err.response.data.message;
            }else{
                errorMessage.value = 'An error occurred while trying to logging you in. please try again!';
            }
        }finally{
            isLoading.value = false;
        }
    }
</script>

<style scoped>
@import url('https://fonts.googleapis.com/css2?family=Poppins:wght@300;400;500;600;700&display=swap');

.login-layout {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  font-family: 'Poppins', sans-serif;
  background: linear-gradient(135deg, #1c2b39 0%, #294056 100%);
  position: relative;
  overflow: hidden;
}

.ambient-glow {
  position: absolute;
  border-radius: 50%;
  filter: blur(120px);
  z-index: 0;
  pointer-events: none;
}

.glow-1 {
  width: 500px;
  height: 500px;
  background: rgba(0, 242, 254, 0.15);
  top: -100px;
  left: -100px;
}

.glow-2 {
  width: 400px;
  height: 400px;
  background: rgba(79, 172, 254, 0.1);
  bottom: -50px;
  right: -50px;
}

.content-wrapper {
  display: flex;
  width: 90%;
  max-width: 1200px;
  z-index: 1;
  align-items: center;
  justify-content: space-between;
  gap: 40px;
}

.text-section {
  flex: 1;
  color: #fff;
}

.text-section h1 {
  font-size: 48px;
  font-weight: 700;
  line-height: 1.2;
  margin-bottom: 20px;
  text-shadow: 0 4px 10px rgba(0,0,0,0.3);
}

.text-section p {
  font-size: 16px;
  color: rgba(255, 255, 255, 0.8);
  line-height: 1.6;
  max-width: 400px;
}

.form-section {
  flex: 1;
  display: flex;
  justify-content: flex-end;
}

.glass-card {
  width: 100%;
  max-width: 420px;
  background: rgba(255, 255, 255, 0.05);
  backdrop-filter: blur(25px);
  -webkit-backdrop-filter: blur(25px);
  border: 1px solid rgba(255, 255, 255, 0.15);
  border-radius: 24px;
  padding: 40px;
  box-shadow: 0 15px 35px rgba(0, 0, 0, 0.2);
  text-align: center;
  color: #fff;
}

/* التعديل السحري للسن العملاق 😂 */
.logo-circle {
  width: 70px; /* كبرناها شوي لتناسب الصورة */
  height: 70px;
  background-color: rgba(255, 255, 255, 0.95);
  border-radius: 50%;
  display: flex;
  justify-content: center;
  align-items: center;
  margin: 0 auto 20px;
  box-shadow: 0 4px 15px rgba(0, 0, 0, 0.2);
  overflow: hidden; /* عشان لو الصورة زادت تقصها */
}

.clinic-logo {
  width: 45px;
  height: 45px;
  object-fit: contain;
}

.glass-card h2 {
  margin: 0 0 8px;
  font-size: 24px;
  font-weight: 600;
}

.subtitle {
  font-size: 13px;
  color: rgba(255, 255, 255, 0.6);
  margin-bottom: 25px;
}

.login-form {
  display: flex;
  flex-direction: column;
  gap: 16px;
  text-align: left;
}

.form-group {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.form-group label {
  font-size: 13px;
  color: rgba(255, 255, 255, 0.8);
  font-weight: 500;
}

.form-group input {
  width: 100%;
  padding: 14px 16px;
  background: rgba(255, 255, 255, 0.06);
  border: 1px solid rgba(255, 255, 255, 0.15);
  border-radius: 12px;
  color: #fff;
  font-family: inherit;
  font-size: 14px;
  box-sizing: border-box;
  transition: all 0.3s ease;
}

.form-group input:focus {
  outline: none;
  border-color: #00f2fe;
  background: rgba(255, 255, 255, 0.1);
  box-shadow: 0 0 15px rgba(0, 242, 254, 0.2);
}

.form-group input::placeholder {
  color: rgba(255, 255, 255, 0.4);
}

.form-group input:disabled {
  background-color: rgba(0, 0, 0, 0.2);
  cursor: not-allowed;
}

.error-msg {
  color: #ff6b6b;
  text-align: left;
  font-size: 13px;
  margin: 5px 0 0 0;
  font-weight: 500;
  background-color: rgba(255, 107, 107, 0.15);
  border: 1px solid rgba(255, 107, 107, 0.3);
  padding: 10px 12px;
  border-radius: 8px;
}

.auth-links {
  margin-top: 15px;
  text-align: center;
  font-size: 14px;
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.auth-links p {
  margin: 0;
  color: rgba(255, 255, 255, 0.8);
}

.auth-links a {
  color: #00f2fe;
  text-decoration: none;
  font-weight: 500;
  transition: all 0.3s ease;
}

.auth-links a:hover {
  color: #ffffff;
  text-shadow: 0 0 8px rgba(255, 255, 255, 0.5);
}

.submit-btn {
  width: 100%;
  padding: 14px;
  margin-top: 5px;
  background: linear-gradient(135deg, #00f2fe 0%, #4facfe 100%);
  color: #ffffff;
  border: none;
  border-radius: 12px;
  font-family: inherit;
  font-size: 15px;
  font-weight: 600;
  cursor: pointer;
  transition: transform 0.3s, box-shadow 0.3s;
}

.submit-btn:hover:not(:disabled) {
  transform: translateY(-2px);
  box-shadow: 0 8px 20px rgba(0, 242, 254, 0.4);
}

.submit-btn:disabled {
  opacity: 0.7;
  cursor: not-allowed;
  transform: none;
  box-shadow: none;
}

@media (max-width: 900px) {
  .content-wrapper {
    flex-direction: column;
    justify-content: center;
  }
  .text-section {
    text-align: center;
    margin-bottom: 20px;
  }
  .form-section {
    justify-content: center;
  }
}
</style>