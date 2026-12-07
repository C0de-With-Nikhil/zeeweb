/* =========================================================
   ZEEBREV PORTAL — COMPLETE CLIENT LOGIC (PRESERVED)
   ========================================================= */

var MASTER_DATA = {};
var STATES = [];
var CITIES = [];
var AREAS = [];
var applyPosts = [];
var currentLang = localStorage.getItem('zs_lang') || 'en';
var IS_ADMIN_URL = 'false';
var logoClickCount = 0;
var logoClickTimer = null;
var currentYear = new Date().getFullYear();
var currentMonth = new Date().getMonth() + 1;
var navHistory = [];
var captchaCache = {};

var FALLBACK_MASTER_DATA = {
  'Gender': ['Male', 'Female', 'Other'],
  'Education': ['10th Pass', '12th Pass', 'Diploma', 'Graduate', 'Post Graduate', 'PhD', 'Other'],
  'Field of Study': ['Arts', 'Science', 'Commerce', 'Engineering', 'IT / Computer', 'Medical', 'Law', 'Management', 'Other'],
  'Experience': ['Fresher', '0-1 year', '1-3 years', '3-5 years', '5-10 years', '10+ years'],
  'Notice Period': ['Immediate', '15 days', '30 days', '45 days', '60 days', '90 days'],
  'Preferred Shift': ['Day', 'Night', 'Rotational', 'Any'],
  'Willing to Relocate': ['Yes', 'No', 'Maybe'],
  'Marital Status': ['Single', 'Married', 'Divorced', 'Widow/Widower'],
  'Languages': ['Hindi', 'English', 'Gujarati', 'Marathi', 'Tamil', 'Telugu', 'Kannada', 'Bengali', 'Punjabi', 'Other'],
  'Company Type': ['Private Ltd', 'Public Ltd', 'LLP', 'Partnership', 'Proprietorship', 'Startup', 'MNC', 'Other'],
  'Industry': ['IT / Software', 'Manufacturing', 'Retail', 'Healthcare', 'Education', 'Finance / Banking', 'Real Estate', 'Hospitality', 'Logistics', 'Other'],
  'Company Size': ['1-10', '11-50', '51-200', '201-500', '500+'],
  'Job Type': ['Full Time', 'Part Time', 'Contract', 'Internship', 'Work From Home'],
  'Passport Status': ['Have Passport', 'Applied', 'Not Yet', 'Expired'],
  'Course Category': ['Marketing', 'Development', 'Design', 'Data', 'Business', 'Other'],
  'Territory Type': ['State', 'City', 'Area', 'Pincode'],
  'Marketing Category': ['Branding', 'Stationery', 'Print', 'Digital', 'Video']
};

function esc(v) {
  return String(v == null ? '' : v).replace(/[&<>"']/g, function(c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
  });
}

function safeUrl(u) {
  if (!u) return '';
  u = String(u).trim();
  if (/^https?:\/\//i.test(u)) return esc(u);
  if (/^tel:/i.test(u)) return esc(u);
  if (/^mailto:/i.test(u)) return esc(u);
  return '';
}

function disableBtn(btnId, loadingText) {
  var btn = document.getElementById(btnId);
  if (!btn) return null;
  var original = btn.innerHTML;
  btn.disabled = true;
  btn.dataset.original = original;
  if (loadingText) btn.innerHTML = loadingText;
  return btn;
}

function enableBtn(btnId) {
  var btn = document.getElementById(btnId);
  if (!btn) return;
  btn.disabled = false;
  if (btn.dataset.original) {
    btn.innerHTML = btn.dataset.original;
    delete btn.dataset.original;
  }
}

function showMsg(id, msg, type) {
  var el = document.getElementById(id);
  if (!el) return;
  el.className = 'message ' + (type || 'success');
  el.innerHTML = msg || '';
}

function closeApplyModal() {
  document.getElementById('applyModal').classList.remove('show');
}

function openModal(title, html) {
  document.getElementById('modalTitle').textContent = title;
  document.getElementById('modalBody').innerHTML = html;
  document.getElementById('applyModal').classList.add('show');
  document.getElementById('applyModal').scrollTop = 0;
}

function readFileBase64(file, cb) {
  if (file.size > 15 * 1024 * 1024) {
    alert('File too large (max 15MB)');
    return;
  }
  var r = new FileReader();
  r.onload = function(e) {
    var b = e.target.result.split(',')[1];
    cb(b, file.name, file.type);
  };
  r.readAsDataURL(file);
}

/* ---------------- CAPTCHA ---------------- */
function refreshCaptcha(prefix) {
  if (typeof google === 'undefined' || !google.script) return;
  google.script.run.withSuccessHandler(function(r) {
    if (!r || !r.ok) {
      var qEl = document.getElementById(prefix + 'RegCaptchaQ');
      if (qEl) qEl.textContent = '⚠️ Error';
      return;
    }
    captchaCache[prefix] = r.token;
    var qEl = document.getElementById(prefix + 'RegCaptchaQ');
    if (qEl) qEl.textContent = r.question;
    var aEl = document.getElementById(prefix + 'RegCaptchaA');
    if (aEl) aEl.value = '';
  }).withFailureHandler(function() {
    var qEl = document.getElementById(prefix + 'RegCaptchaQ');
    if (qEl) qEl.textContent = '⚠️ Retry';
  }).generateCaptcha();
}

/* ---------------- LEGAL & COOKIES ---------------- */
function openLegal(key) {
  document.getElementById('legalModalBody').innerHTML = '<div class="loading">Loading...</div>';
  document.getElementById('legalModal').classList.add('show');
  google.script.run.withSuccessHandler(function(r) {
    var box = document.getElementById('legalModalBody');
    if (!r || !r.ok) {
      box.innerHTML = '<div class="empty">Content unavailable</div>';
      return;
    }
    document.getElementById('legalModalTitle').textContent = r.title || 'Legal';
    box.innerHTML = '<div class="legal-content">' + esc(r.content) + '</div>';
  }).getLegalContent(key);
}

function closeLegalModal() {
  document.getElementById('legalModal').classList.remove('show');
}

function acceptCookies() {
  localStorage.setItem('zs_cookie_accept', 'yes');
  document.getElementById('cookieBanner').classList.remove('show');
}

function checkCookieBanner() {
  if (localStorage.getItem('zs_cookie_accept') !== 'yes') {
    document.getElementById('cookieBanner').classList.add('show');
  }
}

/* ---------------- FORGOT PASSWORD ---------------- */
var _forgotPasswordUserType = 'Candidate';

function openForgotPassword(userType) {
  _forgotPasswordUserType = userType || 'Candidate';
  var body = document.getElementById('forgotPasswordBody');
  var h = '<div class="info-banner">🔑 Password Reset</div>';
  h += '<p style="font-size:13px;margin-bottom:15px;color:var(--text2)">Aapke registered mobile number par OTP bhejenge.</p>';
  h += '<div class="form-group"><label>Registered Mobile *</label><input id="fpMobile" type="tel" maxlength="10" placeholder="10-digit mobile"></div>';
  h += '<div class="form-group"><label>User Type</label><select id="fpUserType">';
  ['Candidate', 'Client', 'Franchise', 'Agency'].forEach(function(t) {
    h += '<option value="' + t + '"' + (t === _forgotPasswordUserType ? ' selected' : '') + '>' + t + '</option>';
  });
  h += '</select></div>';
  h += '<button class="btn btn-red" id="fpSubmitBtn" onclick="submitForgotPassword()">📤 Send OTP</button>';
  h += '<div id="fpMsg" class="message"></div>';
  body.innerHTML = h;
  document.getElementById('forgotPasswordModal').classList.add('show');
}

function closeForgotPassword() {
  document.getElementById('forgotPasswordModal').classList.remove('show');
}

function submitForgotPassword() {
  var mobile = document.getElementById('fpMobile').value.trim();
  var userType = document.getElementById('fpUserType').value;
  if (!mobile || mobile.length !== 10) {
    showMsg('fpMsg', 'Valid 10-digit mobile required', 'error');
    return;
  }
  disableBtn('fpSubmitBtn', '⏳ Sending OTP...');
  showMsg('fpMsg', '⏳ Sending OTP...', 'info');
  google.script.run.withSuccessHandler(function(r) {
    if (!r || !r.ok) {
      showMsg('fpMsg', '❌ ' + (r.message || 'Failed'), 'error');
      enableBtn('fpSubmitBtn');
      return;
    }
    showMsg('fpMsg', '✅ ' + r.message + '<br>Enter OTP below:', 'success');
    renderOTPForm(mobile, userType);
  }).withFailureHandler(function(e) {
    showMsg('fpMsg', '❌ Error: ' + e.message, 'error');
    enableBtn('fpSubmitBtn');
  }).requestPasswordReset(mobile, userType);
}

function renderOTPForm(mobile, userType) {
  var body = document.getElementById('forgotPasswordBody');
  var h = '<div class="info-banner">📱 OTP sent to +91' + esc(mobile) + '</div>';
  h += '<div class="form-group"><label>Enter 6-digit OTP *</label><input id="fpOTP" type="text" maxlength="6" placeholder="123456" style="font-size:20px;letter-spacing:8px;text-align:center;font-weight:900"></div>';
  h += '<div class="form-group"><label>New Password * (min 6)</label><input id="fpNewPassword" type="password" placeholder="Min 6 characters"></div>';
  h += '<div class="form-group"><label>Confirm Password *</label><input id="fpConfirmPassword" type="password"></div>';
  h += '<button class="btn btn-success" id="fpResetBtn" onclick="submitOTPReset(\'' + esc(mobile) + '\',\'' + esc(userType) + '\')">✅ Reset Password</button>';
  h += '<button class="btn btn-secondary" style="margin-top:8px" onclick="openForgotPassword(\'' + esc(userType) + '\')">← Back</button>';
  h += '<div id="fpMsg2" class="message"></div>';
  body.innerHTML = h;
}

function submitOTPReset(mobile, userType) {
  var otp = document.getElementById('fpOTP').value.trim();
  var newPass = document.getElementById('fpNewPassword').value;
  var confirmPass = document.getElementById('fpConfirmPassword').value;
  if (otp.length !== 6) { showMsg('fpMsg2', 'Enter 6-digit OTP', 'error'); return; }
  if (newPass.length < 6) { showMsg('fpMsg2', 'Password min 6 characters', 'error'); return; }
  if (newPass !== confirmPass) { showMsg('fpMsg2', 'Passwords do not match', 'error'); return; }
  disableBtn('fpResetBtn', '⏳ Resetting...');
  showMsg('fpMsg2', '⏳ Resetting password...', 'info');
  google.script.run.withSuccessHandler(function(r) {
    if (!r || !r.ok) {
      showMsg('fpMsg2', '❌ ' + (r.message || 'Failed'), 'error');
      enableBtn('fpResetBtn');
      return;
    }
    document.getElementById('forgotPasswordBody').innerHTML =
      '<div class="success-box" style="text-align:center">' +
      '<h3>✅ Password Reset!</h3><p style="margin:10px 0">Ab aap new password se login kar sakte hain.</p>' +
      '<button class="btn btn-success" onclick="closeForgotPassword()">OK, Login</button></div>';
  }).withFailureHandler(function(e) {
    showMsg('fpMsg2', '❌ Error: ' + e.message, 'error');
    enableBtn('fpResetBtn');
  }).verifyOTPAndResetPassword(mobile, otp, newPass, userType);
}

/* ---------------- EMAIL VERIFICATION & GDPR ---------------- */
function showEmailVerifyBanner(userType, userName, email) {
  var bannerId = userType === 'Candidate' ? 'cEmailVerifyBanner' :
    (userType === 'Client' ? 'clEmailVerifyBanner' :
    (userType === 'Franchise' ? 'fEmailVerifyBanner' : 'agEmailVerifyBanner'));
  var el = document.getElementById(bannerId);
  if (!el) return;
  var h = '<div class="info-banner" style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px">';
  h += '<div><b>📧 Email verify karo</b> <span style="font-size:11px;opacity:.8">(' + esc(email) + ')</span></div>';
  h += '<div style="display:flex;gap:6px"><button class="btn btn-warning btn-sm" onclick="openEmailVerifyModal(\'' + userType + '\')">Verify Now</button>';
  h += '<button class="btn btn-secondary btn-sm" onclick="resendVerifyCode(\'' + userType + '\')">Resend</button></div></div>';
  el.innerHTML = h;
}

function hideEmailVerifyBanner(userType) {
  var bannerId = userType === 'Candidate' ? 'cEmailVerifyBanner' :
    (userType === 'Client' ? 'clEmailVerifyBanner' :
    (userType === 'Franchise' ? 'fEmailVerifyBanner' : 'agEmailVerifyBanner'));
  var el = document.getElementById(bannerId);
  if (el) el.innerHTML = '';
}

function openEmailVerifyModal(userType) {
  var body = document.getElementById('emailVerifyBody');
  var h = '<div class="info-banner">📧 Email Verification</div>';
  h += '<p style="font-size:13px;margin-bottom:15px;color:var(--text2)">Email pe 6-digit code bheja gaya hai.</p>';
  h += '<div class="form-group"><label>6-digit Code *</label><input id="evCode" type="text" maxlength="6" placeholder="123456" style="font-size:20px;letter-spacing:8px;text-align:center;font-weight:900"></div>';
  h += '<button class="btn btn-success" onclick="submitEmailVerify(\'' + userType + '\')">✅ Verify Email</button>';
  h += '<button class="btn btn-secondary" style="margin-top:8px" onclick="resendVerifyCode(\'' + userType + '\')">📤 Resend Code</button>';
  h += '<div id="evMsg" class="message"></div>';
  body.innerHTML = h;
  document.getElementById('emailVerifyModal').classList.add('show');
}

function closeEmailVerifyModal() {
  document.getElementById('emailVerifyModal').classList.remove('show');
}

function submitEmailVerify(userType) {
  var code = document.getElementById('evCode').value.trim();
  if (code.length !== 6) { showMsg('evMsg', 'Enter 6-digit code', 'error'); return; }
  var token = userType === 'Candidate' ? cToken : (userType === 'Client' ? clToken : (userType === 'Franchise' ? fToken : agToken));
  var userId = userType === 'Candidate' ? (cUser && cUser.id) : (userType === 'Client' ? (clUser && clUser.id) : (userType === 'Franchise' ? (fUser && fUser.id) : (agUser && agUser.id)));
  if (!token || !userId) { showMsg('evMsg', 'Login required', 'error'); return; }
  showMsg('evMsg', '⏳ Verifying...', 'info');
  google.script.run.withSuccessHandler(function(r) {
    if (!r || !r.ok) { showMsg('evMsg', '❌ ' + (r.message || 'Failed'), 'error'); return; }
    showMsg('evMsg', '✅ Email verified!', 'success');
    hideEmailVerifyBanner(userType);
    setTimeout(closeEmailVerifyModal, 1500);
  }).verifyEmailCode(userType, userId, code);
}

function resendVerifyCode(userType) {
  var token = userType === 'Candidate' ? cToken : (userType === 'Client' ? clToken : (userType === 'Franchise' ? fToken : agToken));
  if (!token) { alert('Login required'); return; }
  google.script.run.withSuccessHandler(function(r) {
    if (!r || !r.ok) { alert('❌ ' + (r.message || 'Failed')); return; }
    alert('✅ Verification code sent to your email');
  }).resendEmailVerification(token, userType);
}

function downloadMyData(userType) {
  if (!confirm('Apna poora data download karein? (GDPR compliance)')) return;
  var token = userType === 'Candidate' ? cToken : (userType === 'Client' ? clToken : (userType === 'Franchise' ? fToken : agToken));
  if (!token) { alert('Login required'); return; }
  google.script.run.withSuccessHandler(function(r) {
    if (!r || !r.ok) { alert('❌ ' + (r.message || 'Failed')); return; }
    var blob = new Blob([JSON.stringify(r.data, null, 2)], { type: 'application/json' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = 'zeebrev_data_' + new Date().toISOString().slice(0, 10) + '.json';
    a.click();
    URL.revokeObjectURL(url);
  }).exportMyData(token, userType);
}

/* ---------------- NAVIGATION & SCREENS ---------------- */
function showScreen(id) {
  var current = document.querySelector('.home:not([style*="display: none"]), [id$="Dash"]:not([style*="display: none"]), [id$="Auth"]:not([style*="display: none"])');
  var currentId = current ? current.id : '';
  if (currentId && currentId !== id) navHistory.push(currentId);

  document.querySelectorAll('.home,[id$="Auth"],[id$="Dash"]').forEach(function(el) {
    if (el.id !== 'homeScreen') el.style.display = 'none';
  });
  document.getElementById('homeScreen').style.display = 'none';
  document.getElementById('mainContainer').style.display = 'block';
  document.getElementById(id).style.display = 'block';
  document.getElementById('topbar').style.display = 'block';

  var titles = {
    candidateAuth: 'Candidate Login',
    candidateDash: 'Candidate Dashboard',
    clientAuth: 'Client Login',
    clientDash: 'Client Dashboard',
    franchAuth: 'Franchise Login',
    franchDash: 'Franchise Dashboard',
    agencyAuth: 'Agency Login',
    agencyDash: 'Agency Dashboard',
    adminAuth: 'Admin Access',
    adminDash: 'Admin Panel'
  };
  document.getElementById('topTitle').textContent = titles[id] || 'Zeebrev';
  window.scrollTo(0, 0);

  var isLoggedIn = (id === 'candidateDash' || id === 'clientDash' || id === 'franchDash' || id === 'agencyDash' || id === 'adminDash');
  var chatFab = document.getElementById('chatFab');
  var helpFab = document.getElementById('helpFab');
  if (isLoggedIn) {
    chatFab.classList.add('show');
    helpFab.classList.add('show');
  } else {
    chatFab.classList.remove('show');
    helpFab.classList.remove('show');
    document.getElementById('chatWindow').classList.remove('show');
  }
  document.getElementById('backBtn').style.display = navHistory.length > 0 ? 'inline-flex' : 'none';

  if (id === 'candidateAuth') { cSwitch('login'); setTimeout(function() { refreshCaptcha('c'); }, 100); }
  if (id === 'clientAuth') { clSwitch('login'); setTimeout(function() { refreshCaptcha('cl'); }, 100); }
  if (id === 'franchAuth') { fSwitch('login'); setTimeout(function() { refreshCaptcha('f'); }, 100); }
  if (id === 'agencyAuth') { agSwitch('login'); setTimeout(function() { refreshCaptcha('ag'); }, 100); }
}

function goBack() {
  if (navHistory.length === 0) { goHome(); return; }
  var prev = navHistory.pop();
  if (prev === 'homeScreen') { goHome(); return; }
  document.querySelectorAll('.home,[id$="Auth"],[id$="Dash"]').forEach(function(el) { el.style.display = 'none'; });
  document.getElementById('homeScreen').style.display = 'none';
  document.getElementById('mainContainer').style.display = 'block';
  var el = document.getElementById(prev);
  if (el) {
    el.style.display = 'block';
    document.getElementById('topbar').style.display = 'block';
    window.scrollTo(0, 0);
  } else {
    goHome();
  }
  document.getElementById('backBtn').style.display = navHistory.length > 0 ? 'inline-flex' : 'none';
}

function goHome() {
  document.querySelectorAll('.home,[id$="Auth"],[id$="Dash"]').forEach(function(el) { el.style.display = 'none'; });
  document.getElementById('mainContainer').style.display = 'none';
  document.getElementById('homeScreen').style.display = 'flex';
  document.getElementById('topbar').style.display = 'none';
  document.getElementById('chatFab').classList.remove('show');
  document.getElementById('helpFab').classList.remove('show');
  document.getElementById('chatWindow').classList.remove('show');
  navHistory = [];
}

function toggleSection(id, ev) {
  if (ev) ev.stopPropagation();
  var el = document.getElementById(id);
  if (!el) return;
  el.style.display = el.style.display === 'none' ? '' : 'none';
}

/* ---------------- HELP & TRAINING ---------------- */
function openHelp() {
  var body = document.getElementById('helpBody');
  var h = '<div class="info-banner">🎧 Zeebrev Support</div>';
  h += '<div class="training-section"><h4>💬 WhatsApp</h4><button class="btn btn-whatsapp" onclick="window.open(\'https://wa.me/918496555787\',\'_blank\')" style="margin-top:10px">Chat on WhatsApp</button></div>';
  h += '<div class="training-section"><h4>📧 Email</h4><p>info@zeebrev.com</p></div>';
  h += '<div class="training-section"><h4>🏢 Office</h4><p>Maninagar, Ahmedabad</p></div>';
  h += '<div class="training-section"><h4>📖 Guide</h4><button class="btn btn-primary" onclick="closeHelp();openTraining(\'Candidate\')" style="margin-top:10px">Open Training</button></div>';
  body.innerHTML = h;
  document.getElementById('helpModal').classList.add('show');
}

function closeHelp() {
  document.getElementById('helpModal').classList.remove('show');
}

function openTraining(portal) {
  google.script.run.withSuccessHandler(function(r) {
    if (!r || !r.ok) { openModal('Training', '<div class="empty">Not available</div>'); return; }
    var content = r.content;
    if (content.sections && Array.isArray(content.sections)) renderTraining(portal, content);
    else if (content[portal]) renderTraining(portal, content[portal]);
    else renderTraining(portal, { title: portal + ' Guide', sections: [] });
  }).getTrainingContent(portal);
}

function renderTraining(portal, content) {
  var h = '<div class="info-banner">📖 ' + esc(content.title || 'Guide') + '</div>';
  if (!content.sections || !content.sections.length) h += '<div class="empty">No content</div>';
  else content.sections.forEach(function(s, i) {
    h += '<div class="training-section"><h4>' + (i + 1) + '. ' + esc(s.heading) + '</h4><p>' + esc(s.body) + '</p></div>';
  });
  h += '<button class="btn btn-success" style="margin-top:15px" onclick="closeApplyModal()">✅ Got it!</button>';
  openModal('📖 ' + (content.title || 'Guide'), h);
}

/* ---------------- THEME, LANGUAGE & ADMIN SHORTCUT ---------------- */
function initDarkMode() {
  var saved = localStorage.getItem('zs_theme_mode');
  if (saved === 'light') {
    document.body.classList.add('light-mode');
    var btn = document.getElementById('themeBtn');
    if (btn) btn.textContent = '🌙';
  }
}

function toggleDarkMode() {
  document.body.classList.toggle('light-mode');
  var isLight = document.body.classList.contains('light-mode');
  localStorage.setItem('zs_theme_mode', isLight ? 'light' : 'obsidian');
  var btn = document.getElementById('themeBtn');
  if (btn) btn.textContent = isLight ? '🌙' : '☀️';
}

function toggleLanguage() {
  currentLang = currentLang === 'en' ? 'hi' : 'en';
  localStorage.setItem('zs_lang', currentLang);
  document.getElementById('langBtn').textContent = currentLang.toUpperCase();
}

function checkAdminAccess() {
  var params = new URLSearchParams(window.location.search);
  if (params.get('admin') === '1' || params.get('admin') === 'true') {
    IS_ADMIN_URL = true;
    showScreen('adminAuth');
    return true;
  }
  return false;
}

function handleLogoClick() {
  logoClickCount++;
  clearTimeout(logoClickTimer);
  logoClickTimer = setTimeout(function() { logoClickCount = 0; }, 3000);
  if (logoClickCount >= 5) {
    logoClickCount = 0;
    showScreen('adminAuth');
  }
}

function handleBrandClick() {
  handleLogoClick();
}

/* ---------------- PHOTO UPLOAD & UTILS ---------------- */
var photoUploadContext = null;

function openPhotoUpload(userType) {
  photoUploadContext = { userType: userType };
  document.getElementById('globalPhotoInput').click();
}

function handlePhotoSelect(evt) {
  var file = evt.target.files[0];
  if (!file) return;
  if (file.size > 5 * 1024 * 1024) { alert('Max 5MB'); return; }
  var ctx = photoUploadContext;
  if (!ctx) return;
  var token = ctx.userType === 'Candidate' ? cToken : (ctx.userType === 'Client' ? clToken : (ctx.userType === 'Franchise' ? fToken : agToken));
  if (!token) { alert('Login first'); return; }
  readFileBase64(file, function(b64, fn, mt) {
    google.script.run.withSuccessHandler(function(r) {
      if (r && r.ok) { alert('✅ Photo updated!'); updateAvatarDisplay(ctx.userType, r.photoUrl); }
      else alert('❌ ' + (r.message || 'Failed'));
    }).uploadProfilePhoto(token, ctx.userType, b64, fn, mt);
  });
  evt.target.value = '';
}

function updateAvatarDisplay(userType, photoUrl) {
  var elId = userType === 'Candidate' ? 'cAvatar' : (userType === 'Client' ? 'clAvatar' : (userType === 'Franchise' ? 'fAvatar' : 'agAvatar'));
  var el = document.getElementById(elId);
  if (!el) return;
  if (photoUrl) el.innerHTML = '<img src="' + esc(photoUrl) + '" alt="Profile">';
}

function callNumber(mobile) {
  var m = String(mobile || '').replace(/[^0-9]/g, '').slice(-10);
  if (!m) { alert('Invalid'); return; }
  window.location.href = 'tel:+91' + m;
}

function whatsappNumber(mobile, message) {
  var m = String(mobile || '').replace(/[^0-9]/g, '').slice(-10);
  if (!m) { alert('Invalid'); return; }
  var url = 'https://wa.me/91' + m;
  if (message) url += '?text=' + encodeURIComponent(message);
  window.open(url, '_blank');
}

function copyToClipboard(text) {
  if (navigator.clipboard) navigator.clipboard.writeText(text).then(function() { alert('✅ Copied!'); });
  else {
    var ta = document.createElement('textarea');
    ta.value = text;
    document.body.appendChild(ta);
    ta.select();
    document.execCommand('copy');
    document.body.removeChild(ta);
    alert('✅ Copied!');
  }
}

/* ---------------- MASTER DATA & DROPDOWNS ---------------- */
function loadMasterData(cb) { google.script.run.withSuccessHandler(function(r) { MASTER_DATA = (r && r.master) || {}; if (cb) cb(); }).withFailureHandler(function() { MASTER_DATA = {}; if (cb) cb(); }).getMasterData(); }
function loadStates(cb) { google.script.run.withSuccessHandler(function(r) { STATES = (r && r.states) || []; if (cb) cb(); }).withFailureHandler(function() { STATES = []; if (cb) cb(); }).getStates(); }
function loadAllCities(cb) { google.script.run.withSuccessHandler(function(r) { CITIES = (r && r.cities) || []; if (cb) cb(); }).withFailureHandler(function() { CITIES = []; if (cb) cb(); }).getAllCities(); }
function loadAllAreas(cb) { google.script.run.withSuccessHandler(function(r) { AREAS = (r && r.areas) || []; if (cb) cb(); }).withFailureHandler(function() { AREAS = []; if (cb) cb(); }).getAllAreas(); }
function loadApplyPosts(cb) { google.script.run.withSuccessHandler(function(r) { applyPosts = (r && r.posts) || []; if (cb) cb(); }).withFailureHandler(function() { applyPosts = []; if (cb) cb(); }).getApplyPosts(); }

function buildDropdownOptions(cat, selected) {
  var html = '<option value="">Select</option>';
  var items = (MASTER_DATA[cat] && MASTER_DATA[cat].length) ? MASTER_DATA[cat] : (FALLBACK_MASTER_DATA[cat] || []);
  items.forEach(function(v) { html += '<option value="' + esc(v) + '"' + (selected === v ? ' selected' : '') + '>' + esc(v) + '</option>'; });
  return html;
}

function buildPostsMultiCheckbox(selected) {
  selected = selected || [];
  if (!applyPosts || !applyPosts.length) {
    return '<span style="font-size:12px;color:var(--text3);padding:8px">No posts available. Admin se contact karein.</span>';
  }
  return applyPosts.map(function(p) {
    var c = selected.indexOf(p) !== -1 ? ' checked' : '';
    return '<label><input type="checkbox" class="post-check" value="' + esc(p) + '"' + c + '> ' + esc(p) + '</label>';
  }).join('');
}

function buildStateOptions(selected) {
  var html = '<option value="">Select State</option>';
  STATES.forEach(function(s) { html += '<option value="' + esc(s.id) + '"' + (selected === s.id ? ' selected' : '') + '>' + esc(s.name) + '</option>'; });
  return html;
}

function getSelectedName(selId, attr) {
  var sel = document.getElementById(selId);
  if (!sel) return '';
  var opt = sel.options[sel.selectedIndex];
  return opt && opt.getAttribute(attr || 'data-name') || '';
}

function getStateName(id) { var st = STATES.find(function(s) { return s.id === id; }); return st ? st.name : ''; }
function getCitiesForState(id) { return CITIES.filter(function(c) { return c.stateId === id; }); }
function getAreasForCity(id) { return AREAS.filter(function(a) { return a.cityId === id; }); }

function loadCityDropdown(stateId, cityId, areaId) {
  var c = document.getElementById(cityId);
  if (!c) return;
  c.innerHTML = '<option value="">Select City</option>';
  getCitiesForState(stateId).forEach(function(x) { c.innerHTML += '<option value="' + esc(x.id) + '" data-name="' + esc(x.name) + '">' + esc(x.name) + '</option>'; });
  if (areaId) { var a = document.getElementById(areaId); if (a) a.innerHTML = '<option value="">Select Area</option>'; }
}

function loadAreaDropdown(cityId, areaId) {
  var a = document.getElementById(areaId);
  if (!a) return;
  a.innerHTML = '<option value="">Select Area</option>';
  getAreasForCity(cityId).forEach(function(x) { a.innerHTML += '<option value="' + esc(x.id) + '" data-name="' + esc(x.name) + '">' + esc(x.name) + '</option>'; });
}

/* ---------------- PAYMENT QR & SUBMISSION ---------------- */
function loadPaymentQR() {
  google.script.run.withSuccessHandler(function(r) {
    var box = document.getElementById('qrContainer');
    if (!box) return;
    var s = r.settings || {};
    var hasQR = s.upi_qr_url && s.upi_qr_url.length > 5;
    var hasUPI = s.upi_id && s.upi_id.length > 3;
    var h = '';
    if (hasQR) {
      h += '<img src="' + esc(s.upi_qr_url) + '" class="qr-image">';
      h += '<div style="font-size:11px;color:var(--text3);text-align:center;margin-top:8px">📷 Scan QR with any UPI app</div>';
    }
    if (hasUPI) {
      h += '<div style="margin-top:12px;padding-top:12px;border-top:1px dashed #374151">';
      h += '<div style="font-size:11px;color:var(--text3);margin-bottom:6px;text-transform:uppercase;font-weight:700">📱 UPI ID</div>';
      h += '<div style="font-size:14px;font-weight:700;color:#64CEFB;word-break:break-all;padding:10px;background:#0b0f17;border-radius:8px;border:1px dashed #64CEFB;margin-bottom:8px">' + esc(s.upi_id) + '</div>';
      h += '<button type="button" onclick="copyToClipboard(\'' + esc(s.upi_id).replace(/'/g, "\\'") + '\')" class="btn btn-success btn-sm" style="width:100%">📋 Copy UPI ID</button>';
      if (s.upi_name) h += '<div style="font-size:11px;color:var(--text3);margin-top:8px">Name: <b>' + esc(s.upi_name) + '</b></div>';
      h += '</div>';
    }
    if (!h) h = '<div class="message warning">⚠️ Admin ne payment details set nahi ki.<br>WhatsApp: 8496555787</div>';
    box.innerHTML = h;
  }).getPublicSettings();
}

function submitPaymentGeneric(token, appId, fee, segment, purpose, planName, onSuccess) {
  var txnEl = document.getElementById('payTxn');
  var fileEl = document.getElementById('payFile');
  var txn = txnEl ? txnEl.value.trim() : '';
  var file = fileEl && fileEl.files[0] ? fileEl.files[0] : null;
  if (!file) { showMsg('payMsg', '⚠️ Screenshot upload karna zaroori hai', 'error'); return; }
  showMsg('payMsg', '⏳ Uploading screenshot...', 'info');
  readFileBase64(file, function(b64, fn, mt) {
    google.script.run.withSuccessHandler(function(up) {
      if (!up || !up.ok) { showMsg('payMsg', '❌ Upload failed: ' + (up.message || ''), 'error'); return; }
      google.script.run.withSuccessHandler(function(r) {
        if (!r || !r.ok) { showMsg('payMsg', '❌ ' + (r.message || 'Failed'), 'error'); return; }
        document.getElementById('modalBody').innerHTML =
          '<div style="text-align:center;padding:16px"><h3>✅ Payment Submitted!</h3>' +
          '<p style="margin:8px 0">Payment ID: <b>' + esc(r.paymentId) + '</b></p>' +
          '<div class="info-banner">⏳ Paid plans sirf admin verify ke baad activate hote hain.</div>' +
          '<button class="btn btn-success" onclick="closeApplyModal();' + (onSuccess || '') + '">Done</button></div>';
      }).submitPayment(token, {
        userType: window._payUserType || 'Candidate',
        applicationId: appId,
        amount: fee,
        screenshot: up.viewUrl,
        txnRef: txn,
        purpose: purpose,
        segment: segment,
        planName: planName || ''
      });
    }).uploadResume(token, b64, fn, mt);
  });
}

/* ---------------- CANDIDATE PORTAL ---------------- */
var cUser = null, cToken = localStorage.getItem('zs_c') || '';

function cSwitch(t) {
  document.getElementById('cTabLogin').classList.toggle('active', t === 'login');
  document.getElementById('cTabReg').classList.toggle('active', t === 'register');
  document.getElementById('cLoginForm').style.display = t === 'login' ? 'block' : 'none';
  document.getElementById('cRegForm').style.display = t === 'register' ? 'block' : 'none';
  if (t === 'register') setTimeout(function() { refreshCaptcha('c'); }, 50);
}
function loadRegCities() { loadCityDropdown(document.getElementById('cRegState').value, 'cRegCity', 'cRegArea'); }
function loadRegAreas() { loadAreaDropdown(document.getElementById('cRegCity').value, 'cRegArea'); }

function cDoRegister() {
  var p = {
    name: document.getElementById('cRegName').value.trim(),
    mobile: document.getElementById('cRegMobile').value.trim(),
    email: document.getElementById('cRegEmail').value.trim(),
    password: document.getElementById('cRegPassword').value,
    gender: document.getElementById('cRegGender').value,
    dob: document.getElementById('cRegDOB').value,
    state: getStateName(document.getElementById('cRegState').value),
    city: getSelectedName('cRegCity', 'data-name'),
    area: getSelectedName('cRegArea', 'data-name'),
    referredBy: document.getElementById('cRegReferral').value.trim(),
    resumeUrl: document.getElementById('cRegResumeUrl').value.trim(),
    language: currentLang,
    captchaToken: captchaCache['c'] || '',
    captchaAnswer: document.getElementById('cRegCaptchaA').value.trim()
  };
  if (!p.name || !p.mobile || !p.password) { showMsg('cRegMsg', 'Name, mobile, password required', 'error'); return; }
  if (!p.email) { showMsg('cRegMsg', 'Email required for verification', 'error'); return; }
  if (!p.captchaAnswer) { showMsg('cRegMsg', 'CAPTCHA answer required', 'error'); return; }
  showMsg('cRegMsg', '⏳ Creating...', 'info');
  google.script.run.withSuccessHandler(function(r) {
    if (!r || !r.ok) { showMsg('cRegMsg', r.message || 'Failed', 'error'); refreshCaptcha('c'); return; }
    showMsg('cRegMsg', '✅ Created! ID: ' + r.candidateId + ' | +' + (r.welcomeCoins || 20) + ' coins! Check email to verify.', 'success');
    setTimeout(function() { cSwitch('login'); document.getElementById('cLoginMobile').value = p.mobile; }, 2200);
  }).candRegister(p);
}

function cDoLogin() {
  var m = document.getElementById('cLoginMobile').value.trim();
  var p = document.getElementById('cLoginPassword').value;
  if (!m || !p) { showMsg('cLoginMsg', 'Required', 'error'); return; }
  showMsg('cLoginMsg', '⏳ Logging in...', 'info');
  google.script.run.withSuccessHandler(function(r) {
    if (!r || !r.ok) { showMsg('cLoginMsg', r.message || 'Failed', 'error'); return; }
    localStorage.setItem('zs_c', r.token);
    cToken = r.token; cUser = r.user;
    document.getElementById('cWelcome').textContent = 'Hi, ' + cUser.name + '!';
    document.getElementById('cCoinsMini').textContent = '🪙 ' + (cUser.coins || 0);
    if (cUser.photoUrl) updateAvatarDisplay('Candidate', cUser.photoUrl);
    showScreen('candidateDash');
    cLoadApps(); cLoadNotifs(); cLoadAnnouncements();
    if (cUser.email && cUser.emailVerified !== 'Yes' && cUser.emailVerified !== 'yes') {
      showEmailVerifyBanner('Candidate', cUser.name, cUser.email);
    }
  }).candLogin(m, p);
}

function cLogout() { google.script.run.withSuccessHandler(function() { localStorage.removeItem('zs_c'); location.reload(); }).candLogout(cToken); }

function cLoadAnnouncements() {
  google.script.run.withSuccessHandler(function(r) {
    var box = document.getElementById('cAnnounceBox');
    if (!box || !r || !r.ok || !r.announcements.length) { if (box) box.innerHTML = ''; return; }
    box.innerHTML = r.announcements.slice(0, 2).map(function(a) {
      return '<div class="notif-item"><h5>📢 ' + esc(a.title) + '</h5><p>' + esc(a.message) + '</p></div>';
    }).join('');
  }).getActiveAnnouncements('Candidate');
}

function cLoadNotifs() {
  google.script.run.withSuccessHandler(function(r) {
    var box = document.getElementById('cNotifBox');
    if (!box || !r || !r.ok || !r.notifications.length) { if (box) box.innerHTML = ''; return; }
    var h = '<div class="section-title">🔔 Notifications</div>';
    r.notifications.slice(0, 3).forEach(function(n) { h += '<div class="notif-item"><h5>' + esc(n.title) + '</h5><p>' + esc(n.message) + '</p></div>'; });
    box.innerHTML = h;
  }).candGetNotifications(cToken);
}

function cLoadApps() {
  var box = document.getElementById('cMyApps');
  if (!box) return;
  box.innerHTML = '<div class="loading">Loading...</div>';
  google.script.run.withSuccessHandler(function(r) {
    if (!r || !r.ok || !r.apps || !r.apps.length) { box.innerHTML = '<div class="empty">No applications yet.</div>'; return; }
    window._cApps = r.apps;
    box.innerHTML = r.apps.map(function(a, idx) {
      var sc = a.paymentStatus === 'Verified' ? 'badge-success' : 'badge-warning';
      return '<div class="app-item" onclick="cViewApp(' + idx + ')">' +
        '<div class="app-item-head"><h4>📋 ' + esc(a.segment) + (a.appliedPost ? ' - ' + esc(a.appliedPost) : '') + '</h4>' +
        '<span class="badge ' + sc + '">' + esc(a.paymentStatus || 'Pending') + '</span></div>' +
        '<div class="app-meta">ID: ' + esc(a.applicationId) + ' • ' + esc(a.appliedAt) + '</div></div>';
    }).join('');
  }).candMyApplications(cToken);
}

function cViewApp(idx) {
  var app = window._cApps[idx];
  if (!app) return;
  var h = '<div class="profile-card">' +
    '<div class="profile-row"><b>App ID:</b><span>' + esc(app.applicationId) + '</span></div>' +
    '<div class="profile-row"><b>Segment:</b><span>' + esc(app.segment) + '</span></div>' +
    '<div class="profile-row"><b>Post:</b><span>' + esc(app.appliedPost || '-') + '</span></div>' +
    '<div class="profile-row"><b>Status:</b><span>' + esc(app.paymentStatus || 'Pending') + '</span></div></div>';
  if (app.paymentStatus !== 'Verified') {
    h += '<button class="btn btn-warning" onclick="cOpenPayForApp(\'' + esc(app.applicationId) + '\',\'' + esc(app.segment) + '\')">💳 Complete Payment</button>';
  }
  openModal(app.segment, h);
}

function cOpenPayForApp(appId, segment) {
  google.script.run.withSuccessHandler(function(r) {
    var s = r.settings || {};
    var fee = segment === 'Work From Home' ? (s.wfh_post_fee || '1500') :
      (segment === 'Abroad Visa & Work Permit' ? (s.abroad_fee || '25000') :
      (segment === 'Training' ? (s.training_fee || '3000') :
      (segment === 'Internship' ? (s.internship_fee || '1999') : '500')));
    var h = '<div class="payment-box"><h4>💳 Payment - ₹' + esc(fee) + '</h4>' +
      '<div class="upi-box"><div class="payment-amount">₹' + esc(fee) + '</div><div id="qrContainer"><div class="loading">Loading...</div></div></div>' +
      '<div class="form-group"><label>UTR / Transaction ID</label><input id="payTxn" type="text"></div>' +
      '<div class="form-group"><label>Screenshot *</label><input id="payFile" type="file" accept="image/*"></div>' +
      '<button class="btn btn-success" onclick="window._payUserType=\'Candidate\';submitPaymentGeneric(cToken,\'' + appId + '\',\'' + esc(fee) + '\',\'' + esc(segment) + '\',\'' + esc(segment) + '\',\'\',\'cLoadApps()\')">✅ Submit Payment</button>' +
      '<div id="payMsg" class="message"></div></div>';
    openModal('Payment', h);
    loadPaymentQR();
  }).getPublicSettings();
}

/* Candidate Service Quick Launchers */
function cOpenJobApply() {
  loadApplyPosts(function() {
    var h = '<div class="form-group"><label>Select Posts *</label><div class="multi-box">' + buildPostsMultiCheckbox() + '</div></div>' +
      '<div class="form-group"><label>Qualification</label><select id="cjQual">' + buildDropdownOptions('Education') + '</select></div>' +
      '<div class="form-group"><label>Experience</label><select id="cjExp">' + buildDropdownOptions('Experience') + '</select></div>' +
      '<button class="btn btn-success" onclick="cSubmitGenericApply(\'Job\',\'candApplyJob\')">📤 Submit Application</button><div id="cjMsg" class="message"></div>';
    openModal('💼 Apply for Job', h);
  });
}

function cSubmitGenericApply(seg, fnName) {
  var posts = Array.from(document.querySelectorAll('.post-check:checked')).map(function(cb) { return cb.value; });
  showMsg('cjMsg', '⏳ Submitting...', 'info');
  google.script.run.withSuccessHandler(function(r) {
    if (!r || !r.ok) { showMsg('cjMsg', r.message || 'Failed', 'error'); return; }
    showMsg('cjMsg', '✅ Application submitted! ID: ' + r.applicationId, 'success');
    setTimeout(function() { closeApplyModal(); cLoadApps(); }, 1500);
  })[fnName](cToken, { segment: seg, appliedPost: posts.join(', '), qualification: (document.getElementById('cjQual') || {}).value || '', experience: (document.getElementById('cjExp') || {}).value || '' });
}

function cOpenWFH() { openModal('🏠 Work From Home', '<div id="wfhList"><div class="loading">Loading WFH posts...</div></div>'); google.script.run.withSuccessHandler(function(r) { var posts = (r && r.posts) || []; document.getElementById('wfhList').innerHTML = posts.length ? posts.map(function(p) { return '<div class="profile-card"><h3>' + esc(p.title || p.post) + '</h3><p style="font-size:12px;color:var(--text2);margin:6px 0">' + esc(p.description || '') + '</p><button class="btn btn-success btn-sm" onclick="google.script.run.withSuccessHandler(function(){closeApplyModal();cLoadApps();}).candApplyWFH(cToken,{post:\'' + esc(p.title || p.post) + '\'})">Apply Now</button></div>'; }).join('') : '<div class="empty">No WFH posts available.</div>'; }).getWFHPosts(); }
function cOpenTraining() { openModal('📚 Training Courses', '<div id="courseList"><div class="loading">Loading courses...</div></div>'); google.script.run.withSuccessHandler(function(r) { var list = (r && r.courses) || []; document.getElementById('courseList').innerHTML = list.length ? list.map(function(c) { return '<div class="profile-card"><h3>' + esc(c.title) + '</h3><p style="font-size:12px;color:var(--text2);margin:6px 0">' + esc(c.description || '') + '</p><button class="btn btn-success btn-sm" onclick="google.script.run.withSuccessHandler(function(){closeApplyModal();cLoadApps();}).candEnrollCourse(cToken,\'' + esc(c.courseId || c.id) + '\')">Enroll Now</button></div>'; }).join('') : '<div class="empty">No courses available.</div>'; }).getActiveCourses(); }
function cOpenInternship() { openModal('🎓 Internship Plans', '<div id="internList"><div class="loading">Loading plans...</div></div>'); google.script.run.withSuccessHandler(function(r) { var list = (r && r.plans) || []; document.getElementById('internList').innerHTML = list.length ? list.map(function(p) { return '<div class="profile-card"><h3>' + esc(p.planName || p.title) + '</h3><p style="font-size:12px;color:var(--text2);margin:6px 0">' + esc(p.features || '') + '</p><button class="btn btn-success btn-sm" onclick="google.script.run.withSuccessHandler(function(){closeApplyModal();cLoadApps();}).candEnrollInternship(cToken,\'' + esc(p.planId || p.id) + '\')">Apply</button></div>'; }).join('') : '<div class="empty">No internship plans available.</div>'; }).getActiveInternshipPlans(); }
function cOpenAbroad() { openModal('✈️ Abroad Visa & Jobs', '<div id="abroadList"><div class="loading">Loading opportunities...</div></div>'); google.script.run.withSuccessHandler(function(r) { var list = (r && r.posts) || []; document.getElementById('abroadList').innerHTML = list.length ? list.map(function(p) { return '<div class="profile-card"><h3>' + esc(p.title || p.country) + '</h3><p style="font-size:12px;color:var(--text2);margin:6px 0">' + esc(p.description || '') + '</p><button class="btn btn-success btn-sm" onclick="google.script.run.withSuccessHandler(function(){closeApplyModal();cLoadApps();}).candApplyAbroad(cToken,{post:\'' + esc(p.title || p.country) + '\'})">Apply</button></div>'; }).join('') : '<div class="empty">No abroad posts available.</div>'; }).getAbroadPosts(); }
function cOpenSkillTest() { openModal('📊 Skill Tests', '<div id="skillTestList"><div class="loading">Loading tests...</div></div>'); google.script.run.withSuccessHandler(function(r) { var list = (r && r.tests) || []; document.getElementById('skillTestList').innerHTML = list.length ? list.map(function(t) { return '<div class="profile-card"><h3>' + esc(t.title) + '</h3><p style="font-size:12px;color:var(--text2)">Category: ' + esc(t.category || 'General') + '</p></div>'; }).join('') : '<div class="empty">No skill tests active right now.</div>'; }).getSkillTests(); }
function cOpenCompanyRequest() { openModal('📝 Company Request', '<div class="form-group"><label>Desired Company Name *</label><input id="crComp" type="text"></div><div class="form-group"><label>Post / Role *</label><input id="crRole" type="text"></div><button class="btn btn-success" onclick="google.script.run.withSuccessHandler(function(){closeApplyModal();alert(\'✅ Request submitted!\');}).candRequestCompany(cToken,{companyName:document.getElementById(\'crComp\').value,post:document.getElementById(\'crRole\').value})">Submit Request</button>'); }
function cOpenWallet() { openModal('💰 My Wallet', '<div id="walletBox"><div class="loading">Loading wallet...</div></div>'); google.script.run.withSuccessHandler(function(r) { document.getElementById('walletBox').innerHTML = '<div class="info-banner">🪙 Balance: ' + ((r && r.coins) || 0) + ' Coins</div>'; }).candGetWallet(cToken); }
function cOpenPremium() { openModal('⭐ Go Premium', '<div id="premBox"><div class="loading">Loading plans...</div></div>'); google.script.run.withSuccessHandler(function(r) { var plans = (r && r.plans) || []; document.getElementById('premBox').innerHTML = plans.length ? plans.map(function(p) { return '<div class="plan-card"><h3>' + esc(p.planName) + '</h3><div class="plan-price">₹' + esc(p.price) + '</div><div class="plan-features">' + esc(p.features) + '</div></div>'; }).join('') : '<div class="empty">No premium plans configured.</div>'; }).getPremiumPlans(); }
function cOpenJobAlerts() { openModal('🔔 Job Alerts', '<div class="form-group"><label>Keyword / Post *</label><input id="jaKey" type="text" placeholder="e.g. Accountant, Sales"></div><div class="form-group"><label>City</label><input id="jaCity" type="text"></div><button class="btn btn-success" onclick="google.script.run.withSuccessHandler(function(){closeApplyModal();alert(\'✅ Job alert created!\');}).candCreateJobAlert(cToken,{keyword:document.getElementById(\'jaKey\').value,city:document.getElementById(\'jaCity\').value})">Create Alert</button>'); }
function cOpenVideoUpload() { openModal('🎥 Video Introduction', '<div class="info-banner">Upload a short 30-60s self-introduction video to boost hiring chances.</div><input type="file" accept="video/*" onchange="var f=this.files[0];if(f)readFileBase64(f,function(b,n,t){google.script.run.withSuccessHandler(function(){closeApplyModal();alert(\'✅ Video uploaded for review!\');}).uploadVideo(cToken,b,n,t);})">'); }
function cOpenMyCourses() { openModal('🎯 My Courses', '<div id="myCoursesBox"><div class="loading">Loading...</div></div>'); google.script.run.withSuccessHandler(function(r) { var list = (r && r.enrollments) || []; document.getElementById('myCoursesBox').innerHTML = list.length ? list.map(function(e) { return '<div class="profile-card"><h3>' + esc(e.courseTitle || e.courseId) + '</h3><p>Status: ' + esc(e.status) + '</p></div>'; }).join('') : '<div class="empty">No courses enrolled yet.</div>'; }).candGetMyEnrollments(cToken); }
function cOpenReferral() { openModal('🎁 Referral Program', '<div class="info-banner">Share your Referral Code: <b>' + esc((cUser && cUser.referralCode) || (cUser && cUser.id) || 'ZEEBREV') + '</b></div><p style="font-size:13px;color:var(--text2)">Invite friends and earn wallet coins on every successful registration!</p>'); }
function cOpenCalendar() { openModal('📅 Interview Calendar', '<div id="calBox"><div class="loading">Loading schedule...</div></div>'); google.script.run.withSuccessHandler(function(r) { var list = (r && r.interviews) || []; document.getElementById('calBox').innerHTML = list.length ? list.map(function(i) { return '<div class="profile-card"><h3>' + esc(i.date) + ' at ' + esc(i.time) + '</h3><p>' + esc(i.mode) + ' • ' + esc(i.venue || '') + '</p></div>'; }).join('') : '<div class="empty">No interviews scheduled this month.</div>'; }).getInterviewsForMonth(cToken, currentYear, currentMonth); }
function cOpenSavedJobs() { openModal('🔖 Saved Jobs', '<div id="savedBox"><div class="loading">Loading...</div></div>'); google.script.run.withSuccessHandler(function(r) { var list = (r && r.jobs) || []; document.getElementById('savedBox').innerHTML = list.length ? list.map(function(j) { return '<div class="profile-card"><h3>' + esc(j.title) + '</h3></div>'; }).join('') : '<div class="empty">No saved jobs yet.</div>'; }).candGetSavedJobs(cToken); }
function cOpenMyInternships() { openModal('🎓 My Internships', '<div id="myInternBox"><div class="loading">Loading...</div></div>'); google.script.run.withSuccessHandler(function(r) { var list = (r && r.internships) || []; document.getElementById('myInternBox').innerHTML = list.length ? list.map(function(i) { return '<div class="profile-card"><h3>' + esc(i.planName || i.id) + '</h3><p>Status: ' + esc(i.status) + '</p></div>'; }).join('') : '<div class="empty">No active internships.</div>'; }).candGetMyInternships(cToken); }
function cOpenMySkillResults() { openModal('📊 Test Results', '<div id="skillResBox"><div class="loading">Loading...</div></div>'); google.script.run.withSuccessHandler(function(r) { var list = (r && r.results) || []; document.getElementById('skillResBox').innerHTML = list.length ? list.map(function(x) { return '<div class="profile-card"><h3>' + esc(x.testTitle) + '</h3><p>Score: ' + esc(x.score) + '%</p></div>'; }).join('') : '<div class="empty">No test results yet.</div>'; }).candGetMySkillResults(cToken); }

/* ---------------- CLIENT PORTAL ---------------- */
var clUser = null, clToken = localStorage.getItem('zs_cl') || '';

function clSwitch(t) {
  document.getElementById('clTabLogin').classList.toggle('active', t === 'login');
  document.getElementById('clTabReg').classList.toggle('active', t === 'register');
  document.getElementById('clLoginForm').style.display = t === 'login' ? 'block' : 'none';
  document.getElementById('clRegForm').style.display = t === 'register' ? 'block' : 'none';
  if (t === 'register') setTimeout(function() { refreshCaptcha('cl'); }, 50);
}
function loadClRegCities() { loadCityDropdown(document.getElementById('clRegState').value, 'clRegCity', null); }
function loadClApplyCities() { loadCityDropdown(document.getElementById('cl_f_state').value, 'cl_f_city', null); }

function clDoRegister() {
  var p = {
    companyName: document.getElementById('clRegCompany').value.trim(),
    contactPerson: document.getElementById('clRegContact').value.trim(),
    mobile: document.getElementById('clRegMobile').value.trim(),
    email: document.getElementById('clRegEmail').value.trim(),
    password: document.getElementById('clRegPassword').value,
    companyType: document.getElementById('clRegCompanyType').value,
    industry: document.getElementById('clRegIndustry').value,
    state: getStateName(document.getElementById('clRegState').value),
    city: getSelectedName('clRegCity', 'data-name'),
    gstNumber: document.getElementById('clRegGST').value.trim(),
    language: currentLang,
    captchaToken: captchaCache['cl'] || '',
    captchaAnswer: document.getElementById('clRegCaptchaA').value.trim()
  };
  if (!p.companyName || !p.contactPerson || !p.mobile || !p.password) { showMsg('clRegMsg', 'Fill all required fields', 'error'); return; }
  if (!p.email) { showMsg('clRegMsg', 'Email required', 'error'); return; }
  if (!p.captchaAnswer) { showMsg('clRegMsg', 'CAPTCHA required', 'error'); return; }
  showMsg('clRegMsg', '⏳ Creating...', 'info');
  google.script.run.withSuccessHandler(function(r) {
    if (!r || !r.ok) { showMsg('clRegMsg', r.message || 'Failed', 'error'); refreshCaptcha('cl'); return; }
    showMsg('clRegMsg', '✅ Created! ID: ' + r.clientId + ' | Check email to verify.', 'success');
    setTimeout(function() { clSwitch('login'); document.getElementById('clLoginMobile').value = p.mobile; }, 2200);
  }).clientRegister(p);
}

function clDoLogin() {
  var m = document.getElementById('clLoginMobile').value.trim();
  var p = document.getElementById('clLoginPassword').value;
  if (!m || !p) { showMsg('clLoginMsg', 'Required', 'error'); return; }
  showMsg('clLoginMsg', '⏳ Logging in...', 'info');
  google.script.run.withSuccessHandler(function(r) {
    if (!r || !r.ok) { showMsg('clLoginMsg', r.message || 'Failed', 'error'); return; }
    localStorage.setItem('zs_cl', r.token);
    clToken = r.token; clUser = r.user;
    document.getElementById('clWelcome').textContent = 'Hi, ' + clUser.contactPerson + '!';
    document.getElementById('clCoinsMini').textContent = '🪙 ' + (clUser.coins || 0);
    if (clUser.photoUrl) updateAvatarDisplay('Client', clUser.photoUrl);
    showScreen('clientDash');
    clLoadApps(); clLoadNotifs(); clLoadAnnouncements();
    if (clUser.email && clUser.emailVerified !== 'Yes' && clUser.emailVerified !== 'yes') {
      showEmailVerifyBanner('Client', clUser.contactPerson, clUser.email);
    }
  }).clientLogin(m, p);
}

function clLogout() { google.script.run.withSuccessHandler(function() { localStorage.removeItem('zs_cl'); location.reload(); }).clientLogout(clToken); }

function clLoadAnnouncements() {
  google.script.run.withSuccessHandler(function(r) {
    var box = document.getElementById('clAnnounceBox');
    if (!box || !r || !r.ok || !r.announcements.length) { if (box) box.innerHTML = ''; return; }
    box.innerHTML = r.announcements.slice(0, 2).map(function(a) {
      return '<div class="notif-item"><h5>📢 ' + esc(a.title) + '</h5><p>' + esc(a.message) + '</p></div>';
    }).join('');
  }).getActiveAnnouncements('Client');
}

function clLoadNotifs() {
  google.script.run.withSuccessHandler(function(r) {
    var box = document.getElementById('clNotifBox');
    if (!box || !r || !r.ok || !r.notifications.length) { if (box) box.innerHTML = ''; return; }
    var h = '<div class="section-title">🔔 Notifications</div>';
    r.notifications.slice(0, 3).forEach(function(n) { h += '<div class="notif-item"><h5>' + esc(n.title) + '</h5><p>' + esc(n.message) + '</p></div>'; });
    box.innerHTML = h;
  }).clientGetNotifications(clToken);
}

function clLoadApps() {
  var box = document.getElementById('clMyApps');
  if (!box) return;
  box.innerHTML = '<div class="loading">Loading...</div>';
  google.script.run.withSuccessHandler(function(r) {
    if (!r || !r.ok || !r.apps || !r.apps.length) { box.innerHTML = '<div class="empty">No applications.</div>'; return; }
    window._clApps = r.apps;
    box.innerHTML = r.apps.map(function(a, idx) {
      var sc = a.paymentStatus === 'Verified' ? 'badge-success' : 'badge-warning';
      return '<div class="app-item" onclick="clViewApp(' + idx + ')">' +
        '<div class="app-item-head"><h4>🏢 ' + esc(a.segment) + '</h4><span class="badge ' + sc + '">' + esc(a.paymentStatus || 'Pending') + '</span></div>' +
        '<div class="app-meta">ID: ' + esc(a.applicationId) + '</div></div>';
    }).join('');
  }).clientMyApplications(clToken);
}

function clViewApp(idx) {
  var app = window._clApps[idx];
  if (!app) return;
  var h = '<div class="profile-card"><div class="profile-row"><b>App ID:</b><span>' + esc(app.applicationId) + '</span></div>' +
    '<div class="profile-row"><b>Segment:</b><span>' + esc(app.segment) + '</span></div>' +
    '<div class="profile-row"><b>Status:</b><span>' + esc(app.paymentStatus) + '</span></div></div>';
  if (app.paymentStatus === 'Verified' && app.segment === 'Staff Hiring') {
    h += '<button class="btn btn-primary" onclick="clOpenMatchedCandidates(\'' + esc(app.applicationId) + '\')">👥 View Matched Candidates</button>';
  } else if (app.paymentStatus !== 'Verified') {
    h += '<button class="btn btn-success" onclick="clOpenPlanSelection(\'' + esc(app.applicationId) + '\')">💎 Choose Plan</button>';
  }
  openModal(app.segment, h);
}

function clOpenApply(seg) { loadApplyPosts(function() { clShowApplyForm(seg); }); }

function clShowApplyForm(seg) {
  var fields = seg === 'Staff Hiring'
    ? '<div class="form-section-title">💼 Job Details</div>' +
      '<div class="form-group"><label>Posts (Multi) *</label><div class="multi-box">' + buildPostsMultiCheckbox() + '</div></div>' +
      '<div class="form-row"><div class="form-group"><label>Vacancies</label><input id="f_vac" type="number" value="1"></div><div class="form-group"><label>Job Type</label><select id="f_jobtype">' + buildDropdownOptions('Job Type') + '</select></div></div>' +
      '<div class="form-row"><div class="form-group"><label>Salary Range</label><input id="f_sal" type="text"></div><div class="form-group"><label>Min Exp</label><select id="f_exp">' + buildDropdownOptions('Experience') + '</select></div></div>' +
      '<div class="form-row"><div class="form-group"><label>State</label><select id="cl_f_state" onchange="loadClApplyCities()">' + buildStateOptions() + '</select></div><div class="form-group"><label>City</label><select id="cl_f_city"><option value="">Select City</option></select></div></div>' +
      '<div class="form-group"><label>Requirement</label><textarea id="f_req"></textarea></div>'
    : '<div class="form-group"><label>Requirement *</label><textarea id="f_req"></textarea></div>';
  openModal('Apply - ' + seg, fields + '<button class="btn btn-success" style="margin-top:15px" onclick="clSubmitApply(\'' + seg.replace(/'/g, "\\'") + '\')">📤 Submit</button><div id="applyMsg" class="message"></div>');
}

function clSubmitApply(seg) {
  var posts = seg === 'Staff Hiring'
    ? Array.from(document.querySelectorAll('.post-check:checked')).map(function(cb) { return cb.value; })
    : [seg];
  if (!posts.length) { showMsg('applyMsg', 'Select at least 1 post', 'error'); return; }
  var p = {
    segment: seg,
    appliedPost: posts[0],
    requirement: posts.join(', ') + (document.getElementById('f_req') ? ' - ' + document.getElementById('f_req').value : ''),
    vacancies: document.getElementById('f_vac') ? document.getElementById('f_vac').value : '',
    city: getSelectedName('cl_f_city', 'data-name'),
    salaryRange: document.getElementById('f_sal') ? document.getElementById('f_sal').value : '',
    minExperience: document.getElementById('f_exp') ? document.getElementById('f_exp').value : '',
    jobType: document.getElementById('f_jobtype') ? document.getElementById('f_jobtype').value : ''
  };
  showMsg('applyMsg', '⏳ Submitting...', 'info');
  google.script.run.withSuccessHandler(function(r) {
    if (!r || !r.ok) { showMsg('applyMsg', r.message || 'Failed', 'error'); return; }
    clOpenPlanSelection(r.applicationId);
  }).clientApply(clToken, p);
}

function clOpenPlanSelection(appId) {
  google.script.run.withSuccessHandler(function(r) {
    if (!r || !r.ok || !r.plans.length) { alert('No plans available'); return; }
    var h = '<div class="info-banner">💎 Choose Your Plan</div><div class="plan-grid">';
    r.plans.forEach(function(p, i) {
      h += '<div class="plan-card ' + (i === 1 ? 'featured' : '') + '">';
      if (i === 1) h += '<div class="premium-badge">POPULAR</div>';
      h += '<h3>💎 ' + esc(p.planName) + '</h3>';
      h += '<div class="plan-price">' + (p.price === '0' ? 'FREE' : '₹' + esc(p.price)) + '</div>';
      h += '<div class="plan-features">' + esc(p.features).replace(/\n/g, '<br>') + '</div>';
      h += '<button class="btn btn-success" style="margin-top:12px" onclick="clBuyPlan(\'' + esc(p.planId) + '\',\'' + esc(p.price) + '\',\'' + esc(p.planName) + '\',\'' + (appId || '') + '\')">' + (p.price === '0' ? '✅ Activate Free' : '💳 Buy') + '</button></div>';
    });
    h += '</div>';
    openModal('💎 Plans', h);
  }).getClientPlans();
}

function clBuyPlan(planId, price, planName, appId) {
  if (price === '0' || parseFloat(price) === 0) {
    google.script.run.withSuccessHandler(function(r) {
      if (!r || !r.ok) { alert(r.message || 'Failed'); return; }
      closeApplyModal();
      clLoadApps();
      alert('🎉 Free Trial Activated!');
    }).clientPurchasePlan(clToken, planId, 'FREE_TRIAL_' + Date.now());
    return;
  }
  var h = '<div class="payment-box"><h4>💳 ' + esc(planName) + ' - ₹' + esc(price) + '</h4>' +
    '<div class="upi-box"><div class="payment-amount">₹' + esc(price) + '</div><div id="qrContainer"><div class="loading">Loading...</div></div></div>' +
    '<div class="form-group"><label>UTR</label><input id="payTxn" type="text"></div>' +
    '<div class="form-group"><label>Screenshot *</label><input id="payFile" type="file" accept="image/*"></div>' +
    '<button class="btn btn-success" onclick="window._payUserType=\'Client\';submitPaymentGeneric(clToken,\'' + (appId || ('PLAN_' + planId)) + '\',\'' + esc(price) + '\',\'Plan\',\'Plan Purchase\',\'' + esc(planName) + '\',\'clLoadApps()\')">✅ Submit</button>' +
    '<div id="payMsg" class="message"></div></div>';
  document.getElementById('modalBody').innerHTML = h;
  loadPaymentQR();
}

function clOpenMatchedCandidates(appId) {
  document.getElementById('modalBody').innerHTML = '<div class="loading">Loading candidates...</div>';
  google.script.run.withSuccessHandler(function(r) {
    var cands = (r && r.candidates) || [];
    if (!cands.length) { document.getElementById('modalBody').innerHTML = '<div class="empty">No matched candidates yet.</div>'; return; }
    document.getElementById('modalBody').innerHTML = cands.map(function(c) {
      return '<div class="profile-card"><h3>👤 ' + esc(c.name) + '</h3>' +
        '<div class="profile-row"><b>Mobile:</b><span>' + esc(c.mobile) + '</span></div>' +
        '<div class="profile-row"><b>City:</b><span>' + esc(c.city) + '</span></div>' +
        '<div style="display:flex;gap:8px;margin-top:10px">' +
        '<button class="btn-call btn-sm" onclick="callNumber(\'' + esc(c.mobile) + '\')">📞 Call</button>' +
        '<button class="btn-whatsapp btn-sm" onclick="whatsappNumber(\'' + esc(c.mobile) + '\',\'Hi\')">💬 WhatsApp</button></div></div>';
    }).join('');
  }).clientGetMatchedCandidatesForApp(clToken, appId);
}

function clOpenBranding() {
  google.script.run.withSuccessHandler(function(r) {
    var info = (r && r.info) || {};
    openModal('🎨 Branding', '<div class="preview-step-box"><h4>🎨 ' + esc(info.title || 'Branding') + '</h4><p>' + esc(info.description || '') + '</p></div><button class="btn btn-success" onclick="clOpenApply(\'Branding\')">🎨 Apply Now</button>');
  }).getBrandingInfo();
}

function clOpenBusinessLoan() {
  google.script.run.withSuccessHandler(function(r) {
    var info = (r && r.info) || {};
    openModal('💰 Business Loan', '<div class="preview-step-box"><h4>💰 ' + esc(info.title || 'Business Loan') + '</h4><p>' + esc(info.description || '') + '</p></div><button class="btn btn-success" onclick="clOpenLoanForm()">💰 Apply Now</button>');
  }).getLoanInfo();
}

function clOpenLoanForm() {
  var h = '<div class="info-banner">Business Loan Application</div>' +
    '<div class="form-group"><label>Loan Amount *</label><input id="loanAmount" type="text"></div>' +
    '<div class="form-group"><label>Annual Turnover</label><input id="loanTurnover" type="text"></div>' +
    '<div class="form-group"><label>Collateral Available</label><select id="loanCollateral"><option>No</option><option>Yes</option></select></div>' +
    '<button class="btn btn-success" onclick="google.script.run.withSuccessHandler(function(r){if(r&&r.ok){closeApplyModal();clLoadApps();alert(\'✅ Loan request submitted!\');}}).clientApplyLoan(clToken,{loanAmount:document.getElementById(\'loanAmount\').value,turnover:document.getElementById(\'loanTurnover\').value,collateral:document.getElementById(\'loanCollateral\').value})">Submit Application</button>';
  openModal('💰 Business Loan Application', h);
}

function clOpenFranchiseApply() { clOpenApply('Zeebrev Franchise'); }
function clOpenWallet() { openModal('💰 My Wallet', '<div id="clWalletBox"><div class="loading">Loading...</div></div>'); google.script.run.withSuccessHandler(function(r) { document.getElementById('clWalletBox').innerHTML = '<div class="info-banner">🪙 Balance: ' + ((r && r.coins) || 0) + ' Coins</div>'; }).clientGetWallet(clToken); }
function clOpenPremium() { clOpenPlanSelection(''); }
function clOpenResumeAccess() { openModal('📄 Resume Access', '<div id="raPlans"><div class="loading">Loading...</div></div>'); google.script.run.withSuccessHandler(function(r) { var plans = (r && r.plans) || []; document.getElementById('raPlans').innerHTML = plans.length ? plans.map(function(p) { return '<div class="plan-card"><h3>' + esc(p.planName) + '</h3><div class="plan-price">₹' + esc(p.price) + '</div><div class="plan-features">' + esc(p.features) + '</div></div>'; }).join('') : '<div class="empty">No resume access plans available.</div>'; }).getResumeAccessPlans(); }
function clOpenCandidateAlerts() { openModal('🔔 Candidate Alerts', '<div class="form-group"><label>Required Post / Skill *</label><input id="caPost" type="text"></div><div class="form-group"><label>City</label><input id="caCity" type="text"></div><button class="btn btn-success" onclick="google.script.run.withSuccessHandler(function(){closeApplyModal();alert(\'✅ Alert created!\');}).clientCreateCandidateAlert(clToken,{post:document.getElementById(\'caPost\').value,city:document.getElementById(\'caCity\').value})">Create Alert</button>'); }
function clOpenSubscription() { openModal('💳 Active Subscriptions', '<div id="subPlans"><div class="loading">Loading...</div></div>'); google.script.run.withSuccessHandler(function(r) { var plans = (r && r.subscriptions) || []; document.getElementById('subPlans').innerHTML = plans.length ? plans.map(function(p) { return '<div class="plan-card"><h3>' + esc(p.planName) + '</h3><div class="plan-price">₹' + esc(p.price) + '</div></div>'; }).join('') : '<div class="empty">No active subscription plans.</div>'; }).getActiveSubscriptions(); }
function clOpenCalendar() { openModal('📅 Interview Calendar', '<div id="clCalBox"><div class="loading">Loading...</div></div>'); google.script.run.withSuccessHandler(function(r) { var list = (r && r.interviews) || []; document.getElementById('clCalBox').innerHTML = list.length ? list.map(function(i) { return '<div class="profile-card"><h3>' + esc(i.date) + ' ' + esc(i.time) + '</h3><p>' + esc(i.candidateName || '') + '</p></div>'; }).join('') : '<div class="empty">No scheduled interviews.</div>'; }).getInterviewsForMonth(clToken, currentYear, currentMonth); }
function clOpenAlertTriggers() { openModal('⚡ Alert Matches', '<div id="atBox"><div class="loading">Loading...</div></div>'); google.script.run.withSuccessHandler(function(r) { var list = (r && r.triggers) || []; document.getElementById('atBox').innerHTML = list.length ? list.map(function(t) { return '<div class="profile-card"><h3>' + esc(t.candidateName) + '</h3><p>' + esc(t.post) + '</p></div>'; }).join('') : '<div class="empty">No new alert matches.</div>'; }).clientGetAlertTriggers(clToken); }

/* ---------------- FRANCHISE & AGENCY PORTALS ---------------- */
var fUser = null, fToken = localStorage.getItem('zs_f') || '';
var agUser = null, agToken = localStorage.getItem('zs_ag') || '';

function fSwitch(t) {
  document.getElementById('fTabLogin').classList.toggle('active', t === 'login');
  document.getElementById('fTabReg').classList.toggle('active', t === 'register');
  document.getElementById('fLoginForm').style.display = t === 'login' ? 'block' : 'none';
  document.getElementById('fRegForm').style.display = t === 'register' ? 'block' : 'none';
  if (t === 'register') setTimeout(function() { refreshCaptcha('f'); }, 50);
}

function fDoRegister() {
  var p = {
    name: document.getElementById('fRegName').value.trim(),
    mobile: document.getElementById('fRegMobile').value.trim(),
    email: document.getElementById('fRegEmail').value.trim(),
    password: document.getElementById('fRegPassword').value,
    city: document.getElementById('fRegCity').value.trim(),
    territory: document.getElementById('fRegTerritory').value.trim(),
    captchaToken: captchaCache['f'] || '',
    captchaAnswer: document.getElementById('fRegCaptchaA').value.trim()
  };
  if (!p.name || !p.mobile || !p.email || !p.password) { showMsg('fRegMsg', 'Fill all required fields', 'error'); return; }
  showMsg('fRegMsg', '⏳ Creating...', 'info');
  google.script.run.withSuccessHandler(function(r) {
    if (!r || !r.ok) { showMsg('fRegMsg', r.message || 'Failed', 'error'); refreshCaptcha('f'); return; }
    showMsg('fRegMsg', '✅ Franchise Account Created!', 'success');
    setTimeout(function() { fSwitch('login'); document.getElementById('fLoginMobile').value = p.mobile; }, 1800);
  }).franchRegister(p);
}

function fDoLogin() {
  var m = document.getElementById('fLoginMobile').value.trim();
  var p = document.getElementById('fLoginPassword').value;
  if (!m || !p) { showMsg('fLoginMsg', 'Required', 'error'); return; }
  showMsg('fLoginMsg', '⏳ Logging in...', 'info');
  google.script.run.withSuccessHandler(function(r) {
    if (!r || !r.ok) { showMsg('fLoginMsg', r.message || 'Failed', 'error'); return; }
    localStorage.setItem('zs_f', r.token);
    fToken = r.token; fUser = r.user;
    document.getElementById('fWelcome').textContent = 'Hi, ' + fUser.name + '!';
    document.getElementById('fCoinsMini').textContent = '🪙 ' + (fUser.coins || 100);
    showScreen('franchDash');
  }).franchLogin(m, p);
}

function fLogout() { google.script.run.withSuccessHandler(function() { localStorage.removeItem('zs_f'); location.reload(); }).franchLogout(fToken); }
function fOpenPlans() { openModal('💎 Franchise Plans', '<div id="fPlanBox"><div class="loading">Loading...</div></div>'); google.script.run.withSuccessHandler(function(r) { var plans = (r && r.plans) || []; document.getElementById('fPlanBox').innerHTML = plans.length ? plans.map(function(p) { return '<div class="plan-card"><h3>' + esc(p.planName) + '</h3><div class="plan-price">₹' + esc(p.price) + '</div><div class="plan-features">' + esc(p.features) + '</div></div>'; }).join('') : '<div class="empty">No plans available.</div>'; }).getFranchisePlans(); }
function fOpenSubFranchises() { openModal('🌐 Sub-Franchises', '<div id="fSubBox"><div class="loading">Loading...</div></div>'); google.script.run.withSuccessHandler(function(r) { var list = (r && r.subFranchises) || []; document.getElementById('fSubBox').innerHTML = list.length ? list.map(function(s) { return '<div class="profile-card"><h3>' + esc(s.name) + '</h3><p>' + esc(s.city) + '</p></div>'; }).join('') : '<div class="empty">No sub-franchises added yet.</div>'; }).franchGetMySubFranchises(fToken); }
function fOpenTerritories() { openModal('🗺️ Territories', '<div id="fTerBox"><div class="loading">Loading...</div></div>'); google.script.run.withSuccessHandler(function(r) { var list = (r && r.territories) || []; document.getElementById('fTerBox').innerHTML = list.length ? list.map(function(t) { return '<div class="profile-card"><h3>' + esc(t.area || t.city) + '</h3></div>'; }).join('') : '<div class="empty">No territories assigned yet.</div>'; }).franchGetMyTerritories(fToken); }
function fOpenCommissions() { openModal('💵 Commissions', '<div id="fComBox"><div class="loading">Loading...</div></div>'); google.script.run.withSuccessHandler(function(r) { var list = (r && r.commissions) || []; document.getElementById('fComBox').innerHTML = list.length ? list.map(function(c) { return '<div class="profile-card"><h3>₹' + esc(c.amount) + '</h3><p>' + esc(c.status) + '</p></div>'; }).join('') : '<div class="empty">No commission records yet.</div>'; }).franchGetMyCommissions(fToken); }
function fOpenWallet() { openModal('💰 My Wallet', '<div id="fWalBox"><div class="loading">Loading...</div></div>'); google.script.run.withSuccessHandler(function(r) { document.getElementById('fWalBox').innerHTML = '<div class="info-banner">🪙 Balance: ' + ((r && r.coins) || 0) + ' Coins</div>'; }).franchGetWallet(fToken); }
function fOpenTargets() { openModal('🎯 Targets', '<div id="fTarBox"><div class="loading">Loading...</div></div>'); google.script.run.withSuccessHandler(function(r) { var list = (r && r.targets) || []; document.getElementById('fTarBox').innerHTML = list.length ? list.map(function(t) { return '<div class="profile-card"><h3>' + esc(t.title) + '</h3></div>'; }).join('') : '<div class="empty">No active targets.</div>'; }).franchGetMyTargets(fToken); }
function fOpenMarketing() { openModal('📢 Marketing Kit', '<div id="fMktBox"><div class="loading">Loading...</div></div>'); google.script.run.withSuccessHandler(function(r) { var list = (r && r.kit) || []; document.getElementById('fMktBox').innerHTML = list.length ? list.map(function(k) { return '<div class="profile-card"><h3>' + esc(k.title) + '</h3></div>'; }).join('') : '<div class="empty">Marketing materials coming soon.</div>'; }).franchGetMarketingKit(fToken); }
function fOpenTrainingVideos() { openModal('📚 Franchise Training', '<div id="fVidBox"><div class="loading">Loading...</div></div>'); google.script.run.withSuccessHandler(function(r) { var list = (r && r.videos) || []; document.getElementById('fVidBox').innerHTML = list.length ? list.map(function(v) { return '<div class="profile-card"><h3>' + esc(v.title) + '</h3></div>'; }).join('') : '<div class="empty">Training videos coming soon.</div>'; }).franchGetTrainingVideos(fToken); }
function fOpenReports() { openModal('📊 Reports', '<div class="info-banner">Franchise performance reports are synced automatically with your territory dashboard.</div>'); }

function agSwitch(t) {
  document.getElementById('agTabLogin').classList.toggle('active', t === 'login');
  document.getElementById('agTabReg').classList.toggle('active', t === 'register');
  document.getElementById('agLoginForm').style.display = t === 'login' ? 'block' : 'none';
  document.getElementById('agRegForm').style.display = t === 'register' ? 'block' : 'none';
  if (t === 'register') setTimeout(function() { refreshCaptcha('ag'); }, 50);
}

function agDoRegister() {
  var p = {
    companyName: document.getElementById('agRegCompany').value.trim(),
    contactPerson: document.getElementById('agRegContact').value.trim(),
    mobile: document.getElementById('agRegMobile').value.trim(),
    email: document.getElementById('agRegEmail').value.trim(),
    password: document.getElementById('agRegPassword').value,
    city: document.getElementById('agRegCity').value.trim(),
    gstNumber: document.getElementById('agRegGST').value.trim(),
    captchaToken: captchaCache['ag'] || '',
    captchaAnswer: document.getElementById('agRegCaptchaA').value.trim()
  };
  if (!p.companyName || !p.mobile || !p.email || !p.password) { showMsg('agRegMsg', 'Fill all required fields', 'error'); return; }
  showMsg('agRegMsg', '⏳ Creating...', 'info');
  google.script.run.withSuccessHandler(function(r) {
    if (!r || !r.ok) { showMsg('agRegMsg', r.message || 'Failed', 'error'); refreshCaptcha('ag'); return; }
    showMsg('agRegMsg', '✅ Agency Account Created!', 'success');
    setTimeout(function() { agSwitch('login'); document.getElementById('agLoginMobile').value = p.mobile; }, 1800);
  }).agencyRegister(p);
}

function agDoLogin() {
  var m = document.getElementById('agLoginMobile').value.trim();
  var p = document.getElementById('agLoginPassword').value;
  if (!m || !p) { showMsg('agLoginMsg', 'Required', 'error'); return; }
  showMsg('agLoginMsg', '⏳ Logging in...', 'info');
  google.script.run.withSuccessHandler(function(r) {
    if (!r || !r.ok) { showMsg('agLoginMsg', r.message || 'Failed', 'error'); return; }
    localStorage.setItem('zs_ag', r.token);
    agToken = r.token; agUser = r.user;
    document.getElementById('agWelcome').textContent = 'Hi, ' + (agUser.contactPerson || agUser.companyName) + '!';
    document.getElementById('agCoinsMini').textContent = '🪙 ' + (agUser.coins || 100);
    showScreen('agencyDash');
    agOpenMyApplications();
  }).agencyLogin(m, p);
}

function agLogout() { google.script.run.withSuccessHandler(function() { localStorage.removeItem('zs_ag'); location.reload(); }).agencyLogout(agToken); }
function agOpenBulkApply() { openModal('📦 Bulk Hiring Request', '<div class="form-group"><label>Job Role / Post *</label><input id="agRole" type="text"></div><div class="form-group"><label>Number of Candidates (10-100) *</label><input id="agCount" type="number" value="10"></div><button class="btn btn-success" onclick="google.script.run.withSuccessHandler(function(){closeApplyModal();agOpenMyApplications();}).agencyBulkApply(agToken,{post:document.getElementById(\'agRole\').value,count:document.getElementById(\'agCount\').value})">Submit Bulk Request</button>'); }
function agOpenMyApplications() { var box = document.getElementById('agAppsList'); if (!box) return; box.innerHTML = '<div class="loading">Loading...</div>'; google.script.run.withSuccessHandler(function(r) { var list = (r && r.applications) || []; box.innerHTML = list.length ? list.map(function(a) { return '<div class="app-item"><div class="app-item-head"><h4>📦 ' + esc(a.post || 'Bulk Request') + '</h4><span class="badge">' + esc(a.status || 'Pending') + '</span></div></div>'; }).join('') : '<div class="empty">No bulk applications yet.</div>'; }).agencyGetMyApplications(agToken); }
function agOpenPlans() { openModal('💎 Agency Plans', '<div id="agPlanBox"><div class="loading">Loading...</div></div>'); google.script.run.withSuccessHandler(function(r) { var plans = (r && r.plans) || []; document.getElementById('agPlanBox').innerHTML = plans.length ? plans.map(function(p) { return '<div class="plan-card"><h3>' + esc(p.planName) + '</h3><div class="plan-price">₹' + esc(p.price) + '</div><div class="plan-features">' + esc(p.features) + '</div></div>'; }).join('') : '<div class="empty">No agency plans available.</div>'; }).getAgencyPlans(); }
function agOpenWallet() { openModal('💰 Agency Wallet', '<div id="agWalBox"><div class="loading">Loading...</div></div>'); google.script.run.withSuccessHandler(function(r) { document.getElementById('agWalBox').innerHTML = '<div class="info-banner">🪙 Balance: ' + ((r && r.coins) || 0) + ' Coins</div>'; }).agencyGetWallet(agToken); }

/* ---------------- ADMIN PORTAL ---------------- */
var _pendingAdmin2FA = { username: '', otpKey: '' };
var aToken = localStorage.getItem('zs_a') || '';
var aRole = '';

function aDoLogin() {
  var u = document.getElementById('aLoginUser').value.trim();
  var p = document.getElementById('aLoginPass').value;
  if (!u || !p) { showMsg('aLoginMsg', 'Required', 'error'); return; }
  showMsg('aLoginMsg', '⏳ Logging in...', 'info');
  google.script.run.withSuccessHandler(function(r) {
    if (!r || !r.ok) { showMsg('aLoginMsg', r.message || 'Failed', 'error'); return; }
    if (r.needs2FA) {
      _pendingAdmin2FA.username = r.username;
      _pendingAdmin2FA.otpKey = r.otpKey;
      showMsg('aLoginMsg', '✅ ' + r.message, 'success');
      document.getElementById('adminLoginStep1').style.display = 'none';
      document.getElementById('adminLoginStep2').style.display = 'block';
      return;
    }
    localStorage.setItem('zs_a', r.token);
    aToken = r.token;
    aRole = String(r.user.role || 'Admin').trim();
    document.getElementById('aRoleBanner').innerHTML = aRole + ' Access';
    showScreen('adminDash');
    aShowHome();
    aLoadQuickStats();
    aLoadCharts();
  }).adminLogin(u, p);
}

function aVerify2FA() {
  var otp = document.getElementById('a2FAOTP').value.trim();
  if (otp.length !== 6) { showMsg('a2FAMsg', '6-digit OTP required', 'error'); return; }
  showMsg('a2FAMsg', '⏳ Verifying...', 'info');
  google.script.run.withSuccessHandler(function(r) {
    if (!r || !r.ok) { showMsg('a2FAMsg', r.message || 'Invalid OTP', 'error'); return; }
    localStorage.setItem('zs_a', r.token);
    aToken = r.token;
    aRole = String(r.user.role || 'Admin').trim();
    document.getElementById('aRoleBanner').innerHTML = aRole + ' Access';
    document.getElementById('adminLoginStep1').style.display = 'block';
    document.getElementById('adminLoginStep2').style.display = 'none';
    showScreen('adminDash');
    aShowHome();
    aLoadQuickStats();
    aLoadCharts();
  }).adminVerify2FA(_pendingAdmin2FA.username, _pendingAdmin2FA.otpKey, otp);
}

function aBackToLogin() {
  document.getElementById('adminLoginStep1').style.display = 'block';
  document.getElementById('adminLoginStep2').style.display = 'none';
}

function aLogout() { google.script.run.withSuccessHandler(function() { localStorage.removeItem('zs_a'); location.reload(); }).adminLogout(aToken); }
function aShowHome() { document.getElementById('adminHomeView').style.display = 'block'; document.getElementById('adminTabView').style.display = 'none'; }
function aCloseTab() { aShowHome(); window.scrollTo(0, 0); }

function aLoadQuickStats() {
  var box = document.getElementById('aQuickStats');
  if (!box) return;
  google.script.run.withSuccessHandler(function(r) {
    if (!r || !r.ok) { box.innerHTML = '<div class="empty">Failed</div>'; return; }
    var s = r.stats;
    box.innerHTML =
      statCard('👤 Candidates', s.candidates) +
      statCard('🏢 Clients', s.clients) +
      statCard('🚀 Franchises', s.franchises) +
      statCard('💼 Agencies', s.agencies) +
      statCard('🏢 Companies', s.companies) +
      statCard('📋 Candidate Apps', s.candidateApps);
  }).adminGetStats(aToken);
}

function statCard(l, v) { return '<div class="stat-card"><div class="stat-label">' + esc(l) + '</div><div class="stat-value">' + (v || 0) + '</div></div>'; }

function aLoadCharts() {
  var container = document.getElementById('aChartsSection');
  if (!container) return;
  google.script.run.withSuccessHandler(function(r) {
    if (!r || !r.ok) { container.innerHTML = ''; return; }
    var charts = r.charts || {};
    var h = '';
    if (charts.monthlyRevenue && charts.monthlyRevenue.length) {
      var maxRev = Math.max.apply(null, charts.monthlyRevenue.map(function(x) { return x.amount; })) || 1;
      h += '<div class="chart-container"><div class="chart-title">💰 Monthly Revenue (Last 12 months)</div><div class="bar-chart">';
      charts.monthlyRevenue.forEach(function(x) {
        var pct = Math.max(4, Math.round((x.amount / maxRev) * 100));
        h += '<div class="bar-col"><div class="bar-value">₹' + (x.amount > 999 ? Math.round(x.amount / 1000) + 'k' : x.amount) + '</div>' +
          '<div class="bar-rect" style="height:' + pct + '%"></div><div class="bar-label">' + esc(x.month.split(' ')[0]) + '</div></div>';
      });
      h += '</div></div>';
    }
    container.innerHTML = h;
  }).adminGetDashboardCharts(aToken);
}

function aOpenTab(tab) {
  document.getElementById('adminHomeView').style.display = 'none';
  document.getElementById('adminTabView').style.display = 'block';
  document.getElementById('adminContentTitle').textContent = 'Section: ' + tab;
  document.getElementById('adminContentBody').innerHTML = '<div class="loading">Loading ' + esc(tab) + '...</div>';
  google.script.run.withSuccessHandler(function(r) {
    document.getElementById('adminContentBody').innerHTML = '<pre style="white-space:pre-wrap;font-size:12px;color:var(--text2);background:#0b0f17;padding:16px;border-radius:12px;border:1px solid #374151">' + esc(JSON.stringify(r, null, 2)) + '</pre>';
  }).adminGetAll(aToken, tab);
}

/* ---------------- CHATBOT ---------------- */
function toggleChat() {
  document.getElementById('chatWindow').classList.toggle('show');
}

function quickChat(msg) {
  document.getElementById('chatInput').value = msg;
  sendChat();
}

function sendChat() {
  var inp = document.getElementById('chatInput');
  var msg = inp.value.trim();
  if (!msg) return;
  inp.value = '';
  var body = document.getElementById('chatBody');
  body.innerHTML += '<div class="chat-msg user"><div class="chat-bubble">' + esc(msg) + '</div></div>';
  body.scrollTop = body.scrollHeight;
  google.script.run.withSuccessHandler(function(r) {
    var reply = (r && r.reply) || 'Dhanyavaad! Humari team jald hi aapse sampark karegi.';
    body.innerHTML += '<div class="chat-msg bot"><div class="chat-bubble">' + esc(reply) + '</div></div>';
    body.scrollTop = body.scrollHeight;
  }).chatbotMessage(msg, currentLang);
}

/* ---------------- INITIALIZATION ---------------- */
window.addEventListener('DOMContentLoaded', function() {
  initDarkMode();
  checkCookieBanner();
  var fy = document.getElementById('footerYear');
  if (fy) fy.textContent = currentYear;
  var lb = document.getElementById('langBtn');
  if (lb) lb.textContent = currentLang.toUpperCase();

  loadMasterData(function() {
    var cg = document.getElementById('cRegGender');
    if (cg) cg.innerHTML = buildDropdownOptions('Gender');
    var cct = document.getElementById('clRegCompanyType');
    if (cct) cct.innerHTML = buildDropdownOptions('Company Type');
    var ci = document.getElementById('clRegIndustry');
    if (ci) ci.innerHTML = buildDropdownOptions('Industry');
  });

  loadStates(function() {
    var cs = document.getElementById('cRegState');
    if (cs) cs.innerHTML = buildStateOptions();
    var cls = document.getElementById('clRegState');
    if (cls) cls.innerHTML = buildStateOptions();
  });

  loadAllCities();
  loadAllAreas();
  checkAdminAccess();
});