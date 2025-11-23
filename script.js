// Configuration
const API_BASE_URL = 'http://localhost:5000';
let uploadedFilename = '';
let uploadedOriginalName = '';

// DOM Content Loaded
document.addEventListener('DOMContentLoaded', function() {
    // Initialize elements
    const analyzeBtn = document.getElementById('analyzeBtn');
    const signUpButton = document.getElementById('signUpButton');
    const signupModal = document.getElementById('signupModal');
    const signupForm = document.getElementById('signupForm');
    //const createBtn = document.getElementById('createBtn');
    //const templateBtn = document.getElementById('templateBtn');
    const resumeUpload = document.getElementById('resumeUpload');
    const uploadBtn = document.getElementById('uploadBtn');
    const analyzeSubmitBtn = document.getElementById('analyzeSubmitBtn');
    const questionSubmitBtn = document.getElementById('questionSubmitBtn');
    const togglePassword = document.querySelector('.toggle-password');
    const getStartedBtn = document.getElementById('getStartedBtn');

    // Event listeners
    if (analyzeBtn) analyzeBtn.addEventListener('click', showAnalyzePage);
    if (signUpButton) signUpButton.addEventListener('click', () => showModal('signupModal'));
    if (signupForm) signupForm.addEventListener('submit', handleSignup);
    if (uploadBtn) uploadBtn.addEventListener('click', uploadResume);
    if (analyzeSubmitBtn) analyzeSubmitBtn.addEventListener('click', analyzeResume);
    if (questionSubmitBtn) questionSubmitBtn.addEventListener('click', askQuestion);
    if (getStartedBtn) getStartedBtn.addEventListener('click', () => showModal('getStartedModal'));
    if (createBtn) createBtn.addEventListener('click', () => alert('Create resume functionality'));
    if (templateBtn) templateBtn.addEventListener('click', () => alert('Template selection'));
    if (togglePassword) togglePassword.addEventListener('click', togglePasswordVisibility);

    // Close modals when clicking outside
    document.querySelectorAll('.modal-overlay').forEach(modal => {
        modal.addEventListener('click', function(e) {
            if (e.target === this) {
                this.style.display = 'none';
                document.body.style.overflow = 'auto';
            }
        });
    });
});

// Show analyze page
function showAnalyzePage() {
    const analyzePage = document.getElementById('analyzePage');
    const uploadStatus = document.getElementById('uploadStatus');
    const answerDisplay = document.getElementById('answerDisplay');
    
    if (analyzePage) analyzePage.style.display = 'flex';
    if (uploadStatus) uploadStatus.textContent = '';
    if (answerDisplay) answerDisplay.textContent = '';
    document.body.style.overflow = 'hidden';
}

// Modal functions
function showModal(modalId) {
    const modal = document.getElementById(modalId);
    if (modal) {
        modal.style.display = 'flex';
        document.body.style.overflow = 'hidden';
    }
}

function closeModal(modalId) {
    const modal = document.getElementById(modalId);
    if (modal) {
        modal.style.display = 'none';
        document.body.style.overflow = 'auto';
    }
}

function closePage(pageId) {
    const page = document.getElementById(pageId);
    if (page) {
        page.style.display = 'none';
        document.body.style.overflow = 'auto';
    }
}

function refreshPage() {
    window.location.reload();
}

// Handle signup
async function handleSignup(event) {
    event.preventDefault();
    
    const name = document.getElementById('name').value.trim();
    const email = document.getElementById('email').value.trim();
    const password = document.getElementById('password').value;
    const statusDisplay = document.getElementById('signupStatus');
    const submitBtn = document.getElementById('signupSubmitBtn');
    
    // Validate inputs
    if (!name || !email || !password) {
        showStatus('Please fill in all fields', 'error');
        return;
    }
    
    if (password.length < 8) {
        showStatus('Password must be at least 8 characters', 'error');
        return;
    }
    
    if (!validateEmail(email)) {
        showStatus('Please enter a valid email address', 'error');
        return;
    }
    
    // Disable button during submission
    submitBtn.disabled = true;
    submitBtn.textContent = 'Creating Account...';
    
    try {
        const response = await fetch(`${API_BASE_URL}/signup`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ 
                name, 
                email, 
                password 
            })
        });
        
        const data = await response.json();
        
        if (!response.ok) {
            throw new Error(data.error || 'Signup failed. Please try again.');
        }
        
        // Successful signup
        showStatus('Account created successfully! Redirecting...', 'success');
        
        // Store user session
        localStorage.setItem('user', JSON.stringify(data.user));
        localStorage.setItem('token', data.token);
        
        // Redirect after delay
        setTimeout(() => {
            window.location.href = '/dashboard.html';
        }, 1500);
        
    } catch (error) {
        console.error('Signup error:', error);
        showStatus(error.message, 'error');
    } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = 'Create Account';
    }
}

// Upload resume
async function uploadResume() {
    const fileInput = document.getElementById('resumeUpload');
    const statusDisplay = document.getElementById('uploadStatus');
    
    if (!fileInput || !statusDisplay) {
        showAlert('System error. Please refresh the page.', 'error');
        return;
    }
    
    if (!fileInput.files || !fileInput.files.length) {
        showAlert('Please select a file first', 'error');
        return;
    }
    
    const file = fileInput.files[0];
    if (file.size > 5 * 1024 * 1024) {
        showAlert('File size exceeds 5MB limit', 'error');
        return;
    }
    
    const formData = new FormData();
    formData.append('resume', file);
    
    statusDisplay.textContent = 'Uploading...';
    statusDisplay.style.color = '#4B3D77';
    
    try {
        const response = await fetch(`${API_BASE_URL}/upload`, {
            method: 'POST',
            body: formData
        });
        
        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.error || 'Upload failed');
        }
        
        const result = await response.json();
        uploadedFilename = result.filename;
        uploadedOriginalName = result.original_name || file.name;
        
        statusDisplay.innerHTML = `✅ Uploaded: <strong>${uploadedOriginalName}</strong>`;
        statusDisplay.style.color = 'var(--success-color)';
    } catch (error) {
        console.error('Upload error:', error);
        statusDisplay.textContent = 'Error: ' + (error.message || 'Upload failed. Make sure: 1) Flask server is running, 2) You accessed via http://localhost');
        statusDisplay.style.color = 'var(--error-color)';
    }
}

// Analyze resume
async function analyzeResume() {
    const answerDisplay = document.getElementById('answerDisplay');
    
    if (!answerDisplay) {
        showAlert('System error. Please refresh the page.', 'error');
        return;
    }
    
    if (!uploadedFilename) {
        showAlert('Please upload a resume first', 'error');
        return;
    }
    
    answerDisplay.innerHTML = '<p class="loading">Analyzing your resume...</p>';
    
    try {
        const response = await fetch(`${API_BASE_URL}/analyze`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ filename: uploadedFilename })
        });
        
        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.error || 'Analysis failed');
        }
        
        const result = await response.json();
        const formattedAnalysis = result.analysis.replace(/\n/g, '<br>');
        answerDisplay.innerHTML = `
            <h3>Analysis Results:</h3>
            <div class="analysis-result">${formattedAnalysis}</div>
        `;
    } catch (error) {
        console.error('Analysis error:', error);
        answerDisplay.innerHTML = `<p class="error">Error: ${error.message || 'Failed to analyze resume. Please try again.'}</p>`;
    }
}

// Ask question about resume
async function askQuestion() {
    const questionInput = document.getElementById('questionInput');
    const answerDisplay = document.getElementById('answerDisplay');
    
    if (!questionInput || !answerDisplay) {
        showAlert('System error. Please refresh the page.', 'error');
        return;
    }
    
    const question = questionInput.value.trim();
    
    if (!uploadedFilename) {
        showAlert('Please upload a resume first', 'error');
        return;
    }
    
    if (!question) {
        showAlert('Please enter a question', 'error');
        return;
    }
    
    answerDisplay.innerHTML = '<p class="loading">Processing your question...</p>';
    
    try {
        const response = await fetch(`${API_BASE_URL}/qna`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                filename: uploadedFilename,
                question: question
            })
        });
        
        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.error || 'Failed to get answer');
        }
        
        const result = await response.json();
        answerDisplay.innerHTML = `
            <div class="question-answer">
                <h3>Your Question:</h3>
                <p>${question}</p>
                <h3>Answer:</h3>
                <p>${result.answer.replace(/\n/g, '<br>')}</p>
            </div>
        `;
    } catch (error) {
        console.error('Q&A error:', error);
        answerDisplay.innerHTML = `<p class="error">Error: ${error.message || 'Failed to process question. Please try again.'}</p>`;
    }
}

// Helper functions
function showStatus(message, type) {
    const statusDisplay = document.getElementById('signupStatus');
    if (statusDisplay) {
        statusDisplay.textContent = message;
        statusDisplay.className = `status-message ${type}`;
    }
}

function validateEmail(email) {
    const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return re.test(email);
}

function showAlert(message, type) {
    const alertDiv = document.createElement('div');
    alertDiv.className = `alert ${type}`;
    alertDiv.textContent = message;
    
    document.body.appendChild(alertDiv);
    
    setTimeout(() => {
        alertDiv.remove();
    }, 3000);
}

function togglePasswordVisibility() {
    const passwordInput = document.getElementById('password');
    const toggleIcon = document.querySelector('.toggle-password');
    
    if (passwordInput && toggleIcon) {
        if (passwordInput.type === 'password') {
            passwordInput.type = 'text';
            toggleIcon.classList.remove('fa-eye');
            toggleIcon.classList.add('fa-eye-slash');
        } else {
            passwordInput.type = 'password';
            toggleIcon.classList.remove('fa-eye-slash');
            toggleIcon.classList.add('fa-eye');
        }
    }
}

// Social login functions
function signInWithGoogle() {
    alert('Google sign-in would be implemented here');
    // window.location.href = `${API_BASE_URL}/auth/google`;
}

function signInWithLinkedIn() {
    alert('LinkedIn sign-in would be implemented here');
    // window.location.href = `${API_BASE_URL}/auth/linkedin`;
}

function showLoginModal() {
    alert('Login modal would appear here');
    closeModal('signupModal');
}