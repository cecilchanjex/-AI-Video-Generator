// Main JavaScript for AI Video Generator

let currentVideoId = null;
let videoSocket = null;

// Initialize when document is ready
document.addEventListener('DOMContentLoaded', function() {
    initializeSocketIO();
    initializeEventListeners();
    initializeTooltips();
});

// Socket.IO initialization
function initializeSocketIO() {
    videoSocket = io();
    
    videoSocket.on('connect', function() {
        console.log('Connected to server');
        showToast('Connected to server', 'success');
    });
    
    videoSocket.on('disconnect', function() {
        console.log('Disconnected from server');
        showToast('Disconnected from server', 'warning');
    });
    
    videoSocket.on('video_progress', function(data) {
        if (data.video_id === currentVideoId) {
            updateProgress(data.progress, data.message);
        }
    });
    
    videoSocket.on('video_complete', function(data) {
        if (data.video_id === currentVideoId) {
            completeGeneration(data);
        }
    });
    
    videoSocket.on('video_error', function(data) {
        if (data.video_id === currentVideoId) {
            showError(data.message);
        }
    });
}

// Initialize event listeners
function initializeEventListeners() {
    // Video generation form
    const videoForm = document.getElementById('videoForm');
    if (videoForm) {
        videoForm.addEventListener('submit', handleVideoGeneration);
    }
    
    // Subscription form
    const subscriptionForm = document.getElementById('subscriptionForm');
    if (subscriptionForm) {
        subscriptionForm.addEventListener('submit', function(e) {
            e.preventDefault();
            verifySubscription();
        });
    }
    
    // Form validation
    setupFormValidation();
}

// Initialize Bootstrap tooltips
function initializeTooltips() {
    const tooltipTriggerList = [].slice.call(document.querySelectorAll('[data-bs-toggle="tooltip"]'));
    tooltipTriggerList.map(function(tooltipTriggerEl) {
        return new bootstrap.Tooltip(tooltipTriggerEl);
    });
}

// Handle video generation form submission
async function handleVideoGeneration(event) {
    event.preventDefault();
    
    const form = event.target;
    const formData = new FormData(form);
    
    const data = {
        prompt: formData.get('prompt').trim(),
        duration: parseInt(formData.get('duration')),
        fps: parseInt(formData.get('fps')),
        quality: formData.get('quality')
    };
    
    // Validate form data
    if (!data.prompt) {
        showError('Please enter a video description');
        return;
    }
    
    if (data.prompt.length < 10) {
        showError('Please provide a more detailed description (at least 10 characters)');
        return;
    }
    
    try {
        // Disable form and show loading
        setFormLoading(true);
        
        const response = await fetch('/generate_video', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(data)
        });
        
        const result = await response.json();
        
        if (response.ok) {
            currentVideoId = result.video_id;
            showProgress();
            showToast(result.message, 'success');
        } else {
            throw new Error(result.error || 'Failed to start video generation');
        }
        
    } catch (error) {
        console.error('Error generating video:', error);
        showError(error.message);
        setFormLoading(false);
    }
}

// Show subscription modal
function showSubscriptionModal() {
    const modal = new bootstrap.Modal(document.getElementById('subscriptionModal'));
    modal.show();
}

// Verify YouTube subscription
async function verifySubscription() {
    const channelUrl = document.getElementById('channelUrl').value.trim();
    
    if (!channelUrl) {
        showError('Please enter your YouTube channel URL');
        return;
    }
    
    // Basic URL validation
    if (!channelUrl.includes('youtube.com')) {
        showError('Please enter a valid YouTube channel URL');
        return;
    }
    
    try {
        // Show loading state
        const verifyBtn = event.target;
        const originalText = verifyBtn.innerHTML;
        verifyBtn.innerHTML = '<i class="fas fa-spinner fa-spin me-1"></i> Verifying...';
        verifyBtn.disabled = true;
        
        const response = await fetch('/verify_subscription', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ channel_url: channelUrl })
        });
        
        const result = await response.json();
        
        if (response.ok) {
            if (result.subscribed) {
                showToast('Subscription verified successfully! Page will reload to update features.', 'success');
                setTimeout(() => {
                    window.location.reload();
                }, 2000);
            } else {
                showError(result.message);
            }
        } else {
            throw new Error(result.error || 'Failed to verify subscription');
        }
        
        // Hide modal
        const modal = bootstrap.Modal.getInstance(document.getElementById('subscriptionModal'));
        modal.hide();
        
    } catch (error) {
        console.error('Error verifying subscription:', error);
        showError(error.message);
    } finally {
        // Restore button state
        const verifyBtn = document.querySelector('#subscriptionModal .btn-primary');
        verifyBtn.innerHTML = '<i class="fas fa-check me-1"></i> Verify Subscription';
        verifyBtn.disabled = false;
    }
}

// Update progress bar
function updateProgress(progress, message) {
    const progressBar = document.getElementById('progressBar');
    const progressMessage = document.getElementById('progressMessage');
    
    if (progressBar && progressMessage) {
        progressBar.style.width = `${progress}%`;
        progressBar.textContent = `${progress}%`;
        progressMessage.textContent = message;
        
        // Add animation class
        if (progress > 0) {
            progressBar.classList.add('progress-bar-animated');
        }
    }
}

// Complete video generation
function completeGeneration(data) {
    updateProgress(100, data.message);
    
    setTimeout(() => {
        hideProgress();
        setFormLoading(false);
        showToast('Video generated successfully! Check your recent videos.', 'success');
        
        // Optionally refresh the page to show the new video
        setTimeout(() => {
            window.location.reload();
        }, 2000);
        
    }, 1000);
}

// Show progress section
function showProgress() {
    const progressSection = document.getElementById('progressSection');
    if (progressSection) {
        progressSection.style.display = 'block';
        progressSection.classList.add('slide-in');
        
        // Reset progress
        updateProgress(0, 'Initializing...');
    }
}

// Hide progress section
function hideProgress() {
    const progressSection = document.getElementById('progressSection');
    if (progressSection) {
        progressSection.style.display = 'none';
        progressSection.classList.remove('slide-in');
    }
}

// Set form loading state
function setFormLoading(loading) {
    const generateBtn = document.getElementById('generateBtn');
    const form = document.getElementById('videoForm');
    
    if (generateBtn) {
        if (loading) {
            generateBtn.innerHTML = '<i class="fas fa-spinner fa-spin me-2"></i> Generating...';
            generateBtn.disabled = true;
            generateBtn.classList.add('animate-pulse');
        } else {
            generateBtn.innerHTML = '<i class="fas fa-magic me-2"></i> Generate Video';
            generateBtn.disabled = false;
            generateBtn.classList.remove('animate-pulse');
        }
    }
    
    if (form) {
        const inputs = form.querySelectorAll('input, select, textarea');
        inputs.forEach(input => {
            input.disabled = loading;
        });
    }
}

// Show error message
function showError(message) {
    showToast(message, 'danger');
    hideProgress();
    setFormLoading(false);
}

// Show toast notification
function showToast(message, type = 'info') {
    // Create toast element
    const toastId = 'toast-' + Date.now();
    const toastHtml = `
        <div id="${toastId}" class="toast align-items-center text-white bg-${type} border-0" role="alert">
            <div class="d-flex">
                <div class="toast-body">
                    <i class="fas fa-${getIconForType(type)} me-2"></i>
                    ${message}
                </div>
                <button type="button" class="btn-close btn-close-white me-2 m-auto" data-bs-dismiss="toast"></button>
            </div>
        </div>
    `;
    
    // Create toast container if it doesn't exist
    let toastContainer = document.getElementById('toast-container');
    if (!toastContainer) {
        toastContainer = document.createElement('div');
        toastContainer.id = 'toast-container';
        toastContainer.className = 'toast-container position-fixed top-0 end-0 p-3';
        toastContainer.style.zIndex = '9999';
        document.body.appendChild(toastContainer);
    }
    
    // Add toast to container
    toastContainer.insertAdjacentHTML('beforeend', toastHtml);
    
    // Initialize and show toast
    const toastElement = document.getElementById(toastId);
    const toast = new bootstrap.Toast(toastElement, {
        autohide: true,
        delay: type === 'danger' ? 8000 : 5000
    });
    
    toast.show();
    
    // Remove toast element after it's hidden
    toastElement.addEventListener('hidden.bs.toast', () => {
        toastElement.remove();
    });
}

// Get icon for toast type
function getIconForType(type) {
    const icons = {
        'success': 'check-circle',
        'danger': 'exclamation-triangle',
        'warning': 'exclamation-triangle',
        'info': 'info-circle',
        'primary': 'info-circle'
    };
    return icons[type] || 'info-circle';
}

// Setup form validation
function setupFormValidation() {
    const forms = document.querySelectorAll('.needs-validation');
    
    Array.from(forms).forEach(form => {
        form.addEventListener('submit', event => {
            if (!form.checkValidity()) {
                event.preventDefault();
                event.stopPropagation();
            }
            form.classList.add('was-validated');
        });
    });
    
    // Real-time validation for prompt length
    const promptTextarea = document.getElementById('prompt');
    if (promptTextarea) {
        promptTextarea.addEventListener('input', function() {
            const length = this.value.trim().length;
            const minLength = 10;
            
            if (length > 0 && length < minLength) {
                this.setCustomValidity(`Please enter at least ${minLength} characters`);
                this.classList.add('is-invalid');
            } else {
                this.setCustomValidity('');
                this.classList.remove('is-invalid');
                if (length >= minLength) {
                    this.classList.add('is-valid');
                }
            }
        });
    }
}

// Utility function to format time
function formatTime(seconds) {
    const minutes = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${minutes}:${secs.toString().padStart(2, '0')}`;
}

// Utility function to copy text to clipboard
async function copyToClipboard(text) {
    try {
        await navigator.clipboard.writeText(text);
        showToast('Copied to clipboard!', 'success');
    } catch (error) {
        console.error('Failed to copy to clipboard:', error);
        showToast('Failed to copy to clipboard', 'danger');
    }
}

// Handle window resize for responsive adjustments
window.addEventListener('resize', function() {
    // Adjust any responsive elements if needed
    const progressSection = document.getElementById('progressSection');
    if (progressSection && progressSection.style.display !== 'none') {
        // Ensure progress section remains visible and properly sized
        progressSection.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
});

// Handle page visibility change to pause/resume updates
document.addEventListener('visibilitychange', function() {
    if (document.hidden) {
        console.log('Page hidden - reducing update frequency');
    } else {
        console.log('Page visible - resuming normal updates');
    }
});

// Global error handler
window.addEventListener('error', function(event) {
    console.error('Global error:', event.error);
    if (event.error && event.error.message) {
        showError('An unexpected error occurred: ' + event.error.message);
    }
});

// Handle unhandled promise rejections
window.addEventListener('unhandledrejection', function(event) {
    console.error('Unhandled promise rejection:', event.reason);
    showError('An unexpected error occurred. Please try again.');
    event.preventDefault();
});
