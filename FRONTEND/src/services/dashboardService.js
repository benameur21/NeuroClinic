import api from "./api";

// Get appointments accessible to the logged-in user
export const getAppointments = async () => {
    const response = await api.get("/appointments");
    return response.data;
};


// Get one appointment by ID
export const getAppointmentById = async (appointmentId) => {
    const response = await api.get(`/appointments/${appointmentId}`);
    return response.data;
};

// Create a new appointment
export const createAppointment = async (appointmentData) => {
    const response = await api.post("/appointments", appointmentData);
    return response.data;
};

// Update an existing appointment
export const updateAppointment = async (appointmentId, appointmentData) => {
    const response = await api.put(
        `/appointments/${appointmentId}`,
        appointmentData
    );
    return response.data;
};

// Delete an appointment
export const deleteAppointment = async (appointmentId) => {
    const response = await api.delete(`/appointments/${appointmentId}`);
    return response.data;
};


// Get all doctors (admin and receptionist)
export const getDoctors = async () => {
    const response = await api.get("/users/doctors");
    return response.data;
};

// Get the logged-in patient's profile and assigned doctors
export const getMyPatientProfile = async () => {
    const response = await api.get("/patients/me");
    return response.data;
};


// Get patients accessible to the logged-in user
export const getPatients = async () => {
    const response = await api.get("/patients");

    return response.data;
};

// Get all users (admin only)
export const getUsers = async () => {
    const response = await api.get("/users");
    return response.data;
};

// Get medical records accessible to the logged-in user
export const getMedicalRecords = async () => {
    const response = await api.get("/medical-records");
    return response.data;
};


// Get prescriptions accessible to the logged-in user
export const getPrescriptions = async () => {
    const response = await api.get("/prescriptions");
    return response.data;
};


// Create a new prescription
export const createPrescription = async (prescriptionData) => {
    const response = await api.post("/prescriptions", prescriptionData);
    return response.data;
};

// Get one prescription by ID
export const getPrescriptionById = async (prescriptionId) => {
    const response = await api.get(`/prescriptions/${prescriptionId}`);
    return response.data;
};

// Update an existing prescription
export const updatePrescription = async (prescriptionId, prescriptionData) => {
    const response = await api.put(
        `/prescriptions/${prescriptionId}`,
        prescriptionData
    );

    return response.data;
};

// Delete a prescription
export const deletePrescription = async (prescriptionId) => {
    const response = await api.delete(`/prescriptions/${prescriptionId}`);
    return response.data;
};



// Create a new medical record
export const createMedicalRecord = async (recordData) => {
    const response = await api.post("/medical-records", recordData);
    return response.data;
};

// Get one medical record by ID
export const getMedicalRecordById = async (recordId) => {
    const response = await api.get(`/medical-records/${recordId}`);
    return response.data;
};

// Update an existing medical record
export const updateMedicalRecord = async (recordId, recordData) => {
    const response = await api.put(
        `/medical-records/${recordId}`,
        recordData
    );

    return response.data;
};

// Delete a medical record
export const deleteMedicalRecord = async (recordId) => {
    const response = await api.delete(`/medical-records/${recordId}`);
    return response.data;
};




// Get one patient by ID
export const getPatientById = async (patientId) => {
    const response = await api.get(`/patients/${patientId}`);
    return response.data;
};

// Create a new patient
export const createPatient = async (patientData) => {
    const response = await api.post("/patients", patientData);
    return response.data;
};

// Update an existing patient
export const updatePatient = async (patientId, patientData) => {
    const response = await api.put(`/patients/${patientId}`, patientData);
    return response.data;
};

// Delete a patient
export const deletePatient = async (patientId) => {
    const response = await api.delete(`/patients/${patientId}`);
    return response.data;
};


// Create a new doctor
export const createDoctor = async (doctorData) => {
    const response = await api.post("/users", doctorData);
    return response.data;
};

// Update an existing doctor
export const updateDoctor = async (doctorId, doctorData) => {
    const response = await api.put(`/users/${doctorId}`, doctorData);
    return response.data;
};


// Delete an existing doctor
export const deleteDoctor = async (doctorId) => {
    const response = await api.delete(`/users/${doctorId}`);
    return response.data;
};


// Assign a patient to a doctor
export const assignPatientToDoctor = async (doctorId, patientId) => {
    const response = await api.post(
        `/users/${doctorId}/patients/${patientId}`
    );

    return response.data;
};

// Remove a patient from a doctor
export const removePatientFromDoctor = async (doctorId, patientId) => {
    const response = await api.delete(
        `/users/${doctorId}/patients/${patientId}`
    );

    return response.data;
};