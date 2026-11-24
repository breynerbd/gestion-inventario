package com.inventorymanagement.backend.application.service;

import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.List;
import java.util.Locale;

import org.springframework.data.jpa.domain.Specification;
import org.hibernate.query.criteria.JpaExpression;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.transaction.annotation.Transactional;


import com.inventorymanagement.backend.application.dto.binnacle.BinnacleResponseDTO;
import com.inventorymanagement.backend.application.mapper.BinnacleMapper;
import com.inventorymanagement.backend.domain.entity.Binnacle;
import com.inventorymanagement.backend.infrastructure.persistence.repository.BinnacleRepository;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class BinnacleService {

    private static final ZoneId ZONE_ID = ZoneId.of("America/Guatemala");
    private final BinnacleRepository repository;
    private final BinnacleMapper mapper;
    private static final Logger LOGGER = LoggerFactory.getLogger(BinnacleService.class);

    public List<BinnacleResponseDTO> findAllLogs() {
        LOGGER.debug("Obteniendo datos de bitacora");
        return repository.findAll().stream().map(mapper::toResponseDTO).toList();
    }

    public void register(String username, String ipAddress, Binnacle.Result result) {
        Binnacle binnacle = new Binnacle();

        binnacle.setUsername(username);
        binnacle.setIpAddress(ipAddress);
        binnacle.setDateTime(LocalDateTime.now(ZONE_ID));
        binnacle.setResult(result);

        LOGGER.info("Intento de inicio de sesion registrado");

        repository.save(binnacle);
    }

    @Transactional(readOnly = true)
    public Page<BinnacleResponseDTO> findLogsPage(
            String search, Binnacle.Result result, Pageable pageable) {

        LOGGER.debug("Obteniendo registros paginados de bitacora");

        Specification<Binnacle> specification = Specification.unrestricted();

        if (search != null && !search.isBlank()) {
            String pattern = "%" + search.trim().toLowerCase(Locale.ROOT) + "%";

            specification = specification.and((root, query, cb) ->
                    cb.or(
                            cb.like(
                                    ((JpaExpression<Long>) root.<Long>get("logId")).cast(String.class),
                                    pattern
                            ),
                            cb.like(cb.lower(root.get("username")), pattern),
                            cb.like(cb.lower(((JpaExpression<Binnacle.Result>) root.<Binnacle.Result>get("result")).cast(String.class)),
                                    pattern
                            )
                    )
            );
        }

        if (result != null) {
            specification = specification.and((root, query, cb) ->
                    cb.equal(root.get("result"), result)
            );
        }

        return repository.findAll(specification, pageable).map(mapper::toResponseDTO);
    }
}