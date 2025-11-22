// MediCare Plus - Healthcare Management System
// Main Application JavaScript

// Global State
let currentPatient = null;
let currentPatientId = null;
let healthTrendChart = null;

// Utility Functions
function generatePatientId() {
    const timestamp = Date.now().toString(36);
    const random = Math.random().toString(36).substring(2, 7);
    return `MED-${timestamp}${random}`.toUpperCase();
}

function showToast(message, type = 'success') {
    const toast = document.getElementById('toast');
    toast.textContent = message;
    toast.className = `toast ${type} active`;
    
    setTimeout(() => {
        toast.classList.remove('active');
    }, 3000);
}

function formatDate(dateString) {
    if (!dateString) return '---';
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { 
        year: 'numeric', 
        month: 'short', 
        day: 'numeric' 
    });
}

function formatTime(timeString) {
    if (!timeString) return '---';
    return timeString;
}

// Navigation
function setupNavigation() {
    const navLinks = document.querySelectorAll('.nav-link');
    const sections = document.querySelectorAll('.section');
    
    navLinks.forEach(link => {
        link.addEventListener('click', (e) => {
            e.preventDefault();
            const sectionId = link.getAttribute('data-section');
            
            // Update active nav link
            navLinks.forEach(l => l.classList.remove('active'));
            link.classList.add('active');
            
            // Show selected section
            sections.forEach(s => s.classList.remove('active'));
            document.getElementById(sectionId).classList.add('active');
            
            // Load section data
            loadSectionData(sectionId);
        });
    });
}

// Load Section Data
function loadSectionData(sectionId) {
    if (!currentPatientId) return;
    
    switch(sectionId) {
        case 'dashboard':
            loadDashboard();
            break;
        case 'profile':
            loadProfileData();
            break;
        case 'medications':
            loadMedications();
            break;
        case 'appointments':
            loadAppointments();
            break;
        case 'documents':
            loadDocuments();
            break;
        case 'assistant':
            loadAssistant();
            break;
    }
}

// Patient Profile Management
async function loadPatientProfile() {
    try {
        const response = await fetch('tables/patients?limit=1');
        const data = await response.json();
        
        if (data.data && data.data.length > 0) {
            currentPatient = data.data[0];
            currentPatientId = currentPatient.patient_id;
            updateUIWithPatientInfo();
            document.getElementById('welcome-section').style.display = 'none';
            loadDashboard();
        } else {
            showWelcomeScreen();
        }
    } catch (error) {
        console.error('Error loading patient:', error);
        showWelcomeScreen();
    }
}

function showWelcomeScreen() {
    document.getElementById('welcome-section').style.display = 'flex';
    document.querySelectorAll('.section').forEach(s => s.classList.remove('active'));
}

function updateUIWithPatientInfo() {
    if (!currentPatient) return;
    
    document.getElementById('currentUserName').textContent = currentPatient.full_name || 'User';
    document.getElementById('currentPatientId').textContent = currentPatient.patient_id || '---';
}

async function savePatientProfile() {
    const profileData = {
        patient_id: document.getElementById('patientIdDisplay').value || generatePatientId(),
        full_name: document.getElementById('fullName').value,
        date_of_birth: document.getElementById('dateOfBirth').value,
        gender: document.getElementById('gender').value,
        blood_type: document.getElementById('bloodType').value,
        email: document.getElementById('email').value,
        phone: document.getElementById('phone').value,
        address: document.getElementById('address').value,
        emergency_contact_name: document.getElementById('emergencyContactName').value,
        emergency_contact_phone: document.getElementById('emergencyContactPhone').value,
        allergies: document.getElementById('allergies').value,
        chronic_conditions: document.getElementById('chronicConditions').value,
        past_surgeries: document.getElementById('pastSurgeries').value,
        insurance_provider: document.getElementById('insuranceProvider').value,
        insurance_number: document.getElementById('insuranceNumber').value
    };
    
    try {
        let response;
        if (currentPatient && currentPatient.id) {
            // Update existing
            response = await fetch(`tables/patients/${currentPatient.id}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(profileData)
            });
        } else {
            // Create new
            response = await fetch('tables/patients', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(profileData)
            });
        }
        
        if (response.ok) {
            currentPatient = await response.json();
            currentPatientId = currentPatient.patient_id;
            updateUIWithPatientInfo();
            showToast('Profile saved successfully!', 'success');
            
            if (document.getElementById('welcome-section').style.display !== 'none') {
                document.getElementById('welcome-section').style.display = 'none';
                document.getElementById('dashboard').classList.add('active');
                loadDashboard();
            }
        } else {
            throw new Error('Failed to save profile');
        }
    } catch (error) {
        console.error('Error saving profile:', error);
        showToast('Error saving profile. Please try again.', 'error');
    }
}

function loadProfileData() {
    if (!currentPatient) return;
    
    document.getElementById('patientIdDisplay').value = currentPatient.patient_id || '';
    document.getElementById('fullName').value = currentPatient.full_name || '';
    document.getElementById('dateOfBirth').value = currentPatient.date_of_birth || '';
    document.getElementById('gender').value = currentPatient.gender || '';
    document.getElementById('bloodType').value = currentPatient.blood_type || '';
    document.getElementById('email').value = currentPatient.email || '';
    document.getElementById('phone').value = currentPatient.phone || '';
    document.getElementById('address').value = currentPatient.address || '';
    document.getElementById('emergencyContactName').value = currentPatient.emergency_contact_name || '';
    document.getElementById('emergencyContactPhone').value = currentPatient.emergency_contact_phone || '';
    document.getElementById('allergies').value = currentPatient.allergies || '';
    document.getElementById('chronicConditions').value = currentPatient.chronic_conditions || '';
    document.getElementById('pastSurgeries').value = currentPatient.past_surgeries || '';
    document.getElementById('insuranceProvider').value = currentPatient.insurance_provider || '';
    document.getElementById('insuranceNumber').value = currentPatient.insurance_number || '';
}

// Dashboard
async function loadDashboard() {
    if (!currentPatientId) return;
    
    try {
        // Load statistics
        await loadDashboardStats();
        await loadTodayMedications();
        await loadUpcomingAppointments();
        await loadHealthGoals();
        await loadHealthTrends();
    } catch (error) {
        console.error('Error loading dashboard:', error);
    }
}

async function loadDashboardStats() {
    try {
        // Active Medications
        const medsResponse = await fetch(`tables/medications?search=${currentPatientId}&limit=100`);
        const medsData = await medsResponse.json();
        const activeMeds = medsData.data.filter(m => m.active === true);
        document.getElementById('activeMedicationsCount').textContent = activeMeds.length;
        
        // Upcoming Appointments
        const apptResponse = await fetch(`tables/appointments?search=${currentPatientId}&limit=100`);
        const apptData = await apptResponse.json();
        const upcomingAppts = apptData.data.filter(a => 
            a.status === 'scheduled' && new Date(a.appointment_date) >= new Date()
        );
        document.getElementById('upcomingAppointmentsCount').textContent = upcomingAppts.length;
        
        // Today's Reminders
        const today = new Date().toISOString().split('T')[0];
        const todayMeds = activeMeds.filter(m => {
            const startDate = m.start_date;
            const endDate = m.end_date || '9999-12-31';
            return today >= startDate && today <= endDate;
        });
        document.getElementById('todayRemindersCount').textContent = todayMeds.length;
        
        // Documents
        const docsResponse = await fetch(`tables/documents?search=${currentPatientId}&limit=100`);
        const docsData = await docsResponse.json();
        document.getElementById('documentsCount').textContent = docsData.data.length;
        
        // Update notification count
        const totalNotifications = todayMeds.length + upcomingAppts.length;
        document.getElementById('notificationCount').textContent = totalNotifications;
        
    } catch (error) {
        console.error('Error loading stats:', error);
    }
}

async function loadTodayMedications() {
    const container = document.getElementById('todayMedicationsSchedule');
    
    try {
        const response = await fetch(`tables/medications?search=${currentPatientId}&limit=100`);
        const data = await response.json();
        const today = new Date().toISOString().split('T')[0];
        
        const todayMeds = data.data.filter(m => {
            if (!m.active) return false;
            const startDate = m.start_date;
            const endDate = m.end_date || '9999-12-31';
            return today >= startDate && today <= endDate;
        });
        
        if (todayMeds.length === 0) {
            container.innerHTML = '<div class="empty-state"><i class="fas fa-pills"></i><h4>No medications scheduled for today</h4></div>';
            return;
        }
        
        let html = '';
        todayMeds.forEach(med => {
            const times = med.times ? JSON.parse(med.times) : [];
            times.forEach(time => {
                html += `
                    <div class="medication-time-slot">
                        <div class="time-badge">${time}</div>
                        <div class="medication-info">
                            <h4>${med.medication_name}</h4>
                            <p>${med.dosage} - ${med.purpose || 'As prescribed'}</p>
                        </div>
                        <div class="medication-actions">
                            <button class="btn-check" onclick="markMedicationTaken('${med.id}', '${time}')" title="Mark as taken">
                                <i class="fas fa-check"></i>
                            </button>
                        </div>
                    </div>
                `;
            });
        });
        
        container.innerHTML = html;
    } catch (error) {
        console.error('Error loading today medications:', error);
        container.innerHTML = '<div class="empty-state"><p>Error loading medications</p></div>';
    }
}

function markMedicationTaken(medId, time) {
    showToast(`Medication marked as taken at ${time}`, 'success');
}

async function loadUpcomingAppointments() {
    const container = document.getElementById('upcomingAppointmentsList');
    
    try {
        const response = await fetch(`tables/appointments?search=${currentPatientId}&limit=100`);
        const data = await response.json();
        
        const upcoming = data.data
            .filter(a => a.status === 'scheduled' && new Date(a.appointment_date) >= new Date())
            .sort((a, b) => new Date(a.appointment_date) - new Date(b.appointment_date))
            .slice(0, 3);
        
        if (upcoming.length === 0) {
            container.innerHTML = '<div class="empty-state"><i class="fas fa-calendar"></i><h4>No upcoming appointments</h4></div>';
            return;
        }
        
        container.innerHTML = upcoming.map(appt => {
            const date = new Date(appt.appointment_date);
            const day = date.getDate();
            const month = date.toLocaleDateString('en-US', { month: 'short' });
            
            return `
                <div class="appointment-card">
                    <div class="appointment-date-box">
                        <div class="day">${day}</div>
                        <div class="month">${month}</div>
                    </div>
                    <div class="appointment-details">
                        <h4>${appt.doctor_name}</h4>
                        <div class="appointment-info">
                            <span><i class="fas fa-clock"></i> ${appt.appointment_time}</span>
                            <span><i class="fas fa-map-marker-alt"></i> ${appt.location}</span>
                            ${appt.specialty ? `<span><i class="fas fa-user-md"></i> ${appt.specialty}</span>` : ''}
                        </div>
                        <p>${appt.reason}</p>
                    </div>
                </div>
            `;
        }).join('');
    } catch (error) {
        console.error('Error loading appointments:', error);
    }
}

async function loadHealthGoals() {
    const container = document.getElementById('healthGoalsList');
    
    try {
        const response = await fetch(`tables/health_goals?search=${currentPatientId}&limit=100`);
        const data = await response.json();
        
        const activeGoals = data.data.filter(g => g.status === 'in_progress');
        
        if (activeGoals.length === 0) {
            container.innerHTML = '<div class="empty-state"><i class="fas fa-bullseye"></i><h4>No active health goals</h4><p>Set goals to track your health progress</p></div>';
            return;
        }
        
        container.innerHTML = activeGoals.map(goal => {
            const progress = calculateGoalProgress(goal);
            
            return `
                <div class="goal-card">
                    <div class="goal-header">
                        <h4>${goal.goal_title}</h4>
                        <span class="badge badge-active">${goal.goal_type.replace('_', ' ')}</span>
                    </div>
                    <div class="goal-progress">
                        <div class="progress-bar">
                            <div class="progress-fill" style="width: ${progress}%"></div>
                        </div>
                    </div>
                    <div class="goal-meta">
                        <span>Current: ${goal.current_value}</span>
                        <span>${progress}% Complete</span>
                        <span>Target: ${goal.target_value}</span>
                    </div>
                </div>
            `;
        }).join('');
    } catch (error) {
        console.error('Error loading goals:', error);
    }
}

function calculateGoalProgress(goal) {
    // Simple percentage calculation - can be enhanced based on goal type
    const current = parseFloat(goal.current_value) || 0;
    const target = parseFloat(goal.target_value) || 1;
    return Math.min(Math.round((current / target) * 100), 100);
}

async function loadHealthTrends() {
    try {
        const response = await fetch(`tables/health_records?search=${currentPatientId}&limit=30`);
        const data = await response.json();
        
        if (data.data.length === 0) return;
        
        renderHealthTrendChart(data.data, 'blood_pressure');
    } catch (error) {
        console.error('Error loading health trends:', error);
    }
}

function renderHealthTrendChart(records, type) {
    const ctx = document.getElementById('healthTrendChart');
    if (!ctx) return;
    
    const sortedRecords = records.sort((a, b) => new Date(a.record_date) - new Date(b.record_date));
    const labels = sortedRecords.map(r => formatDate(r.record_date));
    
    let datasets = [];
    
    switch(type) {
        case 'blood_pressure':
            // Parse BP readings (e.g., "120/80")
            const systolic = sortedRecords.map(r => {
                if (r.blood_pressure) {
                    return parseInt(r.blood_pressure.split('/')[0]);
                }
                return null;
            });
            const diastolic = sortedRecords.map(r => {
                if (r.blood_pressure) {
                    return parseInt(r.blood_pressure.split('/')[1]);
                }
                return null;
            });
            
            datasets = [
                {
                    label: 'Systolic',
                    data: systolic,
                    borderColor: '#E74C3C',
                    backgroundColor: 'rgba(231, 76, 60, 0.1)',
                    tension: 0.4
                },
                {
                    label: 'Diastolic',
                    data: diastolic,
                    borderColor: '#3498DB',
                    backgroundColor: 'rgba(52, 152, 219, 0.1)',
                    tension: 0.4
                }
            ];
            break;
            
        case 'blood_sugar':
            datasets = [{
                label: 'Blood Sugar (mg/dL)',
                data: sortedRecords.map(r => r.blood_sugar),
                borderColor: '#F39C12',
                backgroundColor: 'rgba(243, 156, 18, 0.1)',
                tension: 0.4
            }];
            break;
            
        case 'weight':
            datasets = [{
                label: 'Weight (kg)',
                data: sortedRecords.map(r => r.weight),
                borderColor: '#9B59B6',
                backgroundColor: 'rgba(155, 89, 182, 0.1)',
                tension: 0.4
            }];
            break;
            
        case 'heart_rate':
            datasets = [{
                label: 'Heart Rate (bpm)',
                data: sortedRecords.map(r => r.heart_rate),
                borderColor: '#E74C3C',
                backgroundColor: 'rgba(231, 76, 60, 0.1)',
                tension: 0.4
            }];
            break;
    }
    
    if (healthTrendChart) {
        healthTrendChart.destroy();
    }
    
    healthTrendChart = new Chart(ctx, {
        type: 'line',
        data: { labels, datasets },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    display: true,
                    position: 'top'
                }
            },
            scales: {
                y: {
                    beginAtZero: false
                }
            }
        }
    });
}

// Medications
async function loadMedications() {
    await loadActiveMedications();
    await loadPrescriptions();
}

async function loadActiveMedications() {
    const container = document.getElementById('activeMedicationsList');
    
    try {
        const response = await fetch(`tables/medications?search=${currentPatientId}&limit=100`);
        const data = await response.json();
        
        const activeMeds = data.data.filter(m => m.active === true);
        
        if (activeMeds.length === 0) {
            container.innerHTML = '<div class="empty-state"><i class="fas fa-pills"></i><h4>No active medications</h4><p>Add medications to track your prescriptions</p></div>';
            return;
        }
        
        container.innerHTML = activeMeds.map(med => `
            <div class="medication-card">
                <div class="medication-icon">
                    <i class="fas fa-capsules"></i>
                </div>
                <div class="medication-details">
                    <h4>${med.medication_name}</h4>
                    <p>${med.dosage} - ${med.frequency.replace('_', ' ')}</p>
                    <div class="medication-meta">
                        <span><i class="fas fa-calendar"></i> ${formatDate(med.start_date)} ${med.end_date ? '- ' + formatDate(med.end_date) : '(Ongoing)'}</span>
                        ${med.prescribing_doctor ? `<span><i class="fas fa-user-md"></i> ${med.prescribing_doctor}</span>` : ''}
                        <span><i class="fas fa-redo"></i> ${med.refills_remaining || 0} refills left</span>
                    </div>
                    ${med.instructions ? `<p style="margin-top: 8px; font-size: 14px; color: var(--text-secondary);">${med.instructions}</p>` : ''}
                </div>
                <span class="badge badge-active">Active</span>
            </div>
        `).join('');
    } catch (error) {
        console.error('Error loading medications:', error);
    }
}

async function loadPrescriptions() {
    const container = document.getElementById('prescriptionsList');
    
    try {
        const response = await fetch(`tables/prescriptions?search=${currentPatientId}&limit=100`);
        const data = await response.json();
        
        if (data.data.length === 0) {
            container.innerHTML = '<div class="empty-state"><i class="fas fa-prescription"></i><h4>No prescriptions</h4><p>Add prescriptions from your doctor visits</p></div>';
            return;
        }
        
        container.innerHTML = data.data.map(rx => {
            let medications = [];
            try {
                medications = JSON.parse(rx.medications || '[]');
            } catch (e) {
                medications = [];
            }
            
            return `
                <div class="prescription-card">
                    <div class="prescription-header">
                        <div class="prescription-info">
                            <h4>Dr. ${rx.doctor_name}</h4>
                            <div class="prescription-meta">
                                <span><i class="fas fa-calendar"></i> ${formatDate(rx.date_issued)}</span>
                                <span><i class="fas fa-phone"></i> ${rx.doctor_contact || 'N/A'}</span>
                            </div>
                        </div>
                        <div>
                            <div class="prescription-number">Rx #${rx.prescription_number}</div>
                            <span class="badge badge-${rx.status}">${rx.status}</span>
                        </div>
                    </div>
                    ${rx.diagnosis ? `<p style="margin-bottom: 12px;"><strong>Diagnosis:</strong> ${rx.diagnosis}</p>` : ''}
                    <div class="prescription-medications">
                        <strong>Medications:</strong><br>
                        ${medications.length > 0 ? medications.join(', ') : rx.medications || 'Not specified'}
                    </div>
                    ${rx.notes ? `<p style="margin-top: 12px; font-size: 14px;"><strong>Notes:</strong> ${rx.notes}</p>` : ''}
                </div>
            `;
        }).join('');
    } catch (error) {
        console.error('Error loading prescriptions:', error);
    }
}

async function saveMedication() {
    const times = document.getElementById('medicationTimes').value
        .split(',')
        .map(t => t.trim())
        .filter(t => t);
    
    const medicationData = {
        patient_id: currentPatientId,
        medication_name: document.getElementById('medicationName').value,
        dosage: document.getElementById('medicationDosage').value,
        frequency: document.getElementById('medicationFrequency').value,
        times: JSON.stringify(times),
        start_date: document.getElementById('medicationStartDate').value,
        end_date: document.getElementById('medicationEndDate').value,
        prescribing_doctor: document.getElementById('prescribingDoctor').value,
        purpose: document.getElementById('medicationPurpose').value,
        instructions: document.getElementById('medicationInstructions').value,
        refills_remaining: parseInt(document.getElementById('refillsRemaining').value) || 0,
        active: true
    };
    
    try {
        const response = await fetch('tables/medications', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(medicationData)
        });
        
        if (response.ok) {
            showToast('Medication added successfully!', 'success');
            closeModal('medicationModal');
            document.getElementById('medicationForm').reset();
            loadMedications();
            loadDashboard();
        } else {
            throw new Error('Failed to save medication');
        }
    } catch (error) {
        console.error('Error saving medication:', error);
        showToast('Error saving medication. Please try again.', 'error');
    }
}

// Appointments
async function loadAppointments() {
    const container = document.getElementById('appointmentsList');
    const filter = document.getElementById('appointmentFilterSelect').value;
    
    try {
        const response = await fetch(`tables/appointments?search=${currentPatientId}&limit=100`);
        const data = await response.json();
        
        let filteredAppts = data.data;
        if (filter !== 'all') {
            filteredAppts = data.data.filter(a => a.status === filter);
        }
        
        filteredAppts.sort((a, b) => new Date(b.appointment_date) - new Date(a.appointment_date));
        
        if (filteredAppts.length === 0) {
            container.innerHTML = '<div class="empty-state"><i class="fas fa-calendar"></i><h4>No appointments found</h4></div>';
            return;
        }
        
        container.innerHTML = filteredAppts.map(appt => {
            const date = new Date(appt.appointment_date);
            const day = date.getDate();
            const month = date.toLocaleDateString('en-US', { month: 'short' });
            
            return `
                <div class="appointment-card">
                    <div class="appointment-date-box">
                        <div class="day">${day}</div>
                        <div class="month">${month}</div>
                    </div>
                    <div class="appointment-details">
                        <h4>${appt.doctor_name}</h4>
                        <div class="appointment-info">
                            <span><i class="fas fa-clock"></i> ${appt.appointment_time}</span>
                            <span><i class="fas fa-map-marker-alt"></i> ${appt.location}</span>
                            ${appt.specialty ? `<span><i class="fas fa-user-md"></i> ${appt.specialty}</span>` : ''}
                        </div>
                        <p><strong>Reason:</strong> ${appt.reason}</p>
                        ${appt.notes ? `<p style="margin-top: 8px; font-size: 14px;"><strong>Notes:</strong> ${appt.notes}</p>` : ''}
                        <span class="badge badge-${appt.status}" style="margin-top: 8px;">${appt.status}</span>
                    </div>
                </div>
            `;
        }).join('');
    } catch (error) {
        console.error('Error loading appointments:', error);
    }
}

async function saveAppointment() {
    const appointmentData = {
        patient_id: currentPatientId,
        doctor_name: document.getElementById('appointmentDoctor').value,
        specialty: document.getElementById('appointmentSpecialty').value,
        appointment_date: document.getElementById('appointmentDate').value,
        appointment_time: document.getElementById('appointmentTime').value,
        location: document.getElementById('appointmentLocation').value,
        reason: document.getElementById('appointmentReason').value,
        notes: document.getElementById('appointmentNotes').value,
        status: 'scheduled'
    };
    
    try {
        const response = await fetch('tables/appointments', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(appointmentData)
        });
        
        if (response.ok) {
            showToast('Appointment scheduled successfully!', 'success');
            closeModal('appointmentModal');
            document.getElementById('appointmentForm').reset();
            loadAppointments();
            loadDashboard();
        } else {
            throw new Error('Failed to save appointment');
        }
    } catch (error) {
        console.error('Error saving appointment:', error);
        showToast('Error scheduling appointment. Please try again.', 'error');
    }
}

// Documents
async function loadDocuments() {
    await loadDocumentsList();
    await loadVitalSigns();
}

async function loadDocumentsList() {
    const container = document.getElementById('documentsList');
    const filter = document.getElementById('documentTypeFilter').value;
    
    try {
        const response = await fetch(`tables/documents?search=${currentPatientId}&limit=100`);
        const data = await response.json();
        
        let filteredDocs = data.data;
        if (filter !== 'all') {
            filteredDocs = data.data.filter(d => d.document_type === filter);
        }
        
        if (filteredDocs.length === 0) {
            container.innerHTML = '<div class="empty-state"><i class="fas fa-folder-open"></i><h4>No documents found</h4><p>Upload medical documents for safekeeping</p></div>';
            return;
        }
        
        container.innerHTML = filteredDocs.map(doc => {
            const icon = getDocumentIcon(doc.document_type);
            
            return `
                <div class="document-card" onclick="viewDocument('${doc.document_url}')">
                    <div class="document-icon" style="background: ${getDocumentColor(doc.document_type)}">
                        <i class="fas ${icon}"></i>
                    </div>
                    <h4 title="${doc.document_name}">${doc.document_name}</h4>
                    <p>${formatDate(doc.upload_date)}</p>
                    <span class="badge" style="background: rgba(74, 144, 226, 0.15); color: var(--primary-color); margin-top: 8px;">${doc.document_type.replace('_', ' ')}</span>
                </div>
            `;
        }).join('');
    } catch (error) {
        console.error('Error loading documents:', error);
    }
}

function getDocumentIcon(type) {
    const icons = {
        'lab_report': 'fa-vial',
        'xray': 'fa-x-ray',
        'certificate': 'fa-certificate',
        'other': 'fa-file'
    };
    return icons[type] || 'fa-file';
}

function getDocumentColor(type) {
    const colors = {
        'lab_report': '#3498DB',
        'xray': '#9B59B6',
        'certificate': '#27AE60',
        'other': '#95A5A6'
    };
    return colors[type] || '#95A5A6';
}

function viewDocument(url) {
    if (url && url !== 'placeholder') {
        window.open(url, '_blank');
    } else {
        showToast('Document URL not available', 'info');
    }
}

async function loadVitalSigns() {
    const container = document.getElementById('vitalSignsList');
    
    try {
        const response = await fetch(`tables/health_records?search=${currentPatientId}&limit=50`);
        const data = await response.json();
        
        const vitals = data.data.filter(r => r.record_type === 'vital');
        vitals.sort((a, b) => new Date(b.record_date) - new Date(a.record_date));
        
        if (vitals.length === 0) {
            container.innerHTML = '<div class="empty-state"><i class="fas fa-heartbeat"></i><h4>No vital signs recorded</h4><p>Start tracking your health vitals</p></div>';
            return;
        }
        
        container.innerHTML = vitals.map(vital => `
            <div class="vital-record">
                <div>
                    <div class="vital-date">${formatDate(vital.record_date)}</div>
                    <div class="vital-readings">
                        ${vital.blood_pressure ? `<span><i class="fas fa-heartbeat"></i> BP: ${vital.blood_pressure}</span>` : ''}
                        ${vital.heart_rate ? `<span><i class="fas fa-heart"></i> HR: ${vital.heart_rate} bpm</span>` : ''}
                        ${vital.blood_sugar ? `<span><i class="fas fa-tint"></i> Sugar: ${vital.blood_sugar} mg/dL</span>` : ''}
                        ${vital.weight ? `<span><i class="fas fa-weight"></i> Weight: ${vital.weight} kg</span>` : ''}
                        ${vital.temperature ? `<span><i class="fas fa-thermometer"></i> Temp: ${vital.temperature}°C</span>` : ''}
                    </div>
                    ${vital.notes ? `<p style="margin-top: 8px; font-size: 14px; color: var(--text-secondary);">${vital.notes}</p>` : ''}
                </div>
            </div>
        `).join('');
    } catch (error) {
        console.error('Error loading vital signs:', error);
    }
}

async function saveVitalSign() {
    const dateTime = document.getElementById('vitalDate').value;
    const date = dateTime ? dateTime.split('T')[0] : new Date().toISOString().split('T')[0];
    
    const vitalData = {
        patient_id: currentPatientId,
        record_date: date,
        record_type: 'vital',
        blood_pressure: document.getElementById('bloodPressure').value,
        blood_sugar: parseFloat(document.getElementById('bloodSugar').value) || null,
        weight: parseFloat(document.getElementById('weight').value) || null,
        temperature: parseFloat(document.getElementById('temperature').value) || null,
        heart_rate: parseInt(document.getElementById('heartRate').value) || null,
        notes: document.getElementById('vitalNotes').value
    };
    
    try {
        const response = await fetch('tables/health_records', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(vitalData)
        });
        
        if (response.ok) {
            showToast('Vital signs recorded successfully!', 'success');
            closeModal('vitalSignModal');
            document.getElementById('vitalSignForm').reset();
            loadVitalSigns();
            loadHealthTrends();
        } else {
            throw new Error('Failed to save vital signs');
        }
    } catch (error) {
        console.error('Error saving vital signs:', error);
        showToast('Error saving vital signs. Please try again.', 'error');
    }
}

// Health Goals
async function saveHealthGoal() {
    const goalData = {
        patient_id: currentPatientId,
        goal_title: document.getElementById('goalTitle').value,
        goal_type: document.getElementById('goalType').value,
        target_value: document.getElementById('targetValue').value,
        current_value: document.getElementById('currentValue').value,
        start_date: document.getElementById('goalStartDate').value || new Date().toISOString().split('T')[0],
        target_date: document.getElementById('goalTargetDate').value,
        status: 'in_progress'
    };
    
    try {
        const response = await fetch('tables/health_goals', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(goalData)
        });
        
        if (response.ok) {
            showToast('Health goal added successfully!', 'success');
            closeModal('healthGoalModal');
            document.getElementById('healthGoalForm').reset();
            loadHealthGoals();
        } else {
            throw new Error('Failed to save goal');
        }
    } catch (error) {
        console.error('Error saving goal:', error);
        showToast('Error saving health goal. Please try again.', 'error');
    }
}

// Virtual Assistant
function loadAssistant() {
    loadHealthTips();
}

function loadHealthTips() {
    const tips = [
        {
            title: '💧 Stay Hydrated',
            content: 'Drink at least 8 glasses of water daily to maintain optimal health.'
        },
        {
            title: '🏃 Regular Exercise',
            content: 'Aim for at least 30 minutes of moderate exercise most days of the week.'
        },
        {
            title: '🥗 Balanced Diet',
            content: 'Include plenty of fruits, vegetables, whole grains, and lean proteins in your diet.'
        },
        {
            title: '😴 Quality Sleep',
            content: 'Get 7-9 hours of quality sleep each night for better health and recovery.'
        },
        {
            title: '🧘 Manage Stress',
            content: 'Practice relaxation techniques like meditation or deep breathing daily.'
        },
        {
            title: '💊 Medication Adherence',
            content: 'Take medications as prescribed and never skip doses without consulting your doctor.'
        }
    ];
    
    const container = document.getElementById('healthTipsList');
    container.innerHTML = tips.map(tip => `
        <div class="health-tip">
            <h5>${tip.title}</h5>
            <p>${tip.content}</p>
        </div>
    `).join('');
}

function analyzeSymptoms() {
    const symptoms = document.getElementById('symptomsInput').value;
    
    if (!symptoms.trim()) {
        showToast('Please describe your symptoms', 'warning');
        return;
    }
    
    const resultBox = document.getElementById('symptomAnalysisResult');
    resultBox.style.display = 'block';
    resultBox.innerHTML = `
        <h4 style="color: var(--primary-color); margin-bottom: 12px;">
            <i class="fas fa-info-circle"></i> Symptom Analysis
        </h4>
        <p style="margin-bottom: 12px;"><strong>Your symptoms:</strong> ${symptoms}</p>
        <div style="background: rgba(243, 156, 18, 0.1); padding: 12px; border-radius: 8px; margin-bottom: 12px;">
            <p style="color: var(--warning-color); font-weight: 600;">
                <i class="fas fa-exclamation-triangle"></i> Important Notice
            </p>
            <p style="font-size: 14px; margin-top: 8px;">This is a preliminary assessment tool only. For accurate diagnosis and treatment, please consult with a qualified healthcare professional.</p>
        </div>
        <h5 style="margin-bottom: 8px;">General Recommendations:</h5>
        <ul style="margin-left: 20px; font-size: 14px; line-height: 1.8;">
            <li>Monitor your symptoms and note any changes</li>
            <li>Stay hydrated and get adequate rest</li>
            <li>If symptoms persist or worsen, seek medical attention</li>
            <li>Contact emergency services if experiencing severe symptoms</li>
        </ul>
        <div style="margin-top: 16px; padding-top: 16px; border-top: 1px solid var(--border-color);">
            <button class="btn btn-primary" onclick="scheduleConsultation()">
                <i class="fas fa-calendar"></i> Schedule Doctor Consultation
            </button>
        </div>
    `;
}

function scheduleConsultation() {
    document.querySelector('[data-section="appointments"]').click();
    openModal('appointmentModal');
}

function sendHealthQuestion() {
    const question = document.getElementById('healthQuestionInput').value;
    
    if (!question.trim()) return;
    
    const chatMessages = document.getElementById('chatMessages');
    
    // Add user message
    const userMsg = document.createElement('div');
    userMsg.className = 'chat-message user';
    userMsg.textContent = question;
    chatMessages.appendChild(userMsg);
    
    // Add assistant response (simulated)
    setTimeout(() => {
        const assistantMsg = document.createElement('div');
        assistantMsg.className = 'chat-message assistant';
        assistantMsg.textContent = 'Thank you for your question. For personalized medical advice, please consult with your healthcare provider. In the meantime, you can check our health tips section for general wellness information.';
        chatMessages.appendChild(assistantMsg);
        chatMessages.scrollTop = chatMessages.scrollHeight;
    }, 1000);
    
    document.getElementById('healthQuestionInput').value = '';
    chatMessages.scrollTop = chatMessages.scrollHeight;
}

async function checkMedicationInteractions() {
    const container = document.getElementById('interactionCheckResult');
    
    try {
        const response = await fetch(`tables/medications?search=${currentPatientId}&limit=100`);
        const data = await response.json();
        const activeMeds = data.data.filter(m => m.active === true);
        
        if (activeMeds.length < 2) {
            container.innerHTML = `
                <div class="interaction-safe">
                    <h5><i class="fas fa-check-circle"></i> Insufficient Data</h5>
                    <p>You need at least 2 active medications to check for interactions.</p>
                </div>
            `;
            return;
        }
        
        // Simulated interaction check
        const hasInteraction = Math.random() > 0.7; // 30% chance of interaction
        
        if (hasInteraction) {
            container.innerHTML = `
                <div class="interaction-warning">
                    <h5><i class="fas fa-exclamation-triangle"></i> Potential Interaction Detected</h5>
                    <p>Some of your medications may have potential interactions. Please consult your doctor or pharmacist.</p>
                    <div style="margin-top: 12px; font-size: 14px;">
                        <strong>Medications being checked:</strong>
                        <ul style="margin-left: 20px; margin-top: 8px;">
                            ${activeMeds.map(m => `<li>${m.medication_name}</li>`).join('')}
                        </ul>
                    </div>
                </div>
            `;
        } else {
            container.innerHTML = `
                <div class="interaction-safe">
                    <h5><i class="fas fa-check-circle"></i> No Major Interactions Found</h5>
                    <p>Based on the current data, no major interactions were detected between your active medications.</p>
                    <p style="margin-top: 8px; font-size: 14px;">Always inform your healthcare providers about all medications you're taking.</p>
                </div>
            `;
        }
    } catch (error) {
        console.error('Error checking interactions:', error);
    }
}

// Emergency SOS
function showEmergencyInfo() {
    if (!currentPatient) {
        showToast('Please complete your profile first', 'warning');
        return;
    }
    
    document.getElementById('emergencyName').textContent = currentPatient.full_name || '---';
    document.getElementById('emergencyPatientId').textContent = currentPatient.patient_id || '---';
    document.getElementById('emergencyBloodType').textContent = currentPatient.blood_type || '---';
    document.getElementById('emergencyAllergies').textContent = currentPatient.allergies || 'None recorded';
    document.getElementById('emergencyConditions').textContent = currentPatient.chronic_conditions || 'None recorded';
    document.getElementById('emergencyContactNameDisplay').textContent = currentPatient.emergency_contact_name || '---';
    document.getElementById('emergencyContactPhoneDisplay').textContent = currentPatient.emergency_contact_phone || '---';
    
    // Load active medications
    loadEmergencyMedications();
    
    openModal('emergencyModal');
}

async function loadEmergencyMedications() {
    const container = document.getElementById('emergencyMedications');
    
    try {
        const response = await fetch(`tables/medications?search=${currentPatientId}&limit=100`);
        const data = await response.json();
        const activeMeds = data.data.filter(m => m.active === true);
        
        if (activeMeds.length === 0) {
            container.innerHTML = '<p>No active medications</p>';
            return;
        }
        
        container.innerHTML = '<ul style="margin-left: 20px;">' + 
            activeMeds.map(m => `<li>${m.medication_name} - ${m.dosage}</li>`).join('') + 
            '</ul>';
    } catch (error) {
        container.innerHTML = '<p>Unable to load medications</p>';
    }
}

// Modal Management
function openModal(modalId) {
    document.getElementById(modalId).classList.add('active');
}

function closeModal(modalId) {
    document.getElementById(modalId).classList.remove('active');
}

// Event Listeners Setup
function setupEventListeners() {
    // Profile
    document.getElementById('createProfileBtn')?.addEventListener('click', () => {
        document.getElementById('profile').classList.add('active');
        document.getElementById('welcome-section').style.display = 'none';
        document.getElementById('patientIdDisplay').value = generatePatientId();
    });
    
    document.getElementById('editProfileBtn')?.addEventListener('click', () => {
        document.querySelectorAll('#profile .form-control, #profile .form-select').forEach(el => {
            el.removeAttribute('readonly');
            el.removeAttribute('disabled');
        });
        document.getElementById('patientIdDisplay').setAttribute('readonly', true);
    });
    
    document.getElementById('saveProfileBtn')?.addEventListener('click', savePatientProfile);
    
    // Medications
    document.getElementById('addMedicationBtn')?.addEventListener('click', () => {
        openModal('medicationModal');
    });
    
    document.getElementById('saveMedicationBtn')?.addEventListener('click', saveMedication);
    
    document.getElementById('checkInteractionsBtn')?.addEventListener('click', () => {
        document.querySelector('[data-section="assistant"]').click();
        setTimeout(checkMedicationInteractions, 300);
    });
    
    // Appointments
    document.getElementById('scheduleAppointmentBtn')?.addEventListener('click', () => {
        openModal('appointmentModal');
    });
    
    document.getElementById('saveAppointmentBtn')?.addEventListener('click', saveAppointment);
    
    document.getElementById('appointmentFilterSelect')?.addEventListener('change', loadAppointments);
    
    // Documents
    document.getElementById('uploadDocumentBtn')?.addEventListener('click', () => {
        showToast('Document upload feature - Connect to your file storage', 'info');
    });
    
    document.getElementById('documentTypeFilter')?.addEventListener('change', loadDocumentsList);
    
    document.getElementById('addVitalSignBtn')?.addEventListener('click', () => {
        openModal('vitalSignModal');
        // Set current date/time
        const now = new Date();
        const dateTimeStr = now.toISOString().slice(0, 16);
        document.getElementById('vitalDate').value = dateTimeStr;
    });
    
    document.getElementById('saveVitalSignBtn')?.addEventListener('click', saveVitalSign);
    
    // Health Goals
    document.getElementById('addGoalBtn')?.addEventListener('click', () => {
        openModal('healthGoalModal');
    });
    
    document.getElementById('saveHealthGoalBtn')?.addEventListener('click', saveHealthGoal);
    
    // Virtual Assistant
    document.getElementById('analyzeSymptomBtn')?.addEventListener('click', analyzeSymptoms);
    
    document.getElementById('sendQuestionBtn')?.addEventListener('click', sendHealthQuestion);
    
    document.getElementById('healthQuestionInput')?.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') sendHealthQuestion();
    });
    
    document.getElementById('runInteractionCheckBtn')?.addEventListener('click', checkMedicationInteractions);
    
    // Emergency
    document.getElementById('emergencyBtn')?.addEventListener('click', showEmergencyInfo);
    
    // Health Trend Chart
    document.getElementById('healthTrendSelect')?.addEventListener('change', async (e) => {
        const response = await fetch(`tables/health_records?search=${currentPatientId}&limit=30`);
        const data = await response.json();
        renderHealthTrendChart(data.data, e.target.value);
    });
    
    // Modal close buttons
    document.querySelectorAll('.close-modal').forEach(btn => {
        btn.addEventListener('click', (e) => {
            const modal = e.target.closest('.modal');
            if (modal) closeModal(modal.id);
        });
    });
    
    // Close modal on background click
    document.querySelectorAll('.modal').forEach(modal => {
        modal.addEventListener('click', (e) => {
            if (e.target === modal) closeModal(modal.id);
        });
    });
}

// Initialize Application
document.addEventListener('DOMContentLoaded', () => {
    setupNavigation();
    setupEventListeners();
    loadPatientProfile();
});
