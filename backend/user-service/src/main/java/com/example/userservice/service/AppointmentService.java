package com.example.userservice.service;

import com.example.userservice.dto.AppointmentDTO;
import java.util.List;

public interface AppointmentService {
    AppointmentDTO bookAppointment(String username, AppointmentDTO appointmentDTO);
    List<AppointmentDTO> getMyAppointments(String username);
    
    // Internal Dietician operations
    List<AppointmentDTO> getDieticianAppointments(String dieticianId);
    AppointmentDTO updateAppointmentStatus(Long id, String status);
}
