package com.example.userservice.service;

import com.example.userservice.dto.AppointmentDTO;
import com.example.userservice.entity.Appointment;
import com.example.userservice.entity.User;
import com.example.userservice.exception.ResourceNotFoundException;
import com.example.userservice.repository.AppointmentRepository;
import com.example.userservice.repository.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.stream.Collectors;

@Service
@Transactional
public class AppointmentServiceImpl implements AppointmentService {

    private final AppointmentRepository appointmentRepository;
    private final UserRepository userRepository;

    public AppointmentServiceImpl(AppointmentRepository appointmentRepository, UserRepository userRepository) {
        this.appointmentRepository = appointmentRepository;
        this.userRepository = userRepository;
    }

    @Override
    public AppointmentDTO bookAppointment(String username, AppointmentDTO appointmentDTO) {
        User user = userRepository.findByUsername(username)
                .orElseThrow(() -> new ResourceNotFoundException("User not found: " + username));

        Appointment appointment = Appointment.builder()
                .user(user)
                .dieticianId(appointmentDTO.getDieticianId())
                .appointmentDate(appointmentDTO.getAppointmentDate())
                .status("PENDING")
                .notes(appointmentDTO.getNotes())
                .reason(appointmentDTO.getReason())
                .build();

        Appointment savedAppointment = appointmentRepository.save(appointment);
        return mapToDTO(savedAppointment);
    }

    @Override
    public List<AppointmentDTO> getMyAppointments(String username) {
        User user = userRepository.findByUsername(username)
                .orElseThrow(() -> new ResourceNotFoundException("User not found: " + username));

        List<Appointment> appointments = appointmentRepository.findByUserId(user.getId());
        return appointments.stream().map(this::mapToDTO).collect(Collectors.toList());
    }

    @Override
    public List<AppointmentDTO> getDieticianAppointments(String dieticianId) {
        List<Appointment> appointments = appointmentRepository.findByDieticianId(dieticianId);
        return appointments.stream().map(this::mapToDTO).collect(Collectors.toList());
    }

    @Override
    public AppointmentDTO updateAppointmentStatus(Long id, String status) {
        Appointment appointment = appointmentRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Appointment not found with id: " + id));

        String upperStatus = status.toUpperCase();
        if (!upperStatus.equals("APPROVED") && !upperStatus.equals("REJECTED")) {
            throw new IllegalArgumentException("Invalid appointment status: " + status + ". Use APPROVED or REJECTED.");
        }

        appointment.setStatus(upperStatus);
        if ("APPROVED".equals(upperStatus) && (appointment.getMeetingId() == null || appointment.getMeetingId().isEmpty())) {
            appointment.setMeetingId(java.util.UUID.randomUUID().toString());
        }
        
        Appointment savedAppointment = appointmentRepository.save(appointment);
        return mapToDTO(savedAppointment);
    }

    private AppointmentDTO mapToDTO(Appointment appointment) {
        return AppointmentDTO.builder()
                .id(appointment.getId())
                .userId(appointment.getUser().getId())
                .username(appointment.getUser().getUsername())
                .dieticianId(appointment.getDieticianId())
                .appointmentDate(appointment.getAppointmentDate())
                .status(appointment.getStatus())
                .notes(appointment.getNotes())
                .reason(appointment.getReason())
                .meetingId(appointment.getMeetingId())
                .build();
    }
}
