package com.inventorymanagement.backend.application.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;
import static org.mockito.Mockito.lenient;

import java.util.List;
import java.util.Optional;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.jdbc.core.JdbcTemplate;

import com.inventorymanagement.backend.domain.entity.User;
import com.inventorymanagement.backend.application.dto.supplier.SupplierCreateDTO;
import com.inventorymanagement.backend.application.dto.supplier.SupplierResponseDTO;
import com.inventorymanagement.backend.application.dto.supplier.SupplierUpdateDTO;
import com.inventorymanagement.backend.application.mapper.SupplierMapper;
import com.inventorymanagement.backend.domain.entity.Product;
import com.inventorymanagement.backend.domain.entity.Supplier;
import com.inventorymanagement.backend.domain.exception.ResourceNotFoundException;
import com.inventorymanagement.backend.domain.exception.StatusUnchangedException;
import com.inventorymanagement.backend.infrastructure.persistence.repository.ProductRepository;
import com.inventorymanagement.backend.infrastructure.persistence.repository.SupplierRepository;

@ExtendWith(MockitoExtension.class)
class SupplierServiceTest {

    @Mock
    private SupplierRepository repository;

    @Mock
    private ProductRepository productRepository;

    @Mock
    private JdbcTemplate jdbcTemplate;

    @Mock
    private SupplierMapper mapper;

    @InjectMocks
    private SupplierService service;

    @Mock
    private CurrentUserService currentUserService;

    @Mock
    private AuditLogService auditLogService;

    private Supplier supplier;
    private SupplierResponseDTO response;
    private SupplierCreateDTO supplierDTO;
    private SupplierUpdateDTO updateDTO;

    @BeforeEach
    void setUp() {
        supplier = new Supplier();
        supplier.setSupplierId(1L);
        supplier.setSupplierCode("PROV001");
        supplier.setBusinessName("Distribuidora");
        supplier.setContactName("Carlos Lopez");
        supplier.setPhone("85967412");
        supplier.setEmail("proveedor@gmail.com");
        supplier.setAddress("Ciudad de Guatemala");
        supplier.setStatus(Supplier.Status.ACTIVO);

        response = new SupplierResponseDTO();
        response.setSupplierId(1L);
        response.setSupplierCode("PROV001");
        response.setBusinessName("Distribuidora");
        response.setStatus(Supplier.Status.ACTIVO);

        supplierDTO = new SupplierCreateDTO();
        supplierDTO.setBusinessName("Alimentos Guatemala");
        supplierDTO.setContactName("Juan Perez");
        supplierDTO.setPhone("23694721");
        supplierDTO.setEmail("proveedor2@gmail.com");
        supplierDTO.setAddress("Guatemala");

        updateDTO = new SupplierUpdateDTO();
        updateDTO.setBusinessName("Distribuidora Guate");
        updateDTO.setContactName("Pedro Lopez");
        updateDTO.setPhone("21475869");
        updateDTO.setEmail("distribuidora@gmail.com");
        updateDTO.setAddress("Mixco");

        User currentUser = new User();
        currentUser.setUserId(1L);
        currentUser.setUsername("admin");
        currentUser.setStatus(User.Status.ACTIVO);

        lenient().when(currentUserService.getCurrentUser()).thenReturn(currentUser);
    }

    @Test
    void findSupplierById() {
        when(repository.findById(1L)).thenReturn(Optional.of(supplier));
        when(mapper.toResponseDTO(supplier)).thenReturn(response);

        SupplierResponseDTO result = service.findSupplierById(1L);

        assertNotNull(result);
        assertEquals("PROV001", result.getSupplierCode());
        assertEquals("Distribuidora", result.getBusinessName());

        verify(repository).findById(1L);
        verify(mapper).toResponseDTO(supplier);
    }

    @Test
    void supplierNotFound() {
        when(repository.findById(10L)).thenReturn(Optional.empty());

        ResourceNotFoundException exception = assertThrows(ResourceNotFoundException.class, () -> service.findSupplierById(10L));

        assertEquals("El proveedor 10 no existe", exception.getMessage());

        verifyNoInteractions(mapper);
    }

    @Test
    void findAllSuppliers() {
        Pageable pageable = PageRequest.of(0, 10);
        Page<Supplier> page = new PageImpl<>(List.of(supplier));

        when(repository.findAll(pageable)).thenReturn(page);
        when(mapper.toResponseDTO(supplier)).thenReturn(response);

        Page<SupplierResponseDTO> result = service.findAllSuppliers(pageable);

        assertEquals(1, result.getTotalElements());
        assertEquals("PROV001", result.getContent().getFirst().getSupplierCode());

        verify(repository).findAll(pageable);
        verify(mapper).toResponseDTO(supplier);
    }

    @Test
    void createSupplier() {
        Supplier saved = new Supplier();
        saved.setSupplierId(2L);
        saved.setSupplierCode("PROV002");
        saved.setBusinessName("Alimentos Guatemala");
        saved.setStatus(Supplier.Status.ACTIVO);

        response.setSupplierId(2L);
        response.setSupplierCode("PROV002");
        response.setBusinessName("Alimentos Guatemala");

         when(repository.existsByBusinessName("Alimentos Guatemala")).thenReturn(false);
        when(repository.existsByPhone("23694721")).thenReturn(false);
        when(repository.existsByEmail("proveedor2@gmail.com")).thenReturn(false);
        when(repository.existsByDocumentNumber(null)).thenReturn(false);
        when(jdbcTemplate.queryForObject("SELECT nextval('supplier_code_sequence')", Long.class)).thenReturn(2L);
        when(mapper.toEntity(supplierDTO)).thenReturn(supplier);
        when(repository.save(supplier)).thenReturn(saved);
        when(mapper.toResponseDTO(saved)).thenReturn(response);

        SupplierResponseDTO result = service.createSupplier(supplierDTO);

        assertNotNull(result);
        assertEquals(2L, result.getSupplierId());
        assertEquals("Alimentos Guatemala", result.getBusinessName());

        verify(mapper).toEntity(supplierDTO);
        verify(repository).save(supplier);
        verify(mapper).toResponseDTO(saved);
    }

    @Test
    void updateSupplier() {
        when(repository.findById(1L)).thenReturn(Optional.of(supplier));
        when(repository.save(supplier)).thenReturn(supplier);
        when(mapper.toResponseDTO(supplier)).thenReturn(response);

        SupplierResponseDTO result = service.updateSupplier(1L, updateDTO);

        assertNotNull(result);

        verify(mapper).updateEntity(updateDTO, supplier);
        verify(repository).save(supplier);
        verify(mapper).toResponseDTO(supplier);
    }

    @Test
    void updateSupplierNotFound() {
        when(repository.findById(10L)).thenReturn(Optional.empty());

        ResourceNotFoundException exception = assertThrows(ResourceNotFoundException.class, () -> service.updateSupplier(10L, updateDTO));

        assertEquals("El proveedor 10 no existe", exception.getMessage());

        verifyNoInteractions(mapper);
    }

    @Test
    void changeStatusSupplierNotFound() {
        when(repository.findById(10L)).thenReturn(Optional.empty());

        ResourceNotFoundException exception = assertThrows(ResourceNotFoundException.class, () -> service.changeStatus(10L, Supplier.Status.INACTIVO));

        assertEquals("El proveedor 10 no existe", exception.getMessage());

        verifyNoInteractions(mapper);
    }

    @Test
    void changeToInactive() {
        response.setStatus(Supplier.Status.INACTIVO);

        when(repository.findById(1L)).thenReturn(Optional.of(supplier));
        when(productRepository.existsBySupplier_SupplierIdAndStatus(1L, Product.Status.ACTIVO)).thenReturn(false);
        when(repository.save(supplier)).thenReturn(supplier);
        when(mapper.toResponseDTO(supplier)).thenReturn(response);

        SupplierResponseDTO result = service.changeStatus(1L, Supplier.Status.INACTIVO);

        assertNotNull(result);
        assertEquals(Supplier.Status.INACTIVO, supplier.getStatus());
        assertEquals(Supplier.Status.INACTIVO, result.getStatus());

        verify(repository).save(supplier);
    }

    @Test
    void changeToActive() {
        supplier.setStatus(Supplier.Status.INACTIVO);

        when(repository.findById(1L)).thenReturn(Optional.of(supplier));
        when(repository.save(supplier)).thenReturn(supplier);
        when(mapper.toResponseDTO(supplier)).thenReturn(response);

        SupplierResponseDTO result = service.changeStatus(1L, Supplier.Status.ACTIVO);

        assertNotNull(result);
        assertEquals(Supplier.Status.ACTIVO, supplier.getStatus());
        assertEquals(Supplier.Status.ACTIVO, result.getStatus());

        verify(repository).save(supplier);
    }

    @Test
    void changeStatusAlreadyActive() {
        when(repository.findById(1L)).thenReturn(Optional.of(supplier));

        StatusUnchangedException exception = assertThrows(StatusUnchangedException.class, () -> service.changeStatus(1L, Supplier.Status.ACTIVO));

        assertEquals("El proveedor ya esta ACTIVO", exception.getMessage());

        verifyNoInteractions(mapper);
    }

    @Test
    void changeStatusAlreadyInactive() {
        supplier.setStatus(Supplier.Status.INACTIVO);

        when(repository.findById(1L)).thenReturn(Optional.of(supplier));

        StatusUnchangedException exception = assertThrows(StatusUnchangedException.class, () -> service.changeStatus(1L, Supplier.Status.INACTIVO));

        assertEquals("El proveedor ya esta INACTIVO", exception.getMessage());

        verifyNoInteractions(mapper);
    }
}