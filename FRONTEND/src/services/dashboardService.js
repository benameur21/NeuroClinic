import api from "./api";

// Get appointments accessible to the logged-in user
export const getAppointments = async () => {
    const response = await api.get("/appointments");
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


// Create a new medical record
export const createMedicalRecord = async (recordData) => {
    const response = await api.post("/medical-records", recordData);
    return response.data;
};


// Create a new prescription
export const createPrescription = async (prescriptionData) => {
    const response = await api.post("/prescriptions", prescriptionData);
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
