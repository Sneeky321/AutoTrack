package com.autotrack.vehicle;

import com.autotrack.exception.DuplicateRegistrationNumberException;
import com.autotrack.vehicle.dto.VehicleRequestDTO;
import com.autotrack.vehicle.dto.VehicleResponseDTO;
import com.autotrack.exception.VehicleNotFoundException;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class VehicleService {
    private final VehicleRepository vehicleRepository;

    public VehicleService(VehicleRepository vehicleRepository) {
        this.vehicleRepository = vehicleRepository;
    }

    private Vehicle mapToEntity(VehicleRequestDTO dto){
        Vehicle vehicle = new Vehicle();

        vehicle.setBrand(dto.getBrand());
        vehicle.setModel(dto.getModel());
        vehicle.setRegistrationNumber(dto.getRegistrationNumber());
        vehicle.setProductionYear(dto.getProductionYear());
        vehicle.setCurrentMileage(dto.getCurrentMileage());

        return vehicle;
    }

    private VehicleResponseDTO mapToDTO(Vehicle vehicle){
        VehicleResponseDTO dto = new VehicleResponseDTO();

        dto.setId(vehicle.getId());
        dto.setBrand(vehicle.getBrand());
        dto.setModel(vehicle.getModel());
        dto.setRegistrationNumber(vehicle.getRegistrationNumber());
        dto.setProductionYear(vehicle.getProductionYear());
        dto.setCurrentMileage(vehicle.getCurrentMileage());

        return dto;
    }

    public List<VehicleResponseDTO> getAllVehicles(){
        return vehicleRepository.findAll()
                .stream()
                .map(this::mapToDTO)
                .toList();
    }

    public VehicleResponseDTO getVehicleById(Long id){
        Vehicle vehicle = vehicleRepository.findById(id)
                .orElseThrow(() -> new VehicleNotFoundException(id));

        return mapToDTO(vehicle);
    }

    public VehicleResponseDTO addVehicle(VehicleRequestDTO dto){
        String registrationNumber =
                normalizeRegistrationNumber(dto.getRegistrationNumber());

        if(vehicleRepository.existsByRegistrationNumber(registrationNumber)){
            throw new DuplicateRegistrationNumberException(registrationNumber);
        }

        Vehicle vehicle = mapToEntity(dto);
        vehicle.setRegistrationNumber(registrationNumber);

        Vehicle savedVehicle = vehicleRepository.save(vehicle);

        return mapToDTO(savedVehicle);
    }

    public VehicleResponseDTO updateVehicle(Long id, VehicleRequestDTO dto){
        Vehicle vehicle = vehicleRepository.findById(id)
                .orElseThrow(() -> new VehicleNotFoundException(id));

        vehicle.setBrand(dto.getBrand());
        vehicle.setModel(dto.getModel());

        String registrationNumber =
                normalizeRegistrationNumber(dto.getRegistrationNumber());

        if (vehicleRepository.existsByRegistrationNumberAndIdNot(
                registrationNumber, id)) {
            throw new DuplicateRegistrationNumberException(registrationNumber);
        }

        vehicle.setRegistrationNumber(registrationNumber);

        vehicle.setProductionYear(dto.getProductionYear());
        vehicle.setCurrentMileage(dto.getCurrentMileage());

        Vehicle updatedVehicle = vehicleRepository.save(vehicle);

        return mapToDTO(updatedVehicle);
    }

    public void deleteVehicle(Long id){
        Vehicle vehicle = vehicleRepository.findById(id)
                .orElseThrow(() -> new VehicleNotFoundException(id));
        vehicleRepository.delete(vehicle);
    }

    private String normalizeRegistrationNumber(String registrationNumber){
        return registrationNumber
                .replaceAll("\\s+", "")
                .toUpperCase();
    }
}
