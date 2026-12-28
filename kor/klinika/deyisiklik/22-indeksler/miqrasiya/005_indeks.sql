CREATE INDEX appointments_doctor_time ON appointments (doctor_id, starts_at);
CREATE INDEX appointments_patient ON appointments (patient_id, status);
CREATE INDEX payments_appointment ON payments (appointment_id);
CREATE INDEX outbox_state ON outbox (state);
